"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface ConditionRecord {
  id: number;
  sppgId: number;
  tanggalCatatan: string;
  kondisiFasilitas: string;
  catatanPerbaikan: string | null;
  statusValidasi: string;
  createdAt: string;
  validatedAt: string | null;
}

export default function PengelolaKondisiPerbaikanPage() {
  const [records, setRecords] = useState<ConditionRecord[]>([]);
  const [sppgId, setSppgId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Form Catat / Perbarui Kondisi State (Figma PT-HIFI-05: Tanggal catatan, Kondisi/kebersihan fasilitas, Catatan perkembangan/perbaikan)
  const [formData, setFormData] = useState({
    tanggalCatatan: new Date().toISOString().split("T")[0],
    kondisiFasilitas: "",
    catatanPerbaikan: "",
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
      fetchRecords(assignedId);
    };

    loadSession();
  }, []);

  const fetchRecords = async (targetId: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/sppg/${targetId}/kondisi-perbaikan`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.data);
      }
    } catch (err) {
      console.error("Gagal mengambil catatan kondisi:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sppgId) return;

    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/v1/sppg/${sppgId}/kondisi-perbaikan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggalCatatan: formData.tanggalCatatan,
          kondisiFasilitas: formData.kondisiFasilitas,
          catatanPerbaikan: formData.catatanPerbaikan,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal mencatat kondisi fasilitas." });
        return;
      }

      setFeedbackMsg({
        type: "success",
        text: "Catatan kondisi berhasil tersimpan dengan status awal: MENUNGGU validasi DLH.",
      });
      setFormData({
        tanggalCatatan: new Date().toISOString().split("T")[0],
        kondisiFasilitas: "",
        catatanPerbaikan: "",
      });
      fetchRecords(sppgId);
    } catch (err) {
      console.error("Submit kondisi error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi gangguan jaringan saat menyimpan catatan." });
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
      {/* Header Halaman (Figma PT-HIFI-05: Kondisi & Perbaikan, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Kondisi &amp; Perbaikan
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Pencatatan kebersihan fasilitas dapur, saluran buang, dan tindak lanjut perbaikan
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

      {/* Main Content Layout (Figma: Form Catat / Perbarui Kondisi di Kiri w-[466px], Riwayat di Kanan w-[493px]) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Kolom Kiri: Form Catat / Perbarui Kondisi */}
        <div className="w-full lg:w-[466px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs">
          <h3 className="text-[19px] font-bold text-[#1c313b] mb-4">
            Catat / Perbarui Kondisi
          </h3>

          <form onSubmit={handleSubmitRecord} className="space-y-4">
            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Tanggal catatan
              </label>
              <input
                type="date"
                value={formData.tanggalCatatan}
                onChange={(e) => setFormData({ ...formData, tanggalCatatan: e.target.value })}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Kondisi / kebersihan fasilitas
              </label>
              <textarea
                rows={3}
                placeholder="misal: Area cuci bersih, saringan grease-trap telah dibersihkan"
                value={formData.kondisiFasilitas}
                onChange={(e) => setFormData({ ...formData, kondisiFasilitas: e.target.value })}
                className="w-full p-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Catatan perkembangan / perbaikan (opsional)
              </label>
              <textarea
                rows={3}
                placeholder="misal: Telah dilakukan pembersihan endapan lemak berkala"
                value={formData.catatanPerbaikan}
                onChange={(e) => setFormData({ ...formData, catatanPerbaikan: e.target.value })}
                className="w-full p-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                className="w-full h-[42px] bg-[#11594f] hover:bg-[#0c423a] text-white font-bold rounded-[5px]"
              >
                Simpan Catatan
              </Button>
            </div>
          </form>

          <p className="mt-4 text-[12px] text-[#405760] border-t border-[#d9e3ed] pt-3 leading-normal">
            Catatan kondisi yang baru dibuat akan berstatus <span className="font-semibold text-amber-700">MENUNGGU</span> hingga diverifikasi oleh tim pengawas DLH Kota Bandung.
          </p>
        </div>

        {/* Kolom Kanan: Riwayat Kondisi & Validasi (Figma: w-[493px]) */}
        <div className="w-full lg:w-[493px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs flex-1">
          <h3 className="text-[18px] font-bold text-[#1c313b] mb-4">
            Riwayat Kondisi &amp; Validasi
          </h3>

          <div className="border border-[#c8d5d9] rounded-[6px] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#d9e3ed] bg-white h-[52px]">
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[26%]">Waktu</th>
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[46%]">Kondisi</th>
                  <th className="px-4 text-[12px] font-bold text-[#405760] w-[28%]">Validasi</th>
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
                      Belum ada catatan kondisi atau perbaikan tercatat.
                    </td>
                  </tr>
                ) : (
                  records.map((item) => (
                    <tr key={item.id} className="hover:bg-[#f8fafb] transition-colors">
                      <td className="px-4 py-3 text-[13px] font-semibold text-[#1c313b]">
                        {formatDate(item.tanggalCatatan)}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#1c313b]">
                        <p className="font-medium">{item.kondisiFasilitas}</p>
                        {item.catatanPerbaikan && (
                          <p className="text-[11px] text-[#405760] mt-0.5">{item.catatanPerbaikan}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[13px]">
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
