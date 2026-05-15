export type ReportStatus = "baru" | "proses" | "selesai" | "overdue";
export type ReportPriority = "urgent" | "normal" | "low";

export interface ReportItem {
  id: string;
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
  createdAt?: string;
}

const STORAGE_KEY = "kalipadang_reports_v1";

export const STATUS_META: Record<ReportStatus, { label: string; className: string; hint: string }> = {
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

export const INITIAL_REPORTS: ReportItem[] = [
  {
    id: "KPD-2026-A1B2",
    title: "Bencana Longsor di Jalan Utama Dusun Selatan",
    category: "Infrastruktur",
    submitter: "Budi Santoso",
    submittedAt: "10 menit lalu",
    slaHours: 24,
    elapsedHours: 0.5,
    status: "baru",
    priority: "urgent",
    location: "Jalan Dusun Selatan KM 2",
    description: "Terjadi longsor bencana yang menutup akses jalan utama. Warga tidak bisa lewat.",
    tags: ["Bencana", "Mendesak"],
    createdAt: "2026-04-10T08:10:00+07:00",
  },
  {
    id: "KPD-2026-C3D4",
    title: "Lampu Jalan RT 05 Mati Sudah 3 Hari",
    category: "Listrik",
    submitter: "Siti Rahayu",
    submittedAt: "2 jam lalu",
    slaHours: 48,
    elapsedHours: 49,
    status: "overdue",
    priority: "normal",
    location: "RT 05 Gang Mawar",
    description: "Lampu jalan sudah mati 3 hari. Warga takut keluar malam.",
    assignedTo: "Pak Hendra",
    createdAt: "2026-04-10T06:20:00+07:00",
  },
  {
    id: "KPD-2026-E5F6",
    title: "Saluran Air Tersumbat Sampah Plastik",
    category: "Kebersihan",
    submitter: "Anonim",
    submittedAt: "5 jam lalu",
    slaHours: 72,
    elapsedHours: 5,
    status: "proses",
    priority: "normal",
    location: "Saluran RT 02 Dekat Balai",
    description: "Saluran air utama tersumbat sampah plastik, menyebabkan genangan.",
    assignedTo: "Bu Wati",
    anonymous: true,
    createdAt: "2026-04-10T03:30:00+07:00",
  },
  {
    id: "KPD-2026-G7H8",
    title: "Perbaikan Jembatan Darurat Mendesak",
    category: "Infrastruktur",
    submitter: "Agus Prasetyo",
    submittedAt: "1 hari lalu",
    slaHours: 48,
    elapsedHours: 24,
    status: "proses",
    priority: "normal",
    location: "Jembatan Kali Biru",
    description: "Jembatan darurat mulai keropos. Mendesak diperbaiki sebelum musim hujan.",
    assignedTo: "Pak Joko",
    createdAt: "2026-04-09T09:00:00+07:00",
  },
  {
    id: "KPD-2026-I9J0",
    title: "Posyandu Tidak Ada Tenaga Medis",
    category: "Kesehatan",
    submitter: "Dewi Lestari",
    submittedAt: "2 hari lalu",
    slaHours: 72,
    elapsedHours: 72,
    status: "overdue",
    priority: "urgent",
    location: "Balai RW 03",
    description: "Kegiatan posyandu bulan ini tidak ada tenaga medis sama sekali.",
    tags: ["Mendesak"],
    createdAt: "2026-04-08T08:45:00+07:00",
  },
  {
    id: "KPD-2026-K1L2",
    title: "Irigasi Sawah Tersumbat Lumpur",
    category: "Pertanian",
    submitter: "Pak Hadi",
    submittedAt: "3 hari lalu",
    slaHours: 96,
    elapsedHours: 20,
    status: "baru",
    priority: "low",
    location: "Petak Sawah Blok C",
    description: "Saluran irigasi tersumbat lumpur. Tanaman padi terancam kering.",
    createdAt: "2026-04-07T10:00:00+07:00",
  },
  {
    id: "KPD-2026-M3N4",
    title: "Penerangan Lapangan Olahraga Rusak",
    category: "Listrik",
    submitter: "Karang Taruna",
    submittedAt: "4 hari lalu",
    slaHours: 72,
    elapsedHours: 96,
    status: "selesai",
    priority: "low",
    location: "Lapangan Utama Desa",
    description: "Penerangan lapangan sudah diperbaiki oleh tim teknis.",
    assignedTo: "Pak Slamet",
    createdAt: "2026-04-06T11:00:00+07:00",
  },
];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function generateTicketId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `KPD-2026-${rand}`;
}

function detectPriority(text: string): ReportPriority {
  const lower = text.toLowerCase();
  if (["bencana", "darurat", "mendesak", "longsor", "kebakaran", "ambruk"].some((word) => lower.includes(word))) {
    return "urgent";
  }
  if (["ringan", "minor", "nanti"].some((word) => lower.includes(word))) {
    return "low";
  }
  return "normal";
}

function inferSlaHours(priority: ReportPriority): number {
  if (priority === "urgent") return 24;
  if (priority === "low") return 96;
  return 72;
}

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return "Baru saja";
  const now = Date.now();
  const then = new Date(dateString).getTime();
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

function hydrateReport(report: ReportItem): ReportItem {
  if (!report.createdAt) return report;
  const now = Date.now();
  const created = new Date(report.createdAt).getTime();
  const elapsedHours = Math.max(0, Number(((now - created) / 3600000).toFixed(1)));

  return {
    ...report,
    submittedAt: formatRelativeTime(report.createdAt),
    elapsedHours: report.status === "selesai" ? report.elapsedHours : elapsedHours,
    status:
      report.status === "selesai"
        ? "selesai"
        : elapsedHours > report.slaHours
          ? "overdue"
          : report.status,
  };
}

function readStoredCitizenReports(): ReportItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ReportItem[];
    return Array.isArray(parsed) ? parsed.map(hydrateReport) : [];
  } catch {
    return [];
  }
}

function writeStoredCitizenReports(reports: ReportItem[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  window.dispatchEvent(new CustomEvent("kalipadang:reports-updated"));
}

export function getAllReports(): ReportItem[] {
  const merged = [...INITIAL_REPORTS.map(hydrateReport), ...readStoredCitizenReports()];
  const deduped = new Map<string, ReportItem>();
  for (const report of merged) {
    deduped.set(report.id, report);
  }
  return Array.from(deduped.values()).sort((a, b) => {
    const aTime = new Date(a.createdAt ?? 0).getTime();
    const bTime = new Date(b.createdAt ?? 0).getTime();
    return bTime - aTime;
  });
}

export function getReportById(id: string): ReportItem | undefined {
  const needle = id.trim().toUpperCase();
  return getAllReports().find((report) => report.id.toUpperCase() === needle);
}

export function searchReports(query: string): ReportItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  return getAllReports().filter((report) => {
    const haystack = [
      report.id,
      report.title,
      report.category,
      report.location,
      report.submitter,
      report.description,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function getRecentCitizenReports(limit = 5): ReportItem[] {
  return readStoredCitizenReports()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, limit);
}

export function saveCitizenReport(input: {
  name: string;
  phone: string;
  anonymous: boolean;
  category: string;
  title: string;
  description: string;
  locationNote: string;
}): ReportItem {
  const priority = detectPriority(`${input.title} ${input.description}`);
  const report: ReportItem = {
    id: generateTicketId(),
    title: input.title.trim(),
    category: input.category.trim(),
    submitter: input.anonymous ? "Anonim" : input.name.trim(),
    phone: input.phone.trim(),
    anonymous: input.anonymous,
    submittedAt: "Baru saja",
    slaHours: inferSlaHours(priority),
    elapsedHours: 0,
    status: "baru",
    priority,
    location: input.locationNote.trim() || "Lokasi belum diisi",
    description: input.description.trim(),
    tags: priority === "urgent" ? ["Mendesak"] : undefined,
    createdAt: new Date().toISOString(),
  };

  const current = readStoredCitizenReports();
  writeStoredCitizenReports([report, ...current]);
  return report;
}

export function getTrackingSteps(report: ReportItem): Array<{ label: string; done: boolean; active: boolean }> {
  const sequence: Array<{ key: ReportStatus | "verifikasi"; label: string }> = [
    { key: "baru", label: "Laporan Masuk" },
    { key: "verifikasi", label: "Diverifikasi Admin" },
    { key: "proses", label: "Sedang Ditindaklanjuti" },
    { key: "selesai", label: "Selesai" },
  ];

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
