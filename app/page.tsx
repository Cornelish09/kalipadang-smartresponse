import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  CircleDotDashed,
  Clock3,
  Eye,
  FileCheck2,
  FileText,
  HeartHandshake,
  Leaf,
  LineChart,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Route,
  Shield,
  ShieldCheck,
  Sparkles,
  Sprout,
  TimerReset,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import HeroSection from "@/components/HeroSection";
import Navbar from "@/components/Navbar";

type FeatureItem = {
  icon: LucideIcon;
  title: string;
  description: string;
  stat: string;
};

type StepItem = {
  num: string;
  title: string;
  desc: string;
  icon: LucideIcon;
};

const features: FeatureItem[] = [
  {
    icon: TimerReset,
    title: "Respons lebih cepat",
    description:
      "Laporan warga otomatis masuk sebagai tiket, sehingga admin desa dapat memilah prioritas tanpa kehilangan konteks masalah.",
    stat: "Tiket otomatis",
  },
  {
    icon: ShieldCheck,
    title: "Data lebih tertib",
    description:
      "Identitas, kategori, lokasi, foto bukti, dan status laporan tersusun rapi agar proses tindak lanjut lebih mudah diaudit.",
    stat: "Riwayat tercatat",
  },
  {
    icon: Eye,
    title: "Transparansi publik",
    description:
      "Laporan yang selesai dapat ditampilkan dalam feed publik, sehingga warga melihat bukti penyelesaian secara lebih jelas.",
    stat: "Bukti terbuka",
  },
];

const serviceScopes = [
  "Infrastruktur jalan dan drainase",
  "Kebersihan lingkungan desa",
  "Lampu jalan dan fasilitas umum",
  "Aspirasi pelayanan warga",
  "Dokumentasi penyelesaian laporan",
  "Pelacakan status dengan nomor tiket",
];

const steps: StepItem[] = [
  {
    num: "01",
    title: "Warga membuat laporan",
    desc: "Isi identitas, kategori, judul, deskripsi, lokasi, dan unggah foto bukti bila tersedia.",
    icon: FileText,
  },
  {
    num: "02",
    title: "Admin memverifikasi",
    desc: "Laporan dicek, diprioritaskan berdasarkan urgensi, lalu diteruskan kepada petugas yang sesuai.",
    icon: BadgeCheck,
  },
  {
    num: "03",
    title: "Petugas menindaklanjuti",
    desc: "Progres dicatat, status diperbarui, dan bukti penyelesaian dapat diunggah oleh admin desa.",
    icon: UsersRound,
  },
  {
    num: "04",
    title: "Warga memantau hasil",
    desc: "Nomor tiket dipakai untuk melihat status, riwayat proses, dan dokumentasi laporan selesai.",
    icon: FileCheck2,
  },
];

const impactMetrics = [
  { value: "1", label: "nomor tiket untuk setiap laporan", icon: CircleDotDashed },
  { value: "3", label: "langkah inti saat membuat laporan", icon: Route },
  { value: "24j", label: "arah respons awal laporan prioritas", icon: Clock3 },
  { value: "Publik", label: "feed laporan yang sudah selesai", icon: Activity },
];

function SectionLabel({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/24 bg-[#F8FAEE]/80 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#375534] shadow-sm backdrop-blur-xl">
      <Icon size={13} />
      {children}
    </div>
  );
}

function FeaturesSection() {
  return (
    <section id="alasan-section" className="public-section soft-noise px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-end">
          <div>
            <SectionLabel icon={Sparkles}>Mengapa sistem ini dibuat</SectionLabel>
            <h2 className="text-balance font-serif max-w-2xl text-4xl font-bold leading-[1.02] tracking-[-0.055em] text-[#0F2A1D] md:text-6xl">
              Pelayanan desa yang lebih jelas, manusiawi, dan mudah dipantau.
            </h2>
          </div>
          <div className="rounded-[2rem] border border-[#6B9071]/18 bg-[#F8FAEE]/70 p-6 shadow-[0_20px_70px_rgba(15,42,29,0.08)] backdrop-blur-xl">
            <p className="text-base font-semibold leading-8 text-[#4F664E]">
              Kalipadang SmartResponse dirancang sebagai pintu layanan digital yang sederhana: warga melapor, admin mencatat, petugas menindaklanjuti, dan hasilnya dapat dipantau tanpa alur yang membingungkan.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description, stat }) => (
            <article
              key={title}
              className="group public-card-strong relative overflow-hidden rounded-[2.2rem] p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_90px_rgba(15,42,29,0.16)]"
            >
              <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#AEC3B0]/20 transition-transform duration-500 group-hover:scale-125" />
              <div className="relative z-10">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-[1.45rem] bg-[#0F2A1D] text-[#E3EED4] shadow-[0_18px_36px_rgba(15,42,29,0.20)] transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon size={25} />
                </div>
                <div className="mb-4 inline-flex rounded-full bg-[#E3EED4]/82 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#375534]">
                  {stat}
                </div>
                <h3 className="text-2xl font-black tracking-[-0.04em] text-[#0F2A1D]">{title}</h3>
                <p className="mt-3 text-sm font-semibold leading-7 text-[#61715F]">{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ServiceScopeSection() {
  return (
    <section className="section-soft leaf-pattern px-4 py-20 md:px-6 md:py-28">
      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
        <div className="public-dark-panel rounded-[2.7rem] p-7 md:p-10">
          <div className="relative z-10 flex h-full flex-col justify-between gap-10">
            <div>
              <SectionLabel icon={Leaf}>Ruang lingkup layanan</SectionLabel>
              <h2 className="font-serif text-4xl font-bold leading-tight tracking-[-0.045em] text-[#F8FAEE] md:text-5xl">
                Semua laporan desa, dicatat di satu tempat.
              </h2>
              <p className="mt-5 text-sm font-semibold leading-7 text-[#E3EED4]/84">
                Warga cukup kirim laporan. Admin desa bisa mengecek, memproses, dan menampilkan hasil tindak lanjut.
              </p>
            </div>

            <Link
              href="/lapor"
              className="inline-flex h-14 w-fit items-center justify-center gap-3 rounded-full border border-[#F8FAEE]/70 bg-[#F8FAEE] px-7 text-sm font-black text-[#0F2A1D] shadow-[0_22px_56px_rgba(0,0,0,0.24)] transition duration-300 hover:-translate-y-1 hover:bg-[#E3EED4] hover:shadow-[0_28px_70px_rgba(0,0,0,0.30)]"
            >
              Buat laporan
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>

        <div className="public-card-strong rounded-[2.7rem] p-6 md:p-8">
          <div className="grid gap-3 sm:grid-cols-2">
            {serviceScopes.map((scope, index) => (
              <div
                key={scope}
                className="group flex items-center gap-4 rounded-[1.55rem] border border-[#6B9071]/18 bg-[#FFFFF8]/66 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#375534]/34 hover:bg-[#F8FAEE]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E3EED4] text-sm font-black text-[#375534] transition duration-300 group-hover:bg-[#0F2A1D] group-hover:text-[#E3EED4]">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <p className="text-sm font-extrabold leading-6 text-[#0F2A1D]">{scope}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-[2rem] border border-[#6B9071]/18 bg-[#E3EED4]/48 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-black text-[#0F2A1D]">Butuh cek laporan yang sudah dikirim?</p>
                <p className="mt-1 text-sm font-semibold leading-6 text-[#61715F]">
                  Gunakan nomor tiket untuk melihat status dan riwayat tindak lanjut.
                </p>
              </div>
              <Link href="/lacak" className="btn-outline shrink-0 px-5 py-3 text-sm">
                Lacak Tiket
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ImpactSection() {
  return (
    <section className="bg-[#F8FAEE] px-4 py-16 md:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-end">
          <div>
            <SectionLabel icon={LineChart}>Dampak sistem</SectionLabel>
            <h2 className="max-w-2xl font-sans text-3xl font-black leading-tight tracking-[-0.045em] text-[#0F2A1D] md:text-5xl">
              Laporan warga jadi lebih tertata.
            </h2>
          </div>

          <p className="max-w-2xl rounded-[2rem] border border-[#6B9071]/18 bg-white/70 p-5 text-sm font-semibold leading-7 text-[#4F664E] shadow-[0_16px_48px_rgba(15,42,29,0.07)]">
            Sistem ini membantu desa mencatat laporan, memberi nomor tiket, dan memantau progres tanpa harus mencari ulang dari chat atau catatan manual.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {impactMetrics.map(({ value, label }, index) => (
            <article
              key={value}
              className="rounded-[2rem] border border-[#6B9071]/18 bg-white/82 p-6 shadow-[0_18px_56px_rgba(15,42,29,0.08)] transition duration-300 hover:-translate-y-1 hover:border-[#375534]/30 hover:bg-[#FFFFF8]"
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E3EED4] font-mono text-sm font-black text-[#375534]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="rounded-full border border-[#6B9071]/18 bg-[#F8FAEE] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#6B9071]">
                  Ringkas
                </span>
              </div>

              <p className="font-sans text-4xl font-black tracking-[-0.055em] text-[#0F2A1D]">
                {value}
              </p>
              <p className="mt-2 text-sm font-bold leading-6 text-[#4F664E]">
                {label}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-[2rem] border border-[#6B9071]/18 bg-[#E3EED4]/55 p-5 shadow-[0_16px_48px_rgba(15,42,29,0.07)] md:flex md:items-center md:justify-between md:gap-6">
          <p className="max-w-3xl text-sm font-semibold leading-7 text-[#375534]">
            Intinya, laporan warga masuk ke sistem yang sama, statusnya bisa dicek, dan hasil tindak lanjutnya lebih mudah ditelusuri.
          </p>

          <Link
            href="/lapor"
            className="mt-4 inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#0F2A1D] px-6 text-sm font-black text-[#F8FAEE] shadow-[0_14px_32px_rgba(15,42,29,0.18)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#375534] md:mt-0"
          >
            Buat laporan
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="public-section px-4 py-20 md:px-6 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <SectionLabel icon={RefreshCw}>Alur pelayanan</SectionLabel>
            <h2 className="text-balance font-serif text-4xl font-bold leading-tight tracking-[-0.05em] text-[#0F2A1D] md:text-6xl">
              Empat langkah sederhana dari laporan sampai selesai.
            </h2>
          </div>
          <p className="max-w-2xl rounded-[2rem] border border-[#6B9071]/18 bg-[#F8FAEE]/74 p-5 text-sm font-semibold leading-7 text-[#61715F] shadow-[0_18px_55px_rgba(15,42,29,0.07)] backdrop-blur-xl">
            Alur dibuat pendek agar warga tidak merasa sedang mengisi sistem yang rumit. Setiap tahap punya fungsi yang jelas dan mudah dijelaskan ke pengguna.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-4">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <article key={num} className="group public-card-strong relative min-h-[280px] overflow-hidden rounded-[2.2rem] p-6 transition duration-300 hover:-translate-y-1">
              <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#AEC3B0]/22 transition duration-500 group-hover:scale-125" />
              <div className="relative z-10 flex h-full flex-col justify-between gap-8">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-[1.35rem] bg-[#0F2A1D] text-[#E3EED4] shadow-[0_16px_38px_rgba(15,42,29,0.20)]">
                    <Icon size={22} />
                  </div>
                  <span className="font-serif text-5xl font-bold tracking-[-0.08em] text-[#AEC3B0]/68">{num}</span>
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-[-0.04em] text-[#0F2A1D]">{title}</h3>
                  <p className="mt-3 text-sm font-semibold leading-7 text-[#61715F]">{desc}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function LocalInfoSection() {
  return (
    <section className="section-soft leaf-pattern px-4 py-20 md:px-6 md:py-28">
      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        <div className="public-card-strong rounded-[2.8rem] p-7 md:p-10">
          <SectionLabel icon={Sprout}>Untuk warga Kalipadang</SectionLabel>
          <h2 className="text-balance font-serif text-4xl font-bold leading-tight tracking-[-0.05em] text-[#0F2A1D] md:text-6xl">
            Lebih dekat dengan desa, lebih jelas saat menunggu tindak lanjut.
          </h2>
          <p className="mt-5 max-w-3xl text-base font-semibold leading-8 text-[#61715F]">
            Sistem ini bukan hanya tempat mengirim laporan, tetapi juga tempat warga melihat bahwa masalah benar-benar dicatat, diproses, dan diselesaikan dengan bukti yang dapat dipahami.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              "Tidak perlu antre untuk menyampaikan laporan awal",
              "Nomor tiket otomatis setelah laporan terkirim",
              "Status dapat dipantau dari halaman lacak laporan",
              "Laporan selesai dapat tampil di feed transparansi",
            ].map((item) => (
              <div key={item} className="group flex items-center gap-3 rounded-2xl border border-[#6B9071]/18 bg-white/62 p-4 transition duration-300 hover:border-[#375534]/34 hover:bg-[#F8FAEE]">
                <CheckCircle2 size={18} className="shrink-0 text-[#375534] transition duration-300 group-hover:scale-110" />
                <span className="text-sm font-black leading-6 text-[#0F2A1D]">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="public-dark-panel rounded-[2.8rem] p-7 md:p-10">
          <div className="relative z-10">
            <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-[#E3EED4] text-[#375534] shadow-[0_18px_44px_rgba(0,0,0,0.18)]">
              <HeartHandshake size={28} />
            </div>
            <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-[#AEC3B0]">Kalipadang Care Desk</p>
            <h3 className="text-3xl font-black tracking-[-0.05em] text-[#F8FAEE]">Ruang kendali laporan warga.</h3>
            <p className="mt-4 text-sm font-semibold leading-7 text-[#E3EED4]/84">
              Admin desa dapat mengelola laporan, menugaskan petugas, mengunggah bukti penyelesaian, dan mengirim notifikasi kepada warga melalui kanal yang tersedia.
            </p>
            <div className="mt-8 space-y-4 text-sm font-bold text-[#E3EED4]">
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/8 p-4">
                <MapPin size={17} /> Balai Desa Kalipadang
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/8 p-4">
                <Clock3 size={17} /> Jam layanan mengikuti operasional desa
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/8 p-4">
                <MessageCircle size={17} /> Kanal utama: web dan WhatsApp
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="section-dark px-4 py-14 text-[#F8FAEE] md:px-6">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid gap-10 md:grid-cols-[1.15fr_0.7fr_0.95fr]">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E3EED4]/18 bg-white/8 text-[#AEC3B0]">
                <Leaf size={19} />
              </div>
              <div>
                <p className="text-lg font-black">Kalipadang</p>
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#AEC3B0]">SmartResponse</p>
              </div>
            </div>
            <p className="max-w-md text-sm font-semibold leading-7 text-[#E3EED4]/76">
              Portal aspirasi digital Desa Kalipadang untuk pelayanan yang lebih terbuka, rapi, dan mudah dipahami warga.
            </p>
          </div>

          <div>
            <p className="mb-4 text-xs font-black uppercase tracking-[0.20em] text-[#AEC3B0]">Navigasi</p>
            <div className="space-y-3 text-sm font-bold text-[#E3EED4]/78">
              <Link href="/" className="block transition hover:translate-x-1 hover:text-white">Beranda</Link>
              <Link href="/transparansi" className="block transition hover:translate-x-1 hover:text-white">Feed Transparansi</Link>
              <Link href="/lacak" className="block transition hover:translate-x-1 hover:text-white">Lacak Laporan</Link>
              <Link href="/lapor" className="block transition hover:translate-x-1 hover:text-white">Buat Laporan</Link>
            </div>
          </div>

          <div>
            <p className="mb-4 text-xs font-black uppercase tracking-[0.20em] text-[#AEC3B0]">Kontak layanan</p>
            <div className="space-y-3 text-sm font-semibold leading-7 text-[#E3EED4]/78">
              <p className="flex items-center gap-3"><MapPin size={16} /> Balai Desa Kalipadang</p>
              <p className="flex items-center gap-3"><Clock3 size={16} /> Operasional mengikuti jam layanan desa</p>
              <p className="flex items-center gap-3"><Phone size={16} /> WhatsApp: 0812-xxxx-xxxx</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs font-bold text-[#E3EED4]/64">
          <p>© 2026 Desa Kalipadang. Sistem Aspirasi Digital.</p>
          <p className="inline-flex items-center gap-2"><Shield size={13} /> Kalipadang SmartResponse</p>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="public-shell">
      <Navbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <ServiceScopeSection />
        <ImpactSection />
        <HowItWorks />
        <LocalInfoSection />
      </main>
      <Footer />
    </div>
  );
}
