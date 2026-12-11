import { Module } from '@nestjs/common';
import { LeadsModule } from '../leads/leads.module';
import { PartnersModule } from '../partners/partners.module';
import { BotController } from './bot.controller';
import { BotService } from './bot.service';

@Module({
  imports: [LeadsModule, PartnersModule],
  controllers: [BotController],
  providers: [BotService],
})
export class BotModule {}
