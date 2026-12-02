"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  LiveGreaseTrapMonitor,
  LiveReadingPoint,
  RawGreaseTrapReading,
} from "@/components/grease-trap/LiveGreaseTrapMonitor";

export default function PengelolaHasilGreaseTrapPage() {
  const [latestReading, setLatestReading] = useState<RawGreaseTrapReading | null>(null);
  const [liveLatest, setLiveLatest] = useState<LiveReadingPoint | null>(null);
  const [history, setHistory] = useState<RawGreaseTrapReading[]>([]);
  const [sppgId, setSppgId] = useState<number | null>(null);
  const [sppgName, setSppgName] = useState<string>("");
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
      const [resGt, resSppg] = await Promise.all([
        fetch(`/api/v1/sppg/${targetId}/pasca-grease-trap/terbaru`),
        fetch(`/api/v1/sppg/${targetId}`),
      ]);
      const dataGt = await resGt.json();
      if (dataGt.success && dataGt.data) {
        setLatestReading(dataGt.data.latest);
        setHistory(dataGt.data.history || []);
      }
      const dataSppg = await resSppg.json();
      if (dataSppg.success && dataSppg.data?.namaSppg) {
        setSppgName(dataSppg.data.namaSppg);
      }
    } catch (err) {
      console.error("Gagal memuat hasil grease-trap:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLiveTick = useCallback((point: LiveReadingPoint) => {
    setLiveLatest(point);
  }, []);

  const activeStatusAvailability =
    liveLatest?.statusKetersediaan ?? latestReading?.statusKetersediaan;
  const activeStatusVerification =
    liveLatest !== null ? liveLatest.statusVerifikasi : latestReading?.statusVerifikasi;
  const activeOilGrease =
    liveLatest !== null
      ? liveLatest.oilGrease !== null
        ? liveLatest.oilGrease.toFixed(2)
        : null
      : latestReading?.oilGrease ?? null;

  return (
    <div className="w-full space-y-7">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Hasil Grease-Trap &bull; {sppgName || (sppgId ? `SPPG #${sppgId}` : "Memuat...")}
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Dashboard monitoring real-time dan riwayat verifikasi pasca-penyaringan grease-trap fasilitas Anda (Read-only)
          </p>
        </div>
      </div>

      {/* Live Telemetry Dashboard (hanya untuk SPPG sendiri) */}
      {sppgId !== null && !isLoading ? (
        <LiveGreaseTrapMonitor
          sppgId={sppgId}
          sppgName={sppgName || `SPPG #${sppgId}`}
          role="PENGELOLA_SPPG"
          initialHistory={history}
          onLiveTick={handleLiveTick}
        />
      ) : (
        <div className="bg-white border border-[#c8d5d9] rounded-[8px] p-8 text-center text-[13px] text-[#405760]">
          Menghubungkan aliran sensor fasilitas SPPG Anda...
        </div>
      )}

      {/* Main Content Layout: Tabel Riwayat di Kiri & Ringkasan Status di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Riwayat Pembacaan SPPG Sendiri */}
        <div className="w-full lg:w-[650px] flex-1 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[19px] font-bold text-[#1c313b]">
              Riwayat Pembacaan Tercatat (Database)
            </h3>
            <span className="text-[11px] text-[#405760]">
              {history.length} catatan terakhir
            </span>
          </div>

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
                        Belum ada pembacaan sensor tercatat untuk SPPG ini.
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

        {/* Kolom Kanan: Panduan Status & Kepatuhan Baku */}
        <div className="w-full lg:w-[340px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs shrink-0 space-y-4">
          <h3 className="text-[18px] font-bold text-[#1c313b]">
            Status Verifikasi Terkini
          </h3>

          <div className="p-4 rounded-[6px] border border-[#d9e3ed] text-center">
            {activeStatusAvailability === "TIDAK_TERSEDIA" ? (
              <div className="bg-gray-50 border border-gray-200 p-3 rounded">
                <p className="text-[15px] font-bold text-gray-800">
                  Data Tidak Tersedia
                </p>
                <p className="text-[12px] text-gray-600 mt-1">
                  Sensor tidak merespons atau pembacaan gagal (AR-07)
                </p>
              </div>
            ) : activeStatusVerification === "TERINDIKASI" ? (
              <div className="bg-red-50 border border-red-200 p-3 rounded">
                <p className="text-[15px] font-bold text-red-700">
                  Terindikasi &mdash; Perlu Pemeriksaan
                </p>
                <p className="text-[12px] text-red-600 mt-1">
                  Kandungan lemak &gt; 5.0 mg/L ({activeOilGrease ?? "—"} mg/L). Lakukan pembersihan grease-trap segera.
                </p>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded">
                <p className="text-[15px] font-bold text-emerald-700">
                  Normal
                </p>
                <p className="text-[12px] text-emerald-600 mt-1">
                  Kandungan lemak aman (&le; 5.0 mg/L{activeOilGrease ? `: ${activeOilGrease} mg/L` : ""}).
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-[#d9e3ed] pt-4 text-[12px] text-[#405760] space-y-2 leading-relaxed">
            <p>
              <span className="font-semibold text-[#1c313b]">Aturan Threshold (AR-06):</span> Status hanya ditentukan dari nilai <strong>Oil &amp; Grease</strong> (&le; 5.0 mg/L Normal, &gt; 5.0 mg/L Terindikasi). Nilai pH dan turbidity bersifat informasi pendukung.
            </p>
            <p>
              <span className="font-semibold text-[#1c313b]">Catatan Operasional:</span> Jika status menunjukkan <span className="font-semibold text-red-700">Terindikasi</span>, pengelola diimbau memeriksa saringan lemak dan mencatat perbaikannya pada menu <span className="font-semibold text-[#11594f]">Kondisi &amp; Perbaikan</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
