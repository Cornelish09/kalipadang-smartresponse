"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  FileSearch,
  ImageIcon,
  Info,
  Layers3,
  Leaf,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Ticket,
  TimerReset,
  User,
  X,
} from "lucide-react";

import {
  STATUS_META,
  getReportAttachments,
  getReportByTicketId,
  getReportsByTicketIds,
  getReportStatusHistory,
  getTrackingSteps,
  type ReportAttachment,
  type ReportItem,
  type ReportStatusHistoryItem,
} from "@/lib/reportService";


const RECENT_TICKET_KEY = "kalipadang_recent_ticket_ids_v1";

function getRecentTicketIds(limit = 6): string[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(RECENT_TICKET_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim().toUpperCase())
      .filter((item, index, array) => array.indexOf(item) === index)
      .slice(0, limit);
  } catch {
    return [];
  }
}


function StatusPill({ status }: { status: ReportItem["status"] }) {
  const meta = STATUS_META[status];
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}

function getGoogleMapsUrl(report: ReportItem): string | null {
  if (typeof report.latitude !== "number" || typeof report.longitude !== "number") return null;
  return `https://www.google.com/maps?q=${report.latitude},${report.longitude}`;
}

function getSlaPercent(report: ReportItem) {
  if (!report.slaHours || report.slaHours <= 0) return 0;
  return Math.min((report.elapsedHours / report.slaHours) * 100, 100);
}

function SLABar({ report }: { report: ReportItem }) {
  const pct = getSlaPercent(report);
  const cls = report.status === "overdue" ? "sla-overdue" : pct > 75 ? "sla-warning" : "sla-safe";

  return (
    <div className="space-y-2">
      <div className="sla-bar bg-[#0F2A1D]/10">
        <div className={`sla-bar-fill ${cls}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs font-semibold leading-5 text-[#61715F]">
        {report.status === "selesai"
          ? "Laporan sudah diselesaikan."
          : report.status === "overdue"
            ? `Melewati SLA ${Math.abs(report.elapsedHours - report.slaHours).toFixed(0)} jam.`
            : `${Math.max(0, report.slaHours - report.elapsedHours).toFixed(0)} jam tersisa dari SLA ${report.slaHours} jam.`}
      </p>
    </div>
  );
}

function CopyTicketButton({ ticketId }: { ticketId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticketId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={[
        "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition duration-300",
        copied
          ? "bg-[#375534] text-[#F8FAEE]"
          : "border border-[#6B9071]/22 bg-[#F8FAEE]/78 text-[#FFFFFF] hover:-translate-y-0.5 hover:bg-[#E3EED4]",
      ].join(" ")}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? "Disalin" : "Salin ID"}
    </button>
  );
}

function TrackHero() {
  return (
    <section className="relative overflow-hidden px-4 pb-12 pt-28 md:px-6 md:pb-16 md:pt-36">
      <div className="pointer-events-none absolute left-[-8rem] top-16 h-80 w-80 rounded-full bg-[#AEC3B0]/22 blur-3xl" />
      <div className="pointer-events-none absolute right-[-12rem] top-20 h-96 w-96 rounded-full bg-[#C79A3B]/10 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-center">
        <div className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/24 bg-[#F8FAEE]/88 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#375534] shadow-sm backdrop-blur-md">
            <Shield size={14} />
            Pelacakan Laporan Warga
          </div>

          <h1 className="max-w-xl font-sans text-[clamp(2.55rem,5vw,4.75rem)] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#0F2A1D]">
            Pantau progres laporan tanpa menebak.
          </h1>

          <p className="mt-5 max-w-xl text-sm font-semibold leading-7 text-[#61715F] md:text-base">
            Masukkan nomor tiket untuk melihat status terbaru, riwayat tindak lanjut, lokasi, dan dokumentasi laporan.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="#tracking-search" className="btn-primary">
              Masukkan Nomor Tiket
              <ArrowRight size={17} />
            </a>
            <Link href="/lapor" className="btn-outline">
              Buat Laporan Baru
              <FileSearch size={17} />
            </Link>
          </div>

          <div className="mt-7 grid max-w-xl gap-3 sm:grid-cols-3">
            {[
              { icon: Ticket, title: "Nomor tiket", text: "Pencarian laporan lebih akurat." },
              { icon: TimerReset, title: "SLA terlihat", text: "Durasi tindak lanjut bisa dipantau." },
              { icon: Shield, title: "Data aman", text: "Informasi sensitif tidak dibuka publik." },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="group cursor-default rounded-[1.35rem] border border-[#375534]/18 bg-[#FFFFF8] p-4 shadow-[0_16px_42px_rgba(15,42,29,0.08)] transition duration-300 hover:-translate-y-1 hover:border-[#375534]/36 hover:bg-[#E3EED4] hover:shadow-[0_24px_64px_rgba(15,42,29,0.14)]"
              >
                <Icon size={17} className="mb-3 text-[#375534] transition duration-300 group-hover:-rotate-3 group-hover:scale-110" />
                <p className="text-sm font-extrabold tracking-[-0.01em] text-[#0F2A1D]">{title}</p>
                <p className="mt-1 text-[11px] font-semibold leading-5 text-[#61715F]">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative rounded-[2.3rem] bg-[#0F2A1D] p-4 shadow-[0_30px_90px_rgba(15,42,29,0.22)] md:p-5">
          <div className="relative overflow-hidden rounded-[1.8rem] border border-[#E3EED4]/28 bg-[#0F2A1D]">
            <div className="relative h-[360px] overflow-hidden md:h-[430px] lg:h-[460px]">
              <img
                src="https://images.unsplash.com/photo-1492496913980-501348b61469?auto=format&fit=crop&w=1200&q=85"
                alt="Ilustrasi area hijau desa untuk pelacakan laporan"
                className="h-full w-full object-cover object-center opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1D]/82 via-[#0F2A1D]/28 to-transparent" />

              <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#F8FAEE]/92 px-4 py-2 text-xs font-extrabold text-[#0F2A1D] backdrop-blur-md">
                <Sparkles size={14} />
                Status Real-Time
              </div>

              <div className="absolute bottom-5 left-5 right-5 rounded-[1.45rem] border border-white/22 bg-[#0F2A1D]/72 p-4 text-[#F8FAEE] backdrop-blur-xl md:p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#AEC3B0]">
                  Cara membaca progres
                </p>
                <h2 className="mt-2 max-w-lg font-sans text-xl font-extrabold leading-[1.18] tracking-[-0.025em] md:text-2xl">
                  Cari tiket, cek status, lihat bukti tindak lanjut.
                </h2>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {[
                    { icon: Search, label: "Cari ID" },
                    { icon: Clock3, label: "Cek SLA" },
                    { icon: CheckCircle2, label: "Lihat hasil" },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="rounded-2xl bg-[#F8FAEE]/12 p-3">
                      <Icon size={16} className="mb-2 text-[#AEC3B0]" />
                      <p className="text-xs font-bold text-[#E3EED4]/88">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SearchPanel({
  query,
  setQuery,
  searching,
  onSearch,
  recentReports,
  onOpen,
}: {
  query: string;
  setQuery: (value: string) => void;
  searching: boolean;
  onSearch: () => void;
  recentReports: ReportItem[];
  onOpen: (report: ReportItem) => void;
}) {
  return (
    <section
      id="tracking-search"
      className="public-card-strong mx-auto max-w-5xl scroll-mt-28 rounded-[2.4rem] p-5 md:p-8"
    >
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#6B9071]">
            Cek Nomor Tiket
          </p>
          <h2 className="mt-2 font-sans text-2xl font-extrabold leading-[1.16] tracking-[-0.03em] text-[#0F2A1D] md:text-3xl">
            Masukkan ID laporan warga.
          </h2>
          <p className="mt-2 text-sm font-semibold leading-7 text-[#61715F]">
            Contoh format: KPD-2026-A1B2. Tekan Enter atau klik tombol cari.
          </p>
        </div>

        <div className="rounded-full border border-[#6B9071]/18 bg-[#F8FAEE]/72 px-4 py-2 text-xs font-extrabold text-[#375534]">
          {recentReports.length} tiket tersimpan di browser ini
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Ticket size={19} className="absolute left-5 top-1/2 -translate-y-1/2 text-[#6B9071]" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value.toUpperCase())}
            onKeyDown={(event) => {
              if (event.key === "Enter") void onSearch();
            }}
            placeholder="Contoh: KPD-2026-A1B2"
            className="input-public min-h-[66px] rounded-full pl-14 pr-5 font-mono text-lg tracking-[0.08em] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#6B9071]/48"
          />
        </div>

        <button
          type="button"
          onClick={onSearch}
          disabled={searching}
          className="btn-primary min-h-[66px] md:min-w-[190px]"
        >
          {searching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          Cari Status
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { icon: FileSearch, title: "Cari pakai ID", text: "Paling akurat untuk menemukan laporan." },
          { icon: Shield, title: "Aman & privat", text: "Identitas tidak ditampilkan sembarangan." },
          { icon: Info, title: "Update jelas", text: "Riwayat tindak lanjut ditampilkan rapi." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-[#6B9071]/16 bg-white/58 p-4">
            <Icon size={17} className="mb-3 text-[#375534]" />
            <p className="text-sm font-extrabold text-[#0F2A1D]">{title}</p>
            <p className="mt-1 text-xs font-semibold leading-5 text-[#61715F]">{text}</p>
          </div>
        ))}
      </div>

      {recentReports.length > 0 ? (
        <div className="mt-6 rounded-[1.7rem] border border-[#6B9071]/16 bg-[#E3EED4]/44 p-4">
          <div className="mb-3 flex items-center gap-2">
            <RefreshCw size={15} className="text-[#375534]" />
            <p className="text-sm font-black text-[#0F2A1D]">Akses cepat laporan terakhir</p>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {recentReports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => onOpen(report)}
                className="shrink-0 rounded-full border border-[#6B9071]/20 bg-[#F8FAEE]/80 px-4 py-2 text-xs font-extrabold text-[#375534] transition hover:-translate-y-0.5 hover:border-[#375534]/38 hover:bg-[#F8FAEE]"
              >
                {report.id}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ResultCard({ report, onOpen }: { report: ReportItem; onOpen: (report: ReportItem) => void }) {
  return (
    <button
      onClick={() => onOpen(report)}
      className="public-card group w-full rounded-[1.8rem] p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_76px_rgba(15,42,29,0.14)]"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-xs font-extrabold text-[#6B9071]">{report.id}</p>
          <h3 className="text-lg font-extrabold leading-snug text-[#0F2A1D]">{report.title}</h3>
        </div>
        <StatusPill status={report.status} />
      </div>

      <div className="grid gap-3 text-sm font-semibold text-[#61715F] sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <MapPin size={15} className="mt-1 shrink-0 text-[#375534]" />
          <span className="line-clamp-2">{report.location}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 size={15} className="text-[#375534]" />
          {report.submittedAt}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#6B9071]/14 pt-4">
        <span className="text-xs font-bold text-[#61715F]">Klik untuk membuka detail</span>
        <ArrowUpRight size={16} className="text-[#375534] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </button>
  );
}

function AttachmentGrid({
  title,
  subtitle,
  items,
  emptyText,
}: {
  title: string;
  subtitle: string;
  items: ReportAttachment[];
  emptyText: string;
}) {
  return (
    <div className="rounded-[1.8rem] border border-[#6B9071]/18 bg-white/58 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-base font-extrabold text-[#0F2A1D]">{title}</p>
          <p className="text-xs font-semibold text-[#61715F]">{subtitle}</p>
        </div>
        {items.length > 0 && (
          <span className="rounded-full bg-[#E3EED4] px-3 py-1 text-xs font-extrabold text-[#375534]">
            {items.length} file
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#6B9071]/16 bg-[#F8FAEE]/64 p-4 text-sm font-semibold text-[#61715F]">
          <ImageIcon size={17} className="text-[#6B9071]" />
          {emptyText}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((file) => (
            <a
              key={file.id}
              href={file.signedUrl}
              target="_blank"
              rel="noreferrer"
              className="group overflow-hidden rounded-2xl border border-[#6B9071]/16 bg-[#F8FAEE]/78 transition hover:border-[#375534]/38"
            >
              <div className="aspect-video overflow-hidden bg-[#E3EED4]">
                <img
                  src={file.signedUrl}
                  alt={file.fileName}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0F2A1D]">{file.fileName}</p>
                  <p className="truncate text-[11px] font-semibold text-[#61715F]">oleh {file.uploadedBy}</p>
                </div>
                <ArrowUpRight size={14} className="shrink-0 text-[#375534]" />
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function TrackingDetail({
  report,
  history,
  historyLoading,
  attachments,
  attachmentsLoading,
  onClose,
}: {
  report: ReportItem;
  history: ReportStatusHistoryItem[];
  historyLoading: boolean;
  attachments: ReportAttachment[];
  attachmentsLoading: boolean;
  onClose: () => void;
}) {
  const steps = getTrackingSteps(report);
  const meta = STATUS_META[report.status];
  const mapsUrl = getGoogleMapsUrl(report);
  const evidenceAttachments = attachments.filter((file) => file.attachmentRole === "evidence");
  const resolutionAttachments = attachments.filter((file) => file.attachmentRole === "resolution");
  const slaPercent = getSlaPercent(report);

  return (
    <div className="space-y-6">
      <section className="public-dark-panel relative overflow-hidden rounded-[2.5rem] p-5 md:p-8">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#AEC3B0]/16 blur-3xl" />
        <div className="absolute -bottom-28 left-10 h-72 w-72 rounded-full bg-[#C79A3B]/12 blur-3xl" />

        <div className="relative z-10 mb-7 flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#E3EED4]/18 bg-[#F8FAEE]/10 px-3 py-1.5 font-mono text-xs font-extrabold text-[#E3EED4]">
                {report.id}
              </span>
              <CopyTicketButton ticketId={report.id} />
            </div>

            <h2 className="max-w-3xl font-sans text-3xl font-extrabold leading-tight tracking-[-0.04em] text-[#F8FAEE] md:text-5xl">
              {report.title}
            </h2>
            <p className="mt-4 max-w-2xl text-sm font-medium leading-7 text-[#E3EED4]/78">
              {meta.hint}
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[230px]">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#E3EED4]/22 bg-[#F8FAEE] px-5 text-sm font-extrabold text-[#0F2A1D] shadow-[0_16px_34px_rgba(0,0,0,0.16)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4]"
              aria-label="Tutup detail laporan"
            >
              <X size={16} />
              Tutup detail
            </button>

            <div className="rounded-[1.7rem] border border-[#E3EED4]/12 bg-[#F8FAEE]/8 p-5 backdrop-blur-xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#AEC3B0]">
                SLA Terpakai
              </p>
              <p className="mt-2 text-3xl font-black tracking-[-0.05em] text-[#F8FAEE]">
                {Math.round(slaPercent)}%
              </p>
              <p className="mt-1 text-xs font-semibold text-[#E3EED4]/72">
                {report.elapsedHours.toFixed(0)} dari {report.slaHours} jam
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: User, label: "Pelapor", value: report.submitter },
            { icon: MapPin, label: "Lokasi", value: report.location },
            { icon: Clock3, label: "Waktu Masuk", value: report.submittedAt },
            { icon: Phone, label: "Kontak", value: report.phone || "Tidak tersedia" },
          ].map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="rounded-[1.45rem] border border-[#E3EED4]/12 bg-[#F8FAEE]/8 p-4 backdrop-blur-xl"
            >
              <p className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#AEC3B0]">
                <Icon size={14} />
                {label}
              </p>
              <p className="line-clamp-3 text-sm font-bold leading-6 text-[#F8FAEE]">{value}</p>
              {label === "Lokasi" && mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-extrabold text-[#AEC3B0] hover:text-[#F8FAEE]"
                >
                  Buka Google Maps <ArrowRight size={12} />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="public-card-strong rounded-[2.3rem] p-5 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
              Progres Penanganan
            </p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#0F2A1D]">
              Timeline status laporan
            </h3>
          </div>

          {report.status === "overdue" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B85C4A]/24 bg-[#B85C4A]/10 px-4 py-2 text-xs font-extrabold text-[#82382B]">
              <AlertTriangle size={14} />
              Perlu percepatan tindak lanjut
            </div>
          ) : null}
        </div>

        <div className="mb-6 grid gap-3 md:grid-cols-4">
          {steps.map((step, index) => (
            <div
              key={step.label}
              className={[
                "relative overflow-hidden rounded-2xl border p-4 transition duration-300",
                step.done
                  ? "border-[#6B9071]/28 bg-[#E3EED4]"
                  : step.active
                    ? "border-[#C79A3B]/28 bg-[#C79A3B]/10"
                    : "border-[#6B9071]/14 bg-white/58",
              ].join(" ")}
            >
              <div className="mb-3 flex items-center justify-between">
                <div
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-full",
                    step.done
                      ? "bg-[#375534] text-[#F8FAEE]"
                      : step.active
                        ? "bg-[#C79A3B] text-[#0F2A1D]"
                        : "bg-[#E3EED4] text-[#6B9071]",
                  ].join(" ")}
                >
                  {step.done ? <CheckCircle2 size={17} /> : <Clock3 size={16} />}
                </div>
                <span className="font-mono text-[11px] font-black text-[#6B9071]">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="text-sm font-extrabold text-[#0F2A1D]">{step.label}</p>
            </div>
          ))}
        </div>

        <SLABar report={report} />
      </section>

      <section className="public-card-strong rounded-[2.3rem] p-5 md:p-8">
        <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
          Riwayat Tindak Lanjut
        </p>
        <p className="mb-5 text-sm font-medium text-[#61715F]">
          Catatan resmi dari admin atau petugas desa.
        </p>

        {historyLoading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#6B9071]/16 bg-white/58 p-4 text-sm font-bold text-[#61715F]">
            <Loader2 size={16} className="animate-spin text-[#375534]" />
            Memuat riwayat laporan...
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-2xl border border-[#6B9071]/16 bg-white/58 p-4 text-sm font-semibold text-[#61715F]">
            Belum ada catatan tindak lanjut.
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div key={item.id} className="rounded-2xl border border-[#6B9071]/16 bg-white/62 p-4">
                <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={item.status} />
                    <span className="text-xs font-bold text-[#61715F]">oleh {item.changedBy}</span>
                  </div>
                  <span className="text-xs font-bold text-[#61715F]">{item.timeLabel}</span>
                </div>
                <p className="text-sm font-semibold leading-7 text-[#0F2A1D]">{item.note}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="public-card-strong rounded-[2.3rem] p-5 md:p-8">
        <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
          Dokumentasi Laporan
        </p>
        <p className="mb-5 text-sm font-medium text-[#61715F]">
          Foto bukti dari warga dan foto penyelesaian dari petugas desa.
        </p>

        {attachmentsLoading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#6B9071]/16 bg-white/58 p-4 text-sm font-bold text-[#61715F]">
            <Loader2 size={16} className="animate-spin text-[#375534]" />
            Memuat dokumentasi laporan...
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <AttachmentGrid
              title="Foto Bukti Laporan"
              subtitle="Dokumentasi awal yang dikirim warga."
              items={evidenceAttachments}
              emptyText="Belum ada foto bukti dari warga."
            />
            <AttachmentGrid
              title="Foto Bukti Penyelesaian"
              subtitle="Dokumentasi tindak lanjut dari admin atau petugas."
              items={resolutionAttachments}
              emptyText="Belum ada foto penyelesaian dari petugas."
            />
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="public-card rounded-[2rem] p-6">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
            Deskripsi Laporan
          </p>
          <p className="text-sm font-medium leading-8 text-[#405640]">{report.description}</p>
        </div>

        <div className="public-card rounded-[2rem] p-6">
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6B9071]">
            Info Tambahan
          </p>
          <div className="space-y-3 text-sm font-semibold text-[#405640]">
            <div className="flex justify-between gap-4">
              <span>Prioritas</span>
              <span className="font-extrabold uppercase text-[#0F2A1D]">{report.priority}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Petugas</span>
              <span className="font-extrabold text-[#0F2A1D]">{report.assignedTo || "Belum ditugaskan"}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>SLA</span>
              <span className="font-extrabold text-[#0F2A1D]">{report.slaHours} jam</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>Kategori</span>
              <span className="font-extrabold text-[#0F2A1D]">{report.category}</span>
            </div>
          </div>

          <Link href="/lapor" className="btn-primary mt-6 w-full text-sm">
            Buat Laporan Lagi
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function LacakPage() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ReportItem | null>(null);
  const [results, setResults] = useState<ReportItem[]>([]);
  const [recentReports, setRecentReports] = useState<ReportItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [history, setHistory] = useState<ReportStatusHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [attachments, setAttachments] = useState<ReportAttachment[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);

  const loadRecent = async () => {
    const ticketIds = getRecentTicketIds(6);

    if (ticketIds.length === 0) {
      setRecentReports([]);
      return;
    }

    try {
      const reports = await getReportsByTicketIds(ticketIds);
      setRecentReports(reports);
    } catch (error) {
      console.error(error);
      setRecentReports([]);
    }
  };

  const closeTrackingDetail = () => {
    setSelected(null);
    setResults([]);
    setSearched(false);
    setHistory([]);
    setAttachments([]);
    setHistoryLoading(false);
    setAttachmentsLoading(false);
    setQuery("");
    window.requestAnimationFrame(() => {
      document.getElementById("tracking-search")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const openReport = async (report: ReportItem) => {
    setSelected(report);
    setHistory([]);
    setAttachments([]);
    setHistoryLoading(true);
    setAttachmentsLoading(true);

    try {
      const [historyItems, attachmentItems] = await Promise.all([
        getReportStatusHistory(report.dbId),
        getReportAttachments(report.dbId),
      ]);
      setHistory(historyItems);
      setAttachments(attachmentItems);
    } catch (error) {
      console.error(error);
      setHistory([]);
      setAttachments([]);
    } finally {
      setHistoryLoading(false);
      setAttachmentsLoading(false);
    }
  };

  useEffect(() => {
    void loadRecent();

    const reload = () => void loadRecent();
    window.addEventListener("kalipadang:recent-tickets-updated", reload);
    window.addEventListener("storage", reload);

    return () => {
      window.removeEventListener("kalipadang:recent-tickets-updated", reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  const handleSearch = async () => {
    const cleaned = query.trim();
    setSearched(true);
    setSearching(true);
    setSelected(null);
    setResults([]);

    if (!cleaned) {
      setSearching(false);
      return;
    }

    try {
      const report = await getReportByTicketId(cleaned);

      if (report) {
        setResults([report]);
        await openReport(report);
      } else {
        setSelected(null);
        setResults([]);
      }
    } catch (error) {
      console.error(error);
      setSelected(null);
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const hasResults = searched && results.length > 0;
  const summary = useMemo(() => (selected ? STATUS_META[selected.status] : null), [selected]);

  return (
    <>
      <Navbar />
      <main className="public-section soft-noise nature-grid min-h-screen pb-20">
        <TrackHero />

        <div className="mx-auto max-w-7xl space-y-10 px-4 md:px-6">
          <SearchPanel
            query={query}
            setQuery={setQuery}
            searching={searching}
            onSearch={handleSearch}
            recentReports={recentReports}
            onOpen={openReport}
          />

          {summary && selected ? (
            <section className="public-card-strong rounded-[2rem] p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#6B9071]">
                    Status ditemukan
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#0F2A1D]">{summary.label}</h2>
                  <p className="mt-1 text-sm font-medium text-[#61715F]">{summary.hint}</p>
                </div>
                <div className="hidden" aria-hidden="true" />
              </div>
            </section>
          ) : null}

          {searching ? (
            <div className="public-card rounded-[2rem] p-8 text-center">
              <Loader2 size={28} className="mx-auto mb-3 animate-spin text-[#375534]" />
              <p className="font-bold text-[#61715F]">Sedang mencari laporan...</p>
            </div>
          ) : null}

          {!searching && searched && !hasResults ? (
            <div className="public-card rounded-[2rem] p-8 text-center">
              <AlertTriangle size={28} className="mx-auto mb-3 text-[#C79A3B]" />
              <p className="mb-2 text-lg font-extrabold text-[#0F2A1D]">Laporan belum ketemu</p>
              <p className="mx-auto max-w-md text-sm font-medium leading-7 text-[#61715F]">
                Pastikan ID tiket benar. Kalau baru saja kirim laporan, cek lagi nomor tiket yang muncul setelah submit.
              </p>
            </div>
          ) : null}

          {!searching && hasResults && !selected ? (
            <section className="mx-auto max-w-5xl space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#61715F]">
                <Info size={16} className="text-[#375534]" />
                Ditemukan {results.length} hasil.
              </div>
              <div className="grid gap-3">
                {results.map((report) => (
                  <ResultCard key={report.id} report={report} onOpen={openReport} />
                ))}
              </div>
            </section>
          ) : null}

          {selected ? (
            <TrackingDetail
              report={selected}
              history={history}
              historyLoading={historyLoading}
              attachments={attachments}
              attachmentsLoading={attachmentsLoading}
              onClose={closeTrackingDetail}
            />
          ) : (
            <section className="grid gap-4 lg:grid-cols-3">
              {[
                {
                  icon: Ticket,
                  title: "Simpan nomor tiket",
                  text: "Nomor tiket muncul setelah laporan berhasil dikirim melalui halaman Buat Laporan.",
                },
                {
                  icon: Layers3,
                  title: "Baca progres bertahap",
                  text: "Status laporan ditampilkan dari masuk, diverifikasi, diproses, hingga selesai.",
                },
                {
                  icon: CheckCircle2,
                  title: "Cek bukti penyelesaian",
                  text: "Jika admin mengunggah dokumentasi, warga dapat melihat bukti tindak lanjutnya.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="group public-card-strong cursor-default rounded-[2rem] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#375534]/34 hover:bg-[#FFFFF8] hover:shadow-[0_28px_76px_rgba(15,42,29,0.14)]"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534] transition duration-300 group-hover:bg-[#375534] group-hover:text-[#F8FAEE]">
                    <Icon size={22} className="transition duration-300 group-hover:scale-110" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0F2A1D]">{title}</h3>
                  <p className="mt-2 text-sm font-semibold leading-7 text-[#61715F]">{text}</p>
                </div>
              ))}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
