import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileSearch,
  MapPin,
  ShieldCheck,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import TransparencyFeed from "@/components/TransparencyFeed";

export const metadata = {
  title: "Feed Transparansi · Kalipadang SmartResponse",
  description:
    "Lihat laporan publik yang sudah diselesaikan oleh pemerintah Desa Kalipadang.",
};

const principles = [
  {
    icon: ShieldCheck,
    title: "Data pribadi tetap aman",
    description:
      "Feed publik tidak menampilkan nomor WhatsApp, identitas sensitif, atau detail pribadi pelapor.",
  },
  {
    icon: FileSearch,
    title: "Status tetap bisa dicek",
    description:
      "Warga tetap bisa menggunakan nomor tiket untuk melihat progres laporan secara pribadi.",
  },
  {
    icon: BarChart3,
    title: "Bukti kerja lebih jelas",
    description:
      "Laporan yang selesai bisa ditampilkan sebagai bukti tindak lanjut desa kepada warga.",
  },
];

const process = [
  {
    title: "Laporan masuk",
    description: "Warga mengirim laporan melalui formulir.",
  },
  {
    title: "Admin memeriksa",
    description: "Laporan dicek dan dipilah berdasarkan kebutuhan.",
  },
  {
    title: "Laporan diproses",
    description: "Petugas menindaklanjuti laporan di lapangan.",
  },
  {
    title: "Hasil ditampilkan",
    description: "Laporan selesai dapat masuk feed transparansi.",
  },
];

function HeroTransparansi() {
  return (
    <section className="public-section nature-grid relative flex min-h-screen items-center overflow-hidden px-4 pb-20 pt-32 md:px-6 md:pb-24 md:pt-36">
      <div className="pointer-events-none absolute left-[-8rem] top-24 h-72 w-72 rounded-full bg-[#AEC3B0]/24 blur-3xl" />
      <div className="pointer-events-none absolute right-[-10rem] bottom-10 h-96 w-96 rounded-full bg-[#6B9071]/12 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/24 bg-[#F8FAEE]/86 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.20em] text-[#375534] shadow-sm backdrop-blur-md">
            <ShieldCheck size={14} />
            Transparansi Pelayanan
          </div>

          <h1 className="max-w-2xl font-sans text-[clamp(2.35rem,4.8vw,4.65rem)] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#0F2A1D]">
            Laporan selesai, bukti lebih jelas.
          </h1>

          <p className="mt-5 max-w-xl text-sm font-semibold leading-7 text-[#61715F] md:text-base">
            Warga bisa melihat laporan yang sudah ditindaklanjuti tanpa membuka data pribadi pelapor.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#feed-transparansi-section" className="btn-primary">
              Lihat Feed Laporan
              <ArrowRight size={17} />
            </a>
            <Link href="/lacak" className="btn-outline">
              Lacak Laporan
              <FileSearch size={17} />
            </Link>
          </div>

          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
            {[
              { value: "Selesai", label: "Laporan yang sudah ditangani" },
              { value: "Bukti", label: "Dokumentasi tindak lanjut" },
              { value: "Aman", label: "Data pribadi tidak dibuka" },
            ].map((item) => (
              <div
                key={item.value}
                className="rounded-[1.35rem] border border-[#6B9071]/18 bg-[#F8FAEE]/78 p-4 shadow-[0_14px_38px_rgba(15,42,29,0.07)] backdrop-blur-xl"
              >
                <p className="text-lg font-black tracking-[-0.04em] text-[#0F2A1D]">{item.value}</p>
                <p className="mt-1 text-[11px] font-bold leading-5 text-[#61715F]">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="rounded-[2.4rem] border border-[#AEC3B0]/42 bg-[#0F2A1D] p-4 shadow-[0_34px_100px_rgba(15,42,29,0.22)] md:p-5">
            <div className="relative h-[430px] overflow-hidden rounded-[2rem] border border-[#E3EED4]/18 bg-[#F8FAEE]/8 md:h-[500px]">
              <img
                src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1300&q=85"
                alt="Ilustrasi lingkungan desa untuk halaman transparansi"
                className="h-full w-full object-cover opacity-92"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1D]/78 via-[#0F2A1D]/22 to-transparent" />

              <div className="absolute left-5 top-5 rounded-full border border-white/24 bg-[#F8FAEE]/92 px-4 py-2 text-xs font-extrabold text-[#0F2A1D] backdrop-blur-md">
                Arsip Publik
              </div>

              <div className="absolute bottom-5 left-5 right-5 rounded-[1.5rem] border border-white/18 bg-[#0F2A1D]/70 p-5 text-[#F8FAEE] backdrop-blur-xl">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#AEC3B0]">
                  Contoh informasi publik
                </p>
                <h2 className="mt-2 max-w-xl font-sans text-xl font-extrabold leading-snug tracking-[-0.025em] md:text-2xl">
                  Jalan lingkungan diperbaiki setelah laporan warga.
                </h2>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#F8FAEE]/12 p-3">
                    <Clock3 size={16} className="mb-2 text-[#AEC3B0]" />
                    <p className="text-xs font-bold text-[#E3EED4]/88">Durasi tercatat</p>
                  </div>
                  <div className="rounded-2xl bg-[#F8FAEE]/12 p-3">
                    <MapPin size={16} className="mb-2 text-[#AEC3B0]" />
                    <p className="text-xs font-bold text-[#E3EED4]/88">Lokasi umum</p>
                  </div>
                  <div className="rounded-2xl bg-[#F8FAEE]/12 p-3">
                    <CheckCircle2 size={16} className="mb-2 text-[#AEC3B0]" />
                    <p className="text-xs font-bold text-[#E3EED4]/88">Status selesai</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustSection() {
  return (
    <section className="public-section px-4 py-16 md:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
          <div>
            <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-[#6B9071]">
              Prinsip Transparansi
            </p>
            <h2 className="max-w-xl font-sans text-2xl font-extrabold leading-[1.14] tracking-[-0.035em] text-[#0F2A1D] md:text-4xl">
              Terbuka untuk warga, tetap aman untuk pelapor.
            </h2>
            <p className="mt-5 text-sm font-semibold leading-8 text-[#61715F]">
              Feed ini menampilkan informasi yang perlu diketahui warga tanpa membuka data pribadi.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="group public-card-strong rounded-[2rem] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_80px_rgba(15,42,29,0.14)]"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534] transition duration-300 group-hover:bg-[#375534] group-hover:text-[#F8FAEE]">
                  <Icon size={21} />
                </div>
                <h3 className="text-base font-extrabold leading-snug tracking-[-0.02em] text-[#0F2A1D]">
                  {title}
                </h3>
                <p className="mt-3 text-sm font-semibold leading-7 text-[#61715F]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PublicationFlow() {
  return (
    <section className="px-4 py-16 md:px-6 md:py-24">
      <div className="mx-auto max-w-7xl rounded-[2.4rem] border border-[#6B9071]/18 bg-[#F8FAEE]/78 p-6 shadow-[0_24px_80px_rgba(15,42,29,0.09)] backdrop-blur-xl md:p-9">
        <div className="mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-[#6B9071]">
              Alur Publikasi
            </p>
            <h2 className="max-w-3xl font-sans text-2xl font-extrabold leading-[1.14] tracking-[-0.035em] text-[#0F2A1D] md:text-4xl">
              Dari laporan masuk sampai tampil di feed.
            </h2>
          </div>
          <p className="max-w-xl text-sm font-semibold leading-7 text-[#61715F]">
            Laporan tampil di feed setelah selesai diproses dan disetujui admin.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {process.map((item, index) => (
            <div key={item.title} className="rounded-[1.7rem] border border-[#6B9071]/16 bg-white/62 p-5">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F2A1D] text-sm font-black text-[#F8FAEE] shadow-[0_14px_30px_rgba(15,42,29,0.18)]">
                {String(index + 1).padStart(2, "0")}
              </div>
              <h3 className="text-base font-extrabold text-[#0F2A1D]">{item.title}</h3>
              <p className="mt-2 text-sm font-semibold leading-7 text-[#61715F]">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function TransparansiPage() {
  return (
    <>
      <Navbar />
      <main className="public-shell">
        <HeroTransparansi />
        <TrustSection />
        <TransparencyFeed sectionId="feed-transparansi-section" />
        <PublicationFlow />
      </main>
    </>
  );
}
