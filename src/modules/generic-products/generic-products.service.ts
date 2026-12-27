import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../db/prisma.service';
import {
  CATEGORY_FIELDS,
  GENERIC_PRODUCT_FIELDS,
  GENERIC_PRODUCT_MINERAL_FIELDS,
  GENERIC_PRODUCT_OTHER_ELEMENT_FIELDS,
  GENERIC_PRODUCT_VITAMIN_FIELDS,
  MATCHING_FIELDS,
} from '../../common/utils/fields';
import { asRows, pickFields, requireId, toJson } from '../../common/utils/rows';
import { DataVersionKey } from '../data-versions/data-versions.keys';
import { DataVersionsService } from '../data-versions/data-versions.service';
import { UploadsService } from '../uploads/uploads.service';

const PRODUCT_NUTRIENT_INCLUDE = {
  vitaminAmounts: true,
  mineralAmounts: true,
  otherElementAmounts: true,
} as const;

@Injectable()
export class GenericProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
    private readonly dataVersions: DataVersionsService,
  ) {}

  listCategories() {
    return this.prisma.genericCategory.findMany().then(rows => rows.map(row => toJson(row)));
  }

  async getCategory(id: string) {
    const row = await this.prisma.genericCategory.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException('Category not found');
    }
    return toJson(row);
  }

  async createCategory(body: Record<string, unknown>) {
    const id = requireId(body);
    this.requireName(body);
    const row = await this.prisma.genericCategory.create({
      data: { id, ...pickFields(body, CATEGORY_FIELDS) } as never,
    });
    await this.bump('generic.categories');
    return toJson(row);
  }

  async updateCategory(id: string, body: Record<string, unknown>) {
    const row = await this.prisma.genericCategory
      .update({ where: { id }, data: pickFields(body, CATEGORY_FIELDS) })
      .catch(error => this.missing(error, 'Category not found'));
    await this.bump('generic.categories');
    return toJson(row);
  }

  async deleteCategory(id: string) {
    await this.prisma.genericCategory
      .delete({ where: { id } })
      .catch(error => this.missing(error, 'Category not found'));
    await this.bump('generic.categories', 'generic.categoryProducts');
  }

  async bulkUpsertCategories(body: unknown) {
    const saved = await this.bulk(asRows(body), row => {
      const id = requireId(row);
      const data = { id, ...pickFields(row, CATEGORY_FIELDS) } as never;
      return this.prisma.genericCategory.upsert({
        where: { id },
        create: data,
        update: data,
      });
    });
    await this.bump('generic.categories');
    return saved;
  }

  listProducts() {
    return this.prisma.genericProduct
      .findMany({ include: PRODUCT_NUTRIENT_INCLUDE })
      .then(rows => rows.map(row => this.toProductJson(row)));
  }

  async getProduct(id: string) {
    const row = await this.prisma.genericProduct.findUnique({
      where: { id },
      include: PRODUCT_NUTRIENT_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException('Product not found');
    }
    return this.toProductJson(row);
  }

  async createProduct(body: Record<string, unknown>) {
    const id = requireId(body);
    this.requireName(body);
    await this.prisma.genericProduct.create({
      data: { id, ...pickFields(body, GENERIC_PRODUCT_FIELDS) } as never,
    });
    await this.saveNutrientAmounts(id, body);
    await this.bump('generic.products');
    return this.getProduct(id);
  }

  async updateProduct(id: string, body: Record<string, unknown>) {
    await this.prisma.genericProduct
      .update({ where: { id }, data: pickFields(body, GENERIC_PRODUCT_FIELDS) })
      .catch(error => this.missing(error, 'Product not found'));
    await this.saveNutrientAmounts(id, body);
    await this.bump('generic.products');
    return this.getProduct(id);
  }

  async deleteProduct(id: string) {
    const row = await this.prisma.genericProduct.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException('Product not found');
    }

    await this.uploadsService.deleteIfOwned(row.image);
    await this.uploadsService.deleteIfOwned(row.thumbnail);
    await this.prisma.genericProduct.delete({ where: { id } });
    await this.bump('generic.products', 'generic.categoryProducts', 'generic.productMatching');
  }

  async bulkUpsertProducts(body: unknown) {
    const rows = asRows(body);
    const saved = [];

    for (const row of rows) {
      const id = requireId(row);
      this.requireName(row);
      const data = { id, ...pickFields(row, GENERIC_PRODUCT_FIELDS) } as never;
      await this.prisma.genericProduct.upsert({
        where: { id },
        create: data,
        update: data,
      });
      await this.saveNutrientAmounts(id, row);
      saved.push(await this.getProduct(id));
    }

    if (rows.length > 0) {
      await this.bump('generic.products');
    }

    return saved;
  }

  listMatching() {
    return this.prisma.genericProductMatching
      .findMany()
      .then(rows => rows.map(row => toJson(row)));
  }

  async createMatching(body: Record<string, unknown>) {
    const data = this.matchingData(body);
    const row = await this.prisma.genericProductMatching.create({ data });
    await this.bump('generic.productMatching');
    return toJson(row);
  }

  async bulkUpsertMatching(body: unknown) {
    const saved = await this.bulk(asRows(body), row => {
      const data = this.matchingData(row);
      return this.prisma.genericProductMatching.upsert({
        where: {
          generic_product_id_seller_seller_product_id: {
            generic_product_id: data.generic_product_id,
            seller: data.seller,
            seller_product_id: data.seller_product_id,
          },
        },
        create: data,
        update: data,
      });
    });
    await this.bump('generic.productMatching');
    return saved;
  }

  async deleteMatching(id: string) {
    await this.prisma.genericProductMatching
      .delete({ where: { id } })
      .catch(error => this.missing(error, 'Matching product not found'));
    await this.bump('generic.productMatching');
  }

  async deleteMatchingByKey(
    genericProductId: string,
    seller: string,
    sellerProductId: string,
  ) {
    await this.prisma.genericProductMatching.deleteMany({
      where: {
        generic_product_id: genericProductId,
        seller,
        seller_product_id: sellerProductId,
      },
    });
    await this.bump('generic.productMatching');
  }

  listLinks() {
    return this.prisma.genericCategoryProduct
      .findMany()
      .then(rows => rows.map(row => toJson(row)));
  }

  async createLink(body: Record<string, unknown>) {
    const data = this.linkData(body);
    const row = await this.prisma.genericCategoryProduct.create({ data });
    await this.bump('generic.categoryProducts');
    return toJson(row);
  }

  async bulkUpsertLinks(body: unknown) {
    const saved = await this.bulk(asRows(body), row => {
      const data = this.linkData(row);
      return this.prisma.genericCategoryProduct.upsert({
        where: { category_id_product_id: data },
        create: data,
        update: {},
      });
    });
    await this.bump('generic.categoryProducts');
    return saved;
  }

  async deleteLink(categoryId: string, productId: string) {
    await this.prisma.genericCategoryProduct
      .delete({
        where: {
          category_id_product_id: {
            category_id: categoryId,
            product_id: productId,
          },
        },
      })
      .catch(error => this.missing(error, 'Category product not found'));
    await this.bump('generic.categoryProducts');
  }

  private bump(...keys: DataVersionKey[]) {
    return this.dataVersions.bump(keys);
  }

  private matchingData(body: Record<string, unknown>) {
    const data = pickFields(body, MATCHING_FIELDS);
    const genericProductId = data.generic_product_id;
    const seller = data.seller;
    const sellerProductId = data.seller_product_id;

    if (
      typeof genericProductId !== 'string' ||
      typeof seller !== 'string' ||
      typeof sellerProductId !== 'string'
    ) {
      throw new BadRequestException(
        'generic_product_id, seller, and seller_product_id are required',
      );
    }

    if (typeof body.id === 'string' && body.id.trim() !== '') {
      data.id = body.id;
    }

    return data as {
      id?: string;
      generic_product_id: string;
      seller: string;
      seller_product_id: string;
    };
  }

  private linkData(body: Record<string, unknown>) {
    const categoryId = body.category_id;
    const productId = body.product_id;

    if (typeof categoryId !== 'string' || typeof productId !== 'string') {
      throw new BadRequestException('category_id and product_id are required');
    }

    return {
      category_id: categoryId,
      product_id: productId,
    };
  }

  private requireName(body: Record<string, unknown>) {
    if (typeof body.name !== 'string' || body.name.trim() === '') {
      throw new BadRequestException('name is required');
    }
  }

  private toProductJson(row: {
    vitaminAmounts?: Record<string, unknown> | null;
    mineralAmounts?: Record<string, unknown> | null;
    otherElementAmounts?: Record<string, unknown> | null;
    vitamins?: unknown;
    minerals?: unknown;
    otherElements?: unknown;
  }) {
    const json = toJson(row) as Record<string, unknown>;
    json.vitamins = this.amountsFromRow(
      json.vitaminAmounts as Record<string, unknown> | null,
      GENERIC_PRODUCT_VITAMIN_FIELDS,
    );
    json.minerals = this.amountsFromRow(
      json.mineralAmounts as Record<string, unknown> | null,
      GENERIC_PRODUCT_MINERAL_FIELDS,
    );
    json.otherElements = this.amountsFromRow(
      json.otherElementAmounts as Record<string, unknown> | null,
      GENERIC_PRODUCT_OTHER_ELEMENT_FIELDS,
    );
    delete json.vitaminAmounts;
    delete json.mineralAmounts;
    delete json.otherElementAmounts;
    return json;
  }

  private amountsFromRow(
    row: Record<string, unknown> | null | undefined,
    fields: readonly string[],
  ) {
    if (!row) {
      return null;
    }

    const amounts: Record<string, number> = {};
    for (const field of fields) {
      const value = row[field];
      if (value === null || value === undefined) {
        continue;
      }
      const amount = typeof value === 'number' ? value : Number(value);
      if (Number.isFinite(amount)) {
        amounts[field] = amount;
      }
    }

    return Object.keys(amounts).length > 0 ? amounts : null;
  }

  private nutrientData(value: unknown, fields: readonly string[]) {
    if (value === undefined) {
      return undefined;
    }
    if (value === null) {
      return null;
    }
    if (typeof value !== 'object' || Array.isArray(value)) {
      return undefined;
    }

    const source = value as Record<string, unknown>;
    const data: Record<string, number | null> = {};

    for (const field of fields) {
      const raw = source[field];
      if (raw === undefined || raw === null || raw === '') {
        data[field] = null;
        continue;
      }

      const amount = typeof raw === 'number' ? raw : Number(raw);
      if (!Number.isFinite(amount)) {
        throw new BadRequestException(`${field} must be a number`);
      }
      data[field] = amount;
    }

    return data;
  }

  private async saveNutrientAmounts(productId: string, body: Record<string, unknown>) {
    const vitamins = this.nutrientData(body.vitamins, GENERIC_PRODUCT_VITAMIN_FIELDS);
    const minerals = this.nutrientData(body.minerals, GENERIC_PRODUCT_MINERAL_FIELDS);
    const otherElements = this.nutrientData(
      body.otherElements,
      GENERIC_PRODUCT_OTHER_ELEMENT_FIELDS,
    );

    if (vitamins === null) {
      await this.prisma.genericProductVitamins.deleteMany({
        where: { generic_product_id: productId },
      });
    } else if (vitamins) {
      await this.prisma.genericProductVitamins.upsert({
        where: { generic_product_id: productId },
        create: { generic_product_id: productId, ...vitamins },
        update: vitamins,
      });
    }

    if (minerals === null) {
      await this.prisma.genericProductMinerals.deleteMany({
        where: { generic_product_id: productId },
      });
    } else if (minerals) {
      await this.prisma.genericProductMinerals.upsert({
        where: { generic_product_id: productId },
        create: { generic_product_id: productId, ...minerals },
        update: minerals,
      });
    }

    if (otherElements === null) {
      await this.prisma.genericProductOtherElements.deleteMany({
        where: { generic_product_id: productId },
      });
    } else if (otherElements) {
      await this.prisma.genericProductOtherElements.upsert({
        where: { generic_product_id: productId },
        create: { generic_product_id: productId, ...otherElements },
        update: otherElements,
      });
    }
  }

  private async bulk<T>(
    rows: Record<string, unknown>[],
    toQuery: (row: Record<string, unknown>) => Promise<T>,
  ) {
    const saved: T[] = [];

    for (let index = 0; index < rows.length; index += 50) {
      const chunk = rows.slice(index, index + 50);
      const result = await this.prisma.$transaction(
        chunk.map(row => toQuery(row)) as never,
      );
      saved.push(...result);
    }

    return saved.map(row => toJson(row));
  }

  private missing(error: unknown, message: string): never {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(message);
    }

    throw error;
  }
}
