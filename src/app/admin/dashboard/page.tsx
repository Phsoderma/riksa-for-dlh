"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardMetrics, SppgLatestSummary } from "@/repositories/dashboard.repository";

export default function DashboardMonitoringPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalSppg: 150,
    laporanHariIni: 0,
    menungguValidasi: 0,
    greaseTrapTerindikasi: 0,
  });
  const [sppgList, setSppgList] = useState<SppgLatestSummary[]>([]);
  const [importantStatus, setImportantStatus] = useState<string>("Memuat status...");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async (searchQuery?: string, filterQuery?: string) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      if (filterQuery && filterQuery !== "ALL") params.set("filter", filterQuery);

      const res = await fetch(`/api/v1/dashboard/terbaru?${params.toString()}`);
      const data = await res.json();

      if (data.success && data.data) {
        setMetrics(data.data.metrics);
        setSppgList(data.data.sppgList);
        setImportantStatus(data.data.importantStatusNotice);
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(search, filter);
  }, [filter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDashboardData(search, filter);
  };

  const handleReset = () => {
    setSearch("");
    setFilter("ALL");
    fetchDashboardData("", "ALL");
  };

  const formatDate = (dateString: Date | null) => {
    if (!dateString) return "—";
    const d = new Date(dateString);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  };

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Page Title & Breadcrumb/Tag */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Dashboard Monitoring
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Contoh penggunaan &bull; data simulasi
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          DEMONSTRASI
        </span>
      </div>

      {/* Filter and Search Bar (Figma: Cari nama/ID, Filter status, Reset) */}
      <div>
        <label className="block text-[13px] font-bold text-[#405760] mb-2">
          Cari nama / ID SPPG
        </label>
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-[390px]">
            <input
              type="text"
              placeholder="Cari nama atau ID SPPG"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
            />
          </div>

          <div className="relative">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-[40px] px-4 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] appearance-none pr-8 cursor-pointer focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="TERINDIKASI">Grease-Trap Terindikasi</option>
              <option value="MENUNGGU">Menunggu Validasi</option>
              <option value="NORMAL">Normal</option>
            </select>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#11594f] text-[10px]">
              ▼
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="h-[40px] px-5 bg-[#eef3f4] hover:bg-[#e2ebed] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] transition-colors cursor-pointer"
          >
            Reset
          </button>
        </form>
      </div>

      {/* 4 Summary Cards (Figma: Total SPPG, Laporan hari ini, Menunggu validasi, Grease-trap terindikasi) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Total SPPG */}
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
          <p className="text-[13px] text-[#405760] font-normal">
            Total SPPG
          </p>
          <p className="text-[26px] font-bold text-[#1c313b]">
            {isLoading ? "..." : metrics.totalSppg}
          </p>
        </div>

        {/* Card 2: Laporan hari ini */}
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
          <p className="text-[13px] text-[#405760] font-normal">
            Laporan hari ini
          </p>
          <p className="text-[26px] font-bold text-[#1c313b]">
            {isLoading ? "..." : metrics.laporanHariIni}
          </p>
        </div>

        {/* Card 3: Menunggu validasi */}
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
          <p className="text-[13px] text-[#405760] font-normal">
            Menunggu validasi
          </p>
          <p className="text-[26px] font-bold text-[#1c313b]">
            {isLoading ? "..." : metrics.menungguValidasi}
          </p>
        </div>

        {/* Card 4: Grease-trap terindikasi */}
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[117px] flex flex-col justify-between">
          <p className="text-[13px] text-[#405760] font-normal">
            Grease-trap terindikasi
          </p>
          <p className="text-[26px] font-bold text-amber-600">
            {isLoading ? "..." : metrics.greaseTrapTerindikasi}
          </p>
        </div>
      </div>

      {/* Main Bottom Section: Data Terbaru SPPG & Panel Status Penting */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Tabel Data Terbaru SPPG (Figma: w-[722px]) */}
        <div className="w-full lg:w-[722px] flex-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[19px] font-bold text-[#1c313b]">
              Data Terbaru SPPG
            </h3>
            <Link
              href="/admin/sppg"
              className="text-[12px] font-semibold text-[#11594f] hover:underline"
            >
              Lihat Semua SPPG &rarr;
            </Link>
          </div>

          <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] bg-white h-[52px]">
                    <th className="px-5 text-[12px] font-bold text-[#405760] w-[35%]">
                      SPPG
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[20%]">
                      Laporan
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[22%]">
                      Kondisi
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[23%]">
                      Grease-trap
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Memuat data SPPG...
                      </td>
                    </tr>
                  ) : sppgList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Tidak ada data SPPG yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    sppgList.map((item) => (
                      <tr
                        key={item.id}
                        className="h-[52px] hover:bg-[#f8fafb] transition-colors"
                      >
                        <td className="px-5 py-3">
                          <Link
                            href={`/admin/sppg/${item.id}`}
                            className="text-[13px] font-medium text-[#1c313b] hover:text-[#11594f] block hover:underline"
                          >
                            {item.namaSppg}
                          </Link>
                          <span className="text-[11px] text-[#405760] block truncate max-w-[220px]">
                            {item.alamat}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#1c313b]">
                          {formatDate(item.latestLaporanDate)}
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          {item.latestKondisiStatus === "MENUNGGU" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              Menunggu
                            </span>
                          ) : item.latestKondisiStatus === "TERVALIDASI" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Tervalidasi
                            </span>
                          ) : (
                            <span className="text-[#405760]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          {item.latestGreaseTrapAvailability === "TIDAK_TERSEDIA" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                              Tidak ada data
                            </span>
                          ) : item.latestGreaseTrapStatus === "TERINDIKASI" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                              Terindikasi
                            </span>
                          ) : item.latestGreaseTrapStatus === "NORMAL" ? (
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

        {/* Panel Status Penting (Figma: w-[233px], h-[248px]) */}
        <div className="w-full lg:w-[233px] shrink-0 mt-8 lg:mt-0">
          <div className="h-[28px] hidden lg:block" /> {/* Spacer alignment */}
          <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-5 h-[248px] flex flex-col justify-between shadow-xs">
            <div>
              <p className="text-[13px] text-[#405760] font-normal mb-3">
                Status penting
              </p>
              <p className="text-[22px] font-bold text-[#1c313b] leading-tight">
                {isLoading ? "..." : importantStatus}
              </p>
            </div>

            <div className="pt-4 border-t border-[#d9e3ed]">
              <Link
                href="/admin/verifikasi-grease-trap"
                className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#11594f] hover:underline"
              >
                <span>Periksa Lokasi</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
