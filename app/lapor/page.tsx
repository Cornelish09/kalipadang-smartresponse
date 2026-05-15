import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Search, ShieldCheck } from "lucide-react";

import Navbar from "@/components/Navbar";
import ReportForm from "@/components/ReportForm";

export const metadata = {
  title: "Buat Laporan · Kalipadang SmartResponse",
  description:
    "Sampaikan laporan warga Desa Kalipadang dengan alur yang sederhana, aman, dan mudah dilacak.",
};

const flow = ["Isi data", "Tulis masalah", "Kirim laporan", "Lacak tiket"];

export default function LaporPage() {
  return (
    <>
      <Navbar />

      <main className="public-section nature-grid soft-noise min-h-screen overflow-hidden px-4 pb-16 pt-24 md:px-6 md:pb-20 md:pt-28">
        <div className="pointer-events-none absolute left-[-10rem] top-20 h-[22rem] w-[22rem] rounded-full bg-[#AEC3B0]/22 blur-3xl" />
        <div className="pointer-events-none absolute right-[-12rem] bottom-20 h-[24rem] w-[24rem] rounded-full bg-[#C79A3B]/9 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">
          <section className="mb-8 grid gap-6 lg:grid-cols-[0.78fr_1fr] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/22 bg-[#FFFFF8]/88 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#375534] shadow-sm backdrop-blur-xl">
                <FileText size={13} />
                Form Laporan Warga
              </div>

              <h1 className="max-w-xl font-sans text-[clamp(2.5rem,5vw,4.7rem)] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#0F2A1D]">
                Laporkan masalah desa.
              </h1>

              <p className="mt-4 max-w-lg text-sm font-semibold leading-7 text-[#61715F] md:text-base">
                Isi laporan dengan singkat, jelas, dan sertakan lokasi kejadian.
              </p>
            </div>

            <div className="rounded-[2rem] border border-[#375534]/18 bg-[#FFFFF8]/88 p-4 shadow-[0_18px_54px_rgba(15,42,29,0.08)] backdrop-blur-xl md:p-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {flow.map((item, index) => (
                  <div
                    key={item}
                    className="group cursor-default rounded-[1.25rem] border border-[#375534]/16 bg-[#F8FAEE] p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#375534]/32 hover:bg-[#E3EED4] hover:shadow-[0_18px_44px_rgba(15,42,29,0.10)]"
                  >
                    <span className="font-mono text-[11px] font-extrabold text-[#6B9071]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="mt-2 max-w-[8rem] text-sm font-extrabold leading-6 tracking-[-0.015em] text-[#0F2A1D]">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section id="form-laporan" className="grid gap-7 lg:grid-cols-[1fr_0.42fr] lg:items-start">
            <ReportForm />

            <aside className="space-y-4 lg:sticky lg:top-28">
              <div className="rounded-[2rem] border border-[#6B9071]/18 bg-[#FFFFF8]/88 p-5 shadow-[0_18px_56px_rgba(15,42,29,0.08)] backdrop-blur-xl">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3EED4] text-[#375534]">
                  <ShieldCheck size={21} />
                </div>
                <h2 className="text-xl font-extrabold tracking-[-0.025em] text-[#0F2A1D]">
                  Tips singkat
                </h2>
                <div className="mt-4 space-y-3">
                  {[
                    "Tulis masalah utama.",
                    "Cantumkan lokasi yang mudah dikenali.",
                    "Tambahkan foto bila ada.",
                  ].map((tip) => (
                    <div key={tip} className="flex items-start gap-3">
                      <CheckCircle2 size={16} className="mt-1 shrink-0 text-[#375534]" />
                      <p className="text-sm font-semibold leading-6 text-[#61715F]">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[2rem] bg-[#0F2A1D] p-5 text-[#F8FAEE] shadow-[0_22px_70px_rgba(15,42,29,0.18)]">
                <h3 className="text-lg font-extrabold tracking-[-0.025em]">
                  Sudah punya tiket?
                </h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-[#E3EED4]/78">
                  Cek progres laporan dari halaman lacak.
                </p>
                <Link
                  href="/lacak"
                  className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#F8FAEE] px-5 py-2 text-sm font-extrabold text-[#0F2A1D] transition hover:-translate-y-0.5 hover:bg-[#E3EED4]"
                >
                  <Search size={15} />
                  Cek status
                  <ArrowRight size={15} />
                </Link>
              </div>
            </aside>
          </section>
        </div>
      </main>
    </>
  );
}
