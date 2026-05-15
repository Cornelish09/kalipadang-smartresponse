"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Poppins } from "next/font/google";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Filter,
  Flame,
  ImageIcon,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  X,
  Zap,
} from "lucide-react";

import {
  getActiveStaffMembers,
  getAdminActivityLogs,
  getAllReportsForAdmin,
  getNotificationOutbox,
  getReportAttachments,
  getSlaSummary,
  updateNotificationDeliveryStatus,
  updateReportStatus,
  uploadResolutionAttachments,
  type AdminActivityLogItem,
  type NotificationDeliveryStatus,
  type NotificationOutboxItem,
  type ReportAttachment,
  type ReportItem,
  type ReportStatus,
  type StaffMember,
} from "@/lib/reportService";

import { supabase } from "@/lib/supabaseClient";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

type Report = ReportItem;
type EditableReportStatus = Exclude<ReportStatus, "overdue">;

const STATUS_META = {
  baru: {
    label: "Baru",
    color: "bg-[#F1D38A]/25 text-[#8A6418] border border-[#D9AA3F]/30",
    dot: "bg-[#D9AA3F]",
  },
  proses: {
    label: "Diproses",
    color: "bg-[#6B9071]/18 text-[#375534] border border-[#6B9071]/30",
    dot: "bg-[#6B9071]",
  },
  selesai: {
    label: "Selesai",
    color: "bg-[#AEC3B0]/35 text-[#27533A] border border-[#6B9071]/35",
    dot: "bg-[#4F8A57]",
  },
  overdue: {
    label: "Lewat Batas",
    color: "bg-[#B45A48]/12 text-[#9B3F32] border border-[#B45A48]/25",
    dot: "bg-[#B45A48]",
  },
};

const PRIORITY_META = {
  urgent: {
    label: "Darurat",
    bg: "bg-[#B45A48]/12",
    text: "text-[#9B3F32]",
    border: "border-[#B45A48]/25",
  },
  normal: {
    label: "Normal",
    bg: "bg-[#6B9071]/14",
    text: "text-[#375534]",
    border: "border-[#6B9071]/25",
  },
  low: {
    label: "Rendah",
    bg: "bg-[#AEC3B0]/20",
    text: "text-[#4F5F50]",
    border: "border-[#AEC3B0]/30",
  },
};

const TAB_TITLE: Record<string, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Pusat Komando",
    subtitle: "Ringkasan utama sistem pelaporan warga",
  },
  laporan: {
    title: "Semua Laporan",
    subtitle: "Daftar seluruh laporan yang masuk dari warga",
  },
  selesai: {
    title: "Laporan Selesai",
    subtitle: "Laporan yang sudah berhasil ditindaklanjuti",
  },
  notifikasi: {
    title: "Log Notifikasi",
    subtitle: "Antrian pesan WhatsApp dan status pengirimannya",
  },
  aktivitas: {
    title: "Aktivitas Admin",
    subtitle: "Jejak aksi terbaru dari admin dan petugas desa",
  },
  transparansi: {
    title: "Transparansi Publik",
    subtitle: "Ringkasan laporan selesai yang ditampilkan ke warga",
  },
  pengaturan: {
    title: "Pengaturan Sistem",
    subtitle: "Konfigurasi sistem dashboard Kalipadang",
  },
};

/* ─── SLA Bar ─────────────────────────────────────────── */
function SLABar({ report }: { report: Report }) {
  const sla = getSlaSummary(report);

  return (
    <div className="space-y-1 min-w-[110px]">
      <div className="sla-bar">
        <div
          className={`sla-bar-fill ${sla.barClassName}`}
          style={{ width: `${sla.progressPct}%` }}
        />
      </div>

      <p className={`text-[10px] font-medium ${sla.textClassName}`}>
        {sla.label}
      </p>
    </div>
  );
}

function getGoogleMapsUrl(report: Report): string | null {
  if (typeof report.latitude !== "number" || typeof report.longitude !== "number") {
    return null;
  }

  return `https://www.google.com/maps?q=${report.latitude},${report.longitude}`;
}

/* ─── Action Drawer ───────────────────────────────────── */
function ActionDrawer({
  report,
  onClose,
  onSaved,
  staffMembers,
}: {
  report: Report | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  staffMembers: StaffMember[];
}) {
  const initialStatus: EditableReportStatus =
    report?.status === "selesai"
      ? "selesai"
      : report?.status === "proses" || report?.status === "overdue"
        ? "proses"
        : "baru";

  const [status, setStatus] = useState<EditableReportStatus>(initialStatus);
  const [assignedTo, setAssignedTo] = useState(report?.assignedTo ?? "");
  const [isPublic, setIsPublic] = useState(Boolean(report?.isPublic));
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [attachments, setAttachments] = useState<ReportAttachment[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [attachmentsError, setAttachmentsError] = useState("");
  const [resolutionUploading, setResolutionUploading] = useState(false);
  const [resolutionUploadError, setResolutionUploadError] = useState("");

  useEffect(() => {
    if (!report) return;

    let active = true;

    setStatus(
      report.status === "selesai"
        ? "selesai"
        : report.status === "proses" || report.status === "overdue"
          ? "proses"
          : "baru"
    );
    setAssignedTo(report.assignedTo ?? "");
    setIsPublic(Boolean(report.isPublic));
    setMessage("");
    setError("");
    setAttachments([]);
    setAttachmentsError("");
    setResolutionUploadError("");
    setAttachmentsLoading(true);

    const loadAttachments = async () => {
      try {
        const files = await getReportAttachments(report.dbId);

        if (!active) return;

        setAttachments(files);
      } catch (err) {
        console.error(err);

        if (!active) return;

        setAttachments([]);
        setAttachmentsError("Gagal memuat foto bukti laporan.");
      } finally {
        if (active) {
          setAttachmentsLoading(false);
        }
      }
    };

    void loadAttachments();

    return () => {
      active = false;
    };
  }, [report]);

  if (!report) return null;

  const mapsUrl = getGoogleMapsUrl(report);

  const evidenceAttachments = attachments.filter(
    (file) => file.attachmentRole === "evidence"
  );

  const resolutionAttachments = attachments.filter(
    (file) => file.attachmentRole === "resolution"
  );

  const assignedToIsLegacy =
    assignedTo.trim() !== "" &&
    !staffMembers.some((staff) => staff.displayName === assignedTo);

  const handleUploadResolution = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []).slice(0, 3);

    if (files.length === 0) return;

    setResolutionUploading(true);
    setResolutionUploadError("");

    try {
      await uploadResolutionAttachments(
        report.dbId,
        files,
        assignedTo || "admin"
      );

      const refreshed = await getReportAttachments(report.dbId);
      setAttachments(refreshed);

      event.target.value = "";
    } catch (err) {
      console.error(err);
      setResolutionUploadError(
        "Gagal mengupload foto penyelesaian. Cek koneksi atau policy Supabase."
      );
    } finally {
      setResolutionUploading(false);
    }
  };

  const handleSave = async () => {
    setSaved(true);
    setError("");

    try {
      await updateReportStatus({
        dbId: report.dbId,
        status,
        assignedTo,
        note: message,
        isPublic,
      });

      await onSaved();
      setSaved(false);
      onClose();
    } catch (err) {
      console.error(err);
      setError("Gagal menyimpan perubahan. Cek koneksi atau policy Supabase.");
      setSaved(false);
    }
  };

  const renderAttachmentCard = (file: ReportAttachment) => (
    <a
      key={file.id}
      href={file.signedUrl}
      target="_blank"
      rel="noreferrer"
      className="group overflow-hidden rounded-2xl border border-[#375534]/16 bg-[#FFFFF8] shadow-[0_10px_28px_rgba(15,42,29,0.08)] transition duration-300 hover:-translate-y-0.5 hover:border-[#375534]/38 hover:shadow-[0_16px_42px_rgba(15,42,29,0.12)]"
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#E3EED4]">
        <img
          src={file.signedUrl}
          alt={file.fileName}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-[#0F2A1D]">
            {file.fileName}
          </p>
          <p className="truncate text-[11px] font-semibold text-[#61715F]">
            oleh {file.uploadedBy}
          </p>
        </div>
        <ArrowUpRight size={14} className="shrink-0 text-[#375534]" />
      </div>
    </a>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Tutup panel aksi laporan"
        className="fixed inset-0 z-40 cursor-default bg-[#0F2A1D]/62 backdrop-blur-md"
        onClick={onClose}
      />

      <aside className="fixed bottom-0 right-0 top-0 z-50 flex h-[100dvh] w-full max-w-[560px] flex-col overflow-hidden border-l border-[#AEC3B0]/55 bg-[#F8FAEE] text-[#0F2A1D] shadow-[0_30px_110px_rgba(15,42,29,0.36)]">
        <header className="shrink-0 border-b border-[#AEC3B0]/36 bg-[#FFFFF8] px-5 py-5 md:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#375534]/20 bg-[#E3EED4] px-3 py-1.5 font-mono text-[11px] font-extrabold text-[#375534]">
                  {report.id}
                </span>
                {report.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-[#B85C4A]/24 bg-[#B85C4A]/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#82382B]"
                  >
                    <Flame size={10} /> {tag}
                  </span>
                ))}
              </div>

              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
                Kelola Laporan
              </p>
              <h3 className="mt-2 line-clamp-2 font-sans text-xl font-extrabold leading-snug tracking-[-0.025em] text-[#0F2A1D]">
                {report.title}
              </h3>
              <p className="mt-2 text-sm font-semibold leading-6 text-[#61715F]">
                {report.submitter} · {report.submittedAt}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#375534]/18 bg-[#F8FAEE] text-[#375534] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4] hover:text-[#0F2A1D]"
              aria-label="Tutup panel"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-6">
          <div className="space-y-5">
            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                Deskripsi
              </p>
              <p className="rounded-[1.25rem] border border-[#6B9071]/16 bg-[#F8FAEE] p-4 text-sm font-semibold leading-7 text-[#28412F]">
                {report.description}
              </p>
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                Lokasi Kejadian
              </p>

              <div className="rounded-[1.25rem] border border-[#6B9071]/16 bg-[#F8FAEE] p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
                    <MapPin size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-7 text-[#28412F]">
                      {report.location || "Lokasi belum diisi"}
                    </p>
                    <p className="mt-1 text-xs font-semibold leading-5 text-[#61715F]">
                      {mapsUrl
                        ? `${report.latitude?.toFixed(6)}, ${report.longitude?.toFixed(6)}`
                        : "Koordinat belum tersedia."}
                    </p>
                  </div>
                </div>

                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#375534]/22 bg-[#FFFFF8] px-4 text-sm font-extrabold text-[#0F2A1D] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4]"
                  >
                    <MapPin size={16} />
                    Buka di Google Maps
                  </a>
                )}
              </div>
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                  Foto Bukti Warga
                </p>
                <span className="rounded-full bg-[#E3EED4] px-3 py-1 text-xs font-extrabold text-[#375534]">
                  {evidenceAttachments.length} file
                </span>
              </div>

              {attachmentsLoading ? (
                <div className="flex items-center gap-2 rounded-2xl border border-[#6B9071]/16 bg-[#F8FAEE] p-4 text-sm font-bold text-[#61715F]">
                  <RefreshCw size={15} className="animate-spin text-[#375534]" />
                  Memuat foto bukti...
                </div>
              ) : attachmentsError ? (
                <div className="rounded-2xl border border-[#B85C4A]/24 bg-[#B85C4A]/10 p-4 text-sm font-semibold text-[#82382B]">
                  {attachmentsError}
                </div>
              ) : evidenceAttachments.length === 0 ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#6B9071]/16 bg-[#F8FAEE] p-4 text-sm font-semibold text-[#61715F]">
                  <ImageIcon size={17} className="text-[#6B9071]" />
                  Belum ada foto bukti dari warga.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {evidenceAttachments.map(renderAttachmentCard)}
                </div>
              )}
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                  Foto Penyelesaian
                </p>
                <span className="rounded-full bg-[#E3EED4] px-3 py-1 text-xs font-extrabold text-[#375534]">
                  {resolutionAttachments.length} file
                </span>
              </div>

              <label
                htmlFor={`resolution-upload-${report.dbId}`}
                className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#375534]/22 bg-[#0F2A1D] px-5 text-sm font-extrabold text-[#F8FAEE] shadow-[0_16px_36px_rgba(15,42,29,0.18)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#375534]"
              >
                <ImageIcon size={16} />
                {resolutionUploading ? "Mengupload foto..." : "Upload Foto Penyelesaian"}
              </label>

              <input
                id={`resolution-upload-${report.dbId}`}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                multiple
                disabled={resolutionUploading}
                onChange={handleUploadResolution}
                className="hidden"
              />

              <p className="mt-3 text-xs font-semibold leading-5 text-[#61715F]">
                Upload maksimal 3 foto sebagai bukti bahwa laporan sudah ditangani.
              </p>

              {resolutionUploadError && (
                <div className="mt-3 rounded-2xl border border-[#B85C4A]/24 bg-[#B85C4A]/10 p-3 text-sm font-semibold text-[#82382B]">
                  {resolutionUploadError}
                </div>
              )}

              {resolutionAttachments.length === 0 ? (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#6B9071]/16 bg-[#F8FAEE] p-4 text-sm font-semibold text-[#61715F]">
                  <ImageIcon size={17} className="text-[#6B9071]" />
                  Belum ada foto penyelesaian.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {resolutionAttachments.map(renderAttachmentCard)}
                </div>
              )}
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                Update Status
              </p>

              <div className="grid grid-cols-3 gap-2">
                {(["baru", "proses", "selesai"] as const).map((s) => {
                  const meta = STATUS_META[s];

                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={[
                        "rounded-2xl border p-3 text-sm font-extrabold transition duration-300",
                        status === s
                          ? "border-[#0F2A1D] bg-[#0F2A1D] text-[#F8FAEE] shadow-[0_14px_34px_rgba(15,42,29,0.18)]"
                          : "border-[#6B9071]/18 bg-[#F8FAEE] text-[#375534] hover:border-[#375534]/36 hover:bg-[#E3EED4]",
                      ].join(" ")}
                    >
                      <div className={`mx-auto mb-2 h-2 w-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <label className="block">
                <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                  Tugaskan ke
                </p>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full rounded-2xl border border-[#375534]/22 bg-[#F8FAEE] px-4 py-3 text-sm font-semibold text-[#0F2A1D] outline-none transition focus:border-[#375534]/50 focus:ring-4 focus:ring-[#6B9071]/16"
                >
                  <option value="">— Pilih petugas —</option>

                  {assignedToIsLegacy && (
                    <option value={assignedTo}>
                      {assignedTo} — data lama
                    </option>
                  )}

                  {staffMembers.length === 0 ? (
                    <option value="" disabled>
                      Belum ada petugas aktif
                    </option>
                  ) : (
                    staffMembers.map((staff) => (
                      <option key={staff.userId} value={staff.displayName}>
                        {staff.displayName} — {staff.role === "admin" ? "Admin" : "Petugas"}
                      </option>
                    ))
                  )}
                </select>
              </label>
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold text-[#0F2A1D]">
                    Tampilkan di Feed Transparansi
                  </p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-[#61715F]">
                    Aktifkan hanya jika laporan sudah boleh dilihat publik.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#375534]"
                />
              </label>
            </section>

            <section className="rounded-[1.6rem] border border-[#375534]/16 bg-[#FFFFF8] p-4 shadow-[0_14px_40px_rgba(15,42,29,0.08)]">
              <label className="block">
                <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                  Catatan Tindak Lanjut
                </p>
                <textarea
                  placeholder="Contoh: Laporan sudah diteruskan ke petugas lapangan."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  className="w-full resize-none rounded-2xl border border-[#375534]/22 bg-[#F8FAEE] px-4 py-3 text-sm font-semibold leading-7 text-[#0F2A1D] outline-none transition placeholder:text-[#6B9071]/52 focus:border-[#375534]/50 focus:ring-4 focus:ring-[#6B9071]/16"
                />
              </label>
            </section>

            {error && (
              <div className="rounded-2xl border border-[#B85C4A]/24 bg-[#B85C4A]/10 px-4 py-3 text-sm font-semibold text-[#82382B]">
                {error}
              </div>
            )}
          </div>
        </div>

        <footer className="shrink-0 border-t border-[#AEC3B0]/38 bg-[#FFFFF8] px-5 py-4 md:px-6">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#375534]/22 bg-[#F8FAEE] px-5 text-sm font-extrabold text-[#0F2A1D] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4]"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saved}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0F2A1D] px-5 text-sm font-extrabold text-[#F8FAEE] shadow-[0_16px_38px_rgba(15,42,29,0.20)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#375534] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saved ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Send size={15} />
                  Simpan
                </>
              )}
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}


type StaffProfile = {
  displayName: string;
  role: "admin" | "petugas";
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

async function getCurrentStaffProfile(): Promise<StaffProfile | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    console.error(userError);
    return null;
  }

  const { data, error } = await supabase
    .from("staff_users")
    .select("display_name, role")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .single();

  if (error) {
    console.error(error);
    return null;
  }

  if (!data) return null;

  return {
    displayName: data.display_name,
    role: data.role === "admin" ? "admin" : "petugas",
  };
}

/* ─── Sidebar ─────────────────────────────────────────── */
function Sidebar({
  activeTab,
  setActiveTab,
  onLogout,
  staffProfile,
}: {
  activeTab: string;
  setActiveTab: (t: string) => void;
  onLogout: () => void;
  staffProfile: StaffProfile | null;
}) {
  const links = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "laporan", label: "Semua Laporan", icon: FileText },
    { id: "selesai", label: "Selesai", icon: CheckCircle2 },
    { id: "notifikasi", label: "Log Notifikasi", icon: MessageSquare },
    { id: "aktivitas", label: "Aktivitas Admin", icon: Shield },
    { id: "transparansi", label: "Transparansi", icon: Eye },
    { id: "pengaturan", label: "Pengaturan", icon: Settings },
  ];

  const displayName = staffProfile?.displayName ?? "Petugas Desa";
  const roleLabel = staffProfile?.role === "admin" ? "Admin" : "Petugas";
  const initials = getInitials(displayName);

  return (
    <aside className="relative w-full shrink-0 overflow-hidden bg-[#0F2A1D] text-[#E3EED4] flex flex-col lg:h-screen lg:w-72 lg:sticky lg:top-0 shadow-[24px_0_70px_rgba(15,42,29,0.30)]">
      <style>{`
        @keyframes kalipadangSidebarSweep {
          0%, 100% { transform: translate3d(-18%, -8%, 0) rotate(8deg); opacity: 0.22; }
          50% { transform: translate3d(12%, 12%, 0) rotate(8deg); opacity: 0.36; }
        }
        @keyframes kalipadangSidebarGrid {
          0% { background-position: 0 0, 0 0; }
          100% { background-position: 42px 42px, 42px 42px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .kalipadang-sidebar-sweep, .kalipadang-sidebar-grid { animation: none !important; }
        }
      `}</style>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(150deg,#0F2A1D_0%,#173D28_42%,#081F16_100%)]" />
      <div
        className="kalipadang-sidebar-grid pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(227,238,212,0.20) 1px, transparent 1px), linear-gradient(90deg, rgba(227,238,212,0.20) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
          animation: "kalipadangSidebarGrid 32s linear infinite",
        }}
      />
      <div
        className="kalipadang-sidebar-sweep pointer-events-none absolute -left-24 top-[-80px] h-[420px] w-[140%] rounded-[48px] bg-[linear-gradient(110deg,transparent_0%,rgba(174,195,176,0.22)_42%,rgba(217,170,63,0.12)_55%,transparent_80%)] blur-[1px]"
        style={{ animation: "kalipadangSidebarSweep 16s ease-in-out infinite" }}
      />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-72 bg-[linear-gradient(180deg,transparent,rgba(8,31,22,0.72))]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#D9AA3F]/40 to-transparent" />

      <div className="relative z-10 p-5 lg:p-6 border-b border-[#AEC3B0]/15">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#375534]/80 border border-[#D9AA3F]/45 flex items-center justify-center shadow-[0_0_0_6px_rgba(227,238,212,0.04)]">
            <Leaf size={18} className="text-[#D9AA3F]" />
          </div>

          <div>
            <p className="text-lg font-semibold tracking-tight text-[#F7F4E9]">
              Kalipadang
            </p>
            <p className="text-[10px] tracking-[0.32em] uppercase font-semibold text-[#D9AA3F]">
              Command Center
            </p>
          </div>
        </div>
      </div>

      <nav className="relative z-10 flex gap-2 overflow-x-auto px-4 py-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:space-y-2 lg:gap-0 lg:py-5">
        {links.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`group relative flex shrink-0 items-center gap-3 rounded-[1.35rem] px-4 py-3.5 text-[15px] font-semibold border transition-all duration-300 lg:w-full ${
                isActive
                  ? "bg-[#E3EED4] text-[#0F2A1D] border-[#E3EED4] shadow-[0_18px_40px_rgba(0,0,0,0.22)]"
                  : "text-[#E3EED4]/86 border-transparent hover:bg-[#E3EED4]/14 hover:text-[#F7F4E9] hover:border-[#E3EED4]/12"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-[#D9AA3F]" />
              )}
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-300 ${
                  isActive
                    ? "bg-[#0F2A1D]/8 text-[#0F2A1D]"
                    : "bg-[#E3EED4]/12 text-[#E3EED4]/86 group-hover:text-[#F7F4E9]"
                }`}
              >
                <Icon size={16} />
              </span>
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="relative z-10 hidden p-4 border-t border-[#AEC3B0]/15 lg:block">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 rounded-[1.35rem] bg-[#E3EED4]/7 hover:bg-[#E3EED4]/12 border border-[#E3EED4]/14 p-3.5 text-left transition-all duration-300 group"
        >
          <div className="w-12 h-12 rounded-full bg-[#0A1F15] border border-[#D9AA3F]/50 flex items-center justify-center shadow-inner">
            <span className="text-base font-semibold text-[#F7F4E9]">
              {initials}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#F7F4E9] truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-[#E3EED4]/62 truncate">
              {roleLabel} · Logout
            </p>
          </div>

          <LogOut
            size={15}
            className="text-[#D9AA3F] opacity-70 group-hover:opacity-100 transition-opacity duration-200"
          />
        </button>
      </div>
    </aside>
  );
}

/* ─── SLA Metric Card ─────────────────────────────────── */
function MetricCard({
  title, value, subtitle, trend, icon: Icon, colorClass, trendUp,
}: {
  title: string; value: string | number; subtitle: string;
  trend: string; icon: React.ElementType;
  colorClass: string; trendUp?: boolean;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[1.65rem] border border-[#6B9071]/28 bg-[#F8FAEF] p-6 shadow-[0_14px_34px_rgba(15,42,29,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#375534]/42 hover:shadow-[0_22px_48px_rgba(15,42,29,0.14)]">
      <div className="pointer-events-none absolute -right-10 -bottom-14 h-32 w-32 rounded-full bg-[#AEC3B0]/14 blur-2xl transition-opacity group-hover:opacity-70" />
      <div className="relative flex items-start justify-between mb-7">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border border-white/50 shadow-sm ${colorClass}`}>
          <Icon size={18} />
        </div>
        <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
          trendUp === undefined
            ? "border-[#AEC3B0]/35 bg-[#AEC3B0]/14 text-[#5E6B58]"
            : trendUp
              ? "border-[#6B9071]/30 bg-[#6B9071]/12 text-[#3F7B4C]"
              : "border-[#C86A55]/24 bg-[#C86A55]/10 text-[#A44938]"
        }`}>
          {trendUp !== undefined && (trendUp ? <TrendingDown size={12} /> : <TrendingUp size={12} />)}
          {trend}
        </div>
      </div>

      <div className="relative">
        <p className="text-5xl font-extrabold tracking-tight text-[#0F2A1D] mb-3">{value}</p>
        <p className="text-base font-bold text-[#0F2A1D]">{title}</p>
        <p className="text-sm font-medium text-[#375534] mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

/* ─── Report Table ────────────────────────────────────── */
function ReportTable({
  reports,
  onSelect,
}: {
  reports: Report[];
  onSelect: (r: Report) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = reports
    .filter((report) => {
      if (filter === "all") return true;
      if (filter === "kritikal") {
        const sla = getSlaSummary(report);
        return sla.riskLevel === "critical" || sla.riskLevel === "overdue";
      }
      if (filter === "urgent") return report.priority === "urgent";
      return report.status === filter;
    })
    .filter((report) => {
      const keyword = query.trim().toLowerCase();

      if (!keyword) return true;

      return [
        report.id,
        report.title,
        report.category,
        report.location,
        report.submitter,
        report.assignedTo ?? "",
        report.description,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    })
    .sort((a, b) => {
      const slaA = getSlaSummary(a);
      const slaB = getSlaSummary(b);

      if (slaB.sortScore !== slaA.sortScore) {
        return slaB.sortScore - slaA.sortScore;
      }

      if (a.priority !== b.priority) {
        return a.priority === "urgent" ? -1 : 1;
      }

      return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-[#AEC3B0]/45 bg-[#F8FAEF] p-3 shadow-inner">
        <div className="flex items-center gap-2 flex-wrap">
          {["all", "kritikal", "urgent", "baru", "proses", "overdue", "selesai"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 border ${
                filter === f
                  ? "bg-[#0F2A1D] text-[#F7F4E9] border-[#0F2A1D] shadow-sm"
                  : "bg-white text-[#375534] border-[#AEC3B0]/30 hover:border-[#6B9071]/35 hover:text-[#0F2A1D]"
              }`}
            >
              {f === "all" ? "Semua" :
              f === "kritikal" ? "Kritis SLA" :
              f === "urgent" ? "Darurat" :
              f === "baru" ? "Baru" :
              f === "proses" ? "Diproses" :
              f === "overdue" ? "Overdue" : "Selesai"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B9071]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari laporan..."
              className="w-64 rounded-2xl border border-[#AEC3B0]/42 bg-[#F7F4E9] py-2.5 pl-9 pr-4 text-sm text-[#0F2A1D] outline-none transition-all placeholder:text-[#6B9071]/70 focus:border-[#375534] focus:ring-4 focus:ring-[#6B9071]/16"
            />
          </div>
          <button
            type="button"
            className="p-2.5 rounded-2xl border border-[#AEC3B0]/42 bg-[#F7F4E9] text-[#375534] hover:border-[#375534]/40 hover:bg-[#E3EED4] transition-all duration-200"
          >
            <Filter size={14} />
          </button>
          <button
            type="button"
            className="p-2.5 rounded-2xl border border-[#AEC3B0]/42 bg-[#F7F4E9] text-[#375534] hover:border-[#375534]/40 hover:bg-[#E3EED4] transition-all duration-200"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[1.6rem] border border-[#AEC3B0]/35 bg-[#F7F4E9]/88 shadow-[0_18px_45px_rgba(15,42,29,0.08)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#AEC3B0]/28 bg-[#E3EED4]/45">
              {["ID & Judul", "Kategori", "Status", "SLA / Timer", "Prioritas", "Aksi"].map((h) => (
                <th
                  key={h}
                  className="text-left px-5 py-4 text-[11px] font-bold text-[#375534] tracking-[0.12em] uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((report, i) => {
              const sm = STATUS_META[report.status];
              const pm = PRIORITY_META[report.priority];
              const sla = getSlaSummary(report);
              return (
                <tr
                  key={report.id}
                  className={`border-b border-[#AEC3B0]/18 transition-all duration-200 cursor-pointer group hover:bg-[#E3EED4]/32 ${
                    i % 2 === 0 ? "bg-white/25" : "bg-transparent"
                  } ${report.priority === "urgent" ? "border-l-4 border-l-[#B45A48]/70" : ""}`}
                  onClick={() => onSelect(report)}
                >
                  <td className="px-5 py-4">
                    <div>
                      <p className="text-[10px] font-mono font-semibold text-[#6B9071] mb-1">{report.id}</p>
                      <p className="text-sm font-semibold text-[#0F2A1D] leading-snug line-clamp-1">
                        {report.title}
                      </p>
                      <p className="text-xs font-medium text-[#5F725E] mt-1">{report.submittedAt}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-full border border-[#AEC3B0]/35 bg-[#E3EED4]/55 px-3 py-1 text-xs font-medium text-[#375534]">
                      {report.category}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${sm.dot}`} />
                      <span className={`badge text-[10px] ${sm.color}`}>{sm.label}</span>
                    </div>

                    {report.tags?.map((tag) => (
                      <span
                        key={tag}
                        className="mt-1 mr-1 inline-flex items-center gap-1 rounded-full border border-[#B45A48]/25 bg-[#B45A48]/10 px-2 py-0.5 text-[9px] font-semibold text-[#9B3F32]"
                      >
                        <Flame size={8} />
                        {tag}
                      </span>
                    ))}

                    {sla.riskLevel === "critical" && (
                      <span className="mt-1 mr-1 inline-flex items-center gap-1 rounded-full border border-[#B45A48]/25 bg-[#B45A48]/10 px-2 py-0.5 text-[9px] font-semibold text-[#9B3F32]">
                        <AlertTriangle size={8} />
                        SLA kritis
                      </span>
                    )}

                    {sla.riskLevel === "warning" && (
                      <span className="mt-1 mr-1 inline-flex items-center gap-1 rounded-full border border-[#D9AA3F]/30 bg-[#F1D38A]/20 px-2 py-0.5 text-[9px] font-semibold text-[#8A6418]">
                        <Clock size={8} />
                        Mendekati SLA
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <SLABar report={report} />
                  </td>
                  <td className="px-5 py-4">
                    <span className={`badge text-[10px] ${pm.bg} ${pm.text} border ${pm.border}`}>
                      {report.priority === "urgent" && <Zap size={9} />}
                      {pm.label}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onSelect(report); }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#AEC3B0]/42 bg-[#F7F4E9] text-[#375534] transition-all duration-200 hover:border-[#0F2A1D]/35 hover:bg-[#0F2A1D] hover:text-[#F7F4E9]"
                    >
                      <ArrowRight size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="py-16 text-center text-[#5F725E] text-sm">
            Tidak ada laporan dengan filter ini.
          </div>
        )}
      </div>
    </div>
  );
}

function getNotificationStatusClass(status: NotificationOutboxItem["deliveryStatus"]) {
  if (status === "sent") return "bg-[#AEC3B0]/35 text-[#27533A] border-[#6B9071]/35";
  if (status === "failed") return "bg-[#B45A48]/12 text-[#9B3F32] border-[#B45A48]/25";
  if (status === "skipped") return "bg-[#F1D38A]/25 text-[#8A6418] border-[#D9AA3F]/30";
  return "bg-[#6B9071]/14 text-[#375534] border-[#6B9071]/25";
}

function getNotificationStatusLabel(status: NotificationOutboxItem["deliveryStatus"]) {
  if (status === "sent") return "Terkirim";
  if (status === "failed") return "Gagal";
  if (status === "skipped") return "Dilewati";
  return "Menunggu";
}

function NotificationOutboxPanel({
  items,
  loading,
  updatingId,
  sendingWhatsappId,
  onUpdateStatus,
  onSendWhatsApp,
}: {
  items: NotificationOutboxItem[];
  loading: boolean;
  updatingId: string | null;
  sendingWhatsappId: string | null;
  onUpdateStatus: (
    id: string,
    status: NotificationDeliveryStatus,
    errorMessage?: string | null
  ) => Promise<void>;
  onSendWhatsApp: (item: NotificationOutboxItem) => Promise<void>;
}) {
  return (
    <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
            Log Notifikasi
          </h2>
          <p className="text-base font-medium text-[#375534] mt-1">
            Antrian pesan WhatsApp dan status pengiriman kepada warga.
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#AEC3B0]/35 bg-[#E3EED4]/55 text-[#375534]">
          <MessageSquare size={17} />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-sm text-[#5F725E] text-center">
          Memuat log notifikasi...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#AEC3B0]/30 bg-[#E3EED4]/35 p-5 text-base font-medium text-[#375534]">
          Belum ada log notifikasi.
        </div>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#AEC3B0]/30 bg-white/40 p-4 transition-all duration-200 hover:border-[#6B9071]/35 hover:bg-[#E3EED4]/24"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#6B9071]">
                    {item.ticketId}
                  </p>
                  <p className="text-sm text-[#0F2A1D] font-semibold mt-1">
                    {item.recipientName ?? "Warga"} · {item.phone ?? "Tanpa nomor"}
                  </p>
                </div>

                <span
                  className={`badge text-[10px] border ${getNotificationStatusClass(
                    item.deliveryStatus
                  )}`}
                >
                  {getNotificationStatusLabel(item.deliveryStatus)}
                </span>
              </div>

              <p className="text-sm text-[#3D4B3B] leading-relaxed line-clamp-2">
                {item.message}
              </p>

              {item.errorMessage && (
                <p className="text-xs text-[#9B3F32] mt-2">
                  {item.errorMessage}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {item.phone && item.deliveryStatus !== "sent" && (
                  <button
                    type="button"
                    disabled={sendingWhatsappId === item.id || updatingId === item.id}
                    onClick={() => onSendWhatsApp(item)}
                    className="rounded-xl border border-[#375534]/20 bg-[#0F2A1D] px-3 py-2 text-[11px] font-semibold text-[#F7F4E9] hover:bg-[#375534] disabled:opacity-60"
                  >
                    {sendingWhatsappId === item.id ? "Mengirim..." : "Kirim WhatsApp"}
                  </button>
                )}

                {item.deliveryStatus !== "sent" && (
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => onUpdateStatus(item.id, "sent")}
                    className="rounded-xl border border-[#6B9071]/25 bg-[#6B9071]/12 px-3 py-2 text-[11px] font-semibold text-[#375534] hover:border-[#6B9071]/45 disabled:opacity-60"
                  >
                    {updatingId === item.id ? "Menyimpan..." : "Tandai Terkirim"}
                  </button>
                )}

                {item.deliveryStatus !== "failed" && (
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() =>
                      onUpdateStatus(
                        item.id,
                        "failed",
                        "Ditandai gagal manual oleh admin."
                      )
                    }
                    className="rounded-xl border border-[#B45A48]/25 bg-[#B45A48]/10 px-3 py-2 text-[11px] font-semibold text-[#9B3F32] hover:border-[#B45A48]/45 disabled:opacity-60"
                  >
                    Tandai Gagal
                  </button>
                )}

                {item.deliveryStatus !== "pending" && (
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => onUpdateStatus(item.id, "pending", null)}
                    className="rounded-xl border border-[#AEC3B0]/35 bg-[#E3EED4]/40 px-3 py-2 text-[11px] font-semibold text-[#375534] hover:border-[#6B9071]/45 disabled:opacity-60"
                  >
                    Kembalikan Pending
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getActivityLabel(actionType: AdminActivityLogItem["actionType"]) {
  if (actionType === "report_assigned") return "Assign Petugas";
  if (actionType === "resolution_photo_uploaded") return "Upload Foto";
  if (actionType === "notification_status_updated") return "Update Notifikasi";
  return "Update Status";
}

function getActivityClass(actionType: AdminActivityLogItem["actionType"]) {
  if (actionType === "resolution_photo_uploaded") {
    return "bg-sage-300/10 text-sage-300 border-sage-300/20";
  }

  if (actionType === "notification_status_updated") {
    return "bg-blue-400/10 text-blue-400 border-blue-400/20";
  }

  if (actionType === "report_assigned") {
    return "bg-yellow-400/10 text-yellow-400 border-yellow-400/20";
  }

  return "bg-white/5 text-cream-300 border-white/10";
}

function AdminActivityPanel({
  items,
  loading,
}: {
  items: AdminActivityLogItem[];
  loading: boolean;
}) {
  return (
    <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
            Aktivitas Admin
          </h2>
          <p className="text-base font-medium text-[#375534] mt-1">
            Jejak aksi terbaru dari admin dan petugas desa.
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#AEC3B0]/35 bg-[#E3EED4]/55 text-[#375534]">
          <Shield size={17} />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-sm text-[#5F725E] text-center">
          Memuat aktivitas admin...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#AEC3B0]/30 bg-[#E3EED4]/35 p-5 text-base font-medium text-[#375534]">
          Belum ada aktivitas admin.
        </div>
      ) : (
        <div className="relative space-y-4 pl-5 before:absolute before:left-0 before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-[#AEC3B0]/50">
          {items.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="relative rounded-2xl border border-[#AEC3B0]/30 bg-white/40 p-4 transition-all duration-200 hover:border-[#6B9071]/35 hover:bg-[#E3EED4]/24"
            >
              <span className="absolute -left-[25px] top-5 h-3 w-3 rounded-full border-2 border-[#F7F4E9] bg-[#375534]" />
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="text-sm text-[#0F2A1D] font-semibold">
                    {item.actorName ?? "Admin"} · {item.actorRole ?? "staff"}
                  </p>

                  <p className="text-xs font-mono text-[#6B9071] mt-1">
                    {item.ticketId ?? item.targetTable}
                  </p>
                </div>

                <span
                  className={`badge text-[10px] border ${getActivityClass(
                    item.actionType
                  )}`}
                >
                  {getActivityLabel(item.actionType)}
                </span>
              </div>

              <p className="text-sm text-[#3D4B3B] leading-relaxed">
                {item.description}
              </p>

              <p className="text-xs text-[#5F725E] mt-2">
                {item.timeLabel}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatExportDate(value?: string): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function exportReportsToXlsx(reports: Report[]) {
  const rows = reports.map((report) => ({
    "Ticket ID": report.id,
    Judul: report.title,
    Kategori: report.category,
    Status: report.status,
    Prioritas: report.priority,
    Pelapor: report.submitter,
    "Nomor WhatsApp": report.phone ?? "",
    Anonim: report.anonymous ? "Ya" : "Tidak",
    Lokasi: report.location,
    Latitude: report.latitude ?? "",
    Longitude: report.longitude ?? "",
    Petugas: report.assignedTo ?? "",
    "SLA Jam": report.slaHours,
    "Waktu Dibuat": formatExportDate(report.createdAt),
    "Waktu Update": formatExportDate(report.updatedAt),
    "Tampil Publik": report.isPublic ? "Ya" : "Tidak",
    Deskripsi: report.description,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 20 },
    { wch: 30 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 36 },
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
    { wch: 10 },
    { wch: 22 },
    { wch: 22 },
    { wch: 14 },
    { wch: 60 },
  ];

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Laporan");

  const today = new Date().toISOString().slice(0, 10);

  XLSX.writeFile(workbook, `rekap-laporan-kalipadang-${today}.xlsx`);
}

type MonthlyReportSummary = {
  monthLabel: string;
  total: number;
  baru: number;
  proses: number;
  selesai: number;
  urgent: number;
  slaKritis: number;
  publik: number;
  completionRate: number;
  dominantCategory: string;
};

function isCurrentMonth(value?: string): boolean {
  if (!value) return false;

  const date = new Date(value);
  const now = new Date();

  if (Number.isNaN(date.getTime())) return false;

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  );
}

function getMonthLabel(): string {
  return new Date().toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
  });
}

function getDominantCategory(reports: Report[]): string {
  if (reports.length === 0) return "Belum ada";

  const counter = new Map<string, number>();

  reports.forEach((report) => {
    counter.set(report.category, (counter.get(report.category) ?? 0) + 1);
  });

  const sorted = Array.from(counter.entries()).sort((a, b) => b[1] - a[1]);

  return sorted[0]?.[0] ?? "Belum ada";
}

function buildMonthlyReportSummary(reports: Report[]): MonthlyReportSummary {
  const monthlyReports = reports.filter((report) =>
    isCurrentMonth(report.createdAt)
  );

  const total = monthlyReports.length;
  const selesai = monthlyReports.filter((report) => report.status === "selesai").length;

  const slaKritis = monthlyReports.filter((report) => {
    const sla = getSlaSummary(report);
    return sla.riskLevel === "critical" || sla.riskLevel === "overdue";
  }).length;

  return {
    monthLabel: getMonthLabel(),
    total,
    baru: monthlyReports.filter((report) => report.status === "baru").length,
    proses: monthlyReports.filter((report) => report.status === "proses").length,
    selesai,
    urgent: monthlyReports.filter((report) => report.priority === "urgent").length,
    slaKritis,
    publik: monthlyReports.filter((report) => report.isPublic).length,
    completionRate: total === 0 ? 0 : Math.round((selesai / total) * 100),
    dominantCategory: getDominantCategory(monthlyReports),
  };
}

function MonthlySummaryPanel({
  summary,
}: {
  summary: MonthlyReportSummary;
}) {
  const items = [
    { label: "Total Laporan", value: summary.total, hint: "Masuk bulan ini" },
    { label: "Selesai", value: summary.selesai, hint: `${summary.completionRate}% completion rate` },
    { label: "Diproses", value: summary.proses, hint: "Masih aktif" },
    { label: "Baru", value: summary.baru, hint: "Menunggu tindak lanjut" },
    { label: "Darurat", value: summary.urgent, hint: "Prioritas urgent" },
    { label: "SLA Kritis", value: summary.slaKritis, hint: "Butuh perhatian cepat" },
  ];

  return (
    <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
            Ringkasan Bulan Ini
          </h2>
          <p className="text-base font-medium text-[#375534] mt-1">
            Rekap operasional laporan warga periode {summary.monthLabel}.
          </p>
        </div>

        <div className="rounded-2xl border border-[#6B9071]/32 bg-[#E3EED4] px-4 py-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#375534] font-extrabold">
            Kategori Dominan
          </p>
          <p className="text-sm font-semibold text-[#0F2A1D] mt-1">
            {summary.dominantCategory}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#AEC3B0]/45 bg-white p-4 shadow-sm"
          >
            <p className="text-sm font-semibold text-[#375534] mb-2">{item.label}</p>
            <p className="text-3xl font-extrabold text-[#0F2A1D]">
              {item.value}
            </p>
            <p className="text-xs font-medium text-[#5F725E] mt-1">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-[#AEC3B0]/28 bg-[#E3EED4]/35 p-4">
        <div className="flex items-center justify-between gap-4 mb-2">
          <p className="text-sm font-semibold text-[#375534]">Progress penyelesaian bulan ini</p>
          <p className="text-xs font-semibold text-[#375534]">
            {summary.completionRate}%
          </p>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[#AEC3B0]/35">
          <div
            className="h-full rounded-full bg-[#375534]"
            style={{ width: `${summary.completionRate}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── Section Header ─────────────────────────────────── */
function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
        {title}
      </h2>
      <p className="text-base font-medium text-[#375534] mt-1">
        {description}
      </p>
    </div>
  );
}

function EmptyAdminPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[1.8rem] border border-[#AEC3B0]/35 bg-[#F7F4E9]/88 p-8 shadow-[0_18px_45px_rgba(15,42,29,0.08)]">
      <SectionHeader title={title} description={description} />
    </div>
  );
}


function ElderFriendlyActionPanel({
  setActiveTab,
  pendingNotifications,
  criticalReports,
  completedReports,
}: {
  setActiveTab: (tab: string) => void;
  pendingNotifications: number;
  criticalReports: number;
  completedReports: number;
}) {
  const actions = [
    {
      title: "Lihat Semua Laporan",
      description: "Buka daftar laporan warga dan pilih laporan yang perlu ditindaklanjuti.",
      value: "Kelola",
      target: "laporan",
      icon: FileText,
    },
    {
      title: "Cek SLA Kritis",
      description: "Prioritaskan laporan yang waktunya hampir habis atau melewati batas.",
      value: criticalReports,
      target: "laporan",
      icon: AlertTriangle,
    },
    {
      title: "Kirim Notifikasi",
      description: "Buka antrian WhatsApp untuk mengabari warga tentang status laporan.",
      value: pendingNotifications,
      target: "notifikasi",
      icon: MessageSquare,
    },
    {
      title: "Laporan Selesai",
      description: "Lihat laporan yang sudah diselesaikan dan siap untuk transparansi.",
      value: completedReports,
      target: "selesai",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#0F2A1D] p-5 shadow-[0_18px_42px_rgba(15,42,29,0.16)]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#E3EED4]">
            Aksi Cepat Admin
          </h2>
          <p className="mt-1 text-base font-medium text-[#E3EED4]/82">
            Tombol besar agar admin lebih mudah memilih tindakan berikutnya.
          </p>
        </div>
        <div className="rounded-full border border-[#D9AA3F]/35 bg-[#D9AA3F]/12 px-4 py-2 text-sm font-bold text-[#F1D38A]">
          Operasional Harian
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {actions.map(({ title, description, value, target, icon: Icon }) => (
          <button
            key={title}
            type="button"
            onClick={() => setActiveTab(target)}
            className="group rounded-[1.35rem] border border-[#AEC3B0]/22 bg-[#E3EED4] p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:bg-[#F8FAEF] hover:shadow-[0_18px_38px_rgba(0,0,0,0.18)]"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#6B9071]/25 bg-white text-[#0F2A1D]">
                <Icon size={20} />
              </div>
              <span className="rounded-full border border-[#6B9071]/25 bg-[#AEC3B0]/28 px-3 py-1 text-sm font-extrabold text-[#0F2A1D]">
                {value}
              </span>
            </div>
            <p className="text-base font-extrabold text-[#0F2A1D]">{title}</p>
            <p className="mt-2 text-sm font-medium leading-relaxed text-[#375534]">
              {description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Dashboard ─────────────────────────────────── */
export default function AdminDashboard() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [notifications, setNotifications] = useState<NotificationOutboxItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLogItem[]>([]);
  const [activityLogsLoading, setActivityLogsLoading] = useState(true);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [updatingNotificationId, setUpdatingNotificationId] = useState<string | null>(null);
  const [sendingWhatsappId, setSendingWhatsappId] = useState<string | null>(null);
  const [profileNameInput, setProfileNameInput] = useState("");
  const [responsibleNameInput, setResponsibleNameInput] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatusMessage, setProfileStatusMessage] = useState("");

  const loadReports = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await getAllReportsForAdmin();
      setReports(data);

      setSelectedReport((current) => {
        if (!current) return null;
        return data.find((item) => item.dbId === current.dbId) ?? null;
      });
    } catch (err) {
      console.error(err);
      setLoadError("Gagal memuat laporan dari Supabase.");
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    setNotificationsLoading(true);

    try {
      const data = await getNotificationOutbox(20);
      setNotifications(data);
    } catch (err) {
      console.error(err);
      setNotifications([]);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const loadActivityLogs = async () => {
    setActivityLogsLoading(true);

    try {
      const data = await getAdminActivityLogs(20);
      setActivityLogs(data);
    } catch (err) {
      console.error(err);
      setActivityLogs([]);
    } finally {
      setActivityLogsLoading(false);
    }
  };

  const handleUpdateNotificationStatus = async (
    id: string,
    deliveryStatus: NotificationDeliveryStatus,
    errorMessage?: string | null
  ) => {
    setUpdatingNotificationId(id);

    try {
      await updateNotificationDeliveryStatus({
        id,
        deliveryStatus,
        errorMessage,
      });

      await loadNotifications();
      await loadActivityLogs();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingNotificationId(null);
    }
  };

  const handleSendWhatsApp = async (item: NotificationOutboxItem) => {
    if (!item.phone) {
      await handleUpdateNotificationStatus(
        item.id,
        "skipped",
        "Nomor WhatsApp warga tidak tersedia."
      );
      return;
    }

    setSendingWhatsappId(item.id);

    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;

      if (!accessToken) {
        await updateNotificationDeliveryStatus({
          id: item.id,
          deliveryStatus: "failed",
          errorMessage: "Session admin tidak tersedia.",
        });

        await loadNotifications();
        await loadActivityLogs();
        return;
      }

      const response = await fetch("/api/notifications/send-whatsapp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          notificationId: item.id,
          phone: item.phone,
          message: item.message,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.ok) {
        await updateNotificationDeliveryStatus({
          id: item.id,
          deliveryStatus: "failed",
          errorMessage:
            result?.error ?? "Provider WhatsApp gagal mengirim pesan.",
        });

        await loadNotifications();
        await loadActivityLogs();
        return;
      }

      await updateNotificationDeliveryStatus({
        id: item.id,
        deliveryStatus: "sent",
        errorMessage: null,
      });

      await loadNotifications();
      await loadActivityLogs();
    } catch (error) {
      console.error(error);

      await updateNotificationDeliveryStatus({
        id: item.id,
        deliveryStatus: "failed",
        errorMessage:
          error instanceof Error
            ? error.message
            : "Gagal mengirim WhatsApp.",
      });

      await loadNotifications();
      await loadActivityLogs();
    } finally {
      setSendingWhatsappId(null);
    }
  };

  const loadStaffMembers = async () => {
    try {
      const data = await getActiveStaffMembers({ includeAdmins: true });
      setStaffMembers(data);
    } catch (err) {
      console.error(err);
      setStaffMembers([]);
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        router.replace("/admin-login");
        return;
      }

      const profile = await getCurrentStaffProfile();

      if (!profile) {
        await supabase.auth.signOut();
        router.replace("/admin-login");
        return;
      }

      setStaffProfile(profile);
      await loadStaffMembers();
      setAuthChecking(false);
      void loadReports();
      void loadNotifications();
      void loadActivityLogs();
    };

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/admin-login");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    const displayName = staffProfile?.displayName ?? "";

    setProfileNameInput(displayName);
    setResponsibleNameInput(displayName);
  }, [staffProfile?.displayName]);

  const handleSaveProfile = async () => {
    const cleanProfileName = profileNameInput.trim();
    const cleanResponsibleName = responsibleNameInput.trim();
    const nextDisplayName = cleanResponsibleName || cleanProfileName;

    if (!nextDisplayName) {
      setProfileStatusMessage("Nama penanggung jawab tidak boleh kosong.");
      return;
    }

    setProfileSaving(true);
    setProfileStatusMessage("");

    try {
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("Session admin tidak valid. Silakan login ulang.");
      }

      const { error } = await supabase
        .from("staff_users")
        .update({ display_name: nextDisplayName })
        .eq("user_id", userData.user.id);

      if (error) {
        throw error;
      }

      setStaffProfile((current) => ({
        displayName: nextDisplayName,
        role: current?.role ?? "admin",
      }));
      setProfileNameInput(nextDisplayName);
      setResponsibleNameInput(nextDisplayName);
      setProfileStatusMessage("Profil berhasil diperbarui.");
      await loadStaffMembers();
    } catch (error) {
      console.error(error);
      setProfileStatusMessage(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan profil. Cek koneksi atau policy Supabase."
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/admin-login");
  };

  const newCount = reports.filter((r) => r.status === "baru").length;
  const procesCount = reports.filter((r) => r.status === "proses").length;
  const overdueCount = reports.filter((r) => r.status === "overdue").length;
  const doneCount = reports.filter((r) => r.status === "selesai").length;
  const completedReports = reports.filter((report) => report.status === "selesai");
  const publicReports = reports.filter((report) => report.isPublic);
  const pendingNotificationCount = notifications.filter((item) => item.deliveryStatus === "pending").length;
  const currentTabTitle = TAB_TITLE[activeTab] ?? TAB_TITLE.dashboard;

  const monthlySummary = useMemo(
  () => buildMonthlyReportSummary(reports),
  [reports]
);

  const slaCriticalCount = reports.filter((report) => {
    const sla = getSlaSummary(report);
    return sla.riskLevel === "critical" || sla.riskLevel === "overdue";
  }).length;

  const categoryStats = useMemo(() => {
    const counter = new Map<string, number>();

    reports.forEach((report) => {
      counter.set(report.category, (counter.get(report.category) ?? 0) + 1);
    });

    const max = Math.max(...Array.from(counter.values()), 1);

    return Array.from(counter.entries())
      .map(([cat, count]) => ({
        cat,
        count,
        pct: Math.max(12, Math.round((count / max) * 100)),
        color: count === max ? "sla-warning" : "sla-safe",
      }))
      .slice(0, 8);
  }, [reports]);

  const renderActiveTab = () => {
    if (activeTab === "dashboard") {
      return (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Laporan Baru"
              value={newCount}
              subtitle="Menunggu tindak lanjut"
              trend={`${reports.length} total`}
              icon={FileText}
              colorClass="bg-yellow-400/10 text-yellow-400"
              trendUp={false}
            />

            <MetricCard
              title="Sedang Diproses"
              value={procesCount}
              subtitle="Dalam penanganan aktif"
              trend="Aktif"
              icon={RefreshCw}
              colorClass="bg-blue-400/10 text-blue-400"
              trendUp={true}
            />

            <MetricCard
              title="SLA Kritis"
              value={slaCriticalCount}
              subtitle={`${overdueCount} sudah melewati batas`}
              trend="Prioritas"
              icon={AlertTriangle}
              colorClass="bg-red-400/10 text-red-400"
            />

            <MetricCard
              title="Selesai"
              value={doneCount}
              subtitle="Sudah ditindaklanjuti"
              trend={`${publicReports.length} publik`}
              icon={CheckCircle2}
              colorClass="bg-sage-300/10 text-sage-300"
              trendUp={true}
            />
          </div>

          <ElderFriendlyActionPanel
            setActiveTab={setActiveTab}
            pendingNotifications={pendingNotificationCount}
            criticalReports={slaCriticalCount}
            completedReports={doneCount}
          />

          <MonthlySummaryPanel summary={monthlySummary} />

          <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
                  Distribusi Kategori
                </h2>
                <p className="text-sm font-semibold text-[#375534] sm:text-base">
                  Data kategori dihitung langsung dari database laporan
                </p>
              </div>
              <Shield size={16} className="text-[#6B9071]" />
            </div>

            {categoryStats.length === 0 ? (
              <div className="py-8 text-base font-medium text-[#375534]">
                Belum ada data kategori.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {categoryStats.map(({ cat, count, pct, color }) => (
                  <div
                    key={cat}
                    className="p-5 rounded-2xl bg-white border border-[#AEC3B0]/45 shadow-sm"
                  >
                    <p className="text-sm font-semibold text-[#375534] mb-2">{cat}</p>
                    <p className="text-3xl font-extrabold text-[#0F2A1D] mb-2">
                      {count}
                    </p>
                    <div className="sla-bar">
                      <div
                        className={`sla-bar-fill ${color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      );
    }

    if (activeTab === "laporan") {
      return (
        <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
                Semua Laporan
              </h2>
              <p className="text-sm font-semibold text-[#375534] sm:text-base">
                Klik baris untuk membuka panel aksi admin.
              </p>
            </div>

            <a href="/lapor" className="inline-flex items-center gap-2 rounded-2xl border border-[#AEC3B0]/35 bg-[#F7F4E9]/75 px-4 py-2 text-xs font-semibold text-[#375534] shadow-sm hover:border-[#375534]/35 hover:bg-[#E3EED4] transition-all">
              <ArrowUpRight size={12} />
              Portal Publik
            </a>
          </div>

          {loading ? (
            <div className="py-16 text-center text-[#5F725E] text-sm">
              Memuat laporan dari database...
            </div>
          ) : (
            <ReportTable reports={reports} onSelect={setSelectedReport} />
          )}
        </div>
      );
    }

    if (activeTab === "selesai") {
      return (
        <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
                Laporan Selesai
              </h2>
              <p className="text-sm font-semibold text-[#375534] sm:text-base">
                Daftar laporan yang sudah ditindaklanjuti.
              </p>
            </div>

            <div className="rounded-2xl border border-[#6B9071]/25 bg-[#E3EED4]/55 px-4 py-2">
              <p className="text-xs text-[#375534] font-semibold">
                {completedReports.length} selesai
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-[#5F725E] text-sm">
              Memuat laporan selesai...
            </div>
          ) : (
            <ReportTable reports={completedReports} onSelect={setSelectedReport} />
          )}
        </div>
      );
    }

    if (activeTab === "notifikasi") {
      return (
        <NotificationOutboxPanel
          items={notifications}
          loading={notificationsLoading}
          updatingId={updatingNotificationId}
          sendingWhatsappId={sendingWhatsappId}
          onUpdateStatus={handleUpdateNotificationStatus}
          onSendWhatsApp={handleSendWhatsApp}
        />
      );
    }

    if (activeTab === "aktivitas") {
      return (
        <AdminActivityPanel
          items={activityLogs}
          loading={activityLogsLoading}
        />
      );
    }

    if (activeTab === "transparansi") {
      return (
        <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
          <div className="flex items-center justify-between mb-6 gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
                Transparansi Publik
              </h2>
              <p className="text-sm font-semibold text-[#375534] sm:text-base">
                Ringkasan laporan selesai yang dapat dilihat oleh warga.
              </p>
            </div>

            <a href="/transparansi" className="inline-flex items-center gap-2 rounded-2xl bg-[#0F2A1D] px-4 py-2 text-xs font-semibold text-[#F7F4E9] shadow-sm hover:bg-[#375534] transition-all">
              <ArrowUpRight size={12} />
              Buka Feed Publik
            </a>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/40 p-5">
              <p className="text-sm font-semibold text-[#375534] mb-2">Laporan Publik</p>
              <p className="text-3xl font-semibold text-[#0F2A1D]">
                {publicReports.length}
              </p>
              <p className="text-[11px] text-cream-400 mt-1">
                Ditampilkan di feed transparansi
              </p>
            </div>

            <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/40 p-5">
              <p className="text-sm font-semibold text-[#375534] mb-2">Laporan Selesai</p>
              <p className="text-3xl font-semibold text-[#0F2A1D]">
                {doneCount}
              </p>
              <p className="text-[11px] text-cream-400 mt-1">
                Sudah ditindaklanjuti
              </p>
            </div>

            <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/40 p-5">
              <p className="text-sm font-semibold text-[#375534] mb-2">Status Data</p>
              <p className="text-sm font-semibold text-[#375534]">
                Data Terhubung
              </p>
              <p className="text-[11px] text-cream-400 mt-1">
                Data publik dibaca dari database utama
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === "pengaturan") {
      const activeStaff = staffMembers;

      return (
        <div className="space-y-6">
          <div className="rounded-[1.8rem] border border-[#6B9071]/24 bg-[#F8FAEF] p-6 shadow-[0_16px_38px_rgba(15,42,29,0.08)]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0F2A1D]">
                  Pengaturan Sistem
                </h2>
                <p className="text-sm font-semibold text-[#375534] sm:text-base">
                  Pusat profil admin, daftar petugas aktif, dan konfigurasi operasional sistem.
                </p>
              </div>

              <Settings size={18} className="text-[#6B9071]" />
            </div>

            <div className="grid xl:grid-cols-[1fr_1.35fr] gap-5 mb-6">
              <div className="rounded-[1.5rem] border border-[#375534]/18 bg-[#E3EED4]/68 p-5 shadow-sm">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="flex shrink-0 flex-col items-center gap-3">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-[6px] border-[#F8FAEF] bg-[#0F2A1D] text-2xl font-extrabold text-[#E3EED4] shadow-[0_16px_32px_rgba(15,42,29,0.22)]">
                      {getInitials(responsibleNameInput || staffProfile?.displayName || "Admin")}
                    </div>
                    <span className="rounded-full border border-[#6B9071]/30 bg-[#F8FAEF]/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#375534]">
                      {staffProfile?.role === "admin" ? "Admin" : "Petugas"}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6B9071]">
                      Profil akun operasional
                    </p>
                    <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F2A1D]">
                      {responsibleNameInput || staffProfile?.displayName || "Admin Desa"}
                    </h3>
                    <p className="text-sm font-semibold text-[#375534]">
                      {staffProfile?.role === "admin" ? "Administrator Sistem" : "Petugas Desa"}
                    </p>

                    <div className="mt-5 grid gap-3">
                      <label className="block">
                        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#6B9071]">
                          Nama tampilan akun
                        </span>
                        <input
                          value={profileNameInput}
                          onChange={(event) => {
                            setProfileNameInput(event.target.value);
                            setProfileStatusMessage("");
                          }}
                          placeholder="Contoh: Kepala Desa"
                          className="w-full rounded-2xl border border-[#AEC3B0]/45 bg-[#F8FAEF]/85 px-4 py-3 text-sm font-bold text-[#0F2A1D] outline-none transition-all placeholder:text-[#6B9071]/60 focus:border-[#375534]/45 focus:bg-white focus:ring-4 focus:ring-[#AEC3B0]/25"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#6B9071]">
                          Nama penanggung jawab
                        </span>
                        <input
                          value={responsibleNameInput}
                          onChange={(event) => {
                            setResponsibleNameInput(event.target.value);
                            setProfileStatusMessage("");
                          }}
                          placeholder="Contoh: Parto"
                          className="w-full rounded-2xl border border-[#AEC3B0]/45 bg-[#F8FAEF]/85 px-4 py-3 text-sm font-bold text-[#0F2A1D] outline-none transition-all placeholder:text-[#6B9071]/60 focus:border-[#375534]/45 focus:bg-white focus:ring-4 focus:ring-[#AEC3B0]/25"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-[#AEC3B0]/35 bg-[#F8FAEF]/70 px-4 py-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B9071]">
                            Status Akun
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-[#0F2A1D]">
                            Aktif
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#AEC3B0]/35 bg-[#F8FAEF]/70 px-4 py-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B9071]">
                            Akses
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-[#0F2A1D]">
                            Dashboard
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={profileSaving}
                        className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F2A1D] px-4 py-3 text-sm font-extrabold text-[#E3EED4] shadow-[0_14px_28px_rgba(15,42,29,0.22)] transition-all hover:-translate-y-0.5 hover:bg-[#375534] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {profileSaving ? (
                          <>
                            <RefreshCw size={15} className="animate-spin" />
                            Menyimpan profil...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={15} />
                            Simpan Profil
                          </>
                        )}
                      </button>

                      {profileStatusMessage && (
                        <div className="rounded-2xl border border-[#6B9071]/25 bg-[#F8FAEF]/80 px-4 py-3 text-sm font-bold text-[#375534]">
                          {profileStatusMessage}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-[#375534]/18 bg-white/45 p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6B9071]">
                      Petugas bertanggung jawab
                    </p>
                    <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#0F2A1D]">
                      Tim Operasional Aktif
                    </h3>
                  </div>

                  <div className="rounded-2xl border border-[#6B9071]/25 bg-[#E3EED4]/65 px-4 py-2 text-sm font-extrabold text-[#375534]">
                    {activeStaff.length} orang
                  </div>
                </div>

                {activeStaff.length === 0 ? (
                  <div className="rounded-2xl border border-[#D9AA3F]/30 bg-[#F1D38A]/18 p-4 text-sm font-semibold text-[#8A6418]">
                    Belum ada petugas aktif yang terbaca dari database.
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {activeStaff.slice(0, 6).map((staff) => (
                      <div
                        key={staff.userId}
                        className="rounded-2xl border border-[#AEC3B0]/35 bg-[#F8FAEF]/72 p-4"
                      >
                        <div className="flex items-center gap-3 self-start sm:self-auto">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#375534]/20 bg-[#375534] text-sm font-extrabold text-[#E3EED4]">
                            {getInitials(staff.displayName)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-[#0F2A1D]">
                              {staff.displayName}
                            </p>
                            <p className="text-xs font-semibold text-[#5F725E]">
                              {staff.role === "admin" ? "Admin" : "Petugas"}
                            </p>
                          </div>
                          <span className="rounded-full border border-[#6B9071]/30 bg-[#6B9071]/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#375534]">
                            Aktif
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/45 p-5">
                <p className="text-base font-extrabold text-[#0F2A1D] mb-2">
                  Kategori Laporan
                </p>
                <p className="text-sm font-medium text-[#5F725E] leading-relaxed">
                  Nantinya dipakai untuk mengatur daftar kategori laporan warga.
                </p>
              </div>

              <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/45 p-5">
                <p className="text-base font-extrabold text-[#0F2A1D] mb-2">
                  SLA Penanganan
                </p>
                <p className="text-sm font-medium text-[#5F725E] leading-relaxed">
                  Nantinya dipakai untuk mengatur batas waktu respons tiap prioritas.
                </p>
              </div>

              <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/45 p-5">
                <p className="text-base font-extrabold text-[#0F2A1D] mb-2">
                  Template WhatsApp
                </p>
                <p className="text-sm font-medium text-[#5F725E] leading-relaxed">
                  Nantinya dipakai untuk mengatur format pesan otomatis ke warga.
                </p>
              </div>

              <div className="rounded-2xl border border-[#AEC3B0]/30 bg-white/45 p-5">
                <p className="text-base font-extrabold text-[#0F2A1D] mb-2">
                  Hak Akses Petugas
                </p>
                <p className="text-sm font-medium text-[#5F725E] leading-relaxed">
                  Nantinya dipakai untuk mengelola admin dan petugas aktif.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#D9AA3F]/30 bg-[#F1D38A]/20 p-4">
              <p className="text-sm font-semibold text-[#8A6418] leading-relaxed">
                Bagian konfigurasi masih placeholder. Profil admin dan daftar petugas aktif sudah dibaca dari data login serta tabel staff.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  if (authChecking) {
    return (
      <main className="min-h-screen bg-[#0F2A1D] text-[#E3EED4] flex items-center justify-center">
        <div className="rounded-[1.8rem] border border-[#AEC3B0]/35 bg-[#E3EED4]/10 p-6 flex items-center gap-3">
          <RefreshCw size={18} className="text-[#D9AA3F] animate-spin" />
          <span className="text-sm text-[#E3EED4]">
            Memeriksa akses dashboard...
          </span>
        </div>
      </main>
    );
  }


  return (
    <div className={`flex min-h-screen flex-col bg-[#E3EED4] text-[#0F2A1D] lg:flex-row ${poppins.className}`}>
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        staffProfile={staffProfile}
      />

      <main className="w-full flex-1 overflow-auto">
        <header className="sticky top-0 z-30 flex flex-col gap-4 border-b border-[#AEC3B0]/35 bg-[#E3EED4]/92 px-4 py-4 shadow-[0_16px_45px_rgba(15,42,29,0.08)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 lg:py-5">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#0F2A1D] sm:text-4xl">
              {currentTabTitle.title}
            </h1>
            <p className="text-sm font-semibold text-[#375534] sm:text-base">
              {currentTabTitle.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                void loadReports();
                void loadNotifications();
                void loadActivityLogs();
                void loadStaffMembers();
              }}
              className="p-3 rounded-2xl border border-[#AEC3B0]/40 bg-[#F7F4E9]/80 text-[#375534] shadow-sm hover:border-[#375534]/40 hover:bg-[#F7F4E9] transition-all duration-200"
              title="Muat ulang laporan"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>

            <div className="relative">
              <button className="p-3 rounded-2xl border border-[#AEC3B0]/40 bg-[#F7F4E9]/80 text-[#375534] shadow-sm hover:border-[#375534]/40 hover:bg-[#F7F4E9] transition-all duration-200">
                <Bell size={16} />
              </button>
              {overdueCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500
                                  text-[9px] font-bold text-white flex items-center justify-center">
                  {overdueCount}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="min-h-[calc(100vh-81px)] space-y-6 bg-[radial-gradient(circle_at_top_right,rgba(107,144,113,0.18),transparent_30%),linear-gradient(180deg,#E3EED4_0%,#F8FAEF_38%,#E3EED4_100%)] p-4 sm:p-6 lg:space-y-8 lg:p-8">
          {loadError && (
            <div className="rounded-2xl border border-[#B45A48]/25 bg-[#B45A48]/10 px-5 py-4 text-sm text-[#9B3F32]">
              {loadError}
            </div>
          )}

          {renderActiveTab()}
        </div>
      </main>

      {selectedReport && (
        <ActionDrawer
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onSaved={async () => {
            await loadReports();
            await loadNotifications();
            await loadActivityLogs();
          }}
          staffMembers={staffMembers}
        />
      )}
    </div>
  );
}