"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<"INVALID_CREDENTIALS" | "ACCOUNT_INACTIVE" | "INTERNAL_ERROR" | null>(null);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setErrorType(null);

    if (!identifier.trim() || !password) {
      setErrorMessage("Silakan isi Email/Username dan Password.");
      setErrorType("INVALID_CREDENTIALS");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Gagal masuk ke sistem.");
        setErrorType(data.error || "INVALID_CREDENTIALS");
        return;
      }

      // Login berhasil, redirect berdasarkan role (Dokumen Ringkasan Bagian 7)
      if (data.user?.role === "DLH") {
        router.push("/admin/dashboard");
      } else if (data.user?.role === "PENGELOLA_SPPG") {
        router.push("/sppg/profil");
      } else {
        router.push("/");
      }
    } catch (err) {
      console.error("Login request error:", err);
      setErrorMessage("Terjadi gangguan koneksi jaringan.");
      setErrorType("INTERNAL_ERROR");
    } finally {
      setIsLoading(false);
    }
  };

  // Demo shortcut helper for convenience in RPL evaluation
  const setDemoRole = (role: "DLH" | "PENGELOLA_1" | "NONAKTIF") => {
    setErrorMessage(null);
    setErrorType(null);
    if (role === "DLH") {
      setIdentifier("admin@dlh.bandung.go.id");
      setPassword("Password123!");
    } else if (role === "PENGELOLA_1") {
      setIdentifier("pengelola1@sppg.bandung.go.id");
      setPassword("Password123!");
    } else if (role === "NONAKTIF") {
      setIdentifier("nonaktif@sppg.bandung.go.id");
      setPassword("Password123!");
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#f8fafb]">
      {/* Kolom Kiri: Branding & Informasi Banner (Figma: #183a42) */}
      <div className="w-full md:w-[480px] lg:w-[540px] bg-[#183a42] text-white p-8 md:p-14 lg:p-16 flex flex-col justify-between shrink-0 shadow-lg">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-bold tracking-tight text-white mb-2">
            SISTEM SPPG &nbsp;/&nbsp; DLH
          </h1>
          <p className="text-[14px] text-[#c8d5d9] font-medium">
            Dinas Lingkungan Hidup Kota Bandung
          </p>
        </div>

        <div className="my-12 md:my-0">
          <h2 className="text-[26px] lg:text-[30px] font-bold leading-snug mb-3">
            Laporan harian SPPG <br className="hidden sm:inline" />
            dan pemantauan kondisi
          </h2>
          <p className="text-[15px] lg:text-[17px] text-gray-200">
            Akses DLH dan pengelola SPPG
          </p>
        </div>

        <div className="text-[12px] text-[#8ea7ad]">
          &copy; {new Date().getFullYear()} Tim SiSi Timur Bandung &bull; Teknik Informatika UNPAD
        </div>
      </div>

      {/* Kolom Kanan: Form Login (Figma: card form di atas latar belakang bersih) */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 lg:p-16">
        <div className="w-full max-w-[496px]">
          <div className="mb-8">
            <h2 className="text-[26px] lg:text-[29px] font-bold text-[#1c313b] mb-2 tracking-tight">
              Masuk ke Sistem
            </h2>
            <p className="text-[15px] text-[#405760]">
              Gunakan akun yang telah terdaftar.
            </p>
          </div>

          {/* Banner Pesan Kesalahan Kredensial / Akun Nonaktif */}
          {errorMessage && (
            <div
              className={`mb-6 p-4 rounded-[6px] border text-[13px] leading-relaxed flex items-start gap-3 ${
                errorType === "ACCOUNT_INACTIVE"
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {errorType === "ACCOUNT_INACTIVE" ? (
                  <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
              <div>
                <p className="font-bold">
                  {errorType === "ACCOUNT_INACTIVE"
                    ? "Akses Ditolak: Akun Nonaktif"
                    : "Autentikasi Gagal"}
                </p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <Input
              id="identifier"
              name="identifier"
              label="Email / Username"
              type="text"
              placeholder="demo.dlh@contoh.id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={isLoading}
              required
            />

            <Input
              id="password"
              name="password"
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isLoading}
                className="w-full bg-[#11594f] hover:bg-[#0c423a] text-white font-bold h-[42px] rounded-[5px]"
              >
                Masuk
              </Button>
            </div>
          </form>

          <p className="mt-4 text-[13px] text-[#405760]">
            Gunakan akun yang memiliki kewenangan.
          </p>

          <div className="mt-8 pt-6 border-t border-[#c8d5d9]/60">
            <p className="text-[12px] font-medium text-[#1c313b] mb-3">
              Pilih peran untuk mencoba alur layanan (Evaluasi & Demo):
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setDemoRole("PENGELOLA_1")}
                className="w-full h-[42px] px-4 bg-[#e5f2ff] hover:bg-[#d5e9fc] text-[#11594f] font-bold rounded-[4px] text-[13px] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Demo Pengelola SPPG #1</span>
                <span>&rarr;</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDemoRole("DLH")}
                  className="flex-1 h-[36px] px-3 bg-white border border-[#c8d5d9] hover:bg-gray-50 text-[#183a42] font-semibold rounded-[4px] text-[12px] transition-colors cursor-pointer text-center"
                >
                  Isi Akun Admin DLH
                </button>
                <button
                  type="button"
                  onClick={() => setDemoRole("NONAKTIF")}
                  className="flex-1 h-[36px] px-3 bg-white border border-amber-300 hover:bg-amber-50 text-amber-900 font-semibold rounded-[4px] text-[12px] transition-colors cursor-pointer text-center"
                >
                  Uji Akun Nonaktif (TC-004)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
