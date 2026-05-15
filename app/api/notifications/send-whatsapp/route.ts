import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type WhatsAppProvider = "fonnte" | "wablas";

type SendWhatsAppBody = {
  notificationId?: string;
};

type NotificationOutboxRow = {
  id: string;
  phone: string | null;
  message: string | null;
  delivery_status: string | null;
};

type ProviderResult = {
  rawText: string;
  data: unknown;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} belum dikonfigurasi.`);
  }

  return value;
}

function normalizePhoneToInternational(rawPhone: string): string {
  const compact = rawPhone.replace(/[^\d+]/g, "");

  if (compact.startsWith("+62")) {
    return compact.slice(1);
  }

  if (compact.startsWith("62")) {
    return compact;
  }

  if (compact.startsWith("08")) {
    return `62${compact.slice(1)}`;
  }

  return compact;
}

function isValidWhatsAppPhone(phone: string): boolean {
  return /^62\d{8,13}$/.test(phone);
}

function parseJsonSafely(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getProviderMessage(data: unknown, fallback: string): string {
  if (!isRecord(data)) return fallback;

  const possibleFields = [
    "reason",
    "message",
    "msg",
    "error",
    "detail",
    "description",
  ];

  for (const field of possibleFields) {
    const value = data[field];

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return fallback;
}

function readProviderSuccessFlag(data: unknown): boolean | null {
  if (!isRecord(data)) return null;

  const possibleFields = ["status", "success", "ok"];

  for (const field of possibleFields) {
    const value = data[field];

    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "string") {
      const normalized = value.toLowerCase().trim();

      if (["true", "success", "sent", "ok", "200"].includes(normalized)) {
        return true;
      }

      if (["false", "failed", "error", "fail", "0"].includes(normalized)) {
        return false;
      }
    }

    if (typeof value === "number") {
      if (value >= 200 && value < 300) return true;
      if (value >= 400) return false;
    }
  }

  return null;
}

function assertProviderSuccess(response: Response, result: ProviderResult) {
  if (!response.ok) {
    throw new Error(
      result.rawText || `Provider menolak request dengan status ${response.status}.`
    );
  }

  const successFlag = readProviderSuccessFlag(result.data);

  if (successFlag === false) {
    throw new Error(
      getProviderMessage(
        result.data,
        "Provider WhatsApp mengembalikan status gagal."
      )
    );
  }
}

function getProvider(): WhatsAppProvider {
  const provider = process.env.WHATSAPP_PROVIDER ?? "fonnte";

  if (provider !== "fonnte" && provider !== "wablas") {
    throw new Error("WHATSAPP_PROVIDER harus bernilai fonnte atau wablas.");
  }

  return provider;
}

async function createAuthedSupabaseClient(request: NextRequest) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    throw new Error("Akses ditolak. Token login tidak ditemukan.");
  }

  const accessToken = authHeader.replace("Bearer ", "").trim();

  const supabaseUrl = getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseAnonKey = getRequiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    throw new Error("Session admin tidak valid.");
  }

  const { data: staff, error: staffError } = await supabase
    .from("staff_users")
    .select("id, role, is_active")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (staffError || !staff) {
    throw new Error("Akun ini bukan admin/petugas aktif.");
  }

  return supabase;
}

async function getNotificationFromDatabase(
  supabase: Awaited<ReturnType<typeof createAuthedSupabaseClient>>,
  notificationId: string
): Promise<NotificationOutboxRow> {
  const { data, error } = await supabase
    .from("notification_outbox")
    .select("id, phone, message, delivery_status")
    .eq("id", notificationId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Data notifikasi tidak ditemukan.");
  }

  return data as NotificationOutboxRow;
}

async function sendViaFonnte(params: {
  apiUrl: string;
  token: string;
  phone: string;
  message: string;
}): Promise<ProviderResult> {
  const formData = new FormData();
  formData.append("target", params.phone);
  formData.append("message", params.message);

  const response = await fetch(params.apiUrl, {
    method: "POST",
    headers: {
      Authorization: params.token,
    },
    body: formData,
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText);

  const result = { rawText, data };

  assertProviderSuccess(response, result);

  return result;
}

async function sendViaWablasStyle(params: {
  apiUrl: string;
  token: string;
  phone: string;
  message: string;
}): Promise<ProviderResult> {
  const response = await fetch(params.apiUrl, {
    method: "POST",
    headers: {
      Authorization: params.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      phone: params.phone,
      message: params.message,
    }),
  });

  const rawText = await response.text();
  const data = parseJsonSafely(rawText);

  const result = { rawText, data };

  assertProviderSuccess(response, result);

  return result;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SendWhatsAppBody;

    if (!body.notificationId) {
      return NextResponse.json(
        { ok: false, error: "ID notifikasi tidak valid." },
        { status: 400 }
      );
    }

    const supabase = await createAuthedSupabaseClient(request);
    const notification = await getNotificationFromDatabase(
      supabase,
      body.notificationId
    );

    if (notification.delivery_status === "sent") {
      return NextResponse.json(
        { ok: false, error: "Notifikasi ini sudah ditandai terkirim." },
        { status: 409 }
      );
    }

    const phone = normalizePhoneToInternational(notification.phone ?? "");
    const message = notification.message?.trim() ?? "";

    if (!isValidWhatsAppPhone(phone)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Nomor WhatsApp tidak valid. Gunakan format Indonesia, contoh 081234567890.",
        },
        { status: 400 }
      );
    }

    if (message.length < 5) {
      return NextResponse.json(
        { ok: false, error: "Pesan notifikasi kosong atau terlalu pendek." },
        { status: 400 }
      );
    }

    const provider = getProvider();
    const apiUrl = getRequiredEnv("WHATSAPP_API_URL");
    const token = getRequiredEnv("WHATSAPP_API_TOKEN");

    const providerResult =
      provider === "wablas"
        ? await sendViaWablasStyle({ apiUrl, token, phone, message })
        : await sendViaFonnte({ apiUrl, token, phone, message });

    return NextResponse.json({
      ok: true,
      provider,
      providerMessage: getProviderMessage(
        providerResult.data,
        "Pesan berhasil dikirim ke provider WhatsApp."
      ),
      providerResponse: providerResult.data ?? providerResult.rawText,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal mengirim WhatsApp.",
      },
      { status: 500 }
    );
  }
}