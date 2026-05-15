import { supabase } from "@/lib/supabaseClient";

export type ReportStatus = "baru" | "proses" | "selesai" | "overdue";
export type ReportPriority = "urgent" | "normal" | "low";

export interface ReportItem {
  id: string;
  dbId: string;
  title: string;
  category: string;
  submitter: string;
  submittedAt: string;
  slaHours: number;
  elapsedHours: number;
  status: ReportStatus;
  priority: ReportPriority;
  location: string;
  description: string;
  assignedTo?: string;
  tags?: string[];
  phone?: string;
  anonymous?: boolean;
  isPublic: boolean;
  createdAt?: string;
  updatedAt?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export type ReportStatusHistoryItem = {
  id: string;
  reportId: string;
  status: Exclude<ReportStatus, "overdue">;
  note: string;
  changedBy: string;
  createdAt?: string;
  timeLabel: string;
};

type ReportStatusHistoryRow = {
  id: string;
  report_id: string;
  status: string | null;
  note: string | null;
  changed_by: string | null;
  created_at?: string | null;
};

export type AdminActivityLogItem = {
  id: string;
  actorName: string | null;
  actorRole: string | null;
  actionType: AdminActivityActionType;
  targetTable: string;
  targetId: string | null;
  reportId: string | null;
  ticketId: string | null;
  description: string;
  metadata: Record<string, unknown>;
  createdAt?: string;
  timeLabel: string;
};

type AdminActivityLogRow = {
  id: string;
  actor_name: string | null;
  actor_role: string | null;
  action_type: string | null;
  target_table: string | null;
  target_id: string | null;
  report_id: string | null;
  ticket_id: string | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  created_at?: string | null;
};

export type ReportAttachmentRole = "evidence" | "resolution";

export type ReportAttachment = {
  id: string;
  reportId: string;
  fileName: string;
  filePath: string;
  fileType: string;
  signedUrl: string;
  attachmentRole: ReportAttachmentRole;
  uploadedBy: string;
  createdAt?: string;
};

type ReportAttachmentRow = {
  id: string;
  report_id: string;
  file_name: string | null;
  file_url: string | null;
  file_type: string | null;
  attachment_role: string | null;
  uploaded_by: string | null;
  created_at?: string | null;
};

export type CreateCitizenReportInput = {
  name: string;
  phone: string;
  anonymous: boolean;
  category: string;
  title: string;
  description: string;
  locationNote: string;
  latitude?: string;
  longitude?: string;
  images?: File[];
};

type ReportRow = {
  id: string;
  ticket_id: string;
  title: string | null;
  category: string | null;
  description: string | null;
  submitter_name: string | null;
  phone: string | null;
  anonymous: boolean | null;
  location_note: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string | null;
  priority: string | null;
  sla_hours: number | null;
  assigned_to: string | null;
  is_public: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export class ReportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportValidationError";
  }
}

type ValidatedCitizenReportInput = {
  name: string | null;
  phone: string;
  anonymous: boolean;
  category: string;
  title: string;
  description: string;
  locationNote: string;
  latitude: number | null;
  longitude: number | null;
  images: File[];
};

export type NotificationEventType =
  | "report_created"
  | "status_updated"
  | "assigned"
  | "resolved";

export type NotificationDeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "skipped";

type UpdatedReportForNotification = {
  id: string;
  ticket_id: string;
  title: string | null;
  phone: string | null;
  submitter_name: string | null;
  anonymous: boolean | null;
  status: string | null;
  assigned_to: string | null;
  is_public: boolean | null;
};

const REPORT_SELECT = `
  id,
  ticket_id,
  title,
  category,
  description,
  submitter_name,
  phone,
  anonymous,
  location_note,
  latitude,
  longitude,
  status,
  priority,
  sla_hours,
  assigned_to,
  is_public,
  created_at,
  updated_at
`;

export const STATUS_META: Record<
  ReportStatus,
  { label: string; className: string; hint: string }
> = {
  baru: {
    label: "Baru",
    className: "badge-pending",
    hint: "Laporan sudah diterima sistem dan menunggu verifikasi awal.",
  },
  proses: {
    label: "Diproses",
    className: "badge-processing",
    hint: "Petugas desa sedang menangani laporan Anda.",
  },
  selesai: {
    label: "Selesai",
    className: "badge-resolved",
    hint: "Laporan sudah selesai ditindaklanjuti.",
  },
  overdue: {
    label: "Lewat Batas",
    className: "badge-urgent",
    hint: "Laporan melewati SLA dan perlu perhatian cepat.",
  },
};

function generateTicketId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from({ length: 6 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");

  return `KPD-${new Date().getFullYear()}-${rand}`;
}

function detectPriority(text: string): ReportPriority {
  const lower = text.toLowerCase();

  const urgentKeywords = [
    "bencana",
    "darurat",
    "mendesak",
    "longsor",
    "banjir",
    "kebakaran",
    "ambruk",
    "listrik mati",
    "jalan putus",
  ];

  if (urgentKeywords.some((word) => lower.includes(word))) {
    return "urgent";
  }

  return "normal";
}

function inferSlaHours(priority: ReportPriority): number {
  if (priority === "urgent") return 24;
  if (priority === "low") return 120;
  return 72;
}

function normalizeTicketId(ticketId: string): string {
  return ticketId.trim().toUpperCase();
}

function normalizeStatus(status?: string | null): Exclude<ReportStatus, "overdue"> {
  if (status === "proses" || status === "selesai" || status === "baru") {
    return status;
  }

  return "baru";
}

function normalizePriority(priority?: string | null): ReportPriority {
  if (priority === "urgent" || priority === "low" || priority === "normal") {
    return priority;
  }

  return "normal";
}

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return "Baru saja";

  const now = Date.now();
  const then = new Date(dateString).getTime();

  if (Number.isNaN(then)) return "Baru saja";

  const diffMs = Math.max(0, now - then);
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;

  const months = Math.floor(days / 30);
  return `${months} bulan lalu`;
}

function calculateElapsedHours(dateString?: string | null): number {
  if (!dateString) return 0;

  const created = new Date(dateString).getTime();
  if (Number.isNaN(created)) return 0;

  return Math.max(0, Number(((Date.now() - created) / 3600000).toFixed(1)));
}

function mapReportRowToItem(row: ReportRow): ReportItem {
  const createdAt = row.created_at ?? null;
  const slaHours = row.sla_hours ?? 72;
  const baseStatus = normalizeStatus(row.status);
  const elapsedHours = calculateElapsedHours(createdAt);

  const status: ReportStatus =
    baseStatus !== "selesai" && elapsedHours > slaHours
      ? "overdue"
      : baseStatus;

  const anonymous = Boolean(row.anonymous);

  return {
    id: row.ticket_id,
    dbId: row.id,
    title: row.title ?? "Laporan tanpa judul",
    category: row.category ?? "Lainnya",
    submitter: anonymous ? "Anonim" : row.submitter_name ?? "Warga",
    submittedAt: formatRelativeTime(createdAt),
    slaHours,
    elapsedHours,
    status,
    priority: normalizePriority(row.priority),
    location: row.location_note ?? "Lokasi belum diisi",
    description: row.description ?? "-",
    phone: anonymous ? "" : row.phone ?? "",
    anonymous,
    isPublic: Boolean(row.is_public),
    createdAt: createdAt ?? undefined,
    updatedAt: row.updated_at ?? undefined,
    latitude: row.latitude,
    longitude: row.longitude,
    assignedTo: row.assigned_to ?? undefined,
    tags: normalizePriority(row.priority) === "urgent" ? ["Mendesak"] : undefined,
  };
}

export function getTrackingSteps(
  report: ReportItem
): Array<{ label: string; done: boolean; active: boolean }> {
  const sequence = [
    { key: "baru", label: "Laporan Masuk" },
    { key: "verifikasi", label: "Diverifikasi Admin" },
    { key: "proses", label: "Sedang Ditindaklanjuti" },
    { key: "selesai", label: "Selesai" },
  ] as const;

  return sequence.map((step, index) => {
    let done = false;
    let active = false;

    if (report.status === "baru") {
      done = index === 0;
      active = index === 0;
    } else if (report.status === "proses") {
      done = index <= 2;
      active = index === 2;
    } else if (report.status === "selesai") {
      done = true;
      active = index === 3;
    } else if (report.status === "overdue") {
      done = index <= 1;
      active = index === 2;
    }

    return { label: step.label, done, active };
  });
}

export type SlaRiskLevel = "safe" | "warning" | "critical" | "overdue" | "done";

export type SlaSummary = {
  riskLevel: SlaRiskLevel;
  label: string;
  hoursLeft: number;
  progressPct: number;
  sortScore: number;
  barClassName: string;
  textClassName: string;
};

export function getSlaSummary(report: Pick<ReportItem, "status" | "elapsedHours" | "slaHours" | "priority">): SlaSummary {
  const safeSlaHours = Math.max(report.slaHours || 1, 1);
  const hoursLeft = safeSlaHours - report.elapsedHours;
  const progressPct = Math.min(Math.max((report.elapsedHours / safeSlaHours) * 100, 0), 100);

  if (report.status === "selesai") {
    return {
      riskLevel: "done",
      label: "Selesai",
      hoursLeft,
      progressPct: 100,
      sortScore: 0,
      barClassName: "sla-safe",
      textClassName: "text-sage-300",
    };
  }

  if (report.status === "overdue" || hoursLeft <= 0) {
    return {
      riskLevel: "overdue",
      label: `${Math.abs(Math.round(hoursLeft))}j melewati SLA`,
      hoursLeft,
      progressPct: 100,
      sortScore: 100,
      barClassName: "sla-overdue",
      textClassName: "text-red-400",
    };
  }

  if (hoursLeft <= 6 || progressPct >= 90) {
    return {
      riskLevel: "critical",
      label: `${Math.round(hoursLeft)}j tersisa`,
      hoursLeft,
      progressPct,
      sortScore: 80,
      barClassName: "sla-overdue",
      textClassName: "text-red-400",
    };
  }

  if (hoursLeft <= 24 || progressPct >= 70 || report.priority === "urgent") {
    return {
      riskLevel: "warning",
      label: `${Math.round(hoursLeft)}j tersisa`,
      hoursLeft,
      progressPct,
      sortScore: 60,
      barClassName: "sla-warning",
      textClassName: "text-yellow-400",
    };
  }

  return {
    riskLevel: "safe",
    label: `${Math.round(hoursLeft)}j tersisa`,
    hoursLeft,
    progressPct,
    sortScore: 20,
    barClassName: "sla-safe",
    textClassName: "text-sage-300",
  };
}

const REPORT_ATTACHMENT_BUCKET = "report-attachments";
const MAX_REPORT_IMAGES = 3;
const MAX_COMPRESSED_IMAGE_BYTES = 1 * 1024 * 1024;

function getFileExtension(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();

  if (fromName && ["jpg", "jpeg", "png", "webp"].includes(fromName)) {
    return fromName === "jpeg" ? "jpg" : fromName;
  }

  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";

  return "jpg";
}

async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }

  const imageUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Gagal membaca gambar."));
      img.src = imageUrl;
    });

    const maxDimension = 1280;
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.width, image.height)
    );

    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Browser tidak mendukung kompresi gambar.");
    }

    context.drawImage(image, 0, 0, width, height);

    const qualities = [0.82, 0.72, 0.62, 0.52];

    for (const quality of qualities) {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", quality);
      });

      if (blob && blob.size <= MAX_COMPRESSED_IMAGE_BYTES) {
        return blob;
      }

      if (blob && quality === qualities[qualities.length - 1]) {
        return blob;
      }
    }

    throw new Error("Gagal mengompres gambar.");
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function uploadReportAttachments(
  reportId: string,
  files: File[],
  options?: {
    role?: ReportAttachmentRole;
    uploadedBy?: string;
  }
) {
  const selectedFiles = files.slice(0, MAX_REPORT_IMAGES);
  const role = options?.role ?? "evidence";
  const uploadedBy = options?.uploadedBy?.trim() || "warga";

  if (selectedFiles.length === 0) return;

  const rows: Array<{
    report_id: string;
    file_name: string;
    file_url: string;
    file_type: string;
    attachment_role: ReportAttachmentRole;
    uploaded_by: string;
  }> = [];

  for (let index = 0; index < selectedFiles.length; index += 1) {
    const file = selectedFiles[index];
    const compressed = await compressImage(file);
    const filePath = `${reportId}/${role}/${Date.now()}-${index}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(REPORT_ATTACHMENT_BUCKET)
      .upload(filePath, compressed, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    rows.push({
      report_id: reportId,
      file_name: file.name || `foto-laporan-${index + 1}.jpg`,
      file_url: filePath,
      file_type: "image/jpeg",
      attachment_role: role,
      uploaded_by: uploadedBy,
    });
  }

  const { error: insertError } = await supabase
    .from("report_attachments")
    .insert(rows);

  if (insertError) {
    throw insertError;
  }
}

const ALLOWED_REPORT_CATEGORIES = new Set([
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
]);

const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024;

function cleanInputText(value: string, maxLength: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizeIndonesianPhone(rawPhone: string): string {
  const compact = rawPhone.replace(/[^\d+]/g, "");

  if (compact.startsWith("+62")) {
    return `0${compact.slice(3)}`;
  }

  if (compact.startsWith("62")) {
    return `0${compact.slice(2)}`;
  }

  return compact;
}

function isValidIndonesianPhone(phone: string): boolean {
  return /^08\d{8,12}$/.test(phone);
}

function parseOptionalCoordinate(value?: string): number | null {
  if (!value || value.trim() === "") return null;

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new ReportValidationError("Koordinat lokasi tidak valid.");
  }

  return parsed;
}

function validateCitizenReportInput(
  input: CreateCitizenReportInput
): ValidatedCitizenReportInput {
  const anonymous = Boolean(input.anonymous);
  const name = cleanInputText(input.name, 80);
  const phone = normalizeIndonesianPhone(input.phone);
  const category = cleanInputText(input.category, 80);
  const title = cleanInputText(input.title, 100);
  const description = cleanInputText(input.description, 1500);
  const locationNote = cleanInputText(input.locationNote, 250);

  if (!anonymous && name.length < 3) {
    throw new ReportValidationError("Nama pelapor minimal 3 karakter.");
  }

  if (!isValidIndonesianPhone(phone)) {
    throw new ReportValidationError(
      "Nomor WhatsApp harus memakai format Indonesia, contoh: 081234567890."
    );
  }

  if (!ALLOWED_REPORT_CATEGORIES.has(category)) {
    throw new ReportValidationError("Kategori laporan tidak valid.");
  }

  if (title.length < 8) {
    throw new ReportValidationError("Judul laporan minimal 8 karakter.");
  }

  if (description.length < 25) {
    throw new ReportValidationError(
      "Deskripsi laporan minimal 25 karakter agar petugas memahami masalahnya."
    );
  }

  if (locationNote.length < 5) {
    throw new ReportValidationError(
      "Keterangan lokasi kejadian minimal 5 karakter."
    );
  }

  const latitude = parseOptionalCoordinate(input.latitude);
  const longitude = parseOptionalCoordinate(input.longitude);

  if (
    latitude !== null &&
    (latitude < -90 || latitude > 90)
  ) {
    throw new ReportValidationError("Latitude lokasi tidak valid.");
  }

  if (
    longitude !== null &&
    (longitude < -180 || longitude > 180)
  ) {
    throw new ReportValidationError("Longitude lokasi tidak valid.");
  }

  const images = (input.images ?? []).slice(0, MAX_REPORT_IMAGES);

  for (const image of images) {
    if (!image.type.startsWith("image/")) {
      throw new ReportValidationError("File bukti harus berupa gambar.");
    }

    if (image.size > MAX_RAW_IMAGE_BYTES) {
      throw new ReportValidationError(
        "Ukuran foto terlalu besar. Maksimal file mentah 10MB sebelum kompresi."
      );
    }
  }

  return {
    name: anonymous ? null : name,
    phone,
    anonymous,
    category,
    title,
    description,
    locationNote,
    latitude,
    longitude,
    images,
  };
}

export async function createCitizenReport(input: CreateCitizenReportInput) {
  const cleaned = validateCitizenReportInput(input);

  const ticketId = generateTicketId();
  const priority = detectPriority(`${cleaned.title} ${cleaned.description}`);
  const slaHours = inferSlaHours(priority);

  const { data: report, error } = await supabase
    .from("reports")
    .insert({
      ticket_id: ticketId,
      title: cleaned.title,
      category: cleaned.category,
      description: cleaned.description,
      submitter_name: cleaned.name,
      phone: cleaned.phone,
      anonymous: cleaned.anonymous,
      location_note: cleaned.locationNote,
      latitude: cleaned.latitude,
      longitude: cleaned.longitude,
      status: "baru",
      priority,
      sla_hours: slaHours,
      is_public: false,
    })
    .select("id, ticket_id, status, priority, sla_hours")
    .single();

  if (error) {
    throw error;
  }

  if (cleaned.images.length > 0) {
    await uploadReportAttachments(report.id, cleaned.images, {
      role: "evidence",
      uploadedBy: "warga",
    });
  }

  return report;
}

export async function uploadResolutionAttachments(
  reportDbId: string,
  files: File[],
  uploadedBy = "admin"
) {
  if (!reportDbId) {
    throw new Error("Report ID tidak valid.");
  }

  if (files.length === 0) {
    return;
  }

  await uploadReportAttachments(reportDbId, files, {
    role: "resolution",
    uploadedBy,
  });

  await createAdminActivityLog({
    actionType: "resolution_photo_uploaded",
    targetTable: "report_attachments",
    reportId: reportDbId,
    description: `${files.length} foto penyelesaian diupload untuk laporan.`,
    metadata: {
      uploadedBy,
      fileCount: files.length,
    },
  });

}

export async function getReportByTicketId(
  ticketId: string
): Promise<ReportItem | null> {
  const cleaned = normalizeTicketId(ticketId);

  if (!cleaned) return null;

  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_SELECT)
    .eq("ticket_id", cleaned)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapReportRowToItem(data as ReportRow) : null;
}

export async function getReportsByTicketIds(
  ticketIds: string[]
): Promise<ReportItem[]> {
  const cleaned = Array.from(
    new Set(ticketIds.map(normalizeTicketId).filter(Boolean))
  );

  if (cleaned.length === 0) return [];

  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_SELECT)
    .in("ticket_id", cleaned);

  if (error) {
    throw error;
  }

  const order = new Map(cleaned.map((id, index) => [id, index]));

  return ((data ?? []) as ReportRow[])
    .map(mapReportRowToItem)
    .sort((a, b) => {
      return (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
    });
}

export async function getPublicResolvedReports(
  limit = 10
): Promise<ReportItem[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_SELECT)
    .eq("status", "selesai")
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }

  return ((data ?? []) as ReportRow[]).map(mapReportRowToItem);
}

export async function getAllReportsForAdmin(): Promise<ReportItem[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_SELECT)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ReportRow[]).map(mapReportRowToItem);
}

export type UpdateReportStatusInput = {
  dbId: string;
  status: Exclude<ReportStatus, "overdue">;
  assignedTo?: string;
  note?: string;
  isPublic?: boolean;
};

export type StaffMemberRole = "admin" | "petugas";

export type StaffMember = {
  id: string;
  userId: string;
  displayName: string;
  role: StaffMemberRole;
  isActive: boolean;
};

export type NotificationOutboxItem = {
  id: string;
  reportId: string;
  ticketId: string;
  phone: string | null;
  channel: "whatsapp" | "email" | "system";
  eventType: NotificationEventType;
  recipientName: string | null;
  message: string;
  deliveryStatus: NotificationDeliveryStatus;
  errorMessage: string | null;
  createdAt?: string;
  sentAt?: string | null;
};

type NotificationOutboxRow = {
  id: string;
  report_id: string;
  ticket_id: string;
  phone: string | null;
  channel: string | null;
  event_type: string | null;
  recipient_name: string | null;
  message: string | null;
  delivery_status: string | null;
  error_message: string | null;
  created_at?: string | null;
  sent_at?: string | null;
};

type StaffMemberRow = {
  id: string;
  user_id: string;
  display_name: string;
  role: string | null;
  is_active: boolean | null;
};

function getStatusLabel(status: Exclude<ReportStatus, "overdue">): string {
  if (status === "baru") return "Baru";
  if (status === "proses") return "Diproses";
  return "Selesai";
}

function getNotificationEventType(
  status: Exclude<ReportStatus, "overdue">,
  assignedTo?: string
): NotificationEventType {
  if (status === "selesai") return "resolved";
  if (assignedTo?.trim()) return "assigned";
  return "status_updated";
}

function buildStatusNotificationMessage(
  report: UpdatedReportForNotification,
  input: UpdateReportStatusInput
): string {
  const statusLabel = getStatusLabel(input.status);
  const recipientName = report.anonymous
    ? "Warga"
    : report.submitter_name?.trim() || "Warga";

  const assignedText = input.assignedTo?.trim()
    ? ` Petugas yang menangani: ${input.assignedTo.trim()}.`
    : "";

  const noteText = input.note?.trim()
    ? ` Catatan: ${input.note.trim()}`
    : "";

  return `Halo ${recipientName}, laporan Anda dengan ID ${report.ticket_id} sekarang berstatus ${statusLabel}.${assignedText}${noteText} Silakan cek detail melalui halaman Lacak Laporan Kalipadang SmartResponse.`;
}

async function createStatusNotificationOutbox(
  report: UpdatedReportForNotification,
  input: UpdateReportStatusInput
) {
  const phone = report.phone?.trim() || null;
  const eventType = getNotificationEventType(input.status, input.assignedTo);
  const recipientName = report.anonymous
    ? "Warga"
    : report.submitter_name?.trim() || "Warga";

  const { error } = await supabase.from("notification_outbox").insert({
    report_id: report.id,
    ticket_id: report.ticket_id,
    phone,
    channel: "whatsapp",
    event_type: eventType,
    recipient_name: recipientName,
    message: buildStatusNotificationMessage(report, input),
    delivery_status: phone ? "pending" : "skipped",
    error_message: phone ? null : "Nomor WhatsApp warga tidak tersedia.",
  });

  if (error) {
    throw error;
  }
}

export type AdminActivityActionType =
  | "report_status_updated"
  | "report_assigned"
  | "resolution_photo_uploaded"
  | "notification_status_updated";

type CreateAdminActivityLogInput = {
  actionType: AdminActivityActionType;
  targetTable: string;
  targetId?: string | null;
  reportId?: string | null;
  ticketId?: string | null;
  description: string;
  metadata?: Record<string, unknown>;
};

async function getCurrentStaffActor(): Promise<{
  userId: string | null;
  name: string;
  role: string;
}> {
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return {
      userId: null,
      name: "system",
      role: "system",
    };
  }

  const { data } = await supabase
    .from("staff_users")
    .select("display_name, role")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  return {
    userId: userData.user.id,
    name: data?.display_name ?? "admin",
    role: data?.role ?? "admin",
  };
}

async function createAdminActivityLog(
  input: CreateAdminActivityLogInput
): Promise<void> {
  const actor = await getCurrentStaffActor();

  const { error } = await supabase.from("admin_activity_logs").insert({
    actor_user_id: actor.userId,
    actor_name: actor.name,
    actor_role: actor.role,
    action_type: input.actionType,
    target_table: input.targetTable,
    target_id: input.targetId ?? null,
    report_id: input.reportId ?? null,
    ticket_id: input.ticketId ?? null,
    description: input.description,
    metadata: input.metadata ?? {},
  });

  if (error) {
    console.error("Gagal membuat admin activity log:", error);
  }
}

type StatusUpdateChangeSummary = {
  hasStatusChanged: boolean;
  hasAssignmentChanged: boolean;
  hasPublicChanged: boolean;
};

function normalizeNullableText(value?: string | null): string | null {
  const cleaned = value?.trim() ?? "";
  return cleaned.length > 0 ? cleaned : null;
}

function buildStatusHistoryNote(
  input: UpdateReportStatusInput,
  changes: StatusUpdateChangeSummary
): string {
  const customNote = input.note?.trim();

  if (customNote) {
    return customNote;
  }

  if (changes.hasStatusChanged) {
    return `Status laporan diubah menjadi ${input.status}`;
  }

  if (changes.hasAssignmentChanged) {
    return input.assignedTo?.trim()
      ? `Laporan ditugaskan ke ${input.assignedTo.trim()}`
      : "Penugasan petugas laporan dihapus";
  }

  if (changes.hasPublicChanged) {
    return "Visibilitas laporan publik diperbarui";
  }

  return "Tidak ada perubahan baru.";
}

async function isDuplicateLatestStatusHistory(input: {
  reportId: string;
  status: Exclude<ReportStatus, "overdue">;
  note: string;
  changedBy: string;
}): Promise<boolean> {
  const { data, error } = await supabase
    .from("report_status_history")
    .select("status, note, changed_by")
    .eq("report_id", input.reportId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return false;
  }

  return (
    normalizeStatus(data.status) === input.status &&
    normalizeNullableText(data.note) === normalizeNullableText(input.note) &&
    normalizeNullableText(data.changed_by) === normalizeNullableText(input.changedBy)
  );
}

export async function updateReportStatus(input: UpdateReportStatusInput) {
  const normalizedAssignedTo = normalizeNullableText(input.assignedTo);

  const { data: currentReport, error: currentError } = await supabase
    .from("reports")
    .select(`
      id,
      ticket_id,
      title,
      phone,
      submitter_name,
      anonymous,
      status,
      assigned_to,
      is_public
    `)
    .eq("id", input.dbId)
    .single();

  if (currentError) {
    throw currentError;
  }

  const previousStatus = normalizeStatus(currentReport.status);
  const previousAssignedTo = normalizeNullableText(currentReport.assigned_to);
  const previousIsPublic = Boolean(currentReport.is_public);
  const nextIsPublic =
    typeof input.isPublic === "boolean" ? input.isPublic : previousIsPublic;

  const changes: StatusUpdateChangeSummary = {
    hasStatusChanged: previousStatus !== input.status,
    hasAssignmentChanged: previousAssignedTo !== normalizedAssignedTo,
    hasPublicChanged: previousIsPublic !== nextIsPublic,
  };

  const hasDataChanges =
    changes.hasStatusChanged ||
    changes.hasAssignmentChanged ||
    changes.hasPublicChanged;

  const historyNote = buildStatusHistoryNote(input, changes);
  const changedBy = normalizedAssignedTo || "admin";
  const hasCustomNote = Boolean(input.note?.trim());

  if (!hasDataChanges && !hasCustomNote) {
    return currentReport;
  }

  let report = currentReport;

  if (hasDataChanges) {
    const payload: Record<string, string | boolean | null> = {};

    if (changes.hasStatusChanged) {
      payload.status = input.status;
    }

    if (changes.hasAssignmentChanged) {
      payload.assigned_to = normalizedAssignedTo;
    }

    if (changes.hasPublicChanged) {
      payload.is_public = nextIsPublic;
    }

    const { data: updatedReport, error: updateError } = await supabase
      .from("reports")
      .update(payload)
      .eq("id", input.dbId)
      .select(`
        id,
        ticket_id,
        title,
        phone,
        submitter_name,
        anonymous,
        status,
        assigned_to,
        is_public
      `)
      .single();

    if (updateError) {
      throw updateError;
    }

    report = updatedReport;
  }

  const isDuplicateHistory = await isDuplicateLatestStatusHistory({
    reportId: input.dbId,
    status: input.status,
    note: historyNote,
    changedBy,
  });

  if (!isDuplicateHistory && (changes.hasStatusChanged || changes.hasAssignmentChanged || hasCustomNote)) {
    const { error: historyError } = await supabase
      .from("report_status_history")
      .insert({
        report_id: input.dbId,
        status: input.status,
        note: historyNote,
        changed_by: changedBy,
      });

    if (historyError) {
      throw historyError;
    }
  }

  if (changes.hasStatusChanged || changes.hasAssignmentChanged) {
    try {
      await createStatusNotificationOutbox(
        report as UpdatedReportForNotification,
        input
      );
    } catch (notificationError) {
      console.error("Gagal membuat notification outbox:", notificationError);
    }
  }

  if (hasDataChanges || (hasCustomNote && !isDuplicateHistory)) {
    await createAdminActivityLog({
      actionType: changes.hasAssignmentChanged
        ? "report_assigned"
        : "report_status_updated",
      targetTable: "reports",
      targetId: input.dbId,
      reportId: input.dbId,
      ticketId: report.ticket_id,
      description: `Laporan ${report.ticket_id} diperbarui.`,
      metadata: {
        previousStatus,
        nextStatus: input.status,
        previousAssignedTo,
        nextAssignedTo: normalizedAssignedTo,
        previousIsPublic,
        nextIsPublic,
        statusChanged: changes.hasStatusChanged,
        assignmentChanged: changes.hasAssignmentChanged,
        publicChanged: changes.hasPublicChanged,
        note: input.note ?? null,
      },
    });
  }

  return report;
}

export async function getReportStatusHistory(
  reportDbId: string
): Promise<ReportStatusHistoryItem[]> {
  if (!reportDbId) return [];

  const { data, error } = await supabase
    .from("report_status_history")
    .select("id, report_id, status, note, changed_by, created_at")
    .eq("report_id", reportDbId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as ReportStatusHistoryRow[]).map((row) => ({
    id: row.id,
    reportId: row.report_id,
    status: normalizeStatus(row.status),
    note: row.note ?? "Tidak ada catatan tambahan.",
    changedBy: row.changed_by ?? "system",
    createdAt: row.created_at ?? undefined,
    timeLabel: formatRelativeTime(row.created_at),
  }));
}

export async function getReportAttachments(
  reportDbId: string,
  role?: ReportAttachmentRole
): Promise<ReportAttachment[]> {
  if (!reportDbId) return [];

  let query = supabase
    .from("report_attachments")
    .select(
      "id, report_id, file_name, file_url, file_type, attachment_role, uploaded_by, created_at"
    )
    .eq("report_id", reportDbId)
    .order("created_at", { ascending: true });

  if (role) {
    query = query.eq("attachment_role", role);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as ReportAttachmentRow[]).filter(
    (row) => Boolean(row.file_url)
  );

  if (rows.length === 0) return [];

  const filePaths = rows.map((row) => row.file_url as string);

  const { data: signedUrls, error: signedUrlError } = await supabase.storage
    .from(REPORT_ATTACHMENT_BUCKET)
    .createSignedUrls(filePaths, 60 * 10);

  if (signedUrlError) {
    throw signedUrlError;
  }

  return rows.map((row, index) => ({
    id: row.id,
    reportId: row.report_id,
    fileName: row.file_name ?? `foto-laporan-${index + 1}.jpg`,
    filePath: row.file_url ?? "",
    fileType: row.file_type ?? "image/jpeg",
    signedUrl: signedUrls?.[index]?.signedUrl ?? "",
    attachmentRole:
      row.attachment_role === "resolution" ? "resolution" : "evidence",
    uploadedBy: row.uploaded_by ?? "warga",
    createdAt: row.created_at ?? undefined,
  }));
}

function normalizeStaffRole(role?: string | null): StaffMemberRole {
  return role === "admin" ? "admin" : "petugas";
}

export async function getActiveStaffMembers(options?: {
  includeAdmins?: boolean;
}): Promise<StaffMember[]> {
  let query = supabase
    .from("staff_users")
    .select("id, user_id, display_name, role, is_active")
    .eq("is_active", true)
    .order("display_name", { ascending: true });

  if (!options?.includeAdmins) {
    query = query.eq("role", "petugas");
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return ((data ?? []) as StaffMemberRow[]).map((row) => ({
    id: row.id,
    userId: row.user_id,
    displayName: row.display_name,
    role: normalizeStaffRole(row.role),
    isActive: Boolean(row.is_active),
  }));
}

function normalizeNotificationChannel(
  channel?: string | null
): "whatsapp" | "email" | "system" {
  if (channel === "email" || channel === "system") return channel;
  return "whatsapp";
}

function normalizeNotificationEventType(
  eventType?: string | null
): NotificationEventType {
  if (
    eventType === "report_created" ||
    eventType === "status_updated" ||
    eventType === "assigned" ||
    eventType === "resolved"
  ) {
    return eventType;
  }

  return "status_updated";
}

function normalizeDeliveryStatus(
  status?: string | null
): NotificationDeliveryStatus {
  if (
    status === "pending" ||
    status === "sent" ||
    status === "failed" ||
    status === "skipped"
  ) {
    return status;
  }

  return "pending";
}

export async function getNotificationOutbox(
  limit = 20
): Promise<NotificationOutboxItem[]> {
  const { data, error } = await supabase
    .from("notification_outbox")
    .select(`
      id,
      report_id,
      ticket_id,
      phone,
      channel,
      event_type,
      recipient_name,
      message,
      delivery_status,
      error_message,
      created_at,
      sent_at
    `)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }

  return ((data ?? []) as NotificationOutboxRow[]).map((row) => ({
    id: row.id,
    reportId: row.report_id,
    ticketId: row.ticket_id,
    phone: row.phone,
    channel: normalizeNotificationChannel(row.channel),
    eventType: normalizeNotificationEventType(row.event_type),
    recipientName: row.recipient_name,
    message: row.message ?? "-",
    deliveryStatus: normalizeDeliveryStatus(row.delivery_status),
    errorMessage: row.error_message,
    createdAt: row.created_at ?? undefined,
    sentAt: row.sent_at ?? null,
  }));
}

export type UpdateNotificationStatusInput = {
  id: string;
  deliveryStatus: NotificationDeliveryStatus;
  errorMessage?: string | null;
};

export async function updateNotificationDeliveryStatus(
  input: UpdateNotificationStatusInput
): Promise<void> {
  const payload: {
    delivery_status: NotificationDeliveryStatus;
    error_message: string | null;
    sent_at?: string | null;
  } = {
    delivery_status: input.deliveryStatus,
    error_message: input.errorMessage ?? null,
  };

  if (input.deliveryStatus === "sent") {
    payload.sent_at = new Date().toISOString();
  }

  if (
    input.deliveryStatus === "failed" ||
    input.deliveryStatus === "pending" ||
    input.deliveryStatus === "skipped"
  ) {
    payload.sent_at = null;
  }

  const { error } = await supabase
    .from("notification_outbox")
    .update(payload)
    .eq("id", input.id);

  if (error) {
    throw error;
  }

  await createAdminActivityLog({
    actionType: "notification_status_updated",
    targetTable: "notification_outbox",
    targetId: input.id,
    description: `Status notifikasi diubah menjadi ${input.deliveryStatus}.`,
    metadata: {
      deliveryStatus: input.deliveryStatus,
      errorMessage: input.errorMessage ?? null,
    },
  });

}

function normalizeAdminActivityActionType(
  actionType?: string | null
): AdminActivityActionType {
  if (
    actionType === "report_status_updated" ||
    actionType === "report_assigned" ||
    actionType === "resolution_photo_uploaded" ||
    actionType === "notification_status_updated"
  ) {
    return actionType;
  }

  return "report_status_updated";
}

export async function getAdminActivityLogs(
  limit = 20
): Promise<AdminActivityLogItem[]> {
  const { data, error } = await supabase
    .from("admin_activity_logs")
    .select(`
      id,
      actor_name,
      actor_role,
      action_type,
      target_table,
      target_id,
      report_id,
      ticket_id,
      description,
      metadata,
      created_at
    `)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }

  return ((data ?? []) as AdminActivityLogRow[]).map((row) => ({
    id: row.id,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    actionType: normalizeAdminActivityActionType(row.action_type),
    targetTable: row.target_table ?? "-",
    targetId: row.target_id,
    reportId: row.report_id,
    ticketId: row.ticket_id,
    description: row.description ?? "-",
    metadata: row.metadata ?? {},
    createdAt: row.created_at ?? undefined,
    timeLabel: formatRelativeTime(row.created_at),
  }));
}