import { prisma } from "@/lib/prisma";
import { Sppg, Prisma } from "@prisma/client";

export interface SppgListFilter {
  search?: string;
  page?: number;
  limit?: number;
}

export interface SppgListResult {
  data: Sppg[];
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}

export class SppgRepository {
  static async findManyPaginated({
    search,
    page = 1,
    limit = 15,
  }: SppgListFilter): Promise<SppgListResult> {
    const skip = (page - 1) * limit;

    const where: Prisma.SppgWhereInput = search
      ? {
          OR: [
            { namaSppg: { contains: search } },
            { alamat: { contains: search } },
            ...(isNaN(Number(search)) ? [] : [{ id: Number(search) }]),
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      prisma.sppg.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "asc" },
      }),
      prisma.sppg.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  static async findById(id: number) {
    return prisma.sppg.findUnique({
      where: { id },
      include: {
        laporanSampah: {
          orderBy: { tanggalLaporan: "desc" },
          take: 10,
        },
        kondisiPerbaikan: {
          orderBy: { tanggalCatatan: "desc" },
          take: 10,
          include: {
            creator: {
              select: { firstName: true, lastName: true, username: true },
            },
            validator: {
              select: { firstName: true, lastName: true, username: true },
            },
          },
        },
        verifikasiGreaseTrap: {
          orderBy: { waktuPembacaan: "desc" },
          take: 10,
        },
        users: {
          select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });
  }

  static async update(
    id: number,
    data: {
      namaSppg?: string;
      alamat?: string;
      luasArea?: number | string;
      jumlahPenerimaManfaat?: number;
    }
  ): Promise<Sppg> {
    return prisma.sppg.update({
      where: { id },
      data: {
        ...(data.namaSppg && { namaSppg: data.namaSppg }),
        ...(data.alamat && { alamat: data.alamat }),
        ...(data.luasArea !== undefined && { luasArea: new Prisma.Decimal(data.luasArea) }),
        ...(data.jumlahPenerimaManfaat !== undefined && {
          jumlahPenerimaManfaat: Number(data.jumlahPenerimaManfaat),
        }),
      },
    });
  }
}
