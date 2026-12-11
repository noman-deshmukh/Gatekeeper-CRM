import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { Roles } from '../../common/auth.guard';
import { CommissionsService } from './commissions.service';

@Controller('commissions')
export class CommissionsController {
  constructor(private readonly commissionsService: CommissionsService) {}

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('partnerName') partnerName?: string,
    @Query('search') search?: string,
  ) {
    return this.commissionsService.findAll({ status, partnerName, search });
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'ACCOUNTS')
  create(@Body() dto: Record<string, any>, @Req() req: any) {
    return this.commissionsService.create(dto, req.user);
  }

  @Patch(':id/status')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'ACCOUNTS')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body('status') status: string, @Req() req: any) {
    return this.commissionsService.updateStatus(id, status, req.user);
  }

  @Get('payouts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'ACCOUNTS')
  listPayouts() {
    return this.commissionsService.listPayouts();
  }

  @Post('payouts')
  @Roles('SUPER_ADMIN', 'ACCOUNTS')
  createPayout(@Body() dto: Record<string, any>, @Req() req: any) {
    return this.commissionsService.createPayout(dto, req.user);
  }
}
