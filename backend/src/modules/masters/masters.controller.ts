import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Roles } from '../../common/auth.guard';
import { MastersService } from './masters.service';

@Controller('masters')
export class MastersController {
  constructor(private readonly mastersService: MastersService) {}

  @Get('areas')
  getAreas() {
    return this.mastersService.getAreas();
  }

  @Post('areas')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  createArea(@Body() dto: { city?: string; areaName: string; pincode?: string }) {
    return this.mastersService.createArea(dto);
  }

  @Get('societies')
  getSocieties(@Query('areaName') areaName?: string, @Query('search') search?: string) {
    return this.mastersService.getSocieties(areaName, search);
  }

  @Post('societies')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER')
  createSociety(@Body() dto: Record<string, any>) {
    return this.mastersService.createSociety(dto);
  }

  @Get('catalogs')
  getCatalogs() {
    return this.mastersService.getCatalogs();
  }
}
