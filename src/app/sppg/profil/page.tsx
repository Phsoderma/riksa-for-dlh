"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfilSppgSayaPage() {
  const [sppg, setSppg] = useState<any>(null);
  const [sppgId, setSppgId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    namaSppg: "",
    alamat: "",
    luasArea: "",
    jumlahPenerimaManfaat: "",
  });

  useEffect(() => {
    // Identify logged in SPPG ID from /api/v1/auth/me or cookie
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
      } catch {
        // Fallback
      }
      setSppgId(assignedId);
      fetchSppgDetail(assignedId);
    };

    loadSession();
  }, []);

  const fetchSppgDetail = async (id: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/sppg/${id}`);
      const data = await res.json();
      if (data.success && data.data) {
        setSppg(data.data);
        setFormData({
          namaSppg: data.data.namaSppg || "",
          alamat: data.data.alamat || "",
          luasArea: data.data.luasArea ? data.data.luasArea.toString() : "",
          jumlahPenerimaManfaat: data.data.jumlahPenerimaManfaat ? data.data.jumlahPenerimaManfaat.toString() : "",
        });
      }
    } catch (err) {
      console.error("Gagal memuat profil SPPG:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sppgId) return;

    setIsSaving(true);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/v1/sppg/${sppgId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaSppg: formData.namaSppg,
          alamat: formData.alamat,
          luasArea: parseFloat(formData.luasArea),
          jumlahPenerimaManfaat: parseInt(formData.jumlahPenerimaManfaat, 10),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal memperbarui profil SPPG." });
        return;
      }

      setFeedbackMsg({ type: "success", text: "Profil SPPG berhasil diperbarui." });
      setIsEditing(false);
      fetchSppgDetail(sppgId);
    } catch (err) {
      console.error("Error updating profile:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi kesalahan saat menyimpan profil." });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1050px] p-8 text-center text-[#405760]">
        Memuat profil SPPG...
      </div>
    );
  }

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman (Figma PT-HIFI-09: Profil SPPG Saya, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Profil SPPG Saya
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Informasi dasar dan cakupan layanan SPPG dalam kewenangan Anda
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

      {/* Main Layout: Informasi Dasar di Kiri & Data Terkait di Kanan */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Card Kiri: Informasi Dasar SPPG (Figma: w-[665px]) */}
        <div className="w-full lg:w-[665px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-[19px] font-bold text-[#1c313b]">
              Informasi Dasar SPPG
            </h3>
            {!isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-[#11594f] hover:bg-[#0c423a] text-white rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer"
              >
                Edit Profil
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleEditSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Nama SPPG"
                  name="namaSppg"
                  value={formData.namaSppg}
                  onChange={(e) => setFormData({ ...formData, namaSppg: e.target.value })}
                  required
                />

                <Input
                  label="Alamat"
                  name="alamat"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  required
                />

                <Input
                  label="Luas area / dapur (m²)"
                  name="luasArea"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.luasArea}
                  onChange={(e) => setFormData({ ...formData, luasArea: e.target.value })}
                  required
                />

                <Input
                  label="Penerima manfaat / cakupan"
                  name="jumlahPenerimaManfaat"
                  type="number"
                  min="0"
                  value={formData.jumlahPenerimaManfaat}
                  onChange={(e) => setFormData({ ...formData, jumlahPenerimaManfaat: e.target.value })}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#d9e3ed]">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setFeedbackMsg(null);
                  }}
                  className="px-4 py-2 bg-[#eef3f4] hover:bg-[#e2ebed] text-[#405760] rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSaving}
                  className="w-auto px-6 h-[40px]"
                >
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <p className="text-[13px] font-bold text-[#405760] mb-1.5">Nama SPPG</p>
                  <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                    {sppg?.namaSppg}
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-bold text-[#405760] mb-1.5">Alamat</p>
                  <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium truncate">
                    {sppg?.alamat}
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-bold text-[#405760] mb-1.5">Luas area / dapur</p>
                  <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                    {sppg?.luasArea} m²
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-bold text-[#405760] mb-1.5">Penerima manfaat / cakupan</p>
                  <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                    {sppg?.jumlahPenerimaManfaat} penerima
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#d9e3ed] flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-6 h-[40px] bg-[#11594f] hover:bg-[#0c423a] text-white rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer"
                >
                  Edit Profil
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Card Kanan: Data Terkait (Figma: w-[293px]) */}
        <div className="w-full lg:w-[293px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 lg:p-7 shadow-xs space-y-4">
          <h3 className="text-[19px] font-bold text-[#1c313b] mb-4">
            Data Terkait
          </h3>

          <Link
            href="/sppg/laporan-sampah"
            className="w-full h-[42px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] flex items-center justify-between transition-colors"
          >
            <span>Laporan Sampah</span>
            <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
              {sppg?.laporanSampah?.length || 0}
            </span>
          </Link>

          <Link
            href="/sppg/kondisi-perbaikan"
            className="w-full h-[42px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] flex items-center justify-between transition-colors"
          >
            <span>Kondisi &amp; Perbaikan</span>
            <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
              {sppg?.kondisiPerbaikan?.length || 0}
            </span>
          </Link>

          <Link
            href="/sppg/hasil-grease-trap"
            className="w-full h-[42px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] flex items-center justify-between transition-colors"
          >
            <span>Hasil Grease-Trap</span>
            <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
              {sppg?.verifikasiGreaseTrap?.length || 0}
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
