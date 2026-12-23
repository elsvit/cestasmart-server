import { Global, Module } from '@nestjs/common';

import { DataVersionsController } from './data-versions.controller';
import { DataVersionsService } from './data-versions.service';

@Global()
@Module({
  controllers: [DataVersionsController],
  providers: [DataVersionsService],
  exports: [DataVersionsService],
})
export class DataVersionsModule {}
