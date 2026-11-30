import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Pelaporan dan Monitoring SPPG - DLH Kota Bandung",
  description: "Aplikasi pelaporan sampah dan verifikasi pasca-grease-trap untuk DLH Kota Bandung dan Pengelola SPPG.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
