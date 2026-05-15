"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";

import { supabase } from "@/lib/supabaseClient";

type StaffProfile = {
  displayName: string;
  role: "admin" | "petugas";
};

async function getCurrentStaffProfile(): Promise<StaffProfile | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) return null;

  const { data, error } = await supabase
    .from("staff_users")
    .select("display_name, role")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) return null;

  return {
    displayName: data.display_name ?? "Petugas Desa",
    role: data.role === "admin" ? "admin" : "petugas",
  };
}

function AdminLoginBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(174,195,176,0.32),transparent_30%),radial-gradient(circle_at_82%_18%,rgba(199,154,59,0.15),transparent_28%),linear-gradient(135deg,#F8FAEE_0%,#EAF2DA_48%,#DCEACB_100%)]" />
      <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(55,85,52,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(55,85,52,0.22)_1px,transparent_1px)] [background-size:46px_46px]" />
      <div className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-[#AEC3B0]/30 blur-3xl" />
      <div className="absolute -right-32 top-10 h-[30rem] w-[30rem] rounded-full bg-[#375534]/12 blur-3xl" />
      <div className="absolute bottom-[-11rem] left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-[#C79A3B]/12 blur-3xl" />
      <div className="absolute bottom-0 left-0 right-0 h-52 bg-gradient-to-t from-[#0F2A1D]/10 to-transparent" />
    </div>
  );
}

function BrandMark() {
  return (
    <Link href="/" className="group inline-flex items-center gap-3">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#AEC3B0]/70 bg-[#F8FAEE]/86 text-[#375534] shadow-[0_16px_38px_rgba(15,42,29,0.10)] backdrop-blur-xl transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_20px_48px_rgba(15,42,29,0.14)]">
        <Leaf size={19} />
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#F8FAEE] bg-[#6B9071]" />
      </div>
      <div className="leading-none">
        <p className="text-base font-black tracking-[-0.03em] text-[#0F2A1D]">
          Kalipadang
        </p>
        <p className="mt-1 text-[10px] font-black uppercase tracking-[0.24em] text-[#6B9071]">
          SmartResponse
        </p>
      </div>
    </Link>
  );
}

function TrustItem({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof ShieldCheck;
  title: string;
  text: string;
}) {
  return (
    <div className="group rounded-[1.45rem] border border-[#E3EED4]/16 bg-[#F8FAEE]/8 p-4 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-[#F8FAEE]/12">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F8FAEE]/12 text-[#AEC3B0] transition group-hover:bg-[#F8FAEE] group-hover:text-[#375534]">
        <Icon size={18} />
      </div>
      <p className="text-sm font-black text-[#F8FAEE]">{title}</p>
      <p className="mt-1 text-xs font-semibold leading-5 text-[#E3EED4]/72">{text}</p>
    </div>
  );
}

function LoginInput({
  label,
  type,
  value,
  onChange,
  placeholder,
  icon,
  autoComplete,
  rightSlot,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon: React.ReactNode;
  autoComplete?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-black uppercase tracking-[0.18em] text-[#6B9071]">
        {label}
      </span>
      <div className="relative">
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6B9071]">
          {icon}
        </div>
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="input-public min-h-[58px] rounded-2xl bg-[#F8FAEE]/88 pl-12 pr-12 text-sm font-bold"
        />
        {rightSlot ? (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>
        ) : null}
      </div>
    </label>
  );
}

export default function AdminLoginPage() {
  const router = useRouter();

  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const isReady = useMemo(
    () => email.trim().length > 3 && password.trim().length >= 6,
    [email, password]
  );

  useEffect(() => {
    const checkExistingSession = async () => {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        setCheckingSession(false);
        return;
      }

      const profile = await getCurrentStaffProfile();

      if (profile) {
        router.replace("/dashboard");
        return;
      }

      await supabase.auth.signOut();
      setCheckingSession(false);
    };

    void checkExistingSession();
  }, [router]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage("");
    setStatusMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setErrorMessage("Email dan password wajib diisi.");
      return;
    }

    setSubmitting(true);
    setStatusMessage("Memeriksa kredensial admin...");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMessage("Login gagal. Periksa kembali email dan password admin.");
        setStatusMessage("");
        return;
      }

      setStatusMessage("Memvalidasi akses staff aktif...");

      const profile = await getCurrentStaffProfile();

      if (!profile) {
        await supabase.auth.signOut();
        setErrorMessage(
          "Akun berhasil dikenali, tetapi belum terdaftar sebagai admin/petugas aktif."
        );
        setStatusMessage("");
        return;
      }

      if (!rememberDevice) {
        sessionStorage.setItem("kalipadang-admin-session-mode", "temporary");
      }

      setStatusMessage(`Selamat datang, ${profile.displayName}. Membuka dashboard...`);
      router.replace("/dashboard");
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat login. Coba lagi beberapa saat lagi."
      );
      setStatusMessage("");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="public-section soft-noise nature-grid flex min-h-screen items-center justify-center px-4">
        <div className="public-dark-panel flex items-center gap-3 rounded-[1.6rem] px-6 py-5">
          <Loader2 size={18} className="animate-spin text-[#AEC3B0]" />
          <span className="text-sm font-bold text-[#E3EED4]">
            Memeriksa akses admin...
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <AdminLoginBackground />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-7xl gap-8 px-4 py-6 md:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:py-8">
        <section className="hidden min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden rounded-[2.8rem] border border-[#E3EED4]/12 bg-[#0F2A1D] p-8 text-[#F8FAEE] shadow-[0_38px_110px_rgba(15,42,29,0.28)] lg:flex">
          <div className="relative">
            <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#AEC3B0]/18 blur-3xl" />
            <div className="absolute -bottom-28 left-0 h-80 w-80 rounded-full bg-[#C79A3B]/12 blur-3xl" />

            <div className="relative z-10">
              <div className="mb-12 flex items-center justify-between">
                <BrandMark />
                <span className="rounded-full border border-[#E3EED4]/14 bg-[#F8FAEE]/8 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#AEC3B0]">
                  Admin Gate
                </span>
              </div>

              <div className="max-w-2xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E3EED4]/14 bg-[#F8FAEE]/8 px-4 py-2 text-[11px] font-black uppercase tracking-[0.22em] text-[#AEC3B0]">
                  <Sparkles size={14} />
                  Ruang Kendali Pelayanan Desa
                </div>

                <h1 className="font-serif text-6xl font-bold leading-[0.95] tracking-[-0.06em] text-[#F8FAEE] xl:text-7xl">
                  Kelola laporan warga dengan lebih tertib.
                </h1>

                <p className="mt-6 max-w-xl text-base font-semibold leading-8 text-[#E3EED4]/76">
                  Dashboard admin dipakai untuk membaca laporan masuk, memperbarui status,
                  menugaskan petugas, mengatur visibilitas feed transparansi, dan menjaga SLA pelayanan.
                </p>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                <TrustItem
                  icon={ShieldCheck}
                  title="Akses terverifikasi"
                  text="Hanya akun staff aktif yang bisa masuk dashboard."
                />
                <TrustItem
                  icon={UserCheck}
                  title="Role operasional"
                  text="Mendukung admin dan petugas desa."
                />
                <TrustItem
                  icon={MapPin}
                  title="Data lapangan"
                  text="Status, lokasi, dan bukti laporan dikelola terpusat."
                />
              </div>
            </div>
          </div>

          <div className="relative z-10 overflow-hidden rounded-[2rem] border border-[#E3EED4]/12 bg-[#F8FAEE]/8 p-5 backdrop-blur-xl">
            <div className="grid gap-4 sm:grid-cols-[0.75fr_1.25fr] sm:items-center">
              <div className="relative h-40 overflow-hidden rounded-[1.5rem] bg-[#E3EED4]/10">
                <img
                  src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85"
                  alt="Ilustrasi area hijau desa Kalipadang"
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A1D]/60 to-transparent" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#AEC3B0]">
                  Prinsip kerja
                </p>
                <p className="mt-2 text-2xl font-black leading-tight tracking-[-0.04em] text-[#F8FAEE]">
                  Cepat dibaca, jelas ditindak, rapi dipertanggungjawabkan.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex min-h-[calc(100vh-3rem)] items-center justify-center">
          <div className="w-full max-w-xl">
            <div className="mb-7 flex items-center justify-between lg:hidden">
              <BrandMark />
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-[#6B9071]/22 bg-[#F8FAEE]/78 px-4 py-2 text-xs font-extrabold text-[#375534] shadow-sm backdrop-blur-md"
              >
                <ArrowLeft size={14} />
                Beranda
              </Link>
            </div>

            <div className="public-card-strong relative overflow-hidden rounded-[2.6rem] p-5 shadow-[0_36px_100px_rgba(15,42,29,0.18)] md:p-8">
              <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#AEC3B0]/24 blur-3xl" />
              <div className="absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-[#C79A3B]/12 blur-3xl" />

              <div className="relative z-10">
                <div className="mb-8 hidden items-center justify-between lg:flex">
                  <BrandMark />
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 rounded-full border border-[#6B9071]/22 bg-[#F8FAEE]/78 px-4 py-2 text-xs font-extrabold text-[#375534] transition hover:bg-[#E3EED4]"
                  >
                    <ArrowLeft size={14} />
                    Beranda
                  </Link>
                </div>

                <div className="mb-8">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#6B9071]/22 bg-[#E3EED4]/62 px-4 py-2 text-[11px] font-black uppercase tracking-[0.20em] text-[#375534]">
                    <LockKeyhole size={14} />
                    Login Admin
                  </div>

                  <h2 className="font-serif text-4xl font-bold leading-tight tracking-[-0.045em] text-[#0F2A1D] md:text-5xl">
                    Masuk ke Dashboard Kalipadang.
                  </h2>
                  <p className="mt-3 text-sm font-semibold leading-7 text-[#61715F]">
                    Gunakan akun staff aktif untuk mengakses panel operasional laporan warga.
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">
                  <LoginInput
                    label="Email Admin"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="admin@kalipadang.id"
                    autoComplete="email"
                    icon={<Mail size={18} />}
                  />

                  <LoginInput
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={setPassword}
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                    icon={<LockKeyhole size={18} />}
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[#6B9071] transition hover:bg-[#E3EED4] hover:text-[#0F2A1D]"
                        aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    }
                  />

                  <div className="flex flex-col gap-3 rounded-[1.45rem] border border-[#6B9071]/16 bg-[#E3EED4]/44 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={rememberDevice}
                        onChange={(event) => setRememberDevice(event.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-[#6B9071] accent-[#375534]"
                      />
                      <span>
                        <span className="block text-sm font-extrabold text-[#0F2A1D]">
                          Ingat perangkat ini
                        </span>
                        <span className="block text-xs font-semibold leading-5 text-[#61715F]">
                          Cocok untuk perangkat admin yang aman.
                        </span>
                      </span>
                    </label>

                    <span className="inline-flex items-center gap-2 rounded-full bg-[#F8FAEE]/84 px-3 py-2 text-[11px] font-black uppercase tracking-[0.14em] text-[#375534]">
                      <ShieldCheck size={13} />
                      Staff Only
                    </span>
                  </div>

                  {errorMessage ? (
                    <div className="flex items-start gap-3 rounded-[1.35rem] border border-[#B85C4A]/24 bg-[#B85C4A]/10 p-4 text-sm font-semibold leading-6 text-[#82382B]">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      {errorMessage}
                    </div>
                  ) : null}

                  {statusMessage ? (
                    <div className="flex items-start gap-3 rounded-[1.35rem] border border-[#6B9071]/24 bg-[#6B9071]/10 p-4 text-sm font-semibold leading-6 text-[#375534]">
                      {submitting ? (
                        <Loader2 size={18} className="mt-0.5 shrink-0 animate-spin" />
                      ) : (
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                      )}
                      {statusMessage}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={submitting || !isReady}
                    className="btn-primary min-h-[58px] w-full text-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Memproses Login
                      </>
                    ) : (
                      <>
                        Masuk Dashboard
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-7 rounded-[1.45rem] border border-[#6B9071]/16 bg-[#F8FAEE]/70 p-4">
                  <p className="text-xs font-bold leading-6 text-[#61715F]">
                    Catatan: akses dashboard hanya berlaku untuk akun yang sudah terdaftar dan aktif
                    pada tabel <span className="font-mono text-[#375534]">staff_users</span>.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs font-bold leading-6 text-[#61715F]">
              Kalipadang SmartResponse · Sistem Aspirasi Digital Desa
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
