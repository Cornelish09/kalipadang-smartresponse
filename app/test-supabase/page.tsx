"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type TestStatus = "checking" | "connected" | "error" | "timeout";

export default function TestSupabasePage() {
  const [status, setStatus] = useState<TestStatus>("checking");
  const [message, setMessage] = useState("Sedang mengecek koneksi Supabase...");

  useEffect(() => {
    const run = async () => {
      try {
        const timeout = new Promise<never>((_, reject) => {
          window.setTimeout(() => {
            reject(new Error("Timeout: Supabase tidak merespons dalam 8 detik."));
          }, 8000);
        });

        const request = supabase.from("reports").select("id").limit(1);

        const { error } = await Promise.race([request, timeout]);

        if (error) {
          setStatus("error");
          setMessage(error.message);
          return;
        }

        setStatus("connected");
        setMessage("Supabase berhasil terhubung ke tabel reports.");
      } catch (error) {
        setStatus("timeout");
        setMessage(error instanceof Error ? error.message : "Koneksi Supabase gagal.");
      }
    };

    run();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">
      <h1 className="text-2xl font-semibold">Supabase Test</h1>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-5 max-w-xl">
        <p className="text-sm text-cream-400">Status</p>
        <p className="mt-1 text-lg font-semibold">{status}</p>

        <p className="mt-4 text-sm text-cream-400">Pesan</p>
        <p className="mt-1 text-base">{message}</p>
      </div>
    </main>
  );
}