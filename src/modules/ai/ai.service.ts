import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  ALLOWED_ALLERGENS,
  ALLOWED_MINERALS,
  ALLOWED_OTHER_ELEMENTS,
  ALLOWED_STORAGE_CONDITIONS,
  ALLOWED_VITAMINS,
  PRODUCT_ENRICHMENT_PROMPT,
  PRODUCT_ENRICHMENT_SCHEMA,
} from './ai.constants';

type NutrientItem = { id: string; amount: number };

export type GenericProductEnrichmentInput = {
  name: string;
  categoryName?: string;
  description?: string;
  sizeFormat?: string;
  matchingProducts?: { seller?: string; name?: string }[];
};

export type GenericProductEnrichment = {
  nameEn: string;
  descriptionEs: string;
  descriptionEn: string;
  weightPer100Ml: number | null;
  weightPerUnit: number | null;
  nutrition: {
    calories: number | null;
    protein: number | null;
    carbohydrates: number | null;
    fat: number | null;
    saturatedFat: number | null;
    monounsaturatedFat: number | null;
    polyunsaturatedFat: number | null;
    salt: number | null;
    sugar: number | null;
    cholesterol: number | null;
    fiber: number | null;
    water: number | null;
  };
  vitamins: NutrientItem[];
  minerals: NutrientItem[];
  otherElements: NutrientItem[];
  allergens: string[] | null;
  nutriScore: 'A' | 'B' | 'C' | 'D' | 'E' | null;
  storageConditions: string | null;
};

const asNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }
  return amount;
};

const uniqueNutrients = (
  items: unknown,
  allowed: readonly string[],
): NutrientItem[] => {
  if (!Array.isArray(items)) {
    return [];
  }

  const seen = new Set<string>();
  const result: NutrientItem[] = [];

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const id = String((item as NutrientItem).id || '');
    const amount = asNumber((item as NutrientItem).amount);
    if (!allowed.includes(id) || amount === null || seen.has(id)) {
      continue;
    }
    seen.add(id);
    result.push({ id, amount });
  }

  return result;
};

@Injectable()
export class AiService {
  constructor(private readonly configService: ConfigService) {}

  private apiKey(): string {
    const key = this.configService.get<string>('OPENAI_API_KEY')?.trim();
    if (!key) {
      throw new HttpException(
        'OPENAI_API_KEY is not configured on the server. ChatGPT Plus does not include API access. Create a key at https://platform.openai.com/api-keys and add OPENAI_API_KEY to the server .env.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return key;
  }

  private async openai<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`https://api.openai.com/v1/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const payload = (await response.json()) as {
      error?: { message?: string };
    } & T;

    if (!response.ok) {
      throw new HttpException(
        payload.error?.message || `OpenAI request failed with status ${response.status}`,
        HttpStatus.BAD_GATEWAY,
      );
    }

    return payload;
  }

  async enrichGenericProduct(
    input: GenericProductEnrichmentInput,
  ): Promise<GenericProductEnrichment> {
    if (!input?.name?.trim()) {
      throw new HttpException('Product name is required', HttpStatus.BAD_REQUEST);
    }

    const model = this.configService.get<string>('OPENAI_MODEL')?.trim() || 'gpt-4o-mini';
    const completion = await this.openai<{
      choices?: { message?: { content?: string } }[];
    }>('chat/completions', {
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: PRODUCT_ENRICHMENT_PROMPT },
        {
          role: 'user',
          content: JSON.stringify({
            product: {
              name: input.name,
              categoryName: input.categoryName || '',
              description: input.description || '',
              sizeFormat: input.sizeFormat || 'g',
              matchingProducts: (input.matchingProducts || []).map(match => ({
                seller: match.seller || '',
                name: match.name || '',
              })),
            },
            nutritionBasis: '100g',
            micronutrientUnit: 'mg',
            languages: ['es', 'en'],
            allowedVitamins: ALLOWED_VITAMINS,
            allowedMinerals: ALLOWED_MINERALS,
            allowedOtherElements: ALLOWED_OTHER_ELEMENTS,
            otherElementUnits: {
              alcohol: 'percent',
              acetic_acid: 'g',
              citric_acid: 'g',
              lactic_acid: 'g',
              malic_acid: 'g',
              tartaric_acid: 'g',
              caffeine: 'mg',
              taurine: 'mg',
              creatine: 'mg',
              carnitine: 'mg',
              coenzyme_q10: 'mg',
              polyphenols: 'mg',
              flavonoids: 'mg',
              anthocyanins: 'mg',
              phytosterols: 'mg',
              starch: 'g',
              polyols: 'g',
              resistant_starch: 'g',
              oligosaccharides: 'g',
              trans_fat: 'g',
              omega_3: 'g',
              omega_6: 'g',
              epa: 'mg',
              dha: 'mg',
              ash: 'g',
              organic_acids: 'g',
              purines: 'mg',
              nitrates: 'mg',
              oxalates: 'mg',
              phytoestrogens: 'mg',
              water_soluble_extract: 'percent',
              total_dissolved_solids: 'mg',
            },
            allowedAllergens: ALLOWED_ALLERGENS,
          }),
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'product_enrichment',
          strict: true,
          schema: PRODUCT_ENRICHMENT_SCHEMA,
        },
      },
    });

    const content = completion.choices?.[0]?.message?.content;
    if (!content) {
      throw new HttpException('Product enrichment failed', HttpStatus.BAD_GATEWAY);
    }

    return this.sanitizeEnrichment(JSON.parse(content) as GenericProductEnrichment);
  }

  async generateGenericProductImage(input: {
    name: string;
    description?: string;
  }): Promise<{ b64: string; mimeType: string }> {
    const name = input?.name?.trim();
    if (!name) {
      throw new HttpException('Product name is required', HttpStatus.BAD_REQUEST);
    }

    const model =
      this.configService.get<string>('OPENAI_IMAGE_MODEL')?.trim() || 'gpt-image-1';
    const prompt = [
      `Catalog photo of ${name}.`,
      input.description ? `Product: ${input.description}.` : '',
      'Show the generic food or a plain unbranded package.',
      'No logos, no trademarks, no brand names, no supermarket labels, no text, no watermark.',
      'Neutral studio background, realistic lighting.',
    ]
      .filter(Boolean)
      .join(' ');

    const image = await this.openai<{
      data?: { b64_json?: string }[];
    }>('images/generations', {
      model,
      prompt,
      size: '1024x1024',
    });

    const b64 = image.data?.[0]?.b64_json;
    if (!b64) {
      throw new HttpException('Image generation failed', HttpStatus.BAD_GATEWAY);
    }

    return { b64, mimeType: 'image/png' };
  }

  private sanitizeEnrichment(
    raw: GenericProductEnrichment,
  ): GenericProductEnrichment {
    const nutrition = raw.nutrition || ({} as GenericProductEnrichment['nutrition']);
    const carbohydrates = asNumber(nutrition.carbohydrates);
    let sugar = asNumber(nutrition.sugar);
    if (sugar !== null && carbohydrates !== null && sugar > carbohydrates) {
      sugar = carbohydrates;
    }

    const allergens = Array.isArray(raw.allergens)
      ? [...new Set(raw.allergens.filter(id => ALLOWED_ALLERGENS.includes(id as never)))]
      : null;

    const nutriScore = ['A', 'B', 'C', 'D', 'E'].includes(String(raw.nutriScore))
      ? (raw.nutriScore as GenericProductEnrichment['nutriScore'])
      : null;

    const storageConditions = ALLOWED_STORAGE_CONDITIONS.includes(
      raw.storageConditions as never,
    )
      ? raw.storageConditions
      : null;

    return {
      nameEn: String(raw.nameEn || '').trim(),
      descriptionEs: String(raw.descriptionEs || '').trim(),
      descriptionEn: String(raw.descriptionEn || '').trim(),
      weightPer100Ml: asNumber(raw.weightPer100Ml),
      weightPerUnit: asNumber(raw.weightPerUnit),
      nutrition: {
        calories: asNumber(nutrition.calories),
        protein: asNumber(nutrition.protein),
        carbohydrates,
        fat: asNumber(nutrition.fat),
        saturatedFat: asNumber(nutrition.saturatedFat),
        monounsaturatedFat: asNumber(nutrition.monounsaturatedFat),
        polyunsaturatedFat: asNumber(nutrition.polyunsaturatedFat),
        salt: asNumber(nutrition.salt),
        sugar,
        cholesterol: asNumber(nutrition.cholesterol),
        fiber: asNumber(nutrition.fiber),
        water: asNumber(nutrition.water),
      },
      vitamins: uniqueNutrients(raw.vitamins, ALLOWED_VITAMINS),
      minerals: uniqueNutrients(raw.minerals, ALLOWED_MINERALS),
      otherElements: uniqueNutrients(raw.otherElements, ALLOWED_OTHER_ELEMENTS),
      allergens,
      nutriScore,
      storageConditions,
    };
  }
}
