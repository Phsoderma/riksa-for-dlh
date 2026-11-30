import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export class KondisiPerbaikanRepository {
  static async findMany({
    sppgId,
    statusValidasi,
    limit = 50,
  }: {
    sppgId?: number;
    statusValidasi?: string;
    limit?: number;
  }) {
    const where: Prisma.KondisiPerbaikanWhereInput = {};

    if (sppgId) where.sppgId = sppgId;
    if (statusValidasi && statusValidasi !== "ALL") {
      where.statusValidasi = statusValidasi;
    }

    return prisma.kondisiPerbaikan.findMany({
      where,
      include: {
        sppg: {
          select: {
            id: true,
            namaSppg: true,
            alamat: true,
          },
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
          },
        },
        validator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
          },
        },
      },
      orderBy: { tanggalCatatan: "desc" },
      take: limit,
    });
  }

  static async findById(id: number) {
    return prisma.kondisiPerbaikan.findUnique({
      where: { id },
      include: {
        sppg: true,
        creator: true,
        validator: true,
      },
    });
  }

  static async create(data: {
    sppgId: number;
    tanggalCatatan: Date;
    kondisiFasilitas: string;
    catatanPerbaikan?: string;
    createdBy: number;
  }) {
    return prisma.kondisiPerbaikan.create({
      data: {
        sppgId: data.sppgId,
        tanggalCatatan: data.tanggalCatatan,
        kondisiFasilitas: data.kondisiFasilitas,
        catatanPerbaikan: data.catatanPerbaikan,
        statusValidasi: "MENUNGGU",
        createdBy: data.createdBy,
      },
    });
  }

  static async updateCatatan(
    id: number,
    data: {
      kondisiFasilitas?: string;
      catatanPerbaikan?: string;
    }
  ) {
    return prisma.kondisiPerbaikan.update({
      where: { id },
      data: {
        ...(data.kondisiFasilitas && { kondisiFasilitas: data.kondisiFasilitas }),
        ...(data.catatanPerbaikan !== undefined && { catatanPerbaikan: data.catatanPerbaikan }),
      },
    });
  }

  static async validate(
    id: number,
    validatedBy: number,
    catatanValidasi?: string
  ) {
    return prisma.kondisiPerbaikan.update({
      where: { id },
      data: {
        statusValidasi: "TERVALIDASI",
        validatedBy,
        validatedAt: new Date(),
        ...(catatanValidasi && { catatanValidasi }),
      },
    });
  }
}
