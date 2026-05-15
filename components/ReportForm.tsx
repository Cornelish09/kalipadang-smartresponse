"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type DragEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  EyeOff,
  FileText,
  ImageIcon,
  Info,
  Loader2,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Upload,
  User,
  X,
  type LucideIcon,
} from "lucide-react";

import { createCitizenReport } from "@/lib/reportService";

type FormData = {
  name: string;
  phone: string;
  anonymous: boolean;
  category: string;
  title: string;
  description: string;
  latitude: string;
  longitude: string;
  locationNote: string;
  mapLink: string;
  images: File[];
};

const CATEGORIES = [
  "Infrastruktur & Jalan",
  "Listrik & Penerangan",
  "Air Bersih & Sanitasi",
  "Pertanian & Irigasi",
  "Kesehatan",
  "Pendidikan",
  "Kebersihan & Lingkungan",
  "Keamanan & Ketertiban",
  "Administrasi & Pelayanan",
  "Lainnya",
];

const STEPS = [
  { label: "Identitas", icon: User },
  { label: "Laporan", icon: FileText },
  { label: "Lokasi", icon: MapPin },
];

const REPORT_SUBMIT_GUARD_KEY = "kalipadang_report_submit_guard_v1";
const REPORT_SUBMIT_COOLDOWN_MS = 2 * 60 * 1000;
const RECENT_TICKET_KEY = "kalipadang_recent_ticket_ids_v1";

const MIN_NAME = 3;
const MIN_TITLE = 8;
const MIN_DESCRIPTION = 25;
const MIN_LOCATION = 5;

function saveRecentTicketId(ticketId: string): void {
  if (typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(RECENT_TICKET_KEY);
    const current = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [ticketId, ...current.filter((item) => item !== ticketId)].slice(0, 6);

    window.localStorage.setItem(RECENT_TICKET_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("kalipadang:recent-tickets-updated"));
  } catch {
    window.localStorage.setItem(RECENT_TICKET_KEY, JSON.stringify([ticketId]));
  }
}

function normalizePhoneInput(rawPhone: string): string {
  const compact = rawPhone.replace(/[^\d+]/g, "");
  if (compact.startsWith("+62")) return `0${compact.slice(3)}`;
  if (compact.startsWith("62")) return `0${compact.slice(2)}`;
  return compact;
}

function isValidIndonesiaPhoneInput(phone: string): boolean {
  return /^08\d{8,12}$/.test(normalizePhoneInput(phone));
}

function normalizeTextForFingerprint(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function buildReportFingerprint(data: FormData): string {
  return [
    normalizePhoneInput(data.phone),
    normalizeTextForFingerprint(data.category),
    normalizeTextForFingerprint(data.title),
    normalizeTextForFingerprint(data.description),
    normalizeTextForFingerprint(data.locationNote),
    normalizeTextForFingerprint(data.latitude),
    normalizeTextForFingerprint(data.longitude),
  ].join("|");
}

function getLastSubmitGuard(): { fingerprint: string; createdAt: number } | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(REPORT_SUBMIT_GUARD_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.fingerprint === "string" &&
      typeof parsed?.createdAt === "number"
    ) {
      return parsed;
    }

    return null;
  } catch {
    return null;
  }
}

function saveSubmitGuard(fingerprint: string): void {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    REPORT_SUBMIT_GUARD_KEY,
    JSON.stringify({ fingerprint, createdAt: Date.now() })
  );
}

function isValidCoordinate(latitude: string, longitude: string): boolean {
  const lat = Number(latitude);
  const lng = Number(longitude);

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function isLikelyGoogleMapsLink(value: string): boolean {
  const normalized = value.trim().toLowerCase();

  return (
    normalized.includes("google.com/maps") ||
    normalized.includes("maps.google.") ||
    normalized.includes("maps.app.goo.gl") ||
    normalized.includes("goo.gl/maps")
  );
}

function parseMapCoordinates(value: string): { latitude: string; longitude: string } | null {
  const decoded = decodeURIComponent(value.trim());

  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
  ];

  for (const pattern of patterns) {
    const match = decoded.match(pattern);
    if (!match) continue;

    const latitude = match[1];
    const longitude = match[2];

    if (isValidCoordinate(latitude, longitude)) {
      return { latitude, longitude };
    }
  }

  return null;
}

function hasMapReference(data: FormData): boolean {
  return isValidCoordinate(data.latitude, data.longitude) || isLikelyGoogleMapsLink(data.mapLink);
}

function getMapsUrl(data: FormData): string {
  if (isValidCoordinate(data.latitude, data.longitude)) {
    return `https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`;
  }

  if (isLikelyGoogleMapsLink(data.mapLink)) {
    return data.mapLink.startsWith("http") ? data.mapLink : `https://${data.mapLink}`;
  }

  const query = data.locationNote.trim() || "Desa Kalipadang";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function getMapPreviewUrl(data: FormData): string {
  if (isValidCoordinate(data.latitude, data.longitude)) {
    return `https://maps.google.com/maps?q=${data.latitude},${data.longitude}&z=16&output=embed`;
  }

  const query = data.locationNote.trim() || data.mapLink.trim() || "Desa Kalipadang";
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
}

function validateReportFormData(data: FormData): string | null {
  const name = data.name.trim();
  const title = data.title.trim();
  const description = data.description.trim();
  const locationNote = data.locationNote.trim();

  if (!data.anonymous && name.length < MIN_NAME) return `Nama pelapor minimal ${MIN_NAME} karakter.`;
  if (!isValidIndonesiaPhoneInput(data.phone)) return "Nomor WhatsApp harus valid, contoh: 081234567890.";
  if (!data.category.trim()) return "Kategori laporan wajib dipilih.";
  if (title.length < MIN_TITLE) return `Judul laporan minimal ${MIN_TITLE} karakter.`;
  if (description.length < MIN_DESCRIPTION) return `Deskripsi laporan minimal ${MIN_DESCRIPTION} karakter.`;
  if (locationNote.length < MIN_LOCATION) return `Lokasi kejadian minimal ${MIN_LOCATION} karakter.`;
  if (!hasMapReference(data)) return "Tempel link Google Maps atau gunakan lokasi perangkat.";
  if (data.images.length > 3) return "Foto bukti maksimal 3 file.";

  return null;
}

function getStepValidationMessage(step: number, data: FormData): string {
  if (step === 1) {
    if (!data.anonymous && data.name.trim().length < MIN_NAME) {
      return `Nama pelapor minimal ${MIN_NAME} karakter, atau aktifkan mode anonim.`;
    }

    if (!isValidIndonesiaPhoneInput(data.phone)) {
      return "Nomor WhatsApp wajib valid, contoh: 081234567890.";
    }

    return "Lengkapi identitas terlebih dahulu.";
  }

  if (step === 2) {
    if (!data.category.trim()) return "Pilih kategori laporan terlebih dahulu.";
    if (data.title.trim().length < MIN_TITLE) return `Judul laporan minimal ${MIN_TITLE} karakter.`;
    if (data.description.trim().length < MIN_DESCRIPTION) {
      return `Deskripsi laporan minimal ${MIN_DESCRIPTION} karakter agar laporan tidak terlalu kosong.`;
    }

    return "Lengkapi isi laporan terlebih dahulu.";
  }

  if (data.locationNote.trim().length < MIN_LOCATION) {
    return `Lokasi kejadian minimal ${MIN_LOCATION} karakter.`;
  }

  if (!hasMapReference(data)) {
    return "Tempel link Google Maps atau gunakan lokasi perangkat.";
  }

  return "Lengkapi lokasi laporan terlebih dahulu.";
}

function StepBar({ current }: { current: number }) {
  return (
    <div className="mb-8">
      <div className="grid grid-cols-3 gap-3 md:gap-5">
        {STEPS.map((step, index) => {
          const number = index + 1;
          const active = current === number;
          const done = current > number;
          const Icon = step.icon;

          return (
            <div
              key={step.label}
              className={[
                "rounded-[1.4rem] border p-4 transition duration-300",
                active
                  ? "border-[#0F2A1D]/34 bg-[#E3EED4] shadow-[0_16px_38px_rgba(15,42,29,0.10)]"
                  : done
                    ? "border-[#375534]/22 bg-[#FFFFF8]"
                    : "border-[#6B9071]/18 bg-[#FFFFF8]/72",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-2xl",
                    active || done
                      ? "bg-[#0F2A1D] text-[#F8FAEE]"
                      : "bg-[#E3EED4] text-[#6B9071]",
                  ].join(" ")}
                >
                  {done ? <Check size={16} /> : <Icon size={17} />}
                </div>
                <span className="font-mono text-xs font-extrabold text-[#6B9071]">
                  {String(number).padStart(2, "0")}
                </span>
              </div>
              <p
                className={[
                  "mt-3 text-xs font-extrabold uppercase tracking-[0.12em]",
                  active ? "text-[#0F2A1D]" : "text-[#6B9071]",
                ].join(" ")}
              >
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FieldHeader({
  label,
  helper,
  counter,
  valid,
}: {
  label: string;
  helper?: string;
  counter?: string;
  valid?: boolean;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
      <span className="block text-xs font-extrabold uppercase tracking-[0.14em] text-[#6B9071]">
        {label}
      </span>
      {counter ? (
        <span
          className={[
            "rounded-full border px-3 py-1 text-[11px] font-bold",
            valid
              ? "border-[#375534]/20 bg-[#E3EED4] text-[#375534]"
              : "border-[#B85C4A]/22 bg-[#B85C4A]/10 text-[#82382B]",
          ].join(" ")}
        >
          {counter}
        </span>
      ) : null}
      {helper ? <span className="w-full text-xs font-semibold leading-5 text-[#61715F]">{helper}</span> : null}
    </div>
  );
}

function TextInput({
  icon: Icon,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  type = "text",
  helper,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  type?: string;
  helper?: string;
}) {
  return (
    <label className="block">
      <FieldHeader label={label} helper={helper} />
      <div className="relative">
        <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#6B9071]" />
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={[
            "input-public min-h-[56px] rounded-2xl border-[#375534]/22 bg-[#FFFFF8] pl-12 pr-4 text-sm font-semibold",
            disabled ? "opacity-70" : "",
          ].join(" ")}
        />
      </div>
    </label>
  );
}

function ActionButton({
  valid,
  children,
  onClick,
  disabled,
}: {
  valid: boolean;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold text-[#F8FAEE] shadow-[0_18px_42px_rgba(15,42,29,0.16)] transition duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60",
        valid ? "bg-[#0F2A1D] hover:bg-[#375534]" : "bg-[#B85C4A] hover:bg-[#8D3328]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function SuccessState({ ticketId, onReset }: { ticketId: string; onReset: () => void }) {
  const [copied, setCopied] = useState(false);

  const copyTicket = async () => {
    await navigator.clipboard.writeText(ticketId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-[2.2rem] border border-[#6B9071]/18 bg-[#FFFFF8] p-7 text-center shadow-[0_24px_70px_rgba(15,42,29,0.10)] md:p-10">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
        <CheckCircle2 size={30} />
      </div>

      <p className="text-xs font-extrabold uppercase tracking-[0.20em] text-[#6B9071]">
        Laporan terkirim
      </p>
      <h2 className="mt-3 text-2xl font-extrabold tracking-[-0.035em] text-[#0F2A1D] md:text-3xl">
        Simpan nomor tiket
      </h2>

      <div className="mx-auto mt-7 flex max-w-md items-center justify-between gap-3 rounded-[1.6rem] border border-[#6B9071]/24 bg-[#F8FAEE] p-4">
        <p className="font-mono text-base font-extrabold tracking-[0.08em] text-[#0F2A1D]">{ticketId}</p>
        <button type="button" onClick={copyTicket} className="btn-outline min-h-0 px-4 py-2 text-sm">
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Tersalin" : "Salin"}
        </button>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/lacak" className="btn-primary">
          Lacak Laporan
          <ArrowRight size={17} />
        </Link>
        <button type="button" onClick={onReset} className="btn-outline">
          Buat Laporan Baru
        </button>
      </div>
    </div>
  );
}

export default function ReportForm() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapResolving, setMapResolving] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [data, setData] = useState<FormData>({
    name: "",
    phone: "",
    anonymous: false,
    category: "",
    title: "",
    description: "",
    latitude: "",
    longitude: "",
    locationNote: "",
    mapLink: "",
    images: [],
  });

  const titleLength = data.title.trim().length;
  const descriptionLength = data.description.trim().length;
  const locationLength = data.locationNote.trim().length;
  const hasValidCoordinates = isValidCoordinate(data.latitude, data.longitude);
  const mapReferenceReady = hasMapReference(data);

  const stepValid = useMemo(() => {
    if (step === 1) {
      return isValidIndonesiaPhoneInput(data.phone) && (data.anonymous || data.name.trim().length >= MIN_NAME);
    }

    if (step === 2) {
      return data.category.trim().length > 0 && titleLength >= MIN_TITLE && descriptionLength >= MIN_DESCRIPTION;
    }

    return locationLength >= MIN_LOCATION && mapReferenceReady;
  }, [data, descriptionLength, mapReferenceReady, locationLength, step, titleLength]);

  const update = (patch: Partial<FormData>) => {
    setData((prev) => ({ ...prev, ...patch }));
    setError(null);
    setMapError(null);
  };

  const handleMapLinkChange = async (value: string) => {
    const trimmedValue = value.trim();
    const coordinates = parseMapCoordinates(trimmedValue);

    if (coordinates) {
      update({
        mapLink: value,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });
      setMapResolving(false);
      return;
    }

    update({ mapLink: value });

    if (!trimmedValue) {
      setMapResolving(false);
      return;
    }

    if (!isLikelyGoogleMapsLink(trimmedValue)) {
      setMapResolving(false);
      setMapError("Masukkan link Google Maps, koordinat, atau gunakan lokasi perangkat.");
      return;
    }

    setMapResolving(true);

    try {
      const response = await fetch(`/api/maps/resolve?url=${encodeURIComponent(trimmedValue)}`);
      const result = await response.json();

      if (
        response.ok &&
        typeof result?.latitude === "number" &&
        typeof result?.longitude === "number"
      ) {
        update({
          mapLink: value,
          latitude: String(result.latitude),
          longitude: String(result.longitude),
        });
        setMapError(null);
        return;
      }

      setMapError(
        "Link Google Maps tersimpan, tapi koordinat belum terbaca otomatis. Gunakan lokasi perangkat atau tempel koordinat langsung."
      );
    } catch {
      setMapError(
        "Link Google Maps belum bisa dibaca otomatis. Gunakan lokasi perangkat atau tempel koordinat langsung."
      );
    } finally {
      setMapResolving(false);
    }
  };

  const useDeviceLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMapError("Browser belum mendukung akses lokasi.");
      return;
    }

    setLocationLoading(true);
    setMapError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        update({
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        });
        setLocationLoading(false);
      },
      () => {
        setMapError("Lokasi tidak bisa diambil. Izinkan akses lokasi atau tempel link Google Maps.");
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleFiles = useCallback((files: FileList | File[]) => {
    const picked = Array.from(files).filter((file) => file.type.startsWith("image/"));
    update({ images: [...data.images, ...picked].slice(0, 3) });
  }, [data.images]);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  const goNext = () => {
    if (!stepValid) {
      setError(getStepValidationMessage(step, data));
      return;
    }

    setStep((prev) => Math.min(STEPS.length, prev + 1));
    window.requestAnimationFrame(() => {
      document.getElementById("form-laporan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleSubmit = async () => {
    const validationError = validateReportFormData(data);
    if (validationError) {
      setError(validationError);
      return;
    }

    const fingerprint = buildReportFingerprint(data);
    const guard = getLastSubmitGuard();
    if (guard?.fingerprint === fingerprint && Date.now() - guard.createdAt < REPORT_SUBMIT_COOLDOWN_MS) {
      setError("Laporan yang sama baru saja dikirim. Tunggu beberapa menit sebelum mengirim ulang.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const saved = await createCitizenReport({
        name: data.anonymous ? "" : data.name,
        phone: normalizePhoneInput(data.phone),
        anonymous: data.anonymous,
        category: data.category,
        title: data.title,
        description: data.description,
        locationNote: data.mapLink.trim()
          ? `${data.locationNote.trim()}\nGoogle Maps: ${data.mapLink.trim()}`
          : data.locationNote,
        latitude: data.latitude,
        longitude: data.longitude,
        images: data.images,
      } as any);

      saveSubmitGuard(fingerprint);
      saveRecentTicketId(saved.ticket_id);
      setTicketId(saved.ticket_id);
    } catch (err) {
      console.error(err);
      setError("Gagal mengirim laporan. Periksa koneksi internet atau coba lagi beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setTicketId(null);
    setError(null);
    setMapError(null);
    setMapResolving(false);
    setData({
      name: "",
      phone: "",
      anonymous: false,
      category: "",
      title: "",
      description: "",
      latitude: "",
      longitude: "",
      locationNote: "",
      mapLink: "",
      images: [],
    });
  };

  if (ticketId) {
    return (
      <div className="public-card-strong mx-auto max-w-3xl rounded-[2.4rem] p-7 md:p-10">
        <SuccessState ticketId={ticketId} onReset={handleReset} />
      </div>
    );
  }

  return (
    <div id="form-laporan" className="public-card-strong mx-auto max-w-4xl rounded-[2.2rem] border-[#375534]/20 p-5 shadow-[0_26px_80px_rgba(15,42,29,0.11)] md:p-7">
      <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">Form Laporan</p>
          <h2 className="mt-2 max-w-2xl font-sans text-2xl font-extrabold leading-[1.16] tracking-[-0.035em] text-[#0F2A1D] md:text-3xl">
            Isi laporan secara bertahap.
          </h2>
          <p className="mt-2 max-w-xl text-sm font-medium leading-7 text-[#61715F]">
            Form dibuat singkat agar laporan tetap jelas, mudah dicek, dan tidak berisi data asal.
          </p>
        </div>
        <div className="w-fit rounded-full border border-[#6B9071]/22 bg-[#FFFFF8] px-4 py-2 text-xs font-extrabold text-[#375534]">
          Langkah {step} dari {STEPS.length}
        </div>
      </div>

      <StepBar current={step} />

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#B85C4A]/28 bg-[#B85C4A]/10 p-4 text-sm font-semibold leading-6 text-[#82382B]">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-5">
          <div className="rounded-[1.8rem] border border-[#375534]/18 bg-[#FFFFF8] p-4 shadow-[0_14px_42px_rgba(15,42,29,0.06)] md:p-5">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-sans text-xl font-extrabold tracking-[-0.025em] text-[#0F2A1D]">
                  Identitas pelapor
                </h3>
                <p className="mt-1 text-sm font-medium leading-6 text-[#61715F]">
                  Nomor WhatsApp tetap dibutuhkan untuk notifikasi dan pelacakan.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={data.anonymous}
                onClick={() => update({ anonymous: !data.anonymous })}
                className={[
                  "flex min-h-12 items-center gap-3 rounded-full border px-4 transition duration-300",
                  data.anonymous
                    ? "border-[#0F2A1D] bg-[#0F2A1D] text-[#F8FAEE]"
                    : "border-[#6B9071]/24 bg-[#F8FAEE] text-[#375534]",
                ].join(" ")}
              >
                <span className="text-xs font-extrabold">Anonim</span>
                <span
                  className={[
                    "relative h-6 w-11 rounded-full transition",
                    data.anonymous ? "bg-[#E3EED4]" : "bg-[#AEC3B0]/45",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "absolute top-1 h-4 w-4 rounded-full bg-[#0F2A1D] transition",
                      data.anonymous ? "left-6" : "left-1",
                    ].join(" ")}
                  />
                </span>
              </button>
            </div>

            <div className="grid gap-4">
              <TextInput
                icon={User}
                label="Nama Lengkap"
                value={data.name}
                onChange={(value) => update({ name: value })}
                placeholder={data.anonymous ? "Nama tidak wajib saat anonim" : "Contoh: Parto"}
                disabled={data.anonymous}
                helper={data.anonymous ? "Mode anonim aktif. Nama tidak dikirim sebagai identitas publik." : `Minimal ${MIN_NAME} karakter.`}
              />

              <TextInput
                icon={Phone}
                label="Nomor WhatsApp"
                value={data.phone}
                onChange={(value) => update({ phone: normalizePhoneInput(value) })}
                placeholder="Contoh: 081234567890"
                type="tel"
                helper="Dipakai untuk notifikasi dan verifikasi admin."
              />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-5">
          <label className="block">
            <FieldHeader label="Kategori Laporan" helper="Pilih kategori yang paling mendekati masalah." />
            <select
              value={data.category}
              onChange={(event) => update({ category: event.target.value })}
              className="input-public min-h-[58px] rounded-2xl border-[#375534]/22 bg-[#FFFFF8] px-4 text-sm font-semibold"
            >
              <option value="">Pilih kategori laporan</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <FieldHeader
              label="Judul Laporan"
              helper="Judul singkat membantu admin memahami inti masalah."
              counter={`${titleLength}/${MIN_TITLE} karakter minimum`}
              valid={titleLength >= MIN_TITLE}
            />
            <div className="relative">
              <FileText size={18} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-[#6B9071]" />
              <input
                value={data.title}
                onChange={(event) => update({ title: event.target.value })}
                placeholder="Contoh: Jalan berlubang di dekat balai desa"
                className="input-public min-h-[58px] rounded-2xl border-[#375534]/22 bg-[#FFFFF8] pl-12 pr-4 text-sm font-semibold"
              />
            </div>
          </label>

          <label className="block">
            <FieldHeader
              label="Deskripsi Masalah"
              helper="Jelaskan kejadian, dampak ke warga, dan sejak kapan terjadi."
              counter={`${descriptionLength}/${MIN_DESCRIPTION} karakter minimum`}
              valid={descriptionLength >= MIN_DESCRIPTION}
            />
            <textarea
              value={data.description}
              onChange={(event) => update({ description: event.target.value })}
              placeholder="Contoh: Jalan berlubang cukup dalam dan membahayakan pengendara, terutama saat malam hari."
              className="input-public min-h-[150px] resize-y rounded-2xl border-[#375534]/22 bg-[#FFFFF8] px-4 py-4 text-sm font-semibold leading-7"
            />
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="grid gap-5">
          <label className="block">
            <FieldHeader
              label="Lokasi Kejadian"
              helper="Alamat tetap ditulis manual agar admin punya konteks lokasi."
              counter={`${locationLength}/${MIN_LOCATION} karakter minimum`}
              valid={locationLength >= MIN_LOCATION}
            />
            <textarea
              value={data.locationNote}
              onChange={(event) => update({ locationNote: event.target.value })}
              placeholder="Contoh: RT 02, depan mushola, dekat rumah Pak Parto."
              className="input-public min-h-[116px] resize-y rounded-2xl border-[#375534]/22 bg-[#FFFFF8] px-4 py-4 text-sm font-semibold leading-7"
            />
          </label>

          <div className="rounded-[1.6rem] border border-[#375534]/18 bg-[#FFFFF8] p-4 shadow-[0_14px_42px_rgba(15,42,29,0.06)] md:p-5">
            <div className="mb-5">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                Google Maps
              </p>
              <h3 className="mt-2 font-sans text-lg font-extrabold leading-snug tracking-[-0.02em] text-[#0F2A1D] md:text-xl">
                Tambahkan titik lokasi.
              </h3>
              <p className="mt-1 max-w-2xl text-sm font-medium leading-6 text-[#61715F]">
                Gunakan lokasi perangkat, tempel koordinat, atau tempel link Google Maps.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
              <div className="grid gap-4">
                <TextInput
                  icon={MapPin}
                  label="Link / Koordinat Google Maps"
                  value={data.mapLink}
                  onChange={handleMapLinkChange}
                  placeholder="Contoh: -7.2575, 112.7521 atau link Google Maps"
                  helper="Tempel link Google Maps. Sistem akan mencoba membaca latitude dan longitude otomatis."
                />

                <div className="rounded-[1.35rem] border border-[#6B9071]/18 bg-[#F8FAEE] p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B9071]">
                    Koordinat
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#375534]/16 bg-[#FFFFF8] px-4 py-3">
                      <p className="text-[11px] font-bold text-[#6B9071]">Latitude</p>
                      <p className="mt-1 truncate text-sm font-extrabold text-[#0F2A1D]">
                        {data.latitude || (mapResolving ? "Sedang dibaca" : "Belum otomatis")}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#375534]/16 bg-[#FFFFF8] px-4 py-3">
                      <p className="text-[11px] font-bold text-[#6B9071]">Longitude</p>
                      <p className="mt-1 truncate text-sm font-extrabold text-[#0F2A1D]">
                        {data.longitude || (mapResolving ? "Sedang dibaca" : "Belum otomatis")}
                      </p>
                    </div>
                  </div>
                </div>

                {mapResolving ? (
                  <p className="rounded-2xl border border-[#375534]/18 bg-[#E3EED4] p-3 text-xs font-semibold leading-5 text-[#375534]">
                    Sistem sedang membaca koordinat dari link Google Maps.
                  </p>
                ) : null}

                {mapError ? (
                  <p className="rounded-2xl border border-[#B85C4A]/24 bg-[#B85C4A]/10 p-3 text-xs font-semibold leading-5 text-[#82382B]">
                    {mapError}
                  </p>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={useDeviceLocation}
                    disabled={locationLoading || mapResolving}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0F2A1D] px-5 text-sm font-extrabold text-[#F8FAEE] shadow-[0_14px_32px_rgba(15,42,29,0.16)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#375534] disabled:opacity-60"
                  >
                    {locationLoading ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
                    {locationLoading ? "Mengambil..." : "Gunakan lokasi"}
                  </button>
                  <a
                    href={getMapsUrl(data)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#375534]/22 bg-[#FFFFF8] px-5 text-sm font-extrabold text-[#0F2A1D] shadow-[0_10px_28px_rgba(15,42,29,0.07)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4]"
                  >
                    <Search size={16} />
                    Buka Maps
                  </a>
                </div>
              </div>

              <div className="overflow-hidden rounded-[1.45rem] border border-[#375534]/18 bg-[#E3EED4] shadow-[0_18px_48px_rgba(15,42,29,0.10)]">
                <iframe
                  title="Preview lokasi laporan"
                  src={getMapPreviewUrl(data)}
                  className="h-[280px] w-full md:h-[330px]"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          <div>
            <FieldHeader
              label="Foto Bukti Opsional"
              helper="Foto tidak wajib, tapi sangat membantu admin memahami kondisi lapangan."
            />
            <label
              onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => { event.preventDefault(); setDragActive(false); }}
              onDrop={handleDrop}
              className={[
                "flex cursor-pointer items-center gap-4 rounded-[1.6rem] border-2 border-dashed p-5 transition duration-300",
                dragActive
                  ? "border-[#375534] bg-[#E3EED4]"
                  : "border-[#6B9071]/30 bg-[#FFFFF8] hover:border-[#375534]/34 hover:bg-[#F8FAEE]",
              ].join(" ")}
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
                <Upload size={22} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0F2A1D]">Unggah foto pendukung</p>
                <p className="mt-1 text-xs font-medium text-[#61715F]">Maksimal 3 foto, gunakan JPG atau PNG.</p>
              </div>
              <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => event.target.files && handleFiles(event.target.files)} />
            </label>

            {data.images.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {data.images.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="rounded-2xl border border-[#6B9071]/18 bg-[#FFFFF8] p-3">
                    <div className="mb-3 flex h-20 items-center justify-center rounded-xl bg-[#E3EED4] text-[#375534]">
                      <ImageIcon size={24} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#0F2A1D]">{file.name}</p>
                      <button
                        type="button"
                        onClick={() => update({ images: data.images.filter((_, i) => i !== index) })}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B85C4A]/10 text-[#82382B]"
                        aria-label="Hapus foto"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#6B9071]/16 pt-6 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() => setStep((prev) => Math.max(1, prev - 1))}
          disabled={step === 1 || loading}
          className="btn-outline disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={17} />
          Kembali
        </button>

        {step < STEPS.length ? (
          <ActionButton valid={stepValid} onClick={goNext}>
            Lanjut
            <ChevronRight size={17} />
          </ActionButton>
        ) : (
          <ActionButton valid={stepValid} onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
            {loading ? "Mengirim..." : "Kirim laporan"}
          </ActionButton>
        )}
      </div>
    </div>
  );
}
