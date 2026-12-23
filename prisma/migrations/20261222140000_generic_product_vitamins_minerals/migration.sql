-- CreateTable
CREATE TABLE "generic-products-vitamins" (
    "generic_product_id" TEXT NOT NULL,
    "vitamin_a" DECIMAL(12,6),
    "vitamin_b1" DECIMAL(12,6),
    "vitamin_b12" DECIMAL(12,6),
    "vitamin_b2" DECIMAL(12,6),
    "vitamin_b3" DECIMAL(12,6),
    "vitamin_b5" DECIMAL(12,6),
    "vitamin_b6" DECIMAL(12,6),
    "vitamin_b7" DECIMAL(12,6),
    "vitamin_b9" DECIMAL(12,6),
    "vitamin_c" DECIMAL(12,6),
    "vitamin_d" DECIMAL(12,6),
    "vitamin_e" DECIMAL(12,6),
    "vitamin_k" DECIMAL(12,6),
    "choline" DECIMAL(12,6),

    CONSTRAINT "generic-products-vitamins_pkey" PRIMARY KEY ("generic_product_id")
);

-- CreateTable
CREATE TABLE "generic-products-minerals" (
    "generic_product_id" TEXT NOT NULL,
    "calcium" DECIMAL(12,6),
    "chloride" DECIMAL(12,6),
    "chromium" DECIMAL(12,6),
    "cobalt" DECIMAL(12,6),
    "copper" DECIMAL(12,6),
    "fluoride" DECIMAL(12,6),
    "iodine" DECIMAL(12,6),
    "iron" DECIMAL(12,6),
    "magnesium" DECIMAL(12,6),
    "manganese" DECIMAL(12,6),
    "molybdenum" DECIMAL(12,6),
    "phosphorus" DECIMAL(12,6),
    "potassium" DECIMAL(12,6),
    "selenium" DECIMAL(12,6),
    "sodium" DECIMAL(12,6),
    "sulfur" DECIMAL(12,6),
    "zinc" DECIMAL(12,6),

    CONSTRAINT "generic-products-minerals_pkey" PRIMARY KEY ("generic_product_id")
);

-- AddForeignKey
ALTER TABLE "generic-products-vitamins" ADD CONSTRAINT "generic-products-vitamins_generic_product_id_fkey" FOREIGN KEY ("generic_product_id") REFERENCES "generic_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generic-products-minerals" ADD CONSTRAINT "generic-products-minerals_generic_product_id_fkey" FOREIGN KEY ("generic_product_id") REFERENCES "generic_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
