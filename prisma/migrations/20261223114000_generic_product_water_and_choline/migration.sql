-- AlterTable
ALTER TABLE "generic_products" ADD COLUMN "water" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "generic-products-vitamins" ADD COLUMN IF NOT EXISTS "choline" DECIMAL(12,6);
