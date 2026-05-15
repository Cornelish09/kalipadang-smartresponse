"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ChevronRight,
  Eye,
  FileText,
  Home,
  Leaf,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

type NavLink = {
  href: string;
  label: string;
  helper: string;
  sectionId?: string;
  icon: typeof Home;
};

const navLinks: NavLink[] = [
  {
    href: "/",
    label: "Beranda",
    helper: "Ringkasan layanan warga",
    sectionId: "beranda-section",
    icon: Home,
  },
  {
    href: "/transparansi",
    label: "Feed Transparansi",
    helper: "Laporan selesai & bukti tindak lanjut",
    icon: Activity,
  },
  {
    href: "/lacak",
    label: "Lacak Laporan",
    helper: "Pantau tiket dan progres laporan",
    icon: Eye,
  },
];

function getActivePath(pathname: string | null) {
  if (!pathname) return "/";
  if (pathname.startsWith("/transparansi")) return "/transparansi";
  if (pathname.startsWith("/lacak")) return "/lacak";
  if (pathname.startsWith("/lapor")) return "/lapor";
  return "/";
}

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState(getActivePath(pathname));
  const [scrollProgress, setScrollProgress] = useState(0);

  const currentPath = useMemo(() => getActivePath(pathname), [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = documentHeight > 0 ? (scrollY / documentHeight) * 100 : 0;

      setScrolled(scrollY > 28);
      setScrollProgress(Math.min(100, Math.max(0, progress)));

      setActiveLink(getActivePath(pathname));
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    if (mobileOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const handleNavClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId?: string
  ) => {
    if (pathname === "/" && sectionId) {
      event.preventDefault();
      const element = document.getElementById(sectionId);

      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        setMobileOpen(false);
      }
    }
  };

  return (
    <>
      <div
        className="fixed left-0 top-0 z-[60] h-[3px] bg-gradient-to-r from-[#0F2A1D] via-[#6B9071] to-[#C79A3B] transition-[width] duration-200 ease-out"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      <nav
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-500 ${
          scrolled ? "py-2.5" : "py-5"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div
            className={`group/navbar relative flex w-full items-center justify-between overflow-hidden rounded-[2rem] border px-3.5 py-3 shadow-[0_22px_65px_rgba(15,42,29,0.13)] backdrop-blur-2xl transition-all duration-500 md:px-4 ${
              scrolled
                ? "border-[#AEC3B0]/70 bg-[#F8FAEE]/94"
                : "border-[#AEC3B0]/55 bg-[#F8FAEE]/82"
            }`}
          >
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/navbar:opacity-100">
              <div className="absolute -left-14 -top-16 h-36 w-36 rounded-full bg-[#AEC3B0]/30 blur-3xl" />
              <div className="absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#C79A3B]/12 blur-3xl" />
            </div>

            <Link
              href="/"
              className="group relative z-10 flex min-w-0 items-center gap-3"
              aria-label="Kalipadang SmartResponse"
              onClick={(event) => handleNavClick(event, "beranda-section")}
            >
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.25rem] border border-[#AEC3B0]/80 bg-gradient-to-br from-[#F8FAEE] to-[#E3EED4] shadow-inner transition-all duration-300 group-hover:-rotate-3 group-hover:scale-[1.04]">
                <Leaf size={18} className="text-[#375534]" />
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#F8FAEE] bg-[#6B9071] shadow-[0_0_0_4px_rgba(107,144,113,0.14)]" />
              </span>

              <span className="min-w-0 leading-none">
                <span className="block truncate text-[15px] font-black tracking-[-0.04em] text-[#0F2A1D] sm:text-base">
                  Kalipadang
                </span>
                <span className="mt-1 block truncate text-[9px] font-black uppercase tracking-[0.28em] text-[#6B9071]">
                  SmartResponse
                </span>
              </span>
            </Link>

            <div className="relative z-10 hidden items-center rounded-full border border-[#AEC3B0]/70 bg-white/62 p-1 shadow-inner md:flex">
              {navLinks.map((link) => {
                const active = activeLink === link.href;
                const Icon = link.icon;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={(event) => handleNavClick(event, link.sectionId)}
                    aria-current={active ? "page" : undefined}
                    className={`group/link relative inline-flex items-center gap-2 overflow-hidden rounded-full px-4 py-2.5 text-[13px] font-extrabold transition-all duration-300 ${
                      active
                        ? "bg-[#0F2A1D] text-[#F8FAEE] shadow-[0_12px_28px_rgba(15,42,29,0.20)]"
                        : "text-[#375534] hover:bg-[#E3EED4]/86 hover:text-[#0F2A1D]"
                    }`}
                  >
                    <Icon size={14} className="shrink-0" />
                    <span>{link.label}</span>
                    {active && (
                      <span className="absolute inset-x-4 bottom-1 h-0.5 rounded-full bg-[#C79A3B]" />
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="relative z-10 hidden items-center gap-2 md:flex">
              <div className="hidden items-center gap-2 rounded-full border border-[#AEC3B0]/55 bg-white/64 px-3 py-2 text-[11px] font-black uppercase tracking-[0.18em] text-[#375534] lg:inline-flex">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6B9071] opacity-40" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#6B9071]" />
                </span>
                Layanan Aktif
              </div>

              <Link
                href="/lapor"
                className={`relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[#0F2A1D] px-5 py-2.5 text-[13px] font-black text-[#F8FAEE] shadow-[0_18px_38px_rgba(15,42,29,0.23)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#375534] ${
                  currentPath === "/lapor" ? "ring-2 ring-[#6B9071]/35" : ""
                }`}
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/12 to-transparent opacity-0 transition-opacity duration-300 hover:opacity-100" />
                <FileText size={14} className="relative" />
                <span className="relative">Buat Laporan</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              className="relative z-10 inline-flex rounded-2xl border border-[#AEC3B0]/70 bg-white/72 p-2.5 text-[#0F2A1D] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#E3EED4] md:hidden"
              aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      <div
        className={`fixed inset-0 z-[90] md:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-[#0F2A1D]/55 backdrop-blur-sm transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`absolute right-0 top-0 grid h-[100dvh] w-[88vw] max-w-[390px] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden border-l border-[#AEC3B0]/70 bg-[#F8FAEE] shadow-[0_30px_90px_rgba(15,42,29,0.35)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="relative overflow-hidden bg-[#0F2A1D] px-5 pb-5 pt-5 text-[#F8FAEE]">
            <div className="absolute -right-12 -top-16 h-36 w-36 rounded-full bg-[#6B9071]/35 blur-3xl" />
            <div className="absolute -bottom-16 -left-14 h-36 w-36 rounded-full bg-[#C79A3B]/18 blur-3xl" />

            <div className="relative flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[1.25rem] border border-[#E3EED4]/20 bg-[#E3EED4]/12 shadow-inner">
                  <Leaf size={18} className="text-[#E3EED4]" />
                </div>
                <div>
                  <p className="text-base font-black tracking-[-0.03em]">Kalipadang</p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-[0.24em] text-[#AEC3B0]">
                    SmartResponse
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl border border-[#E3EED4]/16 bg-[#E3EED4]/10 p-2.5 text-[#E3EED4] transition hover:bg-[#E3EED4]/18"
                aria-label="Tutup menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative mt-5 rounded-[1.25rem] border border-[#E3EED4]/14 bg-[#E3EED4]/9 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#AEC3B0]">
                <Sparkles size={13} />
                Portal Warga
              </div>
              <p className="text-sm font-semibold leading-6 text-[#F8FAEE]/86">
                Laporkan masalah, lacak tiket, dan lihat tindak lanjut warga.
              </p>
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto px-5 py-5">
            <div className="flex flex-col gap-3">
            {navLinks.map((link) => {
              const active = activeLink === link.href;
              const Icon = link.icon;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={(event) => handleNavClick(event, link.sectionId)}
                  className={`group flex items-center justify-between gap-4 rounded-[1.35rem] border p-4 transition-all duration-300 ${
                    active
                      ? "border-[#0F2A1D] bg-[#0F2A1D] text-[#F8FAEE] shadow-[0_18px_40px_rgba(15,42,29,0.22)]"
                      : "border-[#AEC3B0]/55 bg-white/72 text-[#0F2A1D] hover:-translate-y-0.5 hover:border-[#6B9071]/65 hover:bg-[#E3EED4]/72"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                        active ? "bg-[#E3EED4]/12 text-[#E3EED4]" : "bg-[#E3EED4] text-[#375534]"
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className="block text-sm font-black">{link.label}</span>
                      <span
                        className={`mt-1 block text-xs font-semibold leading-5 ${
                          active ? "text-[#E3EED4]/72" : "text-[#61715F]"
                        }`}
                      >
                        {link.helper}
                      </span>
                    </span>
                  </span>
                  <ChevronRight
                    size={17}
                    className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                      active ? "text-[#C79A3B]" : "text-[#6B9071]"
                    }`}
                  />
                </Link>
              );
            })}
            </div>
          </div>

          <div className="shrink-0 border-t border-[#AEC3B0]/40 bg-[#E3EED4]/42 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#6B9071]/24 bg-[#F8FAEE]/78 px-4 py-3 text-xs font-extrabold text-[#375534]">
              <ShieldCheck size={15} />
              Data laporan warga diproses secara tertib.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/lacak"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#AEC3B0]/70 bg-white px-4 py-3 text-sm font-black text-[#375534] transition hover:bg-[#F8FAEE]"
              >
                <Eye size={16} />
                Lacak Laporan
              </Link>
              <Link
                href="/lapor"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F2A1D] px-4 py-3 text-sm font-black text-[#F8FAEE] shadow-[0_16px_32px_rgba(15,42,29,0.22)] transition hover:bg-[#375534]"
              >
                <FileText size={16} />
                Lapor
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
