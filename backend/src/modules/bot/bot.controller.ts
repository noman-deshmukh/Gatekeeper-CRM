import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { Public, Roles } from '../../common/auth.guard';
import { BotService } from './bot.service';

@Controller('bot')
export class BotController {
  constructor(private readonly botService: BotService) {}

  @Get('whatsapp-status')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  whatsappStatus() {
    return this.botService.getWhatsAppConfigStatus();
  }

  @Public()
  @Get('webhook')
  verifyWebhook(
    @Query('hub.mode') mode?: string,
    @Query('hub.verify_token') token?: string,
    @Query('hub.challenge') challenge?: string,
  ) {
    return this.botService.verifyMetaWebhook(mode, token, challenge);
  }

  @Public()
  @Post('webhook')
  receiveMetaWebhook(@Body() body: any) {
    return this.botService.handleMetaWebhook(body);
  }

  @Public()
  @Post('webhook/chat')
  interactiveChat(@Body() body: { from: string; text: string }) {
    return this.botService.handleIncomingChat({
      from: body?.from || '+91 98765 11001',
      text: body?.text || '',
      sendToMeta: false,
    });
  }

  @Get('flows')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  findFlows() {
    return this.botService.findAllFlows();
  }

  @Post('flows')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  createFlow(@Body() dto: Record<string, any>, @Req() req: any) {
    return this.botService.createFlow(dto, req.user);
  }

  @Patch('flows/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  updateFlow(@Param('id', ParseIntPipe) id: number, @Body() dto: Record<string, any>, @Req() req: any) {
    return this.botService.updateFlow(id, dto, req.user);
  }

  @Post('flows/:id/publish')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  publishFlow(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.botService.publishFlow(id, req.user);
  }

  @Delete('flows/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  deleteFlow(@Param('id', ParseIntPipe) id: number) {
    return this.botService.deleteFlow(id);
  }

  @Public()
  @Post('webhook/simulate')
  simulateWebhook(@Body() payload: any) {
    return this.botService.simulateIncomingWebhook(payload);
  }
}
