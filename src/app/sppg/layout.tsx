"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface NavItem {
  name: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { name: "Profil SPPG Saya", href: "/sppg/profil" },
  { name: "Laporan Sampah", href: "/sppg/laporan-sampah" },
  { name: "Kondisi & Perbaikan", href: "/sppg/kondisi-perbaikan" },
  { name: "Hasil Grease-Trap", href: "/sppg/hasil-grease-trap" },
];

export default function SppgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    // Check session from /api/v1/auth/me
    fetch("/api/v1/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } catch (e) {
      console.error("Logout error:", e);
    }
    document.cookie = "user_session=; path=/; max-age=0;";
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-[#f7f9fa] flex flex-col md:flex-row font-sans text-[#1c313b]">
      {/* Sidebar Kiri Fixed Penuh 1 Layer (w-64, border right #c8d5d9) */}
      <aside className="w-full md:fixed md:inset-y-0 md:left-0 md:h-screen md:w-64 bg-white border-b md:border-b-0 md:border-r border-[#c8d5d9] flex flex-col justify-between shrink-0 z-20">
        <div>
          {/* Header Sidebar Brand */}
          <div className="p-6 pb-5 flex items-center justify-between md:block">
            <Link href="/sppg/profil" className="block">
              <h1 className="text-[22px] font-bold tracking-tight text-[#1c313b] leading-tight">
                SPPG
              </h1>
              <p className="text-[19px] font-bold text-[#1c313b] leading-tight">
                PELAPORAN
              </p>
              <p className="text-[10px] font-bold text-[#1c313b] mt-2 tracking-wide uppercase">
                PORTAL PENGELOLA &bull; SPPG
              </p>
            </Link>

            {/* Mobile Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded text-[#405760] hover:bg-gray-100"
              aria-label="Toggle Navigation"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          {/* Navigation Links Pengelola (4 Menu Utama) */}
          <nav className={`px-3 py-2 space-y-1 ${mobileMenuOpen ? "block" : "hidden md:block"}`}>
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center h-[45px] px-3.5 rounded-[5px] text-[13px] font-medium transition-colors relative ${
                    isActive
                      ? "bg-[#e8f2ef] text-[#11594f] font-bold"
                      : "text-[#405760] hover:bg-gray-50 hover:text-[#1c313b]"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-0 bottom-0 w-[4px] bg-[#11594f] rounded-l-[5px]" />
                  )}
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Logout & Identitas Pengelola */}
        <div className={`mt-auto p-4 space-y-3 ${mobileMenuOpen ? "block" : "hidden md:block"}`}>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-[12px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-[6px] py-2 px-3 transition-colors cursor-pointer"
          >
            <span>Logout</span>
          </button>
          <div className="pt-1">
            <p className="text-[13px] font-bold text-[#1c313b]">
              Pengelola SPPG
            </p>
            {currentUser?.sppgId && (
              <p className="text-[11px] text-[#405760]">
                Lingkup SPPG #{currentUser.sppgId}
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        {/* Topbar Header */}
        <header className="h-[67px] bg-white md:bg-[#f7f9fa] border-b border-[#d9e3ed] px-6 lg:px-9 flex items-center justify-between shrink-0">
          <p className="text-[13px] text-[#405760] font-medium hidden sm:block">
            Sistem Pelaporan dan Monitoring SPPG &bull; Portal Pengelola
          </p>
          <div className="flex items-center gap-4 ml-auto">
            <span className="text-[12px] text-[#405760] font-medium">
              {currentUser?.firstName || "Pengelola SPPG"}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#11594f] text-white text-[12px] font-bold flex items-center justify-center">
              SPPG
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 p-6 lg:p-9 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
