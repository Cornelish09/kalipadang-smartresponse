"use client";

import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

const heroImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2200&q=88";

export default function HeroSection() {
  return (
    <section
      id="beranda-section"
      className="relative bg-[#F8FAEE] px-4 pb-12 pt-28 md:px-6 md:pb-16 md:pt-32"
    >
      <div className="mx-auto max-w-7xl">
        <div className="relative min-h-[560px] overflow-hidden rounded-[2.25rem] border border-[#AEC3B0]/45 bg-[#0F2A1D] shadow-[0_34px_100px_rgba(15,42,29,0.22)] md:min-h-[640px] md:rounded-[3rem]">
          <img
            src={heroImage}
            alt="Pelaporan Desa Kalipadang"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-[#0F2A1D]/50" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(227,238,212,0.10),transparent_34%),linear-gradient(180deg,rgba(15,42,29,0.10)_0%,rgba(15,42,29,0.58)_100%)]" />

          <div className="relative z-10 flex min-h-[560px] flex-col items-center justify-center px-5 text-center md:min-h-[640px] md:px-10">
            <p className="mb-5 rounded-full border border-white/22 bg-white/12 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#E3EED4] backdrop-blur-xl">
              Desa Kalipadang
            </p>

            <h1 className="max-w-4xl text-balance font-sans text-[clamp(2.9rem,7vw,6.7rem)] font-extrabold leading-[0.98] tracking-[-0.06em] text-[#F8FAEE] drop-shadow-[0_16px_48px_rgba(0,0,0,0.38)]">
              Pelaporan Desa Kalipadang
            </h1>

            <p className="mt-5 max-w-xl text-sm font-semibold leading-7 text-[#E3EED4]/90 md:text-base">
              Lapor masalah desa, cek progres, dan pantau tindak lanjut dengan mudah.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/lapor"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#F8FAEE] px-6 py-3 text-sm font-extrabold text-[#0F2A1D] shadow-[0_18px_48px_rgba(0,0,0,0.24)] transition duration-300 hover:-translate-y-1 hover:bg-[#E3EED4]"
              >
                Buat laporan
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/lacak"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/24 bg-white/10 px-6 py-3 text-sm font-extrabold text-[#F8FAEE] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:bg-white/16"
              >
                <Search size={16} />
                Cek status
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
