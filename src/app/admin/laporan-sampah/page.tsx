"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

interface WasteReport {
  id: number;
  sppgId: number;
  tanggalLaporan: string;
  jenisSampah: string;
  berat: string;
  sppg?: {
    id: number;
    namaSppg: string;
    alamat: string;
  };
}

export default function AdminLaporanSampahPage() {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [periodeDate, setPeriodeDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (periodeDate) params.set("date", periodeDate);
      if (jenisFilter && jenisFilter !== "ALL") params.set("jenis", jenisFilter);

      const res = await fetch(`/api/v1/sampah?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setReports(data.data);
      }
    } catch (err) {
      console.error("Gagal mengambil data laporan sampah:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [jenisFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReports();
  };

  const handleReset = () => {
    setPeriodeDate("");
    setJenisFilter("ALL");
    setIsLoading(true);
    fetch(`/api/v1/sampah`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setReports(data.data);
      })
      .finally(() => setIsLoading(false));
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  };

  const totalBerat = reports.reduce((acc, curr) => acc + parseFloat(curr.berat || "0"), 0);

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma: Laporan Sampah Harian, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Laporan Sampah Harian
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Contoh penggunaan &bull; data simulasi
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          DEMONSTRASI
        </span>
      </div>

      {/* Main Content Layout: Tabel Riwayat di Kiri & Ringkasan Laporan di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Riwayat Laporan (Figma: w-[620px]) */}
        <div className="w-full lg:w-[620px] flex-1 space-y-4">
          <h3 className="text-[18px] font-bold text-[#1c313b]">
            Riwayat Laporan
          </h3>

          {/* Filter Toolbar (Figma: Periode laporan w-[294px], Jenis sampah w-[162px]) */}
          <div>
            <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
              Periode laporan
            </label>
            <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-[294px]">
                <input
                  type="date"
                  value={periodeDate}
                  onChange={(e) => setPeriodeDate(e.target.value)}
                  className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                />
              </div>

              <div className="relative">
                <select
                  value={jenisFilter}
                  onChange={(e) => setJenisFilter(e.target.value)}
                  className="h-[40px] px-4 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] appearance-none pr-8 cursor-pointer focus:outline-none"
                >
                  <option value="ALL">Jenis sampah</option>
                  <option value="Organik">Organik</option>
                  <option value="Anorganik">Anorganik</option>
                </select>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#11594f] text-[10px]">
                  ▼
                </span>
              </div>

              <button
                type="submit"
                className="h-[40px] px-4 bg-[#11594f] hover:bg-[#0c423a] text-white rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer"
              >
                Terapkan
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="h-[40px] px-3.5 bg-[#eef3f4] hover:bg-[#e2ebed] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] transition-colors cursor-pointer"
              >
                Reset
              </button>
            </form>
          </div>

          {/* Tabel Riwayat Laporan (Figma: Tanggal, Jenis, Berat, Status) */}
          <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs mt-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] bg-white h-[52px]">
                    <th className="px-5 text-[12px] font-bold text-[#405760] w-[26%]">
                      Tanggal
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">
                      Jenis
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">
                      Berat
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[26%]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Memuat data laporan sampah...
                      </td>
                    </tr>
                  ) : reports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Belum ada laporan sampah harian yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    reports.map((item) => (
                      <tr key={item.id} className="h-[52px] hover:bg-[#f8fafb] transition-colors">
                        <td className="px-5 py-3">
                          <p className="text-[13px] font-medium text-[#1c313b]">
                            {formatDate(item.tanggalLaporan)}
                          </p>
                          <Link
                            href={`/admin/sppg/${item.sppgId}`}
                            className="text-[11px] text-[#11594f] hover:underline"
                          >
                            {item.sppg?.namaSppg || `SPPG #${item.sppgId}`}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#1c313b]">
                          {item.jenisSampah}
                        </td>
                        <td className="px-4 py-3 text-[13px] font-bold text-[#11594f]">
                          {item.berat} kg
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Tersimpan
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Ringkasan Laporan (Figma: w-[336px], h-[493px]) */}
        <div className="w-full lg:w-[336px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs shrink-0 flex flex-col justify-between h-auto lg:h-[493px]">
          <div>
            <h3 className="text-[19px] font-bold text-[#1c313b] mb-4">
              Ringkasan Laporan
            </h3>

            <div className="space-y-4 text-[13px] text-[#405760] leading-relaxed">
              <p>
                DLH membaca laporan harian berdasarkan SPPG dan tanggal pencatatan.
              </p>
              <p>
                Input harian dilakukan secara mandiri oleh Pengelola SPPG.
              </p>
            </div>

            {/* Quick Stat Highlights */}
            <div className="mt-8 pt-6 border-t border-[#d9e3ed] space-y-4">
              <div className="p-4 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px]">
                <p className="text-[11px] font-bold text-[#405760] uppercase tracking-wider">
                  Total Laporan Terdata
                </p>
                <p className="text-[24px] font-bold text-[#1c313b] mt-1">
                  {reports.length} Catatan
                </p>
              </div>

              <div className="p-4 bg-[#e8f2ef] border border-[#11594f]/20 rounded-[5px]">
                <p className="text-[11px] font-bold text-[#11594f] uppercase tracking-wider">
                  Akumulasi Berat Sampah
                </p>
                <p className="text-[24px] font-bold text-[#11594f] mt-1">
                  {totalBerat.toFixed(2)} kg
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#d9e3ed] text-[11px] text-[#8ea7ad]">
            DLH Kota Bandung &bull; Bidang Pengelolaan Sampah
          </div>
        </div>
      </div>
    </div>
  );
}
