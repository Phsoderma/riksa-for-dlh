-- CreateTable
CREATE TABLE "users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT,
    "role" TEXT NOT NULL,
    "sppg_id" INTEGER,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "users_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sppg" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama_sppg" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "luas_area" DECIMAL NOT NULL,
    "jumlah_penerima_manfaat" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "laporan_sampah" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sppg_id" INTEGER NOT NULL,
    "tanggal_laporan" DATETIME NOT NULL,
    "jenis_sampah" TEXT NOT NULL,
    "berat" DECIMAL NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "laporan_sampah_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kondisi_perbaikan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sppg_id" INTEGER NOT NULL,
    "tanggal_catatan" DATETIME NOT NULL,
    "kondisi_fasilitas" TEXT NOT NULL,
    "catatan_perbaikan" TEXT,
    "status_validasi" TEXT NOT NULL DEFAULT 'MENUNGGU',
    "created_by" INTEGER NOT NULL,
    "validated_by" INTEGER,
    "validated_at" DATETIME,
    "catatan_validasi" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "kondisi_perbaikan_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kondisi_perbaikan_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kondisi_perbaikan_validated_by_fkey" FOREIGN KEY ("validated_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "verifikasi_grease_trap" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sppg_id" INTEGER NOT NULL,
    "waktu_pembacaan" DATETIME NOT NULL,
    "oil_grease" DECIMAL,
    "ph" DECIMAL,
    "turbidity" DECIMAL,
    "status_ketersediaan" TEXT NOT NULL,
    "status_verifikasi" TEXT,
    "sumber_data" TEXT NOT NULL DEFAULT 'SIMULASI',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "verifikasi_grease_trap_sppg_id_fkey" FOREIGN KEY ("sppg_id") REFERENCES "sppg" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
