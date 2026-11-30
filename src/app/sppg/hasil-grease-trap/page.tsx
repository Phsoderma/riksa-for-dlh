"use client";

import React, { useState, useEffect } from "react";

interface GreaseTrapReading {
  id: number;
  sppgId: number;
  waktuPembacaan: string;
  oilGrease: string | null;
  ph: string | null;
  turbidity: string | null;
  statusKetersediaan: "TERSEDIA" | "TIDAK_TERSEDIA";
  statusVerifikasi: "NORMAL" | "TERINDIKASI" | null;
  sumberData: string;
}

export default function PengelolaHasilGreaseTrapPage() {
  const [latestReading, setLatestReading] = useState<GreaseTrapReading | null>(null);
  const [history, setHistory] = useState<GreaseTrapReading[]>([]);
  const [sppgId, setSppgId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      let assignedId = 1;
      try {
        const res = await fetch("/api/v1/auth/me");
        const data = await res.json();
        if (data.success && data.user?.sppgId) {
          assignedId = data.user.sppgId;
        } else {
          const cookie = document.cookie
            .split("; ")
            .find((row) => row.startsWith("user_session="));
          if (cookie) {
            const parsed = JSON.parse(decodeURIComponent(cookie.split("=")[1]));
            if (parsed.sppgId) assignedId = parsed.sppgId;
          }
        }
      } catch {}
      setSppgId(assignedId);
      fetchData(assignedId);
    };

    loadSession();
  }, []);

  const fetchData = async (targetId: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/sppg/${targetId}/pasca-grease-trap/terbaru`);
      const data = await res.json();
      if (data.success && data.data) {
        setLatestReading(data.data.latest);
        setHistory(data.data.history);
      }
    } catch (err) {
      console.error("Gagal memuat hasil grease-trap:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma PT-HIFI-07: Hasil Grease-Trap, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Hasil Grease-Trap &bull; SPPG #{sppgId || "—"}
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Tampilan status verifikasi pasca-penyaringan grease-trap fasilitas Anda (Read-only)
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          DEMONSTRASI
        </span>
      </div>

      {/* 4 Cards Parameter Sensor Pembacaan Terkini */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[13px] font-bold text-[#405760]">
            Pembacaan Terkini
          </p>
          <span className="text-[11px] text-[#405760]">
            Waktu: {latestReading ? new Date(latestReading.waktuPembacaan).toLocaleString("id-ID") : "—"}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Oil & Grease */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Oil &amp; Grease (Threshold &le; 5 mg/L)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {latestReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : latestReading?.oilGrease !== null
                ? `${latestReading?.oilGrease} mg/L`
                : "—"}
            </p>
          </div>

          {/* Card 2: pH */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              pH (Pendukung)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {latestReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : latestReading?.ph ?? "—"}
            </p>
          </div>

          {/* Card 3: Turbidity */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Turbidity (Pendukung)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {latestReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : latestReading?.turbidity ? `${latestReading?.turbidity} NTU` : "—"}
            </p>
          </div>

          {/* Card 4: Ketersediaan Data */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Ketersediaan
            </p>
            <div>
              {latestReading?.statusKetersediaan === "TERSEDIA" ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Tersedia
                </span>
              ) : latestReading?.statusKetersediaan === "TIDAK_TERSEDIA" ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                  Tidak Tersedia
                </span>
              ) : (
                <span className="text-[20px] font-bold text-[#405760]">—</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Tabel Riwayat di Kiri & Ringkasan Status di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Riwayat Pembacaan SPPG Sendiri */}
        <div className="w-full lg:w-[650px] flex-1 space-y-4">
          <h3 className="text-[19px] font-bold text-[#1c313b]">
            Riwayat Pembacaan Sensor Fasilitas
          </h3>

          <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] bg-white h-[50px]">
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[30%]">Waktu</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[22%]">Oil &amp; Grease</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[20%]">pH / Turbidity</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[28%]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                        Memuat riwayat pembacaan sensor...
                      </td>
                    </tr>
                  ) : history.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                        Belum ada pembacaan sensor untuk SPPG ini.
                      </td>
                    </tr>
                  ) : (
                    history.map((item) => (
                      <tr key={item.id} className="h-[52px] hover:bg-[#f8fafb] transition-colors">
                        <td className="px-4 py-2.5 text-[12px] text-[#1c313b]">
                          {new Date(item.waktuPembacaan).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-2.5 text-[13px] font-bold text-[#1c313b]">
                          {item.statusKetersediaan === "TIDAK_TERSEDIA"
                            ? "—"
                            : item.oilGrease !== null
                            ? `${item.oilGrease} mg/L`
                            : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-[12px] text-[#405760]">
                          {item.ph ?? "—"} / {item.turbidity ? `${item.turbidity} NTU` : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-[13px]">
                          {item.statusKetersediaan === "TIDAK_TERSEDIA" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                              Data tidak tersedia
                            </span>
                          ) : item.statusVerifikasi === "TERINDIKASI" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                              Terindikasi
                            </span>
                          ) : item.statusVerifikasi === "NORMAL" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Normal
                            </span>
                          ) : (
                            <span className="text-[#405760]">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Panduan Status & Kepatuhan Baku (Figma: w-[340px]) */}
        <div className="w-full lg:w-[340px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs shrink-0 space-y-4">
          <h3 className="text-[18px] font-bold text-[#1c313b]">
            Status Verifikasi Terkini
          </h3>

          <div className="p-4 rounded-[6px] border text-center">
            {latestReading?.statusKetersediaan === "TIDAK_TERSEDIA" ? (
              <div className="bg-gray-50 border-gray-200 p-3 rounded">
                <p className="text-[15px] font-bold text-gray-800">
                  Data Tidak Tersedia
                </p>
                <p className="text-[12px] text-gray-600 mt-1">
                  Sensor tidak merespons atau pembacaan gagal (AR-07)
                </p>
              </div>
            ) : latestReading?.statusVerifikasi === "TERINDIKASI" ? (
              <div className="bg-red-50 border border-red-200 p-3 rounded">
                <p className="text-[15px] font-bold text-red-700">
                  Terindikasi - Perlu Pemeriksaan
                </p>
                <p className="text-[12px] text-red-600 mt-1">
                  Kandungan lemak &gt; 5.0 mg/L ({latestReading?.oilGrease} mg/L). Lakukan pembersihan grease-trap segera.
                </p>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded">
                <p className="text-[15px] font-bold text-emerald-700">
                  Normal
                </p>
                <p className="text-[12px] text-emerald-600 mt-1">
                  Kandungan lemak aman (&le; 5.0 mg/L).
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-[#d9e3ed] pt-4 text-[12px] text-[#405760] space-y-2 leading-relaxed">
            <p>
              <span className="font-semibold text-[#1c313b]">Catatan Operasional:</span> Data verifikasi pasca-grease-trap dipantau secara langsung oleh tim pengawas DLH Kota Bandung untuk memprioritaskan jadwal pemeriksaan lapangan.
            </p>
            <p>
              Jika status menunjukkan <span className="font-semibold text-red-700">Terindikasi</span>, pengelola diimbau memeriksa saringan lemak dan mencatat perbaikannya pada menu <span className="font-semibold text-[#11594f]">Kondisi &amp; Perbaikan</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
