-- CreateTable
CREATE TABLE "generic-products-other-elements" (
    "generic_product_id" TEXT NOT NULL,
    "alcohol" DECIMAL(12,6),
    "acetic_acid" DECIMAL(12,6),
    "citric_acid" DECIMAL(12,6),
    "lactic_acid" DECIMAL(12,6),
    "malic_acid" DECIMAL(12,6),
    "tartaric_acid" DECIMAL(12,6),
    "caffeine" DECIMAL(12,6),
    "taurine" DECIMAL(12,6),
    "creatine" DECIMAL(12,6),
    "carnitine" DECIMAL(12,6),
    "coenzyme_q10" DECIMAL(12,6),
    "polyphenols" DECIMAL(12,6),
    "flavonoids" DECIMAL(12,6),
    "anthocyanins" DECIMAL(12,6),
    "phytosterols" DECIMAL(12,6),
    "starch" DECIMAL(12,6),
    "polyols" DECIMAL(12,6),
    "resistant_starch" DECIMAL(12,6),
    "oligosaccharides" DECIMAL(12,6),
    "trans_fat" DECIMAL(12,6),
    "omega_3" DECIMAL(12,6),
    "omega_6" DECIMAL(12,6),
    "epa" DECIMAL(12,6),
    "dha" DECIMAL(12,6),
    "ash" DECIMAL(12,6),
    "organic_acids" DECIMAL(12,6),
    "purines" DECIMAL(12,6),
    "nitrates" DECIMAL(12,6),
    "oxalates" DECIMAL(12,6),
    "phytoestrogens" DECIMAL(12,6),
    "water_soluble_extract" DECIMAL(12,6),

    CONSTRAINT "generic-products-other-elements_pkey" PRIMARY KEY ("generic_product_id")
);

-- AddForeignKey
ALTER TABLE "generic-products-other-elements" ADD CONSTRAINT "generic-products-other-elements_generic_product_id_fkey" FOREIGN KEY ("generic_product_id") REFERENCES "generic_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
