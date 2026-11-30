import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export class LaporanSampahRepository {
  static async findMany({
    sppgId,
    jenisSampah,
    startDate,
    endDate,
    limit = 50,
  }: {
    sppgId?: number;
    jenisSampah?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }) {
    const where: Prisma.LaporanSampahWhereInput = {};

    if (sppgId) where.sppgId = sppgId;
    if (jenisSampah && jenisSampah !== "ALL") where.jenisSampah = { contains: jenisSampah };
    if (startDate || endDate) {
      where.tanggalLaporan = {
        ...(startDate && { gte: startDate }),
        ...(endDate && { lte: endDate }),
      };
    }

    return prisma.laporanSampah.findMany({
      where,
      include: {
        sppg: {
          select: {
            id: true,
            namaSppg: true,
            alamat: true,
          },
        },
      },
      orderBy: { tanggalLaporan: "desc" },
      take: limit,
    });
  }

  static async create(data: {
    sppgId: number;
    tanggalLaporan: Date;
    jenisSampah: string;
    berat: number | string;
  }) {
    return prisma.laporanSampah.create({
      data: {
        sppgId: data.sppgId,
        tanggalLaporan: data.tanggalLaporan,
        jenisSampah: data.jenisSampah,
        berat: new Prisma.Decimal(data.berat),
      },
    });
  }
}
