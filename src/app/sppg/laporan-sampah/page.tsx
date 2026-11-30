"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface WasteReport {
  id: number;
  sppgId: number;
  tanggalLaporan: string;
  jenisSampah: string;
  berat: string;
}

export default function PengelolaLaporanSampahPage() {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [sppgId, setSppgId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filter Toolbar State
  const [periodeDate, setPeriodeDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("ALL");

  // Form Tambah Laporan State (Figma: Tanggal pelaporan, Jenis sampah, Berat sampah)
  const [formData, setFormData] = useState({
    tanggalLaporan: new Date().toISOString().split("T")[0],
    jenisSampah: "Organik",
    berat: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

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
      fetchReports(assignedId);
    };

    loadSession();
  }, [jenisFilter]);

  const fetchReports = async (targetId: number) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (periodeDate) params.set("date", periodeDate);
      if (jenisFilter && jenisFilter !== "ALL") params.set("jenis", jenisFilter);

      const res = await fetch(`/api/v1/sppg/${targetId}/sampah?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setReports(data.data);
      }
    } catch (err) {
      console.error("Gagal mengambil laporan sampah:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sppgId) fetchReports(sppgId);
  };

  const handleResetFilter = () => {
    setPeriodeDate("");
    setJenisFilter("ALL");
    if (sppgId) {
      setIsLoading(true);
      fetch(`/api/v1/sppg/${sppgId}/sampah`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) setReports(data.data);
        })
        .finally(() => setIsLoading(false));
    }
  };

  const handleAddReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sppgId) return;

    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/v1/sppg/${sppgId}/sampah`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggalLaporan: formData.tanggalLaporan,
          jenisSampah: formData.jenisSampah,
          berat: parseFloat(formData.berat),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal mencatat laporan sampah." });
        return;
      }

      setFeedbackMsg({ type: "success", text: "Laporan sampah harian berhasil tersimpan!" });
      setFormData({
        tanggalLaporan: new Date().toISOString().split("T")[0],
        jenisSampah: "Organik",
        berat: "",
      });
      fetchReports(sppgId);
    } catch (err) {
      console.error("Submit laporan error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi gangguan jaringan saat menyimpan laporan." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  };

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma PT-HIFI-04: Laporan Sampah Harian, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Laporan Sampah Harian
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Pencatatan harian sampah organik &amp; anorganik pada fasilitas SPPG Anda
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

      {/* Main Content Layout (Figma: Riwayat di Kiri w-[620px], Tambah Laporan di Kanan w-[336px]) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Riwayat Laporan */}
        <div className="w-full lg:w-[620px] flex-1 space-y-4">
          <h3 className="text-[18px] font-bold text-[#1c313b]">
            Riwayat Laporan
          </h3>

          {/* Filter Toolbar (Figma: Periode laporan w-[294px], Jenis sampah w-[162px]) */}
          <div>
            <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
              Periode laporan
            </label>
            <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-center gap-3">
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
                  <option value="ALL">Semua Jenis</option>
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
                Filter
              </button>

              <button
                type="button"
                onClick={handleResetFilter}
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
                    <th className="px-5 text-[12px] font-bold text-[#405760] w-[26%]">Tanggal</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">Jenis</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">Berat</th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[26%]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Memuat riwayat sampah...
                      </td>
                    </tr>
                  ) : reports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Belum ada laporan sampah harian tercatat.
                      </td>
                    </tr>
                  ) : (
                    reports.map((item) => (
                      <tr key={item.id} className="h-[52px] hover:bg-[#f8fafb] transition-colors">
                        <td className="px-5 py-3 text-[13px] font-medium text-[#1c313b]">
                          {formatDate(item.tanggalLaporan)}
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

        {/* Kolom Kanan: Tambah Laporan (Figma: w-[336px], h-[493px]) */}
        <div className="w-full lg:w-[336px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs shrink-0">
          <h3 className="text-[19px] font-bold text-[#1c313b] mb-4">
            Tambah Laporan
          </h3>

          <form onSubmit={handleAddReport} className="space-y-4">
            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Tanggal pelaporan
              </label>
              <input
                type="date"
                value={formData.tanggalLaporan}
                onChange={(e) => setFormData({ ...formData, tanggalLaporan: e.target.value })}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Jenis sampah
              </label>
              <select
                value={formData.jenisSampah}
                onChange={(e) => setFormData({ ...formData, jenisSampah: e.target.value })}
                className="w-full h-[43px] px-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              >
                <option value="Organik Sisa Makanan">Organik - Sisa Makanan</option>
                <option value="Organik Sayur & Buah">Organik - Sayur &amp; Buah</option>
                <option value="Anorganik Plastik & Kemasan">Anorganik - Plastik &amp; Kemasan</option>
                <option value="Anorganik Kertas & Kardus">Anorganik - Kertas &amp; Kardus</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Berat sampah (kg)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="misal: 25.5"
                value={formData.berat}
                onChange={(e) => setFormData({ ...formData, berat: e.target.value })}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                className="w-full h-[42px] bg-[#11594f] hover:bg-[#0c423a] text-white font-bold rounded-[5px]"
              >
                Simpan Laporan
              </Button>
            </div>
          </form>

          <p className="mt-4 text-[12px] text-[#405760] leading-normal border-t border-[#d9e3ed] pt-3">
            Setiap catatan laporan sampah harian langsung terhubung dengan SPPG Anda dan tersimpan ke riwayat audit DLH.
          </p>
        </div>
      </div>
    </div>
  );
}
