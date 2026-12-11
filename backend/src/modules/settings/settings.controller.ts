import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { Roles } from '../../common/auth.guard';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getConfig() {
    return this.settingsService.getConfig();
  }

  @Patch()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  updateConfig(@Body() payload: Record<string, any>, @Req() req: any) {
    return this.settingsService.updateConfig(payload, req.user);
  }
}
