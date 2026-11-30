# RIKSA - Sistem Pelaporan SPPG Dinas Lingkungan Hidup Kota Bandung

Aplikasi web pelaporan operasional harian, kondisi fasilitas, validasi lingkungan, dan verifikasi sensor pasca-grease-trap untuk Sentra Pengolahan Pangan dan Gizi (SPPG) di lingkungan Dinas Lingkungan Hidup (DLH) Kota Bandung.

Dibangun dengan **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **Prisma ORM**, dan **TypeScript**.

---

## 🚀 Panduan Menjalankan Proyek (Local Development)

Ikuti langkah-langkah di bawah ini untuk menjalankan proyek di komputer lokal:

### 1. Clone Repositori
```bash
git clone <URL_REPOSITORI_GITHUB>
cd riksa-for-dlh
```

### 2. Install Dependensi
```bash
npm install
```

### 3. Siapkan Environment Variable
Salin file `.env.example` menjadi `.env`:
- **Windows (Command Prompt / PowerShell):**
  ```powershell
  copy .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

### 4. Setup Database & Seeding Otomatis
Jalankan sinkronisasi skema database SQLite dan pemuatan 150 data awal SPPG Kota Bandung:
```bash
npx prisma db push
npm run db:seed
```

### 5. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka browser dan akses [http://localhost:3000](http://localhost:3000). Anda akan langsung diarahkan ke halaman login.

---

## 🔑 Kredensial Akun Pengujian (Demo)

Sistem telah dilengkapi dengan data *seed* akun uji coba:

| Role | Email / Username | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Admin DLH** | `admin@dlh.bandung.go.id` / `admin_dlh` | `Password123!` | Akses penuh dashboard monitoring kota, 150 SPPG, validasi, verifikasi, dan manajemen akun pengelola |
| **Pengelola SPPG #1** | `pengelola1@sppg.bandung.go.id` / `pengelola_sppg1` | `Password123!` | Akses terbatas fasilitas SPPG #1 (Profil, Laporan Sampah, Kondisi, Hasil Grease-Trap) |
| **Pengelola SPPG #2** | `pengelola2@sppg.bandung.go.id` / `pengelola_sppg2` | `Password123!` | Akses terbatas fasilitas SPPG #2 |
| **Akun Nonaktif** | `nonaktif@sppg.bandung.go.id` / `pengelola_nonaktif` | `Password123!` | Untuk pengujian penolakan login akun dinonaktifkan (`ACCOUNT_INACTIVE`) |

*(Catatan: Halaman login juga memiliki tombol shortcut instan untuk mengisi kredensial di atas secara otomatis)*.

---

## 📂 Struktur Utama Proyek

```text
riksa-for-dlh/
├── prisma/
│   ├── schema.prisma         # Skema relasi database (5 model: users, sppg, laporan, dll)
│   └── seed.ts               # Seeder 150 SPPG Kota Bandung & data pengujian awal
├── src/
│   ├── app/
│   │   ├── admin/            # Halaman antarmuka khusus Role DLH
│   │   ├── sppg/             # Halaman antarmuka khusus Role Pengelola SPPG
│   │   ├── api/v1/           # Seluruh Route Handlers REST API (API-001 s.d. API-017)
│   │   └── login/            # Halaman Login otentikasi peran
│   ├── repositories/         # Lapisan Data Access (Prisma queries murni)
│   ├── services/             # Lapisan Logika Bisnis & Otorisasi Scope (AR-01 s.d. AR-07)
│   ├── lib/                  # Utilitas Session JWT & Prisma client
│   └── middleware.ts         # Edge RBAC Guard (/admin/* vs /sppg/*)
```

---

## 🛠️ Script yang Tersedia

- `npm run dev` : Menjalankan server Next.js mode development
- `npm run build` : Memeriksa tipe data dan mengompilasi produksi
- `npm run start` : Menjalankan server build produksi
- `npm run db:seed` : Mengisi ulang data awal ke database SQLite
