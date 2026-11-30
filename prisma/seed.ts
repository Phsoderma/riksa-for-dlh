import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const KECAMATAN_BANDUNG = [
  'Andir',
  'Astana Anyar',
  'Antapani',
  'Arcamanik',
  'Babakan Ciparay',
  'Bandung Kidul',
  'Bandung Kulon',
  'Bandung Wetan',
  'Batununggal',
  'Bojongloa Kaler',
  'Bojongloa Kidul',
  'Buahbatu',
  'Cibeunying Kaler',
  'Cibeunying Kidul',
  'Cibiru',
  'Cicendo',
  'Cidadap',
  'Cinambo',
  'Coblong',
  'Gedebage',
  'Kiaracondong',
  'Lengkong',
  'Mandalajati',
  'Panyileukan',
  'Rancasari',
  'Regol',
  'Sukajadi',
  'Sukasari',
  'Sumur Bandung',
  'Ujungberung',
];

const NAMA_JALAN = [
  'Jl. Asia Afrika',
  'Jl. Braga',
  'Jl. Merdeka',
  'Jl. Ir. H. Djuanda',
  'Jl. Dipati Ukur',
  'Jl. R.E. Martadinata',
  'Jl. Gatot Subroto',
  'Jl. Soekarno-Hatta',
  'Jl. Buahbatu',
  'Jl. Cihampelas',
  'Jl. Setiabudhi',
  'Jl. Surapati',
  'Jl. Terusan Jakarta',
  'Jl. AH Nasution',
  'Jl. Kopo',
  'Jl. Pasir Kaliki',
  'Jl. Pajajaran',
  'Jl. Laswi',
  'Jl. Pelajar Pejuang 45',
  'Jl. Supratman',
];

async function main() {
  console.log('--- Cleaning up existing data ---');
  await prisma.verifikasiGreaseTrap.deleteMany();
  await prisma.kondisiPerbaikan.deleteMany();
  await prisma.laporanSampah.deleteMany();
  await prisma.user.deleteMany();
  await prisma.sppg.deleteMany();

  console.log('--- Seeding 150 Master SPPG Data ---');
  const sppgData = [];
  for (let i = 1; i <= 150; i++) {
    const kec = KECAMATAN_BANDUNG[(i - 1) % KECAMATAN_BANDUNG.length];
    const jalan = NAMA_JALAN[(i - 1) % NAMA_JALAN.length];
    const nomor = ((i * 7) % 190) + 1;
    const luas = (100 + (i * 3.5) % 400).toFixed(2);
    const penerimaManfaat = 150 + ((i * 13) % 450);

    sppgData.push({
      id: i,
      namaSppg: `SPPG ${kec} ${String(Math.floor((i - 1) / KECAMATAN_BANDUNG.length) + 1).padStart(2, '0')}`,
      alamat: `${jalan} No. ${nomor}, Kec. ${kec}, Kota Bandung`,
      luasArea: luas,
      jumlahPenerimaManfaat: penerimaManfaat,
    });
  }

  // Create SPPGs
  for (const sppg of sppgData) {
    await prisma.sppg.create({
      data: sppg,
    });
  }
  console.log(`Created ${sppgData.length} SPPG records.`);

  console.log('--- Seeding Users ---');
  const defaultPassword = 'Password123!';
  const hashedPassword = await bcrypt.hash(defaultPassword, 10);

  // 1. Akun DLH Aktif (sppg_id = NULL)
  const dlhUser = await prisma.user.create({
    data: {
      username: 'admin_dlh',
      email: 'admin@dlh.bandung.go.id',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'DLH Bandung',
      role: 'DLH',
      sppgId: null,
      isActive: 1,
    },
  });
  console.log(`Created DLH User: ${dlhUser.email}`);

  // 2. Akun PENGELOLA_SPPG #1 Aktif (terasosiasi ke SPPG #1)
  const pengelola1 = await prisma.user.create({
    data: {
      username: 'pengelola_sppg1',
      email: 'pengelola1@sppg.bandung.go.id',
      password: hashedPassword,
      firstName: 'Budi',
      lastName: 'Santoso',
      role: 'PENGELOLA_SPPG',
      sppgId: 1,
      isActive: 1,
    },
  });
  console.log(`Created Pengelola SPPG #1: ${pengelola1.email}`);

  // 3. Akun PENGELOLA_SPPG #2 Aktif (terasosiasi ke SPPG #2)
  const pengelola2 = await prisma.user.create({
    data: {
      username: 'pengelola_sppg2',
      email: 'pengelola2@sppg.bandung.go.id',
      password: hashedPassword,
      firstName: 'Siti',
      lastName: 'Aminah',
      role: 'PENGELOLA_SPPG',
      sppgId: 2,
      isActive: 1,
    },
  });
  console.log(`Created Pengelola SPPG #2: ${pengelola2.email}`);

  // 4. Akun PENGELOLA_SPPG Nonaktif (is_active = 0)
  const pengelolaNonaktif = await prisma.user.create({
    data: {
      username: 'pengelola_nonaktif',
      email: 'nonaktif@sppg.bandung.go.id',
      password: hashedPassword,
      firstName: 'Ahmad',
      lastName: 'Hidayat',
      role: 'PENGELOLA_SPPG',
      sppgId: 3,
      isActive: 0,
    },
  });
  console.log(`Created Pengelola Nonaktif: ${pengelolaNonaktif.email}`);

  console.log('--- Seeding Verifikasi Grease-Trap Simulasi (AR-05, AR-06, AR-07) ---');
  // Sample readings
  const sampleReadings = [
    // SPPG #1: Pembacaan Normal (oil_grease <= 5.0 mg/L)
    {
      sppgId: 1,
      waktuPembacaan: new Date(Date.now() - 3600 * 1000 * 2), // 2 jam lalu
      oilGrease: '3.20',
      ph: '7.10',
      turbidity: '12.50',
      statusKetersediaan: 'TERSEDIA',
      statusVerifikasi: 'NORMAL',
      sumberData: 'SIMULASI',
    },
    // SPPG #1: Pembacaan Batas Ambang Normal (5.00 mg/L)
    {
      sppgId: 1,
      waktuPembacaan: new Date(Date.now() - 3600 * 1000 * 1), // 1 jam lalu
      oilGrease: '5.00',
      ph: '6.85',
      turbidity: '18.20',
      statusKetersediaan: 'TERSEDIA',
      statusVerifikasi: 'NORMAL',
      sumberData: 'SIMULASI',
    },
    // SPPG #2: Pembacaan Terindikasi (oil_grease > 5.0 mg/L)
    {
      sppgId: 2,
      waktuPembacaan: new Date(Date.now() - 3600 * 1000 * 3), // 3 jam lalu
      oilGrease: '7.80',
      ph: '6.20',
      turbidity: '45.00',
      statusKetersediaan: 'TERSEDIA',
      statusVerifikasi: 'TERINDIKASI',
      sumberData: 'SIMULASI',
    },
    // SPPG #3: Pembacaan Gagal / Tidak Tersedia (status_verifikasi = NULL, AR-07)
    {
      sppgId: 3,
      waktuPembacaan: new Date(Date.now() - 3600 * 1000 * 4), // 4 jam lalu
      oilGrease: null,
      ph: null,
      turbidity: null,
      statusKetersediaan: 'TIDAK_TERSEDIA',
      statusVerifikasi: null,
      sumberData: 'SIMULASI',
    },
    // SPPG #4: Pembacaan Eksternal Terindikasi
    {
      sppgId: 4,
      waktuPembacaan: new Date(Date.now() - 3600 * 1000 * 5),
      oilGrease: '12.40',
      ph: '5.90',
      turbidity: '68.00',
      statusKetersediaan: 'TERSEDIA',
      statusVerifikasi: 'TERINDIKASI',
      sumberData: 'EKSTERNAL',
    },
  ];

  for (const reading of sampleReadings) {
    await prisma.verifikasiGreaseTrap.create({
      data: reading,
    });
  }
  console.log(`Created ${sampleReadings.length} initial grease-trap verification records.`);

  console.log('--- Seeding Sample Laporan Sampah & Kondisi Perbaikan ---');
  // Sample laporan sampah
  await prisma.laporanSampah.createMany({
    data: [
      {
        sppgId: 1,
        tanggalLaporan: new Date(),
        jenisSampah: 'Organik Sisa Makanan',
        berat: '45.50',
      },
      {
        sppgId: 1,
        tanggalLaporan: new Date(),
        jenisSampah: 'Anorganik Plastik/Kemasan',
        berat: '12.30',
      },
      {
        sppgId: 2,
        tanggalLaporan: new Date(),
        jenisSampah: 'Organik Sisa Sayur & Buah',
        berat: '60.00',
      },
    ],
  });

  // Sample kondisi perbaikan
  await prisma.kondisiPerbaikan.create({
    data: {
      sppgId: 1,
      tanggalCatatan: new Date(),
      kondisiFasilitas: 'Filter grease-trap mulai penuh endapan sisa lemak.',
      catatanPerbaikan: 'Dilakukan pembersihan manual dan penggantian saringan pertama.',
      statusValidasi: 'MENUNGGU',
      createdBy: pengelola1.id,
    },
  });

  console.log('--- Database seeding completed successfully! ---');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
