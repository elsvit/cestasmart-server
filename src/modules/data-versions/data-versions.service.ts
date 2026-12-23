import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../db/prisma.service';
import { DATA_VERSION_KEYS, DataVersionKey } from './data-versions.keys';

export type DataVersionsResponse = {
  dishes: {
    dishes: string;
    dishProducts: string;
  };
  genericProducts: {
    categories: string;
    products: string;
    categoryProducts: string;
    productMatching: string;
  };
  sellersData: {
    mercadona: {
      categories: string;
      products: string;
      categoryProducts: string;
    };
    carrefour: {
      categories: string;
      products: string;
      categoryProducts: string;
    };
  };
};

@Injectable()
export class DataVersionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll(): Promise<DataVersionsResponse> {
    await this.ensureAll();
    const rows = await this.prisma.dataVersion.findMany();
    const versions = new Map(rows.map(row => [row.key, row.version]));

    return {
      dishes: {
        dishes: versions.get('dishes.dishes') || '',
        dishProducts: versions.get('dishes.dishProducts') || '',
      },
      genericProducts: {
        categories: versions.get('generic.categories') || '',
        products: versions.get('generic.products') || '',
        categoryProducts: versions.get('generic.categoryProducts') || '',
        productMatching: versions.get('generic.productMatching') || '',
      },
      sellersData: {
        mercadona: {
          categories: versions.get('sellers.mercadona.categories') || '',
          products: versions.get('sellers.mercadona.products') || '',
          categoryProducts: versions.get('sellers.mercadona.categoryProducts') || '',
        },
        carrefour: {
          categories: versions.get('sellers.carrefour.categories') || '',
          products: versions.get('sellers.carrefour.products') || '',
          categoryProducts: versions.get('sellers.carrefour.categoryProducts') || '',
        },
      },
    };
  }

  async bump(keys: DataVersionKey[]): Promise<void> {
    const uniqueKeys = [...new Set(keys)];
    if (uniqueKeys.length === 0) {
      return;
    }

    const day = this.today();

    await this.prisma.$transaction(async tx => {
      for (const key of uniqueKeys) {
        const current = await tx.dataVersion.findUnique({ where: { key } });
        const seq = current && current.day === day ? current.seq + 1 : 1;
        const version = `${day}-${seq}`;

        await tx.dataVersion.upsert({
          where: { key },
          create: { key, version, day, seq },
          update: { version, day, seq },
        });
      }
    });
  }

  private async ensureAll(): Promise<void> {
    const day = this.today();
    const existing = await this.prisma.dataVersion.findMany({
      select: { key: true },
    });
    const existingKeys = new Set(existing.map(row => row.key));
    const missing = DATA_VERSION_KEYS.filter(key => !existingKeys.has(key));

    if (missing.length === 0) {
      return;
    }

    await this.prisma.dataVersion.createMany({
      data: missing.map(key => ({
        key,
        version: `${day}-1`,
        day,
        seq: 1,
      })),
      skipDuplicates: true,
    });
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
