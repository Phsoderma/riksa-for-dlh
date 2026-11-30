"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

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
  sppg?: {
    id: number;
    namaSppg: string;
    alamat: string;
  };
}

interface SppgOption {
  id: number;
  namaSppg: string;
}

export default function AdminVerifikasiGreaseTrapPage() {
  const [readings, setReadings] = useState<GreaseTrapReading[]>([]);
  const [sppgOptions, setSppgOptions] = useState<SppgOption[]>([]);
  const [selectedReading, setSelectedReading] = useState<GreaseTrapReading | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  // Trigger Simulasi State
  const [simSppgId, setSimSppgId] = useState("1");
  const [simScenario, setSimScenario] = useState<"NORMAL" | "TERINDIKASI" | "TIDAK_TERSEDIA">("NORMAL");
  const [isSimulating, setIsSimulating] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const [resReadings, resSppg] = await Promise.all([
        fetch(`/api/v1/pasca-grease-trap?${params.toString()}`),
        fetch(`/api/v1/sppg?limit=150`),
      ]);

      const dataReadings = await resReadings.json();
      const dataSppg = await resSppg.json();

      if (dataReadings.success) {
        setReadings(dataReadings.data);
        if (dataReadings.data.length > 0 && !selectedReading) {
          setSelectedReading(dataReadings.data[0]);
        }
      }
      if (dataSppg.success) {
        setSppgOptions(dataSppg.data);
      }
    } catch (err) {
      console.error("Gagal memuat data verifikasi grease-trap:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSelectReading = (reading: GreaseTrapReading) => {
    setSelectedReading(reading);
    setFeedbackMsg(null);
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSimulating(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/v1/pasca-grease-trap/pembacaan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SIMULATE",
          sppgId: parseInt(simSppgId, 10),
          scenario: simScenario,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal memicu simulasi sensor." });
        return;
      }

      setFeedbackMsg({
        type: "success",
        text: `Simulasi pembacaan untuk SPPG #${simSppgId} berhasil dicatat dengan status: ${data.data.statusVerifikasi || "Data tidak tersedia"}!`,
      });
      setSelectedReading(data.data);
      fetchData();
    } catch (err) {
      console.error("Simulasi error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi gangguan jaringan saat simulasi." });
    } finally {
      setIsSimulating(false);
    }
  };

  const filteredReadings = readings.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.sppg?.namaSppg?.toLowerCase().includes(q) ||
      r.sppgId.toString().includes(q) ||
      r.id.toString().includes(q)
    );
  });

  // Nilai parameter terpilih (atau pembacaan terbaru)
  const currentReading = selectedReading || readings[0] || null;

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma: Verifikasi Grease-Trap, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Verifikasi Pasca-Grease-Trap
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Monitoring sensor &bull; evaluasi otomatis threshold lemak/minyak (&le; 5 mg/L Normal vs &gt; 5 mg/L Terindikasi)
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          DEMONSTRASI
        </span>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3.5 rounded-[5px] text-[13px] border ${
            feedbackMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {feedbackMsg.text}
        </div>
      )}

      {/* 4 Cards Parameter Sensor (Figma: Oil & Grease, pH, Turbidity, Ketersediaan) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[13px] font-bold text-[#405760]">
            Parameter Pembacaan Terpilih &bull; {currentReading?.sppg?.namaSppg || `SPPG #${currentReading?.sppgId || "—"}`}
          </p>
          <span className="text-[11px] text-[#405760]">
            Waktu: {currentReading ? new Date(currentReading.waktuPembacaan).toLocaleTimeString("id-ID") : "—"}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Oil & Grease (Utama - AR-06) */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Oil &amp; Grease (Threshold &le; 5 mg/L)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {currentReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : currentReading?.oilGrease !== null
                ? `${currentReading?.oilGrease} mg/L`
                : "—"}
            </p>
          </div>

          {/* Card 2: pH (Data Pendukung) */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              pH (Pendukung)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {currentReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : currentReading?.ph ?? "—"}
            </p>
          </div>

          {/* Card 3: Turbidity (Data Pendukung) */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Turbidity (Pendukung)
            </p>
            <p className="text-[26px] font-bold text-[#1c313b]">
              {currentReading?.statusKetersediaan === "TIDAK_TERSEDIA"
                ? "—"
                : currentReading?.turbidity ? `${currentReading?.turbidity} NTU` : "—"}
            </p>
          </div>

          {/* Card 4: Ketersediaan (AR-07) */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
            <p className="text-[13px] text-[#405760] font-normal">
              Ketersediaan Data
            </p>
            <div>
              {currentReading?.statusKetersediaan === "TERSEDIA" ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Tersedia
                </span>
              ) : currentReading?.statusKetersediaan === "TIDAK_TERSEDIA" ? (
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

      {/* Main Content: Tabel Riwayat di Kiri & Panel Evaluasi + Generator Simulasi di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Tabel Riwayat Pembacaan Sensor */}
        <div className="w-full lg:w-[650px] flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[19px] font-bold text-[#1c313b]">
              Riwayat Pembacaan
            </h3>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Cari SPPG..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-[36px] px-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[12px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-[36px] px-3 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[12px] font-bold text-[#11594f] focus:outline-none cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="NORMAL">Normal (&le; 5 mg/L)</option>
                <option value="TERINDIKASI">Terindikasi (&gt; 5 mg/L)</option>
                <option value="TIDAK_TERSEDIA">Tidak Tersedia</option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] bg-white h-[50px]">
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[28%]">SPPG</th>
                    <th className="px-3 text-[12px] font-bold text-[#405760] w-[24%]">Waktu</th>
                    <th className="px-3 text-[12px] font-bold text-[#405760] w-[24%]">Oil &amp; Grease</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                        Memuat data pembacaan sensor...
                      </td>
                    </tr>
                  ) : filteredReadings.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                        Tidak ada riwayat pembacaan sensor yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredReadings.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => handleSelectReading(item)}
                        className={`h-[52px] hover:bg-[#f8fafb] transition-colors cursor-pointer ${
                          selectedReading?.id === item.id ? "bg-[#e8f2ef]/60" : ""
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <p className="text-[13px] font-semibold text-[#1c313b]">
                            {item.sppg?.namaSppg || `SPPG #${item.sppgId}`}
                          </p>
                          <span className="text-[11px] text-[#405760]">Sumber: {item.sumberData}</span>
                        </td>
                        <td className="px-3 py-2.5 text-[12px] text-[#405760]">
                          {new Date(item.waktuPembacaan).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-3 py-2.5 text-[13px] font-bold text-[#1c313b]">
                          {item.statusKetersediaan === "TIDAK_TERSEDIA"
                            ? "—"
                            : item.oilGrease !== null
                            ? `${item.oilGrease} mg/L`
                            : "—"}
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

        {/* Kolom Kanan: Panel Status Evaluasi & Trigger Simulasi (Figma: w-[350px]) */}
        <div className="w-full lg:w-[350px] space-y-6 shrink-0">
          {/* Panel Hasil Verifikasi */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
            <h3 className="text-[18px] font-bold text-[#1c313b] mb-3">
              Hasil Verifikasi
            </h3>

            {currentReading ? (
              <div className="space-y-4">
                <div className="p-4 rounded-[6px] border text-center">
                  {currentReading.statusKetersediaan === "TIDAK_TERSEDIA" ? (
                    <div className="bg-gray-50 border-gray-200 p-3 rounded">
                      <p className="text-[16px] font-bold text-gray-800">
                        Data Tidak Tersedia
                      </p>
                      <p className="text-[12px] text-gray-600 mt-1">
                        Sensor offline / pembacaan gagal (AR-07)
                      </p>
                    </div>
                  ) : currentReading.statusVerifikasi === "TERINDIKASI" ? (
                    <div className="bg-red-50 border border-red-200 p-3 rounded">
                      <p className="text-[16px] font-bold text-red-700">
                        Terindikasi - Perlu Pemeriksaan
                      </p>
                      <p className="text-[12px] text-red-600 mt-1">
                        Kandungan lemak &gt; 5.0 mg/L ({currentReading.oilGrease} mg/L)
                      </p>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded">
                      <p className="text-[16px] font-bold text-emerald-700">
                        Kondisi Normal
                      </p>
                      <p className="text-[12px] text-emerald-600 mt-1">
                        Kandungan lemak &le; 5.0 mg/L ({currentReading.oilGrease} mg/L)
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-[12px] text-[#405760] space-y-1.5 border-t border-[#d9e3ed] pt-3">
                  <p>
                    <span className="font-semibold text-[#1c313b]">Aturan AR-06:</span> Status verifikasi hanya dipengaruhi oleh parameter Oil &amp; Grease.
                  </p>
                  <p>
                    <span className="font-semibold text-[#1c313b]">Aturan AR-07:</span> Pembacaan gagal tidak pernah dianggap normal.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#405760]">Pilih pembacaan pada tabel.</p>
            )}
          </div>

          {/* Form Trigger Generator Simulasi Pembacaan */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
            <h3 className="text-[18px] font-bold text-[#1c313b] mb-1">
              Trigger Simulasi Sensor
            </h3>
            <p className="text-[12px] text-[#405760] mb-4">
              Uji coba generator internal (AR-05) untuk demonstrasi evaluasi
            </p>

            <form onSubmit={handleSimulate} className="space-y-4">
              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                  Target SPPG
                </label>
                <select
                  value={simSppgId}
                  onChange={(e) => setSimSppgId(e.target.value)}
                  className="w-full h-[40px] px-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[13px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                >
                  {sppgOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} - {s.namaSppg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                  Skenario Pembacaan
                </label>
                <select
                  value={simScenario}
                  onChange={(e) => setSimScenario(e.target.value as any)}
                  className="w-full h-[40px] px-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[13px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                >
                  <option value="NORMAL">Normal (&le; 5.0 mg/L)</option>
                  <option value="TERINDIKASI">Terindikasi (&gt; 5.0 mg/L)</option>
                  <option value="TIDAK_TERSEDIA">Data Tidak Tersedia (AR-07)</option>
                </select>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSimulating}
                  className="w-full h-[42px] bg-[#11594f] hover:bg-[#0c423a] text-white font-bold rounded-[5px]"
                >
                  Kirim Simulasi Pembacaan Baru
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
