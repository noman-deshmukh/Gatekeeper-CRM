import { Controller, Get, Header, Query, Req } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  getDashboard(@Query('role') role: string | undefined, @Req() req: any) {
    return this.reportsService.getDashboardSummary(role || req.user?.role);
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  exportCsv(@Query('type') type = 'leads') {
    return this.reportsService.exportCsv(type);
  }
}
