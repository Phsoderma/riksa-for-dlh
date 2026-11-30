import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export class VerifikasiGreaseTrapRepository {
  static async findMany({
    sppgId,
    statusVerifikasi,
    limit = 50,
  }: {
    sppgId?: number;
    statusVerifikasi?: string;
    limit?: number;
  }) {
    const where: Prisma.VerifikasiGreaseTrapWhereInput = {};

    if (sppgId) where.sppgId = sppgId;
    if (statusVerifikasi && statusVerifikasi !== "ALL") {
      if (statusVerifikasi === "TIDAK_TERSEDIA") {
        where.statusKetersediaan = "TIDAK_TERSEDIA";
      } else {
        where.statusVerifikasi = statusVerifikasi;
      }
    }

    return prisma.verifikasiGreaseTrap.findMany({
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
      orderBy: { waktuPembacaan: "desc" },
      take: limit,
    });
  }

  static async findLatestBySppg(sppgId: number) {
    return prisma.verifikasiGreaseTrap.findFirst({
      where: { sppgId },
      orderBy: { waktuPembacaan: "desc" },
      include: {
        sppg: true,
      },
    });
  }

  static async create(data: {
    sppgId: number;
    waktuPembacaan: Date;
    oilGrease: number | string | null;
    ph: number | string | null;
    turbidity: number | string | null;
    statusKetersediaan: "TERSEDIA" | "TIDAK_TERSEDIA";
    statusVerifikasi: "NORMAL" | "TERINDIKASI" | null;
    sumberData: "SIMULASI" | "EKSTERNAL";
  }) {
    return prisma.verifikasiGreaseTrap.create({
      data: {
        sppgId: data.sppgId,
        waktuPembacaan: data.waktuPembacaan,
        oilGrease: data.oilGrease !== null ? new Prisma.Decimal(data.oilGrease) : null,
        ph: data.ph !== null ? new Prisma.Decimal(data.ph) : null,
        turbidity: data.turbidity !== null ? new Prisma.Decimal(data.turbidity) : null,
        statusKetersediaan: data.statusKetersediaan,
        statusVerifikasi: data.statusVerifikasi,
        sumberData: data.sumberData,
      },
      include: {
        sppg: true,
      },
    });
  }
}
