"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type TabType = "profil" | "laporan-sampah" | "kondisi-perbaikan" | "grease-trap";

export default function SppgDetailPage() {
  const params = useParams();
  const sppgId = params?.id as string;

  const [activeTab, setActiveTab] = useState<TabType>("profil");
  const [sppg, setSppg] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);

  // Form Edit State
  const [formData, setFormData] = useState({
    namaSppg: "",
    alamat: "",
    luasArea: "",
    jumlahPenerimaManfaat: "",
  });

  const fetchDetail = async () => {
    if (!sppgId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/sppg/${sppgId}`);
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
      console.error("Gagal mengambil data detail SPPG:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [sppgId]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccessMsg(null);
    setSaveErrorMsg(null);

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
        setSaveErrorMsg(data.message || "Gagal memperbarui profil SPPG.");
        return;
      }

      setSaveSuccessMsg("Profil SPPG berhasil diperbarui.");
      setIsEditing(false);
      fetchDetail();
    } catch (err) {
      console.error("Error updating SPPG:", err);
      setSaveErrorMsg("Terjadi gangguan saat menyimpan data.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1050px] p-8 text-center text-[#405760]">
        Memuat detail SPPG...
      </div>
    );
  }

  if (!sppg) {
    return (
      <div className="max-w-[1050px] p-8 text-center space-y-4">
        <p className="text-[#dc2626] font-bold">SPPG tidak ditemukan atau telah dihapus.</p>
        <Link href="/admin/sppg" className="text-[#11594f] underline text-[13px]">
          &larr; Kembali ke daftar SPPG
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Page Header (Figma: Detail SPPG, Contoh penggunaan • data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/admin/sppg" className="text-[12px] text-[#11594f] hover:underline font-bold">
              &larr; Data SPPG
            </Link>
            <span className="text-[#c8d5d9]">&bull;</span>
            <span className="text-[12px] text-[#405760]">ID #{sppg.id}</span>
          </div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Detail SPPG &bull; {sppg.namaSppg}
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Contoh penggunaan &bull; data simulasi
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          DEMONSTRASI
        </span>
      </div>

      {/* Tabs Navigation (Figma: Profil, Laporan Sampah, Kondisi & Perbaikan, Grease-Trap) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#c8d5d9]/60 pb-1">
        <button
          onClick={() => setActiveTab("profil")}
          className={`h-[40px] px-6 rounded-[5px] text-[13px] font-bold transition-all cursor-pointer border ${
            activeTab === "profil"
              ? "bg-[#11594f] text-white border-transparent shadow-xs"
              : "bg-white text-[#11594f] border-[#c8d5d9] hover:bg-gray-50"
          }`}
        >
          Profil
        </button>

        <button
          onClick={() => setActiveTab("laporan-sampah")}
          className={`h-[40px] px-6 rounded-[5px] text-[13px] font-bold transition-all cursor-pointer border ${
            activeTab === "laporan-sampah"
              ? "bg-[#11594f] text-white border-transparent shadow-xs"
              : "bg-white text-[#11594f] border-[#c8d5d9] hover:bg-gray-50"
          }`}
        >
          Laporan Sampah
        </button>

        <button
          onClick={() => setActiveTab("kondisi-perbaikan")}
          className={`h-[40px] px-6 rounded-[5px] text-[13px] font-bold transition-all cursor-pointer border ${
            activeTab === "kondisi-perbaikan"
              ? "bg-[#11594f] text-white border-transparent shadow-xs"
              : "bg-white text-[#11594f] border-[#c8d5d9] hover:bg-gray-50"
          }`}
        >
          Kondisi & Perbaikan
        </button>

        <button
          onClick={() => setActiveTab("grease-trap")}
          className={`h-[40px] px-6 rounded-[5px] text-[13px] font-bold transition-all cursor-pointer border ${
            activeTab === "grease-trap"
              ? "bg-[#11594f] text-white border-transparent shadow-xs"
              : "bg-white text-[#11594f] border-[#c8d5d9] hover:bg-gray-50"
          }`}
        >
          Grease-Trap
        </button>
      </div>

      {saveSuccessMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-[13px]">
          {saveSuccessMsg}
        </div>
      )}

      {saveErrorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded text-[13px]">
          {saveErrorMsg}
        </div>
      )}

      {/* Konten Tab Aktif */}
      {activeTab === "profil" && (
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
                      setSaveErrorMsg(null);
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
                      {sppg.namaSppg}
                    </div>
                  </div>

                  <div>
                    <p className="text-[13px] font-bold text-[#405760] mb-1.5">Alamat</p>
                    <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium truncate">
                      {sppg.alamat}
                    </div>
                  </div>

                  <div>
                    <p className="text-[13px] font-bold text-[#405760] mb-1.5">Luas area / dapur</p>
                    <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                      {sppg.luasArea} m²
                    </div>
                  </div>

                  <div>
                    <p className="text-[13px] font-bold text-[#405760] mb-1.5">Penerima manfaat / cakupan</p>
                    <div className="h-[43px] px-3.5 bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] flex items-center text-[14px] text-[#1c313b] font-medium">
                      {sppg.jumlahPenerimaManfaat} penerima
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

            <button
              onClick={() => setActiveTab("laporan-sampah")}
              className="w-full h-[40px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] text-left flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Laporan Sampah</span>
              <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
                {sppg.laporanSampah?.length || 0}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("kondisi-perbaikan")}
              className="w-full h-[40px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] text-left flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Kondisi & Perbaikan</span>
              <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
                {sppg.kondisiPerbaikan?.length || 0}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("grease-trap")}
              className="w-full h-[40px] px-4 bg-white hover:bg-[#f8fafb] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] text-left flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>Hasil Grease-Trap</span>
              <span className="text-[11px] bg-[#eef3f4] px-2 py-0.5 rounded text-[#405760]">
                {sppg.verifikasiGreaseTrap?.length || 0}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Tab: Laporan Sampah */}
      {activeTab === "laporan-sampah" && (
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
          <h3 className="text-[18px] font-bold text-[#1c313b] mb-4">
            Riwayat Laporan Sampah Harian &bull; {sppg.namaSppg}
          </h3>
          {sppg.laporanSampah && sppg.laporanSampah.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] h-[45px] text-[12px] font-bold text-[#405760]">
                    <th className="px-4">Tanggal Laporan</th>
                    <th className="px-4">Jenis Sampah</th>
                    <th className="px-4">Berat (kg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed] text-[13px]">
                  {sppg.laporanSampah.map((lap: any) => (
                    <tr key={lap.id} className="h-[48px] hover:bg-[#f8fafb]">
                      <td className="px-4 font-medium text-[#1c313b]">
                        {new Date(lap.tanggalLaporan).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 text-[#405760]">{lap.jenisSampah}</td>
                      <td className="px-4 font-bold text-[#11594f]">{lap.berat} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[13px] text-[#405760] py-6 text-center">
              Belum ada data laporan sampah untuk SPPG ini.
            </p>
          )}
        </div>
      )}

      {/* Tab: Kondisi & Perbaikan */}
      {activeTab === "kondisi-perbaikan" && (
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
          <h3 className="text-[18px] font-bold text-[#1c313b] mb-4">
            Catatan Kondisi & Perbaikan &bull; {sppg.namaSppg}
          </h3>
          {sppg.kondisiPerbaikan && sppg.kondisiPerbaikan.length > 0 ? (
            <div className="space-y-4">
              {sppg.kondisiPerbaikan.map((item: any) => (
                <div key={item.id} className="p-4 border border-[#c8d5d9] rounded-[6px] bg-[#f8fafb]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-semibold text-[#405760]">
                      {new Date(item.tanggalCatatan).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                        item.statusValidasi === "TERVALIDASI"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.statusValidasi}
                    </span>
                  </div>
                  <p className="text-[14px] text-[#1c313b] font-medium mb-1.5">
                    Kondisi: {item.kondisiFasilitas}
                  </p>
                  {item.catatanPerbaikan && (
                    <p className="text-[13px] text-[#405760]">
                      Perbaikan: {item.catatanPerbaikan}
                    </p>
                  )}
                  {item.validatedBy && (
                    <div className="mt-3 pt-2 border-t border-[#d9e3ed] text-[12px] text-[#11594f]">
                      Divalidasi oleh DLH ({item.validator?.username || "Admin"}) pada{" "}
                      {item.validatedAt ? new Date(item.validatedAt).toLocaleString("id-ID") : "—"}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-[#405760] py-6 text-center">
              Belum ada catatan kondisi atau perbaikan untuk SPPG ini.
            </p>
          )}
        </div>
      )}

      {/* Tab: Grease-Trap */}
      {activeTab === "grease-trap" && (
        <div className="bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs">
          <h3 className="text-[18px] font-bold text-[#1c313b] mb-4">
            Riwayat Verifikasi Pasca-Grease-Trap &bull; {sppg.namaSppg}
          </h3>
          {sppg.verifikasiGreaseTrap && sppg.verifikasiGreaseTrap.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] h-[45px] text-[12px] font-bold text-[#405760]">
                    <th className="px-4">Waktu Pembacaan</th>
                    <th className="px-4">Oil & Grease (mg/L)</th>
                    <th className="px-4">pH</th>
                    <th className="px-4">Turbidity (NTU)</th>
                    <th className="px-4">Status Ketersediaan</th>
                    <th className="px-4">Status Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed] text-[13px]">
                  {sppg.verifikasiGreaseTrap.map((gt: any) => (
                    <tr key={gt.id} className="h-[48px] hover:bg-[#f8fafb]">
                      <td className="px-4 text-[#1c313b]">
                        {new Date(gt.waktuPembacaan).toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 font-bold text-[#1c313b]">
                        {gt.oilGrease !== null ? `${gt.oilGrease} mg/L` : "—"}
                      </td>
                      <td className="px-4 text-[#405760]">{gt.ph ?? "—"}</td>
                      <td className="px-4 text-[#405760]">{gt.turbidity ?? "—"}</td>
                      <td className="px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            gt.statusKetersediaan === "TERSEDIA"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {gt.statusKetersediaan}
                        </span>
                      </td>
                      <td className="px-4">
                        {gt.statusKetersediaan === "TIDAK_TERSEDIA" ? (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-100 text-gray-700">
                            Data tidak tersedia
                          </span>
                        ) : gt.statusVerifikasi === "TERINDIKASI" ? (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-800">
                            Terindikasi
                          </span>
                        ) : gt.statusVerifikasi === "NORMAL" ? (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            Normal
                          </span>
                        ) : (
                          <span className="text-[#405760]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[13px] text-[#405760] py-6 text-center">
              Belum ada pembacaan sensor verifikasi pasca-grease-trap untuk SPPG ini.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
