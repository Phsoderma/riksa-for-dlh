"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  LiveGreaseTrapMonitor,
  LiveReadingPoint,
  RawGreaseTrapReading,
} from "@/components/grease-trap/LiveGreaseTrapMonitor";

interface AdminGreaseTrapReading extends RawGreaseTrapReading {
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
  const [readings, setReadings] = useState<AdminGreaseTrapReading[]>([]);
  const [sppgOptions, setSppgOptions] = useState<SppgOption[]>([]);
  const [activeSppgId, setActiveSppgId] = useState<number>(1);
  const [activeSppgHistory, setActiveSppgHistory] = useState<AdminGreaseTrapReading[]>([]);
  const [selectedReading, setSelectedReading] = useState<AdminGreaseTrapReading | null>(null);
  const [liveLatest, setLiveLatest] = useState<LiveReadingPoint | null>(null);
  const [lastTriggeredReading, setLastTriggeredReading] = useState<RawGreaseTrapReading | null>(null);

  const [search, setSearch] = useState("");
  const [sppgPickerQuery, setSppgPickerQuery] = useState("");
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
          const first = dataReadings.data[0];
          setSelectedReading(first);
          setActiveSppgId(first.sppgId);
          setSimSppgId(String(first.sppgId));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  // Fetch per-SPPG DB history whenever DLH switches active SPPG
  useEffect(() => {
    let cancelled = false;
    const fetchActiveSppgHistory = async () => {
      try {
        const res = await fetch(`/api/v1/pasca-grease-trap?sppg_id=${activeSppgId}`);
        const data = await res.json();
        if (!cancelled && data.success) {
          setActiveSppgHistory(data.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat riwayat SPPG terpilih:", err);
      }
    };
    fetchActiveSppgHistory();
    setLiveLatest(null);
    return () => {
      cancelled = true;
    };
  }, [activeSppgId]);

  const handleSelectSppg = (sppgId: number) => {
    setActiveSppgId(sppgId);
    setSimSppgId(String(sppgId));
    setFeedbackMsg(null);
    const matched = readings.find((r) => r.sppgId === sppgId);
    if (matched) {
      setSelectedReading(matched);
    }
  };

  const handleSelectReading = (reading: AdminGreaseTrapReading) => {
    setSelectedReading(reading);
    setActiveSppgId(reading.sppgId);
    setSimSppgId(String(reading.sppgId));
    setFeedbackMsg(null);
  };

  const handleLiveTick = useCallback((point: LiveReadingPoint) => {
    setLiveLatest(point);
  }, []);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSimulating(true);
    setFeedbackMsg(null);

    try {
      const targetId = parseInt(simSppgId, 10);
      const res = await fetch(`/api/v1/pasca-grease-trap/pembacaan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SIMULATE",
          sppgId: targetId,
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
        text: `Simulasi pembacaan untuk SPPG #${targetId} berhasil dicatat dengan status: ${data.data.statusVerifikasi || "Data tidak tersedia"}!`,
      });
      setActiveSppgId(targetId);
      setSelectedReading(data.data);
      setLastTriggeredReading(data.data);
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

  // Unique recent SPPGs from readings for 1-click quick switcher pills
  const quickSwitchSppgs = useMemo(() => {
    const map = new Map<
      number,
      {
        sppgId: number;
        namaSppg: string;
        statusKetersediaan: "TERSEDIA" | "TIDAK_TERSEDIA";
        statusVerifikasi: "NORMAL" | "TERINDIKASI" | null;
        oilGrease: string | null;
      }
    >();
    for (const r of readings) {
      if (!map.has(r.sppgId)) {
        map.set(r.sppgId, {
          sppgId: r.sppgId,
          namaSppg: r.sppg?.namaSppg || `SPPG #${r.sppgId}`,
          statusKetersediaan: r.statusKetersediaan,
          statusVerifikasi: r.statusVerifikasi,
          oilGrease: r.oilGrease,
        });
      }
      if (map.size >= 8) break;
    }
    return Array.from(map.values());
  }, [readings]);

  const filteredSppgOptions = useMemo(() => {
    if (!sppgPickerQuery.trim()) return sppgOptions;
    const q = sppgPickerQuery.toLowerCase();
    return sppgOptions.filter(
      (s) => s.namaSppg.toLowerCase().includes(q) || String(s.id).includes(q)
    );
  }, [sppgOptions, sppgPickerQuery]);

  const activeSppgName = useMemo(() => {
    const fromOptions = sppgOptions.find((s) => s.id === activeSppgId);
    if (fromOptions) return fromOptions.namaSppg;
    const fromReadings = readings.find((r) => r.sppgId === activeSppgId);
    if (fromReadings?.sppg?.namaSppg) return fromReadings.sppg.namaSppg;
    return `SPPG #${activeSppgId}`;
  }, [activeSppgId, sppgOptions, readings]);

  const currentReading =
    (selectedReading?.sppgId === activeSppgId ? selectedReading : null) ||
    activeSppgHistory[0] ||
    readings.find((r) => r.sppgId === activeSppgId) ||
    null;

  const activeStatusAvailability =
    liveLatest?.statusKetersediaan ?? currentReading?.statusKetersediaan;
  const activeStatusVerification =
    liveLatest !== null ? liveLatest.statusVerifikasi : currentReading?.statusVerifikasi;
  const activeOilGrease =
    liveLatest !== null
      ? liveLatest.oilGrease !== null
        ? liveLatest.oilGrease.toFixed(2)
        : null
      : currentReading?.oilGrease ?? null;

  return (
    <div className="w-full space-y-7">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Verifikasi Pasca-Grease-Trap
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Dashboard monitoring sensor real-time seluruh SPPG &bull; evaluasi threshold lemak/minyak (&le; 5 mg/L Normal vs &gt; 5 mg/L Terindikasi)
          </p>
        </div>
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

      {/* Selector Fasilitas SPPG untuk Live Monitoring DLH */}
      <div className="bg-white border border-[#c8d5d9] rounded-[8px] p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold text-[#1c313b]">
              Pilih SPPG yang Dipantau ({sppgOptions.length || 150} Fasilitas Tersedia)
            </p>
            <p className="text-[11px] text-[#405760]">
              Pilih dari daftar atau klik baris pada tabel Riwayat Pembacaan untuk melihat grafik live SPPG tersebut
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              placeholder="Filter nama/ID SPPG..."
              value={sppgPickerQuery}
              onChange={(e) => setSppgPickerQuery(e.target.value)}
              className="h-[36px] px-3 bg-[#f7f9fa] border border-[#c8d5d9] rounded-[5px] text-[12px] text-[#1c313b] focus:outline-none focus:border-[#11594f] sm:w-[190px]"
            />
            <select
              aria-label="Pilih SPPG untuk pantauan live"
              value={activeSppgId}
              onChange={(e) => handleSelectSppg(parseInt(e.target.value, 10))}
              className="h-[36px] px-3 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[12px] font-bold text-[#11594f] focus:outline-none cursor-pointer sm:min-w-[240px]"
            >
              {filteredSppgOptions.length > 0 ? (
                filteredSppgOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{s.id} - {s.namaSppg}
                  </option>
                ))
              ) : (
                <option value={activeSppgId}>
                  #{activeSppgId} - {activeSppgName}
                </option>
              )}
            </select>
          </div>
        </div>

        {/* Quick-switch pills untuk SPPG dengan pembacaan terbaru */}
        {quickSwitchSppgs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#d9e3ed]">
            <span className="text-[11px] font-semibold text-[#405760] mr-1">
              Akses Cepat:
            </span>
            {quickSwitchSppgs.map((item) => {
              const isSelected = item.sppgId === activeSppgId;
              const dotColor =
                item.statusKetersediaan === "TIDAK_TERSEDIA"
                  ? "bg-amber-500"
                  : item.statusVerifikasi === "TERINDIKASI"
                  ? "bg-red-500"
                  : "bg-emerald-500";
              return (
                <button
                  key={item.sppgId}
                  type="button"
                  onClick={() => handleSelectSppg(item.sppgId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#11594f] text-white border-[#11594f]"
                      : "bg-[#f7f9fa] text-[#1c313b] border-[#c8d5d9] hover:bg-[#e8f2ef] hover:border-[#11594f]"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                  <span>{item.namaSppg}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Telemetry Dashboard untuk SPPG terpilih */}
      <LiveGreaseTrapMonitor
        sppgId={activeSppgId}
        sppgName={activeSppgName}
        role="DLH"
        initialHistory={activeSppgHistory}
        externalLatest={lastTriggeredReading}
        onLiveTick={handleLiveTick}
      />

      {/* Main Content: Tabel Riwayat di Kiri & Panel Evaluasi + Generator Simulasi di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Tabel Riwayat Pembacaan Sensor */}
        <div className="w-full lg:w-[650px] flex-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[19px] font-bold text-[#1c313b]">
                Riwayat Pembacaan Seluruh SPPG
              </h3>
              <p className="text-[11px] text-[#405760]">
                Klik baris SPPG mana saja untuk memantau grafik live-nya di atas
              </p>
            </div>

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
                          activeSppgId === item.sppgId ? "bg-[#e8f2ef]/60" : ""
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

        {/* Kolom Kanan: Panel Status Evaluasi & Trigger Simulasi */}
        <div className="w-full lg:w-[350px] space-y-6 shrink-0">
          {/* Panel Hasil Verifikasi */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
            <h3 className="text-[18px] font-bold text-[#1c313b] mb-1">
              Hasil Verifikasi
            </h3>
            <p className="text-[11px] text-[#405760] mb-3">
              Status live untuk <strong>{activeSppgName}</strong>
            </p>

            <div className="space-y-4">
              <div className="p-4 rounded-[6px] border border-[#d9e3ed] text-center">
                {activeStatusAvailability === "TIDAK_TERSEDIA" ? (
                  <div className="bg-gray-50 border border-gray-200 p-3 rounded">
                    <p className="text-[16px] font-bold text-gray-800">
                      Data Tidak Tersedia
                    </p>
                    <p className="text-[12px] text-gray-600 mt-1">
                      Sensor offline / pembacaan gagal (AR-07)
                    </p>
                  </div>
                ) : activeStatusVerification === "TERINDIKASI" ? (
                  <div className="bg-red-50 border border-red-200 p-3 rounded">
                    <p className="text-[16px] font-bold text-red-700">
                      Terindikasi &mdash; Perlu Pemeriksaan
                    </p>
                    <p className="text-[12px] text-red-600 mt-1">
                      Kandungan lemak &gt; 5.0 mg/L ({activeOilGrease ?? "—"} mg/L)
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 p-3 rounded">
                    <p className="text-[16px] font-bold text-emerald-700">
                      Kondisi Normal
                    </p>
                    <p className="text-[12px] text-emerald-600 mt-1">
                      Kandungan lemak &le; 5.0 mg/L ({activeOilGrease ?? "—"} mg/L)
                    </p>
                  </div>
                )}
              </div>

              <div className="text-[12px] text-[#405760] space-y-1.5 border-t border-[#d9e3ed] pt-3">
                <p>
                  <span className="font-semibold text-[#1c313b]">Aturan AR-06:</span> Status verifikasi hanya dipengaruhi oleh parameter Oil &amp; Grease (&le; 5.0 mg/L Normal, &gt; 5.0 mg/L Terindikasi).
                </p>
                <p>
                  <span className="font-semibold text-[#1c313b]">Aturan AR-07:</span> Pembacaan gagal tidak pernah dianggap normal.
                </p>
              </div>
            </div>
          </div>

          {/* Form Trigger Generator Simulasi Pembacaan */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
            <h3 className="text-[18px] font-bold text-[#1c313b] mb-1">
              Trigger Simulasi Sensor
            </h3>
            <p className="text-[12px] text-[#405760] mb-4">
              Catat pembacaan simulasi baru ke database (AR-05) dan tampilkan pada grafik live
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
                  onChange={(e) =>
                    setSimScenario(e.target.value as "NORMAL" | "TERINDIKASI" | "TIDAK_TERSEDIA")
                  }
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
