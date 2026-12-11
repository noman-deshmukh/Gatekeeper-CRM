import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export const PROPERTY_TYPES = [
  'Residential',
  'Commercial',
  'Villa',
  'Plot',
  'Office',
  'Shop',
  'Warehouse',
  'Industrial',
  'Farmhouse',
];

export const LOAN_TYPES = [
  'Home Loan',
  'Balance Transfer',
  'LAP (Loan Against Property)',
  'Personal Loan',
  'Business Loan',
  'Construction Loan',
  'NRI Loan',
];

@Injectable()
export class MastersService {
  constructor(private readonly prisma: PrismaService) {}

  getAreas() {
    return this.prisma.areaMaster.findMany({ orderBy: { areaName: 'asc' } });
  }

  createArea(dto: { city?: string; areaName: string; pincode?: string }) {
    return this.prisma.areaMaster.upsert({
      where: { city_areaName: { city: dto.city || 'Mumbai', areaName: dto.areaName } },
      update: { pincode: dto.pincode, active: true },
      create: { city: dto.city || 'Mumbai', areaName: dto.areaName, pincode: dto.pincode },
    });
  }

  getSocieties(areaName?: string, search?: string) {
    return this.prisma.society.findMany({
      where: {
        ...(areaName ? { areaName } : {}),
        ...(search
          ? {
              OR: [{ name: { contains: search } }, { areaName: { contains: search } }],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  createSociety(dto: any) {
    return this.prisma.society.create({
      data: {
        name: dto.name,
        city: dto.city || 'Mumbai',
        areaName: dto.areaName,
        buildingName: dto.buildingName || 'Tower A',
        wing: dto.wing || 'A-Wing',
        totalFlats: Number(dto.totalFlats || 100),
        areaId: dto.areaId ? Number(dto.areaId) : undefined,
      },
    });
  }

  getCatalogs() {
    return {
      propertyTypes: PROPERTY_TYPES,
      loanTypes: LOAN_TYPES,
    };
  }
}
