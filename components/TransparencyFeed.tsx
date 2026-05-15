"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Filter,
  ImageIcon,
  Layers3,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Shield,
  X,
} from "lucide-react";

import {
  getPublicResolvedReports,
  getReportAttachments,
  type ReportAttachment,
  type ReportItem,
} from "@/lib/reportService";

type TransparencyFeedProps = {
  sectionId?: string;
};

type TransparencyFeedItem = ReportItem & {
  resolutionAttachments: ReportAttachment[];
  coverUrl?: string;
};

type FeedSummary = {
  total: number;
  categoryCount: number;
  avgHours: number;
  proofCount: number;
};

const FALLBACK_CATEGORY = "Lainnya";

function getTimeValue(value?: string): number | null {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function getResolvedHours(report: ReportItem): number {
  if (typeof report.elapsedHours === "number" && report.elapsedHours > 0) {
    return Math.round(report.elapsedHours);
  }

  const created = getTimeValue(report.createdAt) ?? getTimeValue(report.submittedAt);
  const updated = getTimeValue(report.updatedAt);

  if (!created) return 0;

  const end = updated && updated > created ? updated : Date.now();
  return Math.max(1, Math.round((end - created) / 3600000));
}

function getResolvedDuration(report: ReportItem): string {
  const hours = getResolvedHours(report);

  if (!hours) return "belum tercatat";
  if (hours < 24) return `${hours} jam`;

  const days = Math.max(1, Math.round(hours / 24));
  if (days < 30) return `${days} hari`;

  const months = Math.max(1, Math.round(days / 30));
  return `${months} bulan`;
}

function formatDate(value?: string): string {
  if (!value) return "Tanggal belum tersedia";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function createMapUrl(item: ReportItem): string | null {
  if (typeof item.latitude === "number" && typeof item.longitude === "number") {
    return `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`;
  }

  if (item.location) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`;
  }

  return null;
}

function summarize(items: TransparencyFeedItem[]): FeedSummary {
  const categories = new Set(items.map((item) => item.category || FALLBACK_CATEGORY));
  const proofCount = items.reduce((total, item) => total + item.resolutionAttachments.length, 0);
  const totalHours = items.reduce((total, item) => total + getResolvedHours(item), 0);

  return {
    total: items.length,
    categoryCount: categories.size,
    avgHours: items.length ? Math.max(1, Math.round(totalHours / items.length)) : 0,
    proofCount,
  };
}

function EmptyState() {
  return (
    <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#375534]/24 bg-[#FFFFF8] p-8 text-center shadow-[0_18px_58px_rgba(15,42,29,0.08)] md:p-10">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
        <CheckCircle2 size={26} />
      </div>
      <h3 className="font-sans text-2xl font-black tracking-[-0.04em] text-[#0F2A1D]">
        Belum ada laporan publik
      </h3>
      <p className="mx-auto mt-3 max-w-xl text-sm font-semibold leading-7 text-[#61715F]">
        Laporan akan muncul setelah admin menandai laporan sebagai selesai dan layak ditampilkan.
      </p>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#B85C4A]/28 bg-[#FFFFF8] p-8 text-center shadow-[0_18px_58px_rgba(15,42,29,0.08)] md:p-10">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B85C4A]/10 text-[#82382B]">
        <AlertCircle size={26} />
      </div>
      <h3 className="font-sans text-2xl font-black tracking-[-0.04em] text-[#0F2A1D]">
        Feed belum bisa dimuat
      </h3>
      <p className="mx-auto mt-3 max-w-xl text-sm font-semibold leading-7 text-[#61715F]">
        Coba muat ulang untuk mengambil data transparansi terbaru.
      </p>
      <button type="button" onClick={onRetry} className="btn-outline mt-6">
        <RefreshCw size={16} />
        Muat Ulang
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-[2rem] border border-[#6B9071]/16 bg-white/78 p-4">
          <div className="h-52 animate-pulse rounded-[1.5rem] bg-[#E3EED4]" />
          <div className="space-y-3 p-3">
            <div className="h-4 w-32 animate-pulse rounded-full bg-[#D7E3C7]" />
            <div className="h-6 w-4/5 animate-pulse rounded-full bg-[#D7E3C7]" />
            <div className="h-4 w-full animate-pulse rounded-full bg-[#E3EED4]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-[1.5rem] border border-[#375534]/24 bg-[#FFFFF8] p-4 shadow-[0_18px_54px_rgba(15,42,29,0.12)]">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
        {icon}
      </div>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#58785C]">{label}</p>
      <p className="mt-2 font-sans text-2xl font-extrabold tracking-[-0.035em] text-[#0F2A1D]">{value}</p>
      <p className="mt-2 text-xs font-semibold leading-5 text-[#4F664E]">{helper}</p>
    </div>
  );
}

function FilterChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-extrabold transition duration-300",
        active
          ? "border-[#0F2A1D] bg-[#0F2A1D] text-[#F8FAEE] shadow-[0_14px_30px_rgba(15,42,29,0.18)]"
          : "border-[#375534]/24 bg-[#FFFFF8] text-[#375534] shadow-[0_10px_28px_rgba(15,42,29,0.06)] hover:border-[#375534]/45 hover:bg-[#E3EED4]",
      ].join(" ")}
    >
      {label}
      {typeof count === "number" ? (
        <span className={active ? "text-[#E3EED4]" : "text-[#6B9071]"}>
          {count}
        </span>
      ) : null}
    </button>
  );
}

function FeedCard({
  item,
  onOpen,
}: {
  item: TransparencyFeedItem;
  onOpen: (item: TransparencyFeedItem) => void;
}) {
  const duration = getResolvedDuration(item);

  return (
    <article className="group overflow-hidden rounded-[2rem] border border-[#375534]/24 bg-[#FFFFF8] p-3 shadow-[0_22px_70px_rgba(15,42,29,0.13)] transition duration-300 hover:-translate-y-1 hover:bg-[#FFFFF8]">
      <div className="relative h-52 overflow-hidden rounded-[1.55rem] border border-[#375534]/14 bg-[#E3EED4] md:h-56">
        {item.coverUrl ? (
          <img
            src={item.coverUrl}
            alt={item.title}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[#6B9071]">
            <ImageIcon size={38} />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1D]/50 via-transparent to-transparent" />

        <div className="absolute left-4 top-4 rounded-full border border-white/45 bg-[#F8FAEE]/92 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[#375534] backdrop-blur-md">
          Selesai
        </div>

        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
          <span className="min-w-0 truncate rounded-full bg-[#0F2A1D]/68 px-3 py-1.5 text-xs font-bold text-[#F8FAEE] backdrop-blur-md">
            {item.category || FALLBACK_CATEGORY}
          </span>
          <span className="shrink-0 rounded-full border border-white/20 bg-[#F8FAEE]/18 px-3 py-1.5 text-xs font-bold text-[#F8FAEE] backdrop-blur-md">
            {item.resolutionAttachments.length} bukti
          </span>
        </div>
      </div>

      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold text-[#61715F]">
          <span className="rounded-full bg-[#E3EED4] px-3 py-1.5 text-[#375534]">
            {duration}
          </span>
          <span className="rounded-full bg-[#F8FAEE] px-3 py-1.5">
            {formatDate(item.updatedAt || item.createdAt)}
          </span>
        </div>

        <h3 className="line-clamp-2 font-sans text-lg font-extrabold leading-snug tracking-[-0.02em] text-[#0F2A1D]">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm font-semibold leading-7 text-[#4F664E]">
          {item.description}
        </p>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#6B9071]/14 pt-4">
          <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-[#375534]">
            <MapPin size={15} className="shrink-0" />
            <span className="truncate">{item.location || "Lokasi belum diisi"}</span>
          </span>

          <button
            type="button"
            onClick={() => onOpen(item)}
            className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-sm font-black text-[#375534] transition hover:bg-[#E3EED4] hover:text-[#0F2A1D]"
          >
            Detail
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

function DetailModal({
  item,
  onClose,
}: {
  item: TransparencyFeedItem;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);

  const mapUrl = createMapUrl(item);
  const images = item.resolutionAttachments
    .map((file) => ({
      id: file.id,
      url: file.signedUrl,
      name: file.fileName,
    }))
    .filter((file) => Boolean(file.url));

  const activeImage = images[imageIndex];

  useEffect(() => {
    setImageIndex(0);
    setFullImageUrl(null);
  }, [item.id]);

  const copyTicket = async () => {
    try {
      await navigator.clipboard.writeText(item.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const goPrevious = () => {
    if (images.length === 0) return;
    setImageIndex((current) => (current - 1 + images.length) % images.length);
  };

  const goNext = () => {
    if (images.length === 0) return;
    setImageIndex((current) => (current + 1) % images.length);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F2A1D]/58 p-3 backdrop-blur-md md:p-6">
      <button
        type="button"
        aria-label="Tutup detail laporan"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <article className="relative z-10 grid h-[92dvh] w-full max-w-[1040px] grid-rows-[42%_58%] overflow-hidden rounded-[2rem] border border-[#6B9071]/18 bg-[#F8FAEE] shadow-[0_40px_120px_rgba(15,42,29,0.34)] md:h-[82dvh] md:max-h-[720px] md:grid-cols-[0.92fr_1fr] md:grid-rows-none">
        <div className="relative h-full min-h-0 overflow-hidden bg-[#E3EED4]">
          {activeImage ? (
            <>
              <img
                src={activeImage.url}
                alt={activeImage.name || item.title}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <button
                type="button"
                onClick={() => setFullImageUrl(activeImage.url)}
                className="absolute inset-0 z-10"
                aria-label="Lihat gambar penuh"
              />
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-[#6B9071]">
              <ImageIcon size={52} />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0F2A1D]/48 to-transparent p-5">
            <span className="inline-flex rounded-full border border-white/30 bg-[#F8FAEE]/92 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.13em] text-[#375534] backdrop-blur-md">
              Selesai & Dipublikasikan
            </span>
          </div>

          {images.length > 1 ? (
            <>
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-between px-4 md:px-5">
                <button
                  type="button"
                  onClick={goPrevious}
                  className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#F8FAEE] text-xl font-black leading-none text-[#0F2A1D] shadow-[0_12px_34px_rgba(15,42,29,0.22)] transition hover:bg-[#E3EED4]"
                  aria-label="Gambar sebelumnya"
                >
                  &lt;
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#F8FAEE] text-xl font-black leading-none text-[#0F2A1D] shadow-[0_12px_34px_rgba(15,42,29,0.22)] transition hover:bg-[#E3EED4]"
                  aria-label="Gambar berikutnya"
                >
                  &gt;
                </button>
              </div>
              <div className="pointer-events-none absolute right-4 top-4 z-30 rounded-full border border-white/24 bg-[#0F2A1D]/68 px-3 py-1.5 text-xs font-black text-[#F8FAEE] backdrop-blur-md">
                {imageIndex + 1} / {images.length}
              </div>
            </>
          ) : null}
        </div>

        <div className="min-h-0 overflow-y-auto p-5 md:p-8">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#6B9071]">
                Ringkasan Tindak Lanjut
              </p>
              <h3 className="mt-2 line-clamp-2 font-sans text-2xl font-extrabold leading-snug tracking-[-0.03em] text-[#0F2A1D] md:text-[1.85rem]">
                {item.title}
              </h3>
            </div>

            <button
              type="button"
              aria-label="Tutup detail"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#6B9071]/20 bg-[#F8FAEE] text-[#375534] transition hover:bg-[#E3EED4] hover:text-[#0F2A1D]"
            >
              <X size={18} />
            </button>
          </div>

          <p className="text-sm font-semibold leading-7 text-[#61715F]">
            {item.description || "Belum ada deskripsi tambahan."}
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.35rem] border border-[#375534]/22 bg-[#E3EED4] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">Nomor Tiket</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="font-mono text-sm font-extrabold text-[#0F2A1D]">{item.id}</p>
                <button
                  type="button"
                  onClick={copyTicket}
                  className="rounded-full bg-[#F8FAEE] p-2 text-[#375534] transition hover:bg-[#0F2A1D] hover:text-[#F8FAEE]"
                  aria-label="Salin nomor tiket"
                >
                  <Copy size={14} />
                </button>
              </div>
              {copied ? <p className="mt-2 text-xs font-bold text-[#375534]">Nomor tiket disalin.</p> : null}
            </div>

            <div className="rounded-[1.35rem] border border-[#375534]/22 bg-[#E3EED4] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">Durasi</p>
              <p className="mt-2 text-xl font-extrabold text-[#0F2A1D]">{getResolvedDuration(item)}</p>
            </div>

            <div className="rounded-[1.35rem] border border-[#375534]/22 bg-[#E3EED4] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">Kategori</p>
              <p className="mt-2 text-sm font-extrabold leading-6 text-[#0F2A1D]">{item.category || FALLBACK_CATEGORY}</p>
            </div>

            <div className="rounded-[1.35rem] border border-[#375534]/22 bg-[#E3EED4] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">Bukti</p>
              <p className="mt-2 text-sm font-extrabold leading-6 text-[#0F2A1D]">
                {item.resolutionAttachments.length} file dokumentasi
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-[1.35rem] border border-[#375534]/22 bg-[#FFFFF8] p-4">
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">
              <MapPin size={14} />
              Lokasi
            </p>
            <p className="mt-2 text-sm font-bold leading-7 text-[#0F2A1D]">
              {item.location || "Lokasi belum diisi"}
            </p>
          </div>

          {images.length > 1 ? (
            <div className="mt-5">
              <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.13em] text-[#6B9071]">
                Galeri Bukti
              </p>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((file, index) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setImageIndex(index)}
                    className={[
                      "h-16 w-16 shrink-0 overflow-hidden rounded-2xl border transition",
                      imageIndex === index
                        ? "border-[#0F2A1D] ring-2 ring-[#6B9071]/24"
                        : "border-[#6B9071]/16",
                    ].join(" ")}
                    aria-label={`Pilih gambar ${index + 1}`}
                  >
                    <img src={file.url} alt={file.name} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href="/lacak" className="btn-primary">
              Lacak Nomor Tiket
              <ArrowUpRight size={16} />
            </a>
            {mapUrl ? (
              <a href={mapUrl} target="_blank" rel="noreferrer" className="btn-outline">
                Buka Lokasi
                <ExternalLink size={16} />
              </a>
            ) : null}
          </div>
        </div>
      </article>

      {fullImageUrl ? (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0F2A1D]/82 p-4 backdrop-blur-md">
          <button
            type="button"
            aria-label="Tutup gambar penuh"
            className="absolute inset-0 cursor-default"
            onClick={() => setFullImageUrl(null)}
          />
          <button
            type="button"
            onClick={() => setFullImageUrl(null)}
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#F8FAEE] text-[#0F2A1D] shadow-xl"
            aria-label="Tutup gambar"
          >
            <X size={18} />
          </button>
          <img
            src={fullImageUrl}
            alt="Bukti laporan ukuran penuh"
            className="relative z-10 max-h-[88vh] max-w-[94vw] rounded-[1.5rem] object-contain shadow-[0_30px_100px_rgba(0,0,0,0.35)]"
          />
        </div>
      ) : null}
    </div>
  );
}

export default function TransparencyFeed({ sectionId = "feed-transparansi-section" }: TransparencyFeedProps) {
  const [items, setItems] = useState<TransparencyFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [query, setQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<TransparencyFeedItem | null>(null);

  const loadReports = async () => {
    setLoading(true);
    setError(false);

    try {
      const reports = await getPublicResolvedReports(12);
      const enriched = await Promise.all(
        reports.map(async (report) => {
          try {
            const attachments = await getReportAttachments(report.dbId);
            const resolutionAttachments = attachments.filter(
              (file) => file.attachmentRole === "resolution"
            );

            return {
              ...report,
              resolutionAttachments,
              coverUrl: resolutionAttachments[0]?.signedUrl,
            };
          } catch {
            return {
              ...report,
              resolutionAttachments: [],
              coverUrl: undefined,
            };
          }
        })
      );

      setItems(enriched);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReports();
  }, []);

  useEffect(() => {
    if (!selectedItem) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedItem(null);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedItem]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();

    items.forEach((item) => {
      const category = item.category || FALLBACK_CATEGORY;
      counts.set(category, (counts.get(category) ?? 0) + 1);
    });

    return counts;
  }, [items]);

  const categories = useMemo(
    () => ["Semua", ...Array.from(categoryCounts.keys()).sort((a, b) => a.localeCompare(b))],
    [categoryCounts]
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return items.filter((item) => {
      const category = item.category || FALLBACK_CATEGORY;
      const matchCategory = activeCategory === "Semua" || category === activeCategory;
      const haystack = `${item.title} ${item.description} ${item.location} ${category}`.toLowerCase();
      const matchQuery = normalizedQuery.length === 0 || haystack.includes(normalizedQuery);

      return matchCategory && matchQuery;
    });
  }, [activeCategory, items, query]);

  const summary = useMemo(() => summarize(items), [items]);

  return (
    <section
      id={sectionId}
      className="relative overflow-hidden bg-[#F8FAEE] px-4 py-16 md:px-6 md:py-24"
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.38] [background-image:linear-gradient(rgba(55,85,52,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(55,85,52,0.07)_1px,transparent_1px)] [background-size:42px_42px]" />
      <div className="pointer-events-none absolute left-0 top-16 h-80 w-80 rounded-full bg-[#AEC3B0]/16 blur-3xl" />
      <div className="pointer-events-none absolute bottom-24 right-0 h-96 w-96 rounded-full bg-[#C79A3B]/8 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">
        <div className="mb-10 grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/24 bg-[#F8FAEE]/82 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#375534] shadow-sm backdrop-blur-md">
              <Shield size={13} />
              Feed Transparansi
            </div>

            <h2 className="max-w-xl font-sans text-[2rem] font-bold leading-[1.22] tracking-[-0.025em] text-[#0F2A1D] sm:text-[2.25rem] lg:text-[2.65rem]">
              Bukti tindak lanjut yang bisa dipantau warga.
            </h2>

            <p className="mt-4 max-w-2xl text-sm font-semibold leading-7 text-[#4F664E] md:text-base">
              Laporan selesai ditampilkan sebagai arsip publik, tanpa membuka data pribadi pelapor.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryCard
              icon={<CheckCircle2 size={20} />}
              label="Laporan Publik"
              value={summary.total.toString()}
              helper="Laporan selesai yang tampil untuk warga."
            />
            <SummaryCard
              icon={<Camera size={20} />}
              label="Bukti Foto"
              value={summary.proofCount.toString()}
              helper="Dokumentasi penyelesaian dari petugas/admin."
            />
            <SummaryCard
              icon={<Layers3 size={20} />}
              label="Kategori"
              value={summary.categoryCount.toString()}
              helper="Ragam laporan yang sudah ditangani."
            />
            <SummaryCard
              icon={<BarChart3 size={20} />}
              label="Rata-rata"
              value={summary.avgHours ? `${summary.avgHours}j` : "-"}
              helper="Estimasi durasi tindak lanjut dari data publik."
            />
          </div>
        </div>

        <div className="mb-8 rounded-[2rem] border border-[#375534]/24 bg-[#FFFFF8] p-4 shadow-[0_22px_70px_rgba(15,42,29,0.12)] md:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B9071]" size={18} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari laporan berdasarkan judul, lokasi, atau kategori..."
                className="input-public min-h-[52px] rounded-full border-[#375534]/28 bg-[#FFFFF8] pl-12 pr-4 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-full border border-[#375534]/22 bg-[#E3EED4] px-4 py-3 text-xs font-bold text-[#61715F]">
              <Filter size={15} className="text-[#375534]" />
              {filteredItems.length} laporan tampil
            </div>

            <button
              type="button"
              onClick={loadReports}
              disabled={loading}
              className="btn-outline shrink-0"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Perbarui
            </button>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => (
              <FilterChip
                key={category}
                label={category}
                active={activeCategory === category}
                count={category === "Semua" ? items.length : categoryCounts.get(category)}
                onClick={() => setActiveCategory(category)}
              />
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState onRetry={loadReports} />
        ) : items.length === 0 ? (
          <EmptyState />
        ) : filteredItems.length === 0 ? (
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#375534]/24 bg-[#FFFFF8] p-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
              <Search size={24} />
            </div>
            <h3 className="font-sans text-2xl font-black tracking-[-0.04em] text-[#0F2A1D]">
              Laporan tidak ditemukan
            </h3>
            <p className="mt-3 text-sm font-semibold leading-7 text-[#61715F]">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => (
              <FeedCard key={item.id} item={item} onOpen={setSelectedItem} />
            ))}
          </div>
        )}
      </div>

      {selectedItem ? (
        <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      ) : null}
    </section>
  );
}
