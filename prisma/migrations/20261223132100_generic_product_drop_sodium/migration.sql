-- Copy existing generic product sodium into minerals when minerals.sodium is empty
INSERT INTO "generic-products-minerals" ("generic_product_id", "sodium")
SELECT gp.id, gp.sodium
FROM "generic_products" gp
WHERE gp.sodium IS NOT NULL
ON CONFLICT ("generic_product_id") DO UPDATE
SET "sodium" = COALESCE("generic-products-minerals"."sodium", EXCLUDED."sodium");

-- AlterTable
ALTER TABLE "generic_products" DROP COLUMN "sodium";
