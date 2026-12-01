"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PengelolaUser {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string | null;
  role: string;
  sppgId: number | null;
  isActive: number;
  sppg?: {
    id: number;
    namaSppg: string;
    alamat: string;
  } | null;
}

interface SppgOption {
  id: number;
  namaSppg: string;
}

export default function AkunPengelolaPage() {
  const [users, setUsers] = useState<PengelolaUser[]>([]);
  const [sppgOptions, setSppgOptions] = useState<SppgOption[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  // Form Panel State (Tambah / Edit Akun)
  const [selectedUser, setSelectedUser] = useState<PengelolaUser | null>(null);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    sppgId: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const [resUsers, resSppg] = await Promise.all([
        fetch(`/api/v1/kelola-akun/sppg?${params.toString()}`),
        fetch(`/api/v1/sppg?limit=150`),
      ]);

      const dataUsers = await resUsers.json();
      const dataSppg = await resSppg.json();

      if (dataUsers.success) setUsers(dataUsers.data);
      if (dataSppg.success) setSppgOptions(dataSppg.data);
    } catch (err) {
      console.error("Gagal memuat data akun:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleReset = () => {
    setSearch("");
    setStatusFilter("ALL");
    fetchData();
  };

  const handleSelectUserForEdit = (user: PengelolaUser) => {
    setSelectedUser(user);
    setFormData({
      username: user.username,
      email: user.email,
      password: "", // Leave blank unless updating
      firstName: user.firstName,
      lastName: user.lastName || "",
      sppgId: user.sppgId ? user.sppgId.toString() : "",
    });
    setFeedbackMsg(null);
  };

  const handleResetForm = () => {
    setSelectedUser(null);
    setFormData({
      username: "",
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      sppgId: sppgOptions[0] ? sppgOptions[0].id.toString() : "1",
    });
    setFeedbackMsg(null);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      if (selectedUser) {
        // Edit Akun (API-017)
        const res = await fetch(`/api/v1/kelola-akun/sppg/${selectedUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: formData.firstName,
            lastName: formData.lastName,
            sppgId: parseInt(formData.sppgId, 10),
            ...(formData.password ? { password: formData.password } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setFeedbackMsg({ type: "error", text: data.message || "Gagal memperbarui akun." });
          return;
        }
        setFeedbackMsg({ type: "success", text: "Akun pengelola berhasil diperbarui." });
      } else {
        // Tambah Akun Baru (API-013)
        const res = await fetch(`/api/v1/kelola-akun/sppg`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: formData.username,
            email: formData.email,
            password: formData.password || "Password123!",
            firstName: formData.firstName,
            lastName: formData.lastName,
            sppgId: parseInt(formData.sppgId, 10),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setFeedbackMsg({ type: "error", text: data.message || "Gagal membuat akun." });
          return;
        }
        setFeedbackMsg({ type: "success", text: "Akun pengelola baru berhasil dibuat." });
        handleResetForm();
      }
      fetchData();
    } catch (err) {
      console.error("Save account error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi kesalahan jaringan." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: PengelolaUser) => {
    const nextStatus = user.isActive === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/v1/kelola-akun/sppg/${user.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg({
          type: "success",
          text: `Status akun ${user.username} berhasil diubah ke ${nextStatus === 1 ? "Aktif" : "Nonaktif"}.`,
        });
        fetchData();
      }
    } catch (err) {
      console.error("Toggle status error:", err);
    }
  };

  const handleDeleteUser = async (targetUser: PengelolaUser) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus akun pengelola "${targetUser.firstName} ${targetUser.lastName || ""}" (${targetUser.username})? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/v1/kelola-akun/sppg/${targetUser.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedbackMsg({ type: "error", text: data.message || "Gagal menghapus akun pengelola." });
        return;
      }

      if (selectedUser?.id === targetUser.id) {
        handleResetForm();
      }
      setFeedbackMsg({
        type: "success",
        text: `Akun pengelola ${targetUser.username} berhasil dihapus.`,
      });
      fetchData();
    } catch (err) {
      console.error("Delete account error:", err);
      setFeedbackMsg({ type: "error", text: "Terjadi kesalahan jaringan saat menghapus akun." });
    }
  };

  return (
    <div className="w-full space-y-7">
      {/* Header Halaman (Figma: Manajemen Akun Pengelola, data simulasi, DEMONSTRASI) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Manajemen Akun Pengelola
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Daftar dan kelola akun pengelola SPPG
          </p>
        </div>
      </div>

      {/* Toolbar: Pencarian, Filter Status, dan Tombol Tambah Akun */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <label className="block text-[13px] font-bold text-[#405760] mb-2">
            Cari akun / SPPG
          </label>
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-[348px]">
              <input
                type="text"
                placeholder="Cari nama / akun"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-[40px] px-4 bg-[#eef3f4] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] appearance-none pr-8 cursor-pointer focus:outline-none"
              >
                <option value="ALL">Status akun</option>
                <option value="ACTIVE">Aktif Saja</option>
                <option value="INACTIVE">Nonaktif Saja</option>
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#11594f] text-[10px]">
                ▼
              </span>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="h-[40px] px-4 bg-[#eef3f4] hover:bg-[#e2ebed] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] transition-colors cursor-pointer"
            >
              Reset
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={handleResetForm}
          className="h-[40px] px-6 bg-[#11594f] hover:bg-[#0c423a] text-white rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer shrink-0"
        >
          + Tambah Akun
        </button>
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

      {/* Main Content: Tabel Daftar Akun & Panel Form Tambah/Edit */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Tabel Daftar akun Pengelola SPPG (Figma: w-[668px]) */}
        <div className="w-full lg:w-[668px] flex-1">
          <h3 className="text-[19px] font-bold text-[#1c313b] mb-3">
            Daftar akun Pengelola SPPG
          </h3>

          <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#d9e3ed] bg-white h-[52px]">
                    <th className="px-5 text-[12px] font-bold text-[#405760] w-[28%]">
                      Pengelola
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[30%]">
                      SPPG
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[18%]">
                      Role
                    </th>
                    <th className="px-4 text-[12px] font-bold text-[#405760] w-[24%]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9e3ed]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Memuat akun pengelola...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                        Tidak ada akun pengelola yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    users.map((item) => (
                      <tr
                        key={item.id}
                        className={`h-[56px] hover:bg-[#f8fafb] transition-colors cursor-pointer ${
                          selectedUser?.id === item.id ? "bg-[#e8f2ef]/50" : ""
                        }`}
                        onClick={() => handleSelectUserForEdit(item)}
                      >
                        <td className="px-5 py-3">
                          <p className="text-[13px] font-bold text-[#1c313b]">
                            {item.firstName} {item.lastName || ""}
                          </p>
                          <p className="text-[11px] text-[#405760]">{item.username}</p>
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#1c313b]">
                          {item.sppg?.namaSppg || `SPPG #${item.sppgId || "—"}`}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-[#405760]">
                          Pengelola
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          <div className="flex items-center justify-between">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                item.isActive === 1
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}
                            >
                              {item.isActive === 1 ? "Aktif" : "Nonaktif"}
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleStatus(item);
                                }}
                                className="text-[11px] font-bold text-[#11594f] hover:underline"
                              >
                                {item.isActive === 1 ? "Nonaktifkan" : "Aktifkan"}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteUser(item);
                                }}
                                className="text-[11px] font-bold text-red-600 hover:underline"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Panel Form Tambah / Edit Akun (Figma: w-[288px]) */}
        <div className="w-full lg:w-[288px] bg-white border border-[#c8d5d9] rounded-[7px] p-6 shadow-xs shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[18px] font-bold text-[#1c313b]">
              {selectedUser ? "Edit Akun" : "Tambah Akun"}
            </h3>
            {selectedUser && (
              <button
                type="button"
                onClick={handleResetForm}
                className="text-[11px] text-[#11594f] font-bold underline"
              >
                + Buat Baru
              </button>
            )}
          </div>

          <form onSubmit={handleSaveAccount} className="space-y-4">
            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Identitas akun (Nama)
              </label>
              <input
                type="text"
                placeholder="Nama Pengelola / Operator"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
                required
              />
            </div>

            {!selectedUser && (
              <>
                <div>
                  <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    placeholder="operator_03"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="operator3@sppg.bandung.go.id"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                {selectedUser ? "Password Baru (opsional)" : "Password Awal"}
              </label>
              <input
                type="password"
                placeholder={selectedUser ? "Biarkan kosong jika tetap" : "••••••••"}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
                required={!selectedUser}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#405760] mb-1.5">
                Lingkup SPPG
              </label>
              <select
                value={formData.sppgId}
                onChange={(e) => setFormData({ ...formData, sppgId: e.target.value })}
                className="w-full h-[43px] px-3 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] focus:outline-none focus:border-[#11594f]"
                required
              >
                <option value="">Pilih SPPG yang dikelola</option>
                {sppgOptions
                  .filter((s) => {
                    const isAssigned = users.some(
                      (u) => u.sppgId === s.id && u.id !== selectedUser?.id
                    );
                    return !isAssigned;
                  })
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} - {s.namaSppg}
                    </option>
                  ))}
              </select>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                className="w-full h-[42px] bg-[#11594f] hover:bg-[#0c423a] text-white font-bold rounded-[5px]"
              >
                Simpan Akun
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
