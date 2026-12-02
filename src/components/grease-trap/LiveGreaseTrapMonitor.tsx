"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";

export interface RawGreaseTrapReading {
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

export interface LiveReadingPoint {
  id: string;
  waktuPembacaan: string;
  oilGrease: number | null;
  ph: number | null;
  turbidity: number | null;
  statusKetersediaan: "TERSEDIA" | "TIDAK_TERSEDIA";
  statusVerifikasi: "NORMAL" | "TERINDIKASI" | null;
  sumberData: string;
  isLiveTick?: boolean;
}

type SimMode = "AUTO" | "SPIKE" | "OFFLINE";

interface LiveGreaseTrapMonitorProps {
  sppgId: number;
  sppgName: string;
  role: "DLH" | "PENGELOLA_SPPG";
  initialHistory: RawGreaseTrapReading[];
  externalLatest?: RawGreaseTrapReading | null;
  onLiveTick?: (point: LiveReadingPoint) => void;
}

const THRESHOLD_OIL_GREASE = 5.0;
const MAX_POINTS = 24;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number) {
  return Math.round(val * 100) / 100;
}

function evaluateStatus(
  availability: "TERSEDIA" | "TIDAK_TERSEDIA",
  oilGrease: number | null
): "NORMAL" | "TERINDIKASI" | null {
  if (availability === "TIDAK_TERSEDIA" || oilGrease === null || Number.isNaN(oilGrease)) {
    return null;
  }
  return oilGrease <= THRESHOLD_OIL_GREASE ? "NORMAL" : "TERINDIKASI";
}

function formatTimeShort(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function buildInitialSeries(
  sppgId: number,
  history: RawGreaseTrapReading[]
): LiveReadingPoint[] {
  // Convert real DB history (newest-first -> oldest-first)
  const dbPoints: LiveReadingPoint[] = [...history]
    .filter((r) => r.sppgId === sppgId)
    .slice(0, 14)
    .reverse()
    .map((r) => {
      const og = r.oilGrease !== null ? parseFloat(r.oilGrease) : null;
      const phVal = r.ph !== null ? parseFloat(r.ph) : null;
      const turbVal = r.turbidity !== null ? parseFloat(r.turbidity) : null;
      return {
        id: `db-${r.id}`,
        waktuPembacaan: r.waktuPembacaan,
        oilGrease: r.statusKetersediaan === "TIDAK_TERSEDIA" ? null : og,
        ph: r.statusKetersediaan === "TIDAK_TERSEDIA" ? null : phVal,
        turbidity: r.statusKetersediaan === "TIDAK_TERSEDIA" ? null : turbVal,
        statusKetersediaan: r.statusKetersediaan,
        statusVerifikasi: r.statusVerifikasi,
        sumberData: r.sumberData,
        isLiveTick: false,
      };
    });

  // Find a sensible baseline for this SPPG
  const lastAvailable = [...dbPoints]
    .reverse()
    .find((p) => p.statusKetersediaan === "TERSEDIA" && p.oilGrease !== null);

  // Seed deterministic-ish baseline from sppgId if no DB reading exists
  const seededBaseOg = lastAvailable?.oilGrease ?? round2(2.2 + ((sppgId * 1.37) % 3.6));
  const seededBasePh = lastAvailable?.ph ?? round2(6.8 + ((sppgId * 0.29) % 1.1));
  const seededBaseTurb = lastAvailable?.turbidity ?? round2(12 + ((sppgId * 7.3) % 24));

  const targetCount = 14;
  if (dbPoints.length >= targetCount) {
    return dbPoints.slice(-MAX_POINTS);
  }

  // Backfill smooth realistic telemetry leading up to the current moment
  const backfillCount = targetCount - dbPoints.length;
  const now = Date.now();
  const backfill: LiveReadingPoint[] = [];

  let curOg = seededBaseOg;
  let curPh = seededBasePh;
  let curTurb = seededBaseTurb;

  for (let i = backfillCount; i >= 1; i--) {
    const t = new Date(now - (i + dbPoints.length) * 2500).toISOString();
    const wave = Math.sin((i + sppgId) * 0.7) * 0.45;
    curOg = round2(clamp(curOg + wave + (Math.random() - 0.5) * 0.55, 0.8, 12.5));
    curPh = round2(clamp(curPh + (Math.random() - 0.5) * 0.16, 5.4, 8.8));
    curTurb = round2(clamp(curTurb + (Math.random() - 0.5) * 3.5, 4.0, 95.0));

    backfill.push({
      id: `init-${sppgId}-${i}`,
      waktuPembacaan: t,
      oilGrease: curOg,
      ph: curPh,
      turbidity: curTurb,
      statusKetersediaan: "TERSEDIA",
      statusVerifikasi: evaluateStatus("TERSEDIA", curOg),
      sumberData: "SIMULASI",
      isLiveTick: false,
    });
  }

  return [...backfill, ...dbPoints].slice(-MAX_POINTS);
}

export function LiveGreaseTrapMonitor({
  sppgId,
  sppgName,
  role,
  initialHistory,
  externalLatest,
  onLiveTick,
}: LiveGreaseTrapMonitorProps) {
  const [series, setSeries] = useState<LiveReadingPoint[]>([]);
  const [isLive, setIsLive] = useState(true);
  const [intervalMs, setIntervalMs] = useState<number>(2500);
  const [simMode, setSimMode] = useState<SimMode>("AUTO");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredSupportIdx, setHoveredSupportIdx] = useState<number | null>(null);

  const tickCounterRef = useRef(0);
  const lastExternalIdRef = useRef<number | null>(externalLatest?.id ?? null);
  const onLiveTickRef = useRef(onLiveTick);
  onLiveTickRef.current = onLiveTick;

  // Rebuild series on client whenever user switches SPPG or initialHistory loads
  const historySignature = useMemo(() => {
    const filtered = initialHistory.filter((r) => r.sppgId === sppgId);
    return `${sppgId}:${filtered.length}:${filtered[0]?.id ?? "none"}`;
  }, [sppgId, initialHistory]);

  useEffect(() => {
    setSeries(buildInitialSeries(sppgId, initialHistory));
    setHoveredIdx(null);
    setHoveredSupportIdx(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historySignature]);

  // Notify parent safely after commit when latest point updates
  const latestPoint = series[series.length - 1] ?? null;
  useEffect(() => {
    if (latestPoint && onLiveTickRef.current) {
      onLiveTickRef.current(latestPoint);
    }
  }, [latestPoint]);

  // Append externally triggered reading (e.g. DLH clicks "Kirim Simulasi Pembacaan Baru")
  useEffect(() => {
    if (!externalLatest || externalLatest.sppgId !== sppgId) return;
    if (lastExternalIdRef.current === externalLatest.id) return;
    lastExternalIdRef.current = externalLatest.id;

    const og = externalLatest.oilGrease !== null ? parseFloat(externalLatest.oilGrease) : null;
    const phVal = externalLatest.ph !== null ? parseFloat(externalLatest.ph) : null;
    const turbVal = externalLatest.turbidity !== null ? parseFloat(externalLatest.turbidity) : null;

    const newPoint: LiveReadingPoint = {
      id: `ext-${externalLatest.id}`,
      waktuPembacaan: externalLatest.waktuPembacaan,
      oilGrease: externalLatest.statusKetersediaan === "TIDAK_TERSEDIA" ? null : og,
      ph: externalLatest.statusKetersediaan === "TIDAK_TERSEDIA" ? null : phVal,
      turbidity: externalLatest.statusKetersediaan === "TIDAK_TERSEDIA" ? null : turbVal,
      statusKetersediaan: externalLatest.statusKetersediaan,
      statusVerifikasi: externalLatest.statusVerifikasi,
      sumberData: externalLatest.sumberData,
      isLiveTick: false,
    };

    setSeries((prev) => {
      if (prev.some((p) => p.id === newPoint.id)) return prev;
      return [...prev, newPoint].slice(-MAX_POINTS);
    });
  }, [externalLatest, sppgId]);

  // Live telemetry timer
  useEffect(() => {
    if (!isLive) return;

    const timer = setInterval(() => {
      tickCounterRef.current += 1;
      const tick = tickCounterRef.current;

      setSeries((prev) => {
        const lastAvailable = [...prev]
          .reverse()
          .find((p) => p.statusKetersediaan === "TERSEDIA" && p.oilGrease !== null);

        const prevOg = lastAvailable?.oilGrease ?? 3.2;
        const prevPh = lastAvailable?.ph ?? 7.1;
        const prevTurb = lastAvailable?.turbidity ?? 18.0;

        let nextPoint: LiveReadingPoint;

        // Handle explicit offline test mode or rare realistic sensor dropout (~3% in AUTO)
        if (simMode === "OFFLINE" || (simMode === "AUTO" && Math.random() < 0.03)) {
          nextPoint = {
            id: `live-${sppgId}-${Date.now()}-${tick}`,
            waktuPembacaan: new Date().toISOString(),
            oilGrease: null,
            ph: null,
            turbidity: null,
            statusKetersediaan: "TIDAK_TERSEDIA",
            statusVerifikasi: null,
            sumberData: "SIMULASI",
            isLiveTick: true,
          };
        } else if (simMode === "SPIKE") {
          // Elevated grease scenario (> 5.0 mg/L)
          const target = 7.4 + Math.sin(tick * 0.6) * 2.2;
          const nextOg = round2(
            clamp(prevOg + (target - prevOg) * 0.45 + (Math.random() - 0.45) * 0.9, 5.2, 13.8)
          );
          const nextPh = round2(clamp(prevPh + (6.1 - prevPh) * 0.2 + (Math.random() - 0.5) * 0.18, 5.3, 8.6));
          const nextTurb = round2(clamp(prevTurb + (58 - prevTurb) * 0.25 + (Math.random() - 0.5) * 6, 15, 98));

          nextPoint = {
            id: `live-${sppgId}-${Date.now()}-${tick}`,
            waktuPembacaan: new Date().toISOString(),
            oilGrease: nextOg,
            ph: nextPh,
            turbidity: nextTurb,
            statusKetersediaan: "TERSEDIA",
            statusVerifikasi: evaluateStatus("TERSEDIA", nextOg),
            sumberData: "SIMULASI",
            isLiveTick: true,
          };
        } else {
          // Natural realistic random-walk with mean reversion & occasional grease surge
          const surge = Math.random() < 0.14 ? 1.5 + Math.random() * 2.1 : 0;
          const meanTarget = prevOg > 5.8 ? 3.8 : 3.4;
          const drift = (meanTarget - prevOg) * 0.16 + (Math.random() - 0.48) * 0.95 + surge;
          const nextOg = round2(clamp(prevOg + drift, 0.9, 12.8));

          // Correlate turbidity slightly with oil & grease for realism (still supporting only per AR-06)
          const turbTarget = nextOg > 5.0 ? 42 + nextOg * 2.5 : 14 + nextOg * 2.2;
          const nextTurb = round2(
            clamp(prevTurb + (turbTarget - prevTurb) * 0.25 + (Math.random() - 0.5) * 3.8, 4.5, 96.0)
          );
          const nextPh = round2(
            clamp(prevPh + (7.1 - prevPh) * 0.15 + (Math.random() - 0.5) * 0.16, 5.5, 8.7)
          );

          nextPoint = {
            id: `live-${sppgId}-${Date.now()}-${tick}`,
            waktuPembacaan: new Date().toISOString(),
            oilGrease: nextOg,
            ph: nextPh,
            turbidity: nextTurb,
            statusKetersediaan: "TERSEDIA",
            statusVerifikasi: evaluateStatus("TERSEDIA", nextOg),
            sumberData: "SIMULASI",
            isLiveTick: true,
          };
        }

        return [...prev, nextPoint].slice(-MAX_POINTS);
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isLive, intervalMs, simMode, sppgId]);

  const latest = series[series.length - 1] ?? null;
  const previousAvailable = useMemo(() => {
    for (let i = series.length - 2; i >= 0; i--) {
      if (series[i].statusKetersediaan === "TERSEDIA" && series[i].oilGrease !== null) {
        return series[i];
      }
    }
    return null;
  }, [series]);

  const ogDelta =
    latest?.oilGrease !== null &&
    latest?.oilGrease !== undefined &&
    previousAvailable?.oilGrease !== null &&
    previousAvailable?.oilGrease !== undefined
      ? round2(latest.oilGrease - previousAvailable.oilGrease)
      : null;

  const phDelta =
    latest?.ph !== null &&
    latest?.ph !== undefined &&
    previousAvailable?.ph !== null &&
    previousAvailable?.ph !== undefined
      ? round2(latest.ph - previousAvailable.ph)
      : null;

  const turbDelta =
    latest?.turbidity !== null &&
    latest?.turbidity !== undefined &&
    previousAvailable?.turbidity !== null &&
    previousAvailable?.turbidity !== undefined
      ? round2(latest.turbidity - previousAvailable.turbidity)
      : null;

  // Session statistics for Oil & Grease
  const stats = useMemo(() => {
    const validOg = series
      .filter((p) => p.statusKetersediaan === "TERSEDIA" && p.oilGrease !== null)
      .map((p) => p.oilGrease as number);

    const terindikasiCount = series.filter((p) => p.statusVerifikasi === "TERINDIKASI").length;
    const offlineCount = series.filter((p) => p.statusKetersediaan === "TIDAK_TERSEDIA").length;

    if (validOg.length === 0) {
      return { min: null, max: null, avg: null, terindikasiCount, offlineCount };
    }

    const min = Math.min(...validOg);
    const max = Math.max(...validOg);
    const avg = round2(validOg.reduce((a, b) => a + b, 0) / validOg.length);
    return { min, max, avg, terindikasiCount, offlineCount };
  }, [series]);

  // Primary Chart Geometry (Oil & Grease)
  const chartW = 760;
  const chartH = 240;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const yMaxOg = useMemo(() => {
    const maxVal = stats.max ?? 6;
    return Math.max(10, Math.ceil((maxVal + 1.5) / 2) * 2);
  }, [stats.max]);

  const xFor = (idx: number, total: number) => {
    if (total <= 1) return padL + plotW;
    return padL + (idx / (total - 1)) * plotW;
  };

  const yForOg = (val: number) => {
    const ratio = clamp(val / yMaxOg, 0, 1);
    return padT + plotH - ratio * plotH;
  };

  const thresholdY = yForOg(THRESHOLD_OIL_GREASE);

  // Build contiguous SVG line segments (gaps on TIDAK_TERSEDIA per AR-07)
  const ogSegments = useMemo(() => {
    const segments: { points: { x: number; y: number; idx: number }[] }[] = [];
    let current: { x: number; y: number; idx: number }[] = [];

    series.forEach((p, idx) => {
      if (p.statusKetersediaan === "TERSEDIA" && p.oilGrease !== null) {
        current.push({
          x: xFor(idx, series.length),
          y: yForOg(p.oilGrease),
          idx,
        });
      } else if (current.length > 0) {
        segments.push({ points: current });
        current = [];
      }
    });
    if (current.length > 0) {
      segments.push({ points: current });
    }
    return segments;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, yMaxOg]);

  // Gauge meter percentage (0 - 15 mg/L scale)
  const gaugeMax = 15;
  const thresholdPercent = (THRESHOLD_OIL_GREASE / gaugeMax) * 100;
  const currentGaugePercent =
    latest?.statusKetersediaan === "TERSEDIA" && latest.oilGrease !== null
      ? clamp((latest.oilGrease / gaugeMax) * 100, 0, 100)
      : 0;

  const isAlert = latest?.statusVerifikasi === "TERINDIKASI";
  const isOffline = latest?.statusKetersediaan === "TIDAK_TERSEDIA";

  // Supporting charts geometry
  const supW = 360;
  const supH = 130;
  const supPadL = 36;
  const supPadR = 14;
  const supPadT = 14;
  const supPadB = 24;
  const supPlotW = supW - supPadL - supPadR;
  const supPlotH = supH - supPadT - supPadB;

  const buildSupportSegments = (
    extractor: (p: LiveReadingPoint) => number | null,
    minVal: number,
    maxVal: number
  ) => {
    const segs: { x: number; y: number; idx: number }[][] = [];
    let cur: { x: number; y: number; idx: number }[] = [];
    series.forEach((p, idx) => {
      const v = p.statusKetersediaan === "TERSEDIA" ? extractor(p) : null;
      if (v !== null) {
        const x =
          series.length <= 1
            ? supPadL + supPlotW
            : supPadL + (idx / (series.length - 1)) * supPlotW;
        const ratio = clamp((v - minVal) / (maxVal - minVal), 0, 1);
        const y = supPadT + supPlotH - ratio * supPlotH;
        cur.push({ x, y, idx });
      } else if (cur.length > 0) {
        segs.push(cur);
        cur = [];
      }
    });
    if (cur.length > 0) segs.push(cur);
    return segs;
  };

  const phSegments = useMemo(
    () => buildSupportSegments((p) => p.ph, 4.5, 9.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series]
  );

  const turbSegments = useMemo(
    () => buildSupportSegments((p) => p.turbidity, 0, 100),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series]
  );

  const hoveredPoint = hoveredIdx !== null ? series[hoveredIdx] : null;
  const hoveredSupportPoint = hoveredSupportIdx !== null ? series[hoveredSupportIdx] : null;

  return (
    <div className="space-y-5">
      {/* Live Control Header Banner */}
      <div
        className={`bg-white border rounded-[8px] p-4 sm:p-5 shadow-xs transition-colors ${
          isAlert
            ? "border-red-300 ring-1 ring-red-100"
            : isOffline
            ? "border-amber-300 ring-1 ring-amber-100"
            : "border-[#c8d5d9]"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {/* Pulsing LIVE badge */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  !isLive
                    ? "bg-gray-100 text-gray-700 border-gray-300"
                    : isAlert
                    ? "bg-red-50 text-red-700 border-red-200"
                    : isOffline
                    ? "bg-amber-50 text-amber-800 border-amber-300"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                <span className="relative flex h-2 w-2">
                  {isLive && (
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        isAlert
                          ? "bg-red-500"
                          : isOffline
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                    />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      !isLive
                        ? "bg-gray-400"
                        : isAlert
                        ? "bg-red-600"
                        : isOffline
                        ? "bg-amber-500"
                        : "bg-emerald-600"
                    }`}
                  />
                </span>
                {isLive ? "LIVE TELEMETRI" : "DIJEDA"}
              </span>

              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#eef3f4] text-[#11594f] border border-[#c8d5d9]">
                Simulasi Sensor &bull; AR-05
              </span>

              <span className="text-[11px] text-[#405760]">
                Update terakhir:{" "}
                <strong className="text-[#1c313b]">
                  {latest ? formatTimeShort(latest.waktuPembacaan) : "—"}
                </strong>
              </span>
            </div>

            <h3 className="text-[17px] sm:text-[18px] font-bold text-[#1c313b]">
              Monitoring Real-Time Pasca-Grease-Trap &bull; {sppgName}
            </h3>
            <p className="text-[12px] text-[#405760]">
              {role === "DLH"
                ? "Menampilkan aliran sensor fasilitas terpilih secara langsung. Pilih SPPG lain pada dropdown atau tabel di bawah untuk mengganti pantauan."
                : "Menampilkan aliran sensor pasca-grease-trap khusus fasilitas Anda secara langsung (Read-only)."}
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Interval pembaruan sensor"
              value={intervalMs}
              onChange={(e) => setIntervalMs(Number(e.target.value))}
              className="h-[34px] px-2.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[12px] font-medium text-[#1c313b] focus:outline-none focus:border-[#11594f] cursor-pointer"
            >
              <option value={1500}>Interval: 1.5 dtk</option>
              <option value={2500}>Interval: 2.5 dtk</option>
              <option value={5000}>Interval: 5 dtk</option>
            </select>

            {role === "DLH" && (
              <select
                aria-label="Mode simulasi live"
                value={simMode}
                onChange={(e) => setSimMode(e.target.value as SimMode)}
                className="h-[34px] px-2.5 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[12px] font-semibold text-[#11594f] focus:outline-none cursor-pointer"
              >
                <option value="AUTO">Mode: Fluktuasi Alami</option>
                <option value="SPIKE">Mode: Uji Lonjakan (&gt; 5 mg/L)</option>
                <option value="OFFLINE">Mode: Uji Sensor Offline</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => setIsLive((v) => !v)}
              className={`h-[34px] px-3.5 rounded-[5px] text-[12px] font-bold border transition-colors cursor-pointer ${
                isLive
                  ? "bg-white hover:bg-gray-50 text-[#1c313b] border-[#c8d5d9]"
                  : "bg-[#11594f] hover:bg-[#0c423a] text-white border-[#11594f]"
              }`}
            >
              {isLive ? "Jeda Live" : "Lanjutkan Live"}
            </button>
          </div>
        </div>

        {/* 4 Live KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
          {/* KPI 1: Oil & Grease + Threshold Bar */}
          <div
            className={`rounded-[7px] border p-4 flex flex-col justify-between transition-colors ${
              isAlert
                ? "bg-red-50/60 border-red-200"
                : isOffline
                ? "bg-gray-50 border-gray-200"
                : "bg-[#f8fbfa] border-[#c8d5d9]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#405760]">
                Oil &amp; Grease (Utama)
              </span>
              {ogDelta !== null && !isOffline && (
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    ogDelta > 0
                      ? "bg-red-100/80 text-red-700"
                      : ogDelta < 0
                      ? "bg-emerald-100/80 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {ogDelta > 0 ? `▲ +${ogDelta}` : ogDelta < 0 ? `▼ ${ogDelta}` : "• 0.00"}
                </span>
              )}
            </div>

            <div className="my-1.5 flex items-baseline gap-1.5">
              <span
                className={`text-[26px] font-bold tabular-nums leading-none ${
                  isAlert ? "text-red-700" : isOffline ? "text-gray-500" : "text-[#1c313b]"
                }`}
              >
                {isOffline
                  ? "—"
                  : latest?.oilGrease !== null && latest?.oilGrease !== undefined
                  ? latest.oilGrease.toFixed(2)
                  : "—"}
              </span>
              {!isOffline && latest?.oilGrease !== null && (
                <span className="text-[12px] font-semibold text-[#405760]">mg/L</span>
              )}
            </div>

            {/* Threshold Meter */}
            <div className="space-y-1">
              <div className="relative h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isAlert ? "bg-red-500" : isOffline ? "bg-gray-400" : "bg-emerald-500"
                  }`}
                  style={{ width: `${currentGaugePercent}%` }}
                />
                {/* Threshold marker at 5.0 mg/L */}
                <div
                  className="absolute top-0 bottom-0 w-[2px] bg-[#1c313b]"
                  style={{ left: `${thresholdPercent}%` }}
                  title="Batas Threshold 5.0 mg/L"
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#405760]">
                <span>0</span>
                <span className="font-bold text-[#1c313b]">Batas: 5.0 mg/L</span>
                <span>15+</span>
              </div>
            </div>
          </div>

          {/* KPI 2: Status Verifikasi */}
          <div className="bg-white rounded-[7px] border border-[#c8d5d9] p-4 flex flex-col justify-between">
            <span className="text-[12px] font-semibold text-[#405760]">
              Status Verifikasi (AR-06/07)
            </span>
            <div className="my-2">
              {isOffline ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                  Data tidak tersedia
                </span>
              ) : isAlert ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-red-50 text-red-700 border border-red-200">
                  Terindikasi — Perlu Pemeriksaan
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded text-[13px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Normal (&le; 5.0 mg/L)
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#405760]">
              {isOffline
                ? "Sensor offline; tidak dianggap Normal"
                : latest?.oilGrease !== null && latest?.oilGrease !== undefined
                ? latest.oilGrease > THRESHOLD_OIL_GREASE
                  ? `Melebihi batas +${round2(latest.oilGrease - THRESHOLD_OIL_GREASE)} mg/L`
                  : `Aman (${round2(THRESHOLD_OIL_GREASE - latest.oilGrease)} mg/L di bawah batas)`
                : "Menunggu data sensor"}
            </p>
          </div>

          {/* KPI 3: pH (Pendukung) */}
          <div className="bg-white rounded-[7px] border border-[#c8d5d9] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#405760]">
                pH (Pendukung)
              </span>
              {phDelta !== null && !isOffline && (
                <span className="text-[11px] font-semibold text-[#405760] bg-[#eef3f4] px-1.5 py-0.5 rounded">
                  {phDelta > 0 ? `+${phDelta}` : phDelta}
                </span>
              )}
            </div>
            <div className="my-1.5 flex items-baseline gap-1.5">
              <span className="text-[26px] font-bold text-[#1c313b] tabular-nums leading-none">
                {isOffline
                  ? "—"
                  : latest?.ph !== null && latest?.ph !== undefined
                  ? latest.ph.toFixed(2)
                  : "—"}
              </span>
              {!isOffline && latest?.ph !== null && (
                <span className="text-[12px] text-[#405760]">pH</span>
              )}
            </div>
            <p className="text-[11px] text-[#405760]">
              Informasi pendukung &bull; tidak mengubah status
            </p>
          </div>

          {/* KPI 4: Turbidity (Pendukung) */}
          <div className="bg-white rounded-[7px] border border-[#c8d5d9] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#405760]">
                Turbidity (Pendukung)
              </span>
              {turbDelta !== null && !isOffline && (
                <span className="text-[11px] font-semibold text-[#405760] bg-[#eef3f4] px-1.5 py-0.5 rounded">
                  {turbDelta > 0 ? `+${turbDelta}` : turbDelta}
                </span>
              )}
            </div>
            <div className="my-1.5 flex items-baseline gap-1.5">
              <span className="text-[26px] font-bold text-[#1c313b] tabular-nums leading-none">
                {isOffline
                  ? "—"
                  : latest?.turbidity !== null && latest?.turbidity !== undefined
                  ? latest.turbidity.toFixed(1)
                  : "—"}
              </span>
              {!isOffline && latest?.turbidity !== null && (
                <span className="text-[12px] text-[#405760]">NTU</span>
              )}
            </div>
            <p className="text-[11px] text-[#405760]">
              Kekeruhan air limbah &bull; tidak mengubah status
            </p>
          </div>
        </div>
      </div>

      {/* Primary Live Chart: Oil & Grease with Threshold Line */}
      <div className="bg-white border border-[#c8d5d9] rounded-[8px] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-[15px] font-bold text-[#1c313b]">
              Grafik Real-Time Oil &amp; Grease (mg/L) &amp; Garis Batas Threshold
            </h4>
            <p className="text-[11px] text-[#405760]">
              Zona hijau (&le; 5.0 mg/L) = Normal &bull; Zona merah (&gt; 5.0 mg/L) = Terindikasi &bull; Garis terputus = Data tidak tersedia
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#405760]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Terindikasi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-red-600" /> Threshold 5.0 mg/L
            </span>
          </div>
        </div>

        {/* SVG Chart Container */}
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-[220px] sm:h-[250px] overflow-visible select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id={`ogGrad-${sppgId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#11594f" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#11594f" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Danger Zone (> 5.0 mg/L) */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={Math.max(0, thresholdY - padT)}
              fill="rgba(239, 68, 68, 0.06)"
            />

            {/* Safe Zone (<= 5.0 mg/L) */}
            <rect
              x={padL}
              y={thresholdY}
              width={plotW}
              height={Math.max(0, padT + plotH - thresholdY)}
              fill="rgba(16, 185, 129, 0.05)"
            />

            {/* Horizontal Y-Axis Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = round2(yMaxOg * frac);
              const y = yForOg(val);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#405760] text-[10px]"
                  >
                    {val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Threshold Dashed Line (5.0 mg/L) */}
            <line
              x1={padL}
              y1={thresholdY}
              x2={padL + plotW}
              y2={thresholdY}
              stroke="#dc2626"
              strokeWidth="1.75"
              strokeDasharray="6 4"
            />
            <g transform={`translate(${padL + plotW - 122}, ${thresholdY - 18})`}>
              <rect
                x="0"
                y="0"
                width="120"
                height="16"
                rx="3"
                fill="#fef2f2"
                stroke="#fca5a5"
                strokeWidth="0.8"
              />
              <text
                x="60"
                y="11"
                textAnchor="middle"
                className="fill-red-700 text-[9.5px] font-bold"
              >
                Threshold: 5.0 mg/L
              </text>
            </g>

            {/* Contiguous Area & Line Segments */}
            {ogSegments.map((seg, sIdx) => {
              if (seg.points.length === 0) return null;
              const linePath = seg.points
                .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                .join(" ");
              const areaPath =
                seg.points.length > 1
                  ? `${linePath} L ${seg.points[seg.points.length - 1].x.toFixed(1)} ${(
                      padT + plotH
                    ).toFixed(1)} L ${seg.points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                  : "";
              return (
                <g key={sIdx}>
                  {areaPath && (
                    <path d={areaPath} fill={`url(#ogGrad-${sppgId})`} />
                  )}
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#11594f"
                    strokeWidth="2.25"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Data Points & Offline Markers */}
            {series.map((p, idx) => {
              const cx = xFor(idx, series.length);
              const isLast = idx === series.length - 1;
              const isHovered = hoveredIdx === idx;

              if (p.statusKetersediaan === "TIDAK_TERSEDIA" || p.oilGrease === null) {
                const offlineY = padT + plotH - 8;
                return (
                  <g key={p.id}>
                    <line
                      x1={cx}
                      y1={padT}
                      x2={cx}
                      y2={padT + plotH}
                      stroke="#f59e0b"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.55"
                    />
                    <circle
                      cx={cx}
                      cy={offlineY}
                      r={isHovered ? 5.5 : 4}
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              }

              const cy = yForOg(p.oilGrease);
              const isHigh = p.oilGrease > THRESHOLD_OIL_GREASE;
              const fillColor = isHigh ? "#dc2626" : "#059669";

              return (
                <g key={p.id}>
                  {isLast && isLive && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="9"
                      fill={fillColor}
                      opacity="0.22"
                      className="animate-pulse"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 6 : isLast ? 4.8 : 3.4}
                    fill={fillColor}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}

            {/* X-axis Time Labels (show ~6 evenly spaced labels) */}
            {series.map((p, idx) => {
              const step = Math.max(1, Math.floor(series.length / 5));
              const showLabel = idx === 0 || idx === series.length - 1 || idx % step === 0;
              if (!showLabel) return null;
              const cx = xFor(idx, series.length);
              return (
                <text
                  key={`x-${p.id}`}
                  x={cx}
                  y={chartH - 8}
                  textAnchor={idx === 0 ? "start" : idx === series.length - 1 ? "end" : "middle"}
                  className="fill-[#405760] text-[10px]"
                >
                  {formatTimeShort(p.waktuPembacaan)}
                </text>
              );
            })}

            {/* Hover vertical guide */}
            {hoveredIdx !== null && series[hoveredIdx] && (
              <line
                x1={xFor(hoveredIdx, series.length)}
                y1={padT}
                x2={xFor(hoveredIdx, series.length)}
                y2={padT + plotH}
                stroke="#1c313b"
                strokeWidth="1"
                strokeDasharray="3 3"
                opacity="0.45"
              />
            )}

            {/* Invisible hover hit targets */}
            {series.map((p, idx) => {
              const cx = xFor(idx, series.length);
              const hitW = plotW / Math.max(1, series.length);
              return (
                <rect
                  key={`hit-${p.id}`}
                  x={cx - hitW / 2}
                  y={padT}
                  width={hitW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              );
            })}
          </svg>

          {/* Interactive Hover Tooltip */}
          {hoveredPoint && hoveredIdx !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 bg-[#1c313b] text-white rounded-[6px] px-3 py-2 text-[11px] shadow-md min-w-[180px]"
              style={{
                left: hoveredIdx > series.length * 0.65 ? "auto" : "56px",
                right: hoveredIdx > series.length * 0.65 ? "24px" : "auto",
              }}
            >
              <p className="font-bold text-emerald-300 mb-1">
                {formatTimeShort(hoveredPoint.waktuPembacaan)}
              </p>
              {hoveredPoint.statusKetersediaan === "TIDAK_TERSEDIA" ? (
                <p className="text-amber-300 font-semibold">
                  Data tidak tersedia (AR-07)
                </p>
              ) : (
                <div className="space-y-0.5 tabular-nums">
                  <p>
                    Oil &amp; Grease:{" "}
                    <strong
                      className={
                        (hoveredPoint.oilGrease ?? 0) > THRESHOLD_OIL_GREASE
                          ? "text-red-300"
                          : "text-emerald-300"
                      }
                    >
                      {hoveredPoint.oilGrease?.toFixed(2)} mg/L
                    </strong>
                  </p>
                  <p>
                    pH: <strong>{hoveredPoint.ph?.toFixed(2) ?? "—"}</strong> &bull; Turbidity:{" "}
                    <strong>
                      {hoveredPoint.turbidity !== null
                        ? `${hoveredPoint.turbidity.toFixed(1)} NTU`
                        : "—"}
                    </strong>
                  </p>
                  <p className="pt-0.5 text-[10px] text-gray-300">
                    Status:{" "}
                    <strong>
                      {hoveredPoint.statusVerifikasi === "TERINDIKASI"
                        ? "Terindikasi (> 5 mg/L)"
                        : "Normal (≤ 5 mg/L)"}
                    </strong>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Session Stats Footer */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[#d9e3ed] text-[11px]">
          <div className="bg-[#f7f9fa] rounded px-3 py-2">
            <span className="text-[#405760] block">Min Oil &amp; Grease</span>
            <strong className="text-[#1c313b] text-[13px] tabular-nums">
              {stats.min !== null ? `${stats.min.toFixed(2)} mg/L` : "—"}
            </strong>
          </div>
          <div className="bg-[#f7f9fa] rounded px-3 py-2">
            <span className="text-[#405760] block">Rata-rata Sesi</span>
            <strong className="text-[#1c313b] text-[13px] tabular-nums">
              {stats.avg !== null ? `${stats.avg.toFixed(2)} mg/L` : "—"}
            </strong>
          </div>
          <div className="bg-[#f7f9fa] rounded px-3 py-2">
            <span className="text-[#405760] block">Puncak (Maks)</span>
            <strong
              className={`text-[13px] tabular-nums ${
                stats.max !== null && stats.max > THRESHOLD_OIL_GREASE
                  ? "text-red-700"
                  : "text-[#1c313b]"
              }`}
            >
              {stats.max !== null ? `${stats.max.toFixed(2)} mg/L` : "—"}
            </strong>
          </div>
          <div className="bg-[#f7f9fa] rounded px-3 py-2">
            <span className="text-[#405760] block">Titik Terindikasi</span>
            <strong
              className={`text-[13px] tabular-nums ${
                stats.terindikasiCount > 0 ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {stats.terindikasiCount} / {series.length}
            </strong>
          </div>
          <div className="bg-[#f7f9fa] rounded px-3 py-2 col-span-2 sm:col-span-1">
            <span className="text-[#405760] block">Offline / Gagal</span>
            <strong
              className={`text-[13px] tabular-nums ${
                stats.offlineCount > 0 ? "text-amber-700" : "text-[#1c313b]"
              }`}
            >
              {stats.offlineCount} titik
            </strong>
          </div>
        </div>
      </div>

      {/* Supporting Parameter Live Charts (pH & Turbidity) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* pH Live Chart */}
        <div className="bg-white border border-[#c8d5d9] rounded-[8px] p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h5 className="text-[13px] font-bold text-[#1c313b]">
                Tren Live pH Air Limbah (Pendukung)
              </h5>
              <p className="text-[11px] text-[#405760]">
                Rentang referensi netral: 6.5 – 8.5 (non-penentu status)
              </p>
            </div>
            <span className="text-[15px] font-bold text-[#11594f] tabular-nums">
              {isOffline ? "—" : latest?.ph !== null ? latest?.ph?.toFixed(2) : "—"}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${supW} ${supH}`}
            className="w-full h-[125px] select-none"
            onMouseLeave={() => setHoveredSupportIdx(null)}
          >
            {/* Neutral reference band 6.5 - 8.5 on [4.5, 9.5] */}
            <rect
              x={supPadL}
              y={supPadT + supPlotH * (1 - (8.5 - 4.5) / 5)}
              width={supPlotW}
              height={supPlotH * ((8.5 - 6.5) / 5)}
              fill="rgba(17, 89, 79, 0.07)"
            />
            {[5, 7, 9].map((val) => {
              const y = supPadT + supPlotH - ((val - 4.5) / 5) * supPlotH;
              return (
                <g key={val}>
                  <line x1={supPadL} y1={y} x2={supPadL + supPlotW} y2={y} stroke="#e2e8f0" />
                  <text x={supPadL - 6} y={y + 3} textAnchor="end" className="fill-[#405760] text-[9px]">
                    {val}
                  </text>
                </g>
              );
            })}
            {phSegments.map((seg, i) => (
              <path
                key={i}
                d={seg
                  .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                  .join(" ")}
                fill="none"
                stroke="#11594f"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ))}
            {phSegments.flat().map((pt) => (
              <circle
                key={pt.idx}
                cx={pt.x}
                cy={pt.y}
                r={hoveredSupportIdx === pt.idx ? 4.5 : 2.5}
                fill="#11594f"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSupportIdx(pt.idx)}
              />
            ))}
          </svg>
          {hoveredSupportPoint && (
            <p className="text-[11px] text-[#405760]">
              {formatTimeShort(hoveredSupportPoint.waktuPembacaan)} &bull; pH:{" "}
              <strong className="text-[#1c313b]">
                {hoveredSupportPoint.ph?.toFixed(2) ?? "Tidak tersedia"}
              </strong>
            </p>
          )}
        </div>

        {/* Turbidity Live Chart */}
        <div className="bg-white border border-[#c8d5d9] rounded-[8px] p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h5 className="text-[13px] font-bold text-[#1c313b]">
                Tren Live Turbidity / Kekeruhan (Pendukung)
              </h5>
              <p className="text-[11px] text-[#405760]">
                Satuan NTU &bull; informasi pendukung visual (AR-06)
              </p>
            </div>
            <span className="text-[15px] font-bold text-[#2563eb] tabular-nums">
              {isOffline
                ? "—"
                : latest?.turbidity !== null
                ? `${latest?.turbidity?.toFixed(1)} NTU`
                : "—"}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${supW} ${supH}`}
            className="w-full h-[125px] select-none"
            onMouseLeave={() => setHoveredSupportIdx(null)}
          >
            {[0, 50, 100].map((val) => {
              const y = supPadT + supPlotH - (val / 100) * supPlotH;
              return (
                <g key={val}>
                  <line x1={supPadL} y1={y} x2={supPadL + supPlotW} y2={y} stroke="#e2e8f0" />
                  <text x={supPadL - 6} y={y + 3} textAnchor="end" className="fill-[#405760] text-[9px]">
                    {val}
                  </text>
                </g>
              );
            })}
            {turbSegments.map((seg, i) => (
              <path
                key={i}
                d={seg
                  .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                  .join(" ")}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ))}
            {turbSegments.flat().map((pt) => (
              <circle
                key={pt.idx}
                cx={pt.x}
                cy={pt.y}
                r={hoveredSupportIdx === pt.idx ? 4.5 : 2.5}
                fill="#2563eb"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSupportIdx(pt.idx)}
              />
            ))}
          </svg>
          {hoveredSupportPoint && (
            <p className="text-[11px] text-[#405760]">
              {formatTimeShort(hoveredSupportPoint.waktuPembacaan)} &bull; Turbidity:{" "}
              <strong className="text-[#1c313b]">
                {hoveredSupportPoint.turbidity !== null
                  ? `${hoveredSupportPoint.turbidity.toFixed(1)} NTU`
                  : "Tidak tersedia"}
              </strong>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
