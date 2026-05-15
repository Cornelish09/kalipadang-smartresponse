import { NextRequest, NextResponse } from "next/server";

type Coordinates = {
  latitude: number;
  longitude: number;
};

function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();

  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

function isAllowedGoogleMapsUrl(rawUrl: string): boolean {
  try {
    const url = new URL(normalizeUrl(rawUrl));
    const hostname = url.hostname.toLowerCase();

    return (
      hostname === "maps.app.goo.gl" ||
      hostname === "goo.gl" ||
      hostname.endsWith(".google.com") ||
      hostname.endsWith(".google.co.id") ||
      hostname.startsWith("maps.google.")
    );
  } catch {
    return false;
  }
}

function extractCoordinates(text: string): Coordinates | null {
  const decoded = decodeURIComponent(text);

  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /center=(-?\d+(?:\.\d+)?)%2C(-?\d+(?:\.\d+)?)/,
    /(-?\d{1,2}\.\d{4,}),\s*(-?\d{1,3}\.\d{4,})/,
  ];

  for (const pattern of patterns) {
    const match = decoded.match(pattern);
    if (!match) continue;

    const latitude = Number(match[1]);
    const longitude = Number(match[2]);

    if (isValidCoordinate(latitude, longitude)) {
      return { latitude, longitude };
    }
  }

  return null;
}

async function resolveFinalUrl(initialUrl: string): Promise<string[]> {
  const visited: string[] = [];
  let currentUrl = normalizeUrl(initialUrl);

  for (let i = 0; i < 8; i += 1) {
    visited.push(currentUrl);

    const directCoordinates = extractCoordinates(currentUrl);
    if (directCoordinates) break;

    const response = await fetch(currentUrl, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const location = response.headers.get("location");

    if (location) {
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    visited.push(response.url);

    const html = await response.text().catch(() => "");
    if (html) {
      visited.push(html.slice(0, 250000));
    }

    break;
  }

  return visited;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") ?? "";

  if (!rawUrl.trim()) {
    return NextResponse.json({ error: "URL Google Maps kosong." }, { status: 400 });
  }

  if (!isAllowedGoogleMapsUrl(rawUrl)) {
    return NextResponse.json(
      { error: "URL harus berasal dari Google Maps." },
      { status: 400 }
    );
  }

  try {
    const candidates = await resolveFinalUrl(rawUrl);

    for (const candidate of candidates) {
      const coordinates = extractCoordinates(candidate);

      if (coordinates) {
        return NextResponse.json({
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          resolvedUrl: candidate.startsWith("http") ? candidate : normalizeUrl(rawUrl),
        });
      }
    }

    return NextResponse.json(
      {
        error:
          "Koordinat tidak ditemukan dari link Google Maps. Gunakan lokasi perangkat atau tempel koordinat langsung.",
      },
      { status: 422 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca link Google Maps." },
      { status: 500 }
    );
  }
}
