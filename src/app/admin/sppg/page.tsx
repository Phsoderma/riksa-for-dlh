"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

interface SppgItem {
  id: number;
  namaSppg: string;
  alamat: string;
  luasArea: string;
  jumlahPenerimaManfaat: number;
}

export default function SppgListPage() {
  const [sppgList, setSppgList] = useState<SppgItem[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSppg = async (searchQuery: string, pageNum: number) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: "12",
      });
      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }

      const res = await fetch(`/api/v1/sppg?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setSppgList(data.data);
        setPage(data.pagination.page);
        setTotalPages(data.pagination.totalPages);
        setTotalItems(data.pagination.total);
      }
    } catch (err) {
      console.error("Failed to load SPPG list:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSppg(search, page);
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchSppg(search, 1);
  };

  const handleReset = () => {
    setSearch("");
    setPage(1);
    fetchSppg("", 1);
  };

  return (
    <div className="max-w-[1050px] space-y-7">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[25px] lg:text-[26px] font-bold text-[#1c313b] tracking-tight">
            Data SPPG Kota Bandung
          </h2>
          <p className="text-[12px] text-[#405760] mt-0.5">
            Daftar seluruh Sentra Pengolahan Pangan dan Gizi (SPPG) terdaftar di Kota Bandung
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] font-bold tracking-wider text-[#405760] uppercase bg-[#eef3f4] px-2.5 py-1 rounded">
          {totalItems} SPPG TERDATA
        </span>
      </div>

      {/* Toolbar Pencarian */}
      <div>
        <label className="block text-[13px] font-bold text-[#405760] mb-2">
          Pencarian Data SPPG
        </label>
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-[390px]">
            <input
              type="text"
              placeholder="Cari berdasarkan nama, jalan, atau kecamatan"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-[43px] px-3.5 bg-white border border-[#c8d5d9] rounded-[5px] text-[14px] text-[#1c313b] placeholder:text-[#405760]/70 focus:outline-none focus:border-[#11594f]"
            />
          </div>

          <button
            type="submit"
            className="h-[40px] px-5 bg-[#11594f] hover:bg-[#0c423a] text-white rounded-[5px] text-[13px] font-bold transition-colors cursor-pointer"
          >
            Cari
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="h-[40px] px-4 bg-[#eef3f4] hover:bg-[#e2ebed] border border-[#c8d5d9] rounded-[5px] text-[13px] font-bold text-[#11594f] transition-colors cursor-pointer"
          >
            Reset
          </button>
        </form>
      </div>

      {/* Tabel Data SPPG */}
      <div className="bg-white border border-[#c8d5d9] rounded-[6px] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#d9e3ed] bg-white h-[50px]">
                <th className="px-5 text-[12px] font-bold text-[#405760] w-[8%]">ID</th>
                <th className="px-5 text-[12px] font-bold text-[#405760] w-[32%]">Nama SPPG</th>
                <th className="px-4 text-[12px] font-bold text-[#405760] w-[35%]">Alamat</th>
                <th className="px-4 text-[12px] font-bold text-[#405760] w-[12%]">Luas (m²)</th>
                <th className="px-4 text-[12px] font-bold text-[#405760] w-[13%] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9e3ed]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                    Memuat daftar SPPG...
                  </td>
                </tr>
              ) : sppgList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-[13px] text-[#405760]">
                    Tidak ada SPPG yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                sppgList.map((item) => (
                  <tr key={item.id} className="h-[52px] hover:bg-[#f8fafb] transition-colors">
                    <td className="px-5 py-3 text-[13px] font-semibold text-[#405760]">
                      #{item.id}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/sppg/${item.id}`}
                        className="text-[13px] font-bold text-[#11594f] hover:underline"
                      >
                        {item.namaSppg}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#405760]">
                      {item.alamat}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#1c313b]">
                      {item.luasArea} m²
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/sppg/${item.id}`}
                        className="inline-flex items-center px-3 py-1 bg-[#e8f2ef] hover:bg-[#d5e9e2] text-[#11594f] rounded text-[12px] font-bold transition-colors"
                      >
                        Detail &rarr;
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginasi */}
        <div className="p-4 border-t border-[#d9e3ed] flex items-center justify-between bg-white text-[13px] text-[#405760]">
          <div>
            Halaman <span className="font-bold text-[#1c313b]">{page}</span> dari{" "}
            <span className="font-bold text-[#1c313b]">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={page <= 1 || isLoading}
              className="px-3.5 py-1.5 border border-[#c8d5d9] rounded-[4px] text-[12px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 text-[#1c313b] cursor-pointer"
            >
              &larr; Sebelumnya
            </button>
            <button
              onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={page >= totalPages || isLoading}
              className="px-3.5 py-1.5 border border-[#c8d5d9] rounded-[4px] text-[12px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 text-[#1c313b] cursor-pointer"
            >
              Berikutnya &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
