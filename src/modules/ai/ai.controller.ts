import { Body, Controller, Post } from '@nestjs/common';

import { AiService, GenericProductEnrichmentInput } from './ai.service';

@Controller('api/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generic-product/enrich')
  enrich(@Body() body: GenericProductEnrichmentInput) {
    return this.aiService.enrichGenericProduct(body);
  }

  @Post('generic-product/image')
  image(@Body() body: { name: string; description?: string }) {
    return this.aiService.generateGenericProductImage(body);
  }
}
