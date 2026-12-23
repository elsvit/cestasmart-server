import { Controller, Get } from '@nestjs/common';

import { DataVersionsService } from './data-versions.service';

@Controller('api')
export class DataVersionsController {
  constructor(private readonly dataVersionsService: DataVersionsService) {}

  @Get('data-versions')
  getAll() {
    return this.dataVersionsService.getAll();
  }
}
