import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis/redis.service';
import { SearchService } from './search/search.service';
import { StorageController } from './storage/storage.controller';
import { StorageService } from './storage/storage.service';

@Global()
@Module({
  controllers: [StorageController],
  providers: [RedisService, SearchService, StorageService],
  exports: [RedisService, SearchService, StorageService],
})
export class InfraModule {}
