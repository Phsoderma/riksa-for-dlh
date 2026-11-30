"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ConditionRecord {
  id: number;
  sppgId: number;
  tanggalCatatan: string;
  kondisiFasilitas: string;
  catatanPerbaikan: string | null;
  statusValidasi: string;
  createdBy: number;
  validatedBy: number | null;
  validatedAt: string | null;
  catatanValidasi: string | null;
  sppg?: {
    id: number;
    namaSppg: string;
    alamat: string;
  };
  creator?: {
    firstName: string;
    lastName: string | null;
    username: string;
  };
}

export default function AdminKondisiPerbaikanPage() {
  const [records, setRecords] = useState<ConditionRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<ConditionRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/v1/kondisi-perbaikan?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.data);
        if (data.data.length > 0 && !selectedRecord) {
          setSelectedRecord(data.data[0]);
        }
      }
    } catch (err) {
      console.error("Gagal memuat catatan kondisi:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [statusFilter]);

  const handleSelectRecord = (record: ConditionRecord) => {
    setSelectedRecord(record);
    setFeedbackMsg(null);
  };

  const handleValidate = async () => {
    if (!selectedRecord) return;
    setIsValidating(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/v1/kondisi-perbaikan/${selectedRecord.id}/validasi`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatanValidasi: "Telah diperiksa dan diverifikasi oleh DLH Kota Bandung." }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal memvalidasi catatan." });
        return;
      }

      setFeedbackMsg({ type: "success", text: `Catatan kondisi SPPG #${selectedRecord.sppgId} berhasil divalidasi!` });
      fetchRecords();
    } catch (err) {
      console.error("Validation error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi kesalahan jaringan saat validasi." });
    } finally {
      setIsValidating(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  };

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma: Validasi Kondisi & Perbaikan, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Validasi Kondisi &amp; Perbaikan
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Contoh penggunaan &bull; data simulasi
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

      {/* Main Content Layout (Figma: Panel Catatan divalidasi di Kiri w-[466px], Riwayat di Kanan w-[493px]) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Catatan yang akan divalidasi (Figma: w-[466px], h-[481px]) */}
        <div className="w-full lg:w-[466px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs">
          <h3 className="text-[19px] font-bold text-[#1c313b] mb-1">
            Catatan yang akan divalidasi
          </h3>
          <p className="text-[14px] text-[#405760] mb-6">
            Pilih salah satu laporan dari daftar riwayat di sebelah kanan.
          </p>

          {selectedRecord ? (
            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1">
                  SPPG terkait
                </label>
                <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium truncate">
                  {selectedRecord.sppg?.namaSppg || `SPPG #${selectedRecord.sppgId}`}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1">
                  Tanggal laporan
                </label>
                <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                  {new Date(selectedRecord.tanggalCatatan).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1">
                  Kondisi fasilitas
                </label>
                <div className="p-3 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] min-h-[50px]">
                  {selectedRecord.kondisiFasilitas}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#405760] mb-1">
                  Catatan perkembangan / perbaikan
                </label>
                <div className="p-3 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] text-[#405760] min-h-[46px]">
                  {selectedRecord.catatanPerbaikan || "Tidak ada catatan tambahan."}
                </div>
              </div>

              <div className="pt-2">
                {selectedRecord.statusValidasi === "TERVALIDASI" ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[5px] text-emerald-800 text-[13px] font-semibold flex items-center gap-2">
                    <span className="text-emerald-600">✓</span>
                    <span>Catatan ini telah tervalidasi oleh DLH.</span>
                  </div>
                ) : (
                  <Button
                    type="button"
                    onClick={handleValidate}
                    isLoading={isValidating}
                    variant="primary"
                    className="w-full h-[44px] bg-[#11594f] hover:bg-[#0c423a] text-white font-bold rounded-[5px]"
                  >
                    Validasi Catatan
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-[13px] text-[#405760]">
              Belum ada catatan yang dipilih.
            </div>
          )}
        </div>

        {/* Kolom Kanan: Riwayat Kondisi & Validasi (Figma: w-[493px], h-[481px]) */}
        <div className="w-full lg:w-[493px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs flex-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[18px] font-bold text-[#1c313b]">
              Riwayat Kondisi &amp; Validasi
            </h3>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-[36px] px-3 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[12px] font-bold text-[#11594f] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua</option>
              <option value="MENUNGGU">Menunggu</option>
              <option value="TERVALIDASI">Tervalidasi</option>
            </select>
          </div>

          <div className="border border-[#c8d5d9] rounded-[6px] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#d9e3ed] bg-white h-[52px]">
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[28%]">
                    Waktu
                  </th>
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[42%]">
                    Kondisi
                  </th>
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[30%]">
                    Validasi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9e3ed]">
                {isLoading ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                      Memuat riwayat kondisi...
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[13px] text-[#405760]">
                      Tidak ada catatan kondisi yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  records.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => handleSelectRecord(item)}
                      className={`h-[54px] hover:bg-[#f8fafb] transition-colors cursor-pointer ${
                        selectedRecord?.id === item.id ? "bg-[#e8f2ef]/60" : ""
                      }`}
                    >
                      <td className="px-4 py-2.5">
                        <p className="text-[13px] font-semibold text-[#1c313b]">
                          {formatDate(item.tanggalCatatan)}
                        </p>
                        <p className="text-[11px] text-[#405760] truncate max-w-[110px]">
                          {item.sppg?.namaSppg || `SPPG #${item.sppgId}`}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-[13px] text-[#1c313b]">
                        <p className="truncate max-w-[180px]">{item.kondisiFasilitas}</p>
                      </td>
                      <td className="px-4 py-2.5 text-[13px]">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.statusValidasi === "TERVALIDASI"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {item.statusValidasi === "TERVALIDASI" ? "Tervalidasi" : "Menunggu"}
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
    </div>
  );
}
