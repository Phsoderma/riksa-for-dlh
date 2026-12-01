import { prisma } from "@/lib/prisma";
import { User } from "@prisma/client";

export class UserRepository {
  static async findByUsernameOrEmail(identifier: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        OR: [
          { username: identifier },
          { email: identifier },
        ],
      },
    });
  }

  static async findById(id: number): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
      include: {
        sppg: true,
      },
    });
  }

  static async findManyPengelola(search?: string, statusFilter?: string) {
    const where: any = {
      role: "PENGELOLA_SPPG",
    };

    if (search) {
      where.OR = [
        { username: { contains: search } },
        { email: { contains: search } },
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { sppg: { namaSppg: { contains: search } } },
      ];
    }

    if (statusFilter === "ACTIVE") {
      where.isActive = 1;
    } else if (statusFilter === "INACTIVE") {
      where.isActive = 0;
    }

    return prisma.user.findMany({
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
      orderBy: { id: "asc" },
    });
  }

  static async createPengelola(data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
    sppgId: number;
  }) {
    return prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        role: "PENGELOLA_SPPG",
        sppgId: data.sppgId,
        isActive: 1,
      },
      include: {
        sppg: true,
      },
    });
  }

  static async updatePengelola(
    id: number,
    data: {
      firstName?: string;
      lastName?: string;
      sppgId?: number;
      password?: string;
    }
  ) {
    return prisma.user.update({
      where: { id },
      data: {
        ...(data.firstName && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.sppgId && { sppgId: data.sppgId }),
        ...(data.password && { password: data.password }),
      },
      include: {
        sppg: true,
      },
    });
  }

  static async updateStatus(id: number, isActive: number) {
    return prisma.user.update({
      where: { id },
      data: {
        isActive,
      },
    });
  }

  static async findPengelolaBySppgId(sppgId: number): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        sppgId,
        role: "PENGELOLA_SPPG",
      },
    });
  }

  static async deletePengelola(id: number) {
    return prisma.user.delete({
      where: { id },
    });
  }
}
