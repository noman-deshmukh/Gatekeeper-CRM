import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { LeadsService } from './leads.service';

class CreateLeadDto {
  @IsString()
  name: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  leadType?: string;

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  societyName?: string;

  @IsOptional()
  @IsString()
  flatWing?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('source') source?: string,
    @Query('leadType') leadType?: string,
    @Query('assignedTelecallerId') assignedTelecallerId?: string,
    @Query('assignedExecutiveId') assignedExecutiveId?: string,
    @Query('search') search?: string,
  ) {
    return this.leadsService.findAll({
      status,
      source,
      leadType,
      assignedTelecallerId: assignedTelecallerId ? Number(assignedTelecallerId) : undefined,
      assignedExecutiveId: assignedExecutiveId ? Number(assignedExecutiveId) : undefined,
      search,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.leadsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateLeadDto, @Req() req: any) {
    return this.leadsService.create(dto, req.user);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Record<string, any>, @Req() req: any) {
    return this.leadsService.update(id, dto, req.user);
  }

  @Post(':id/site-visits')
  scheduleVisit(@Param('id', ParseIntPipe) id: number, @Body() dto: Record<string, any>, @Req() req: any) {
    return this.leadsService.scheduleSiteVisit(id, dto, req.user);
  }

  @Post(':id/loan-application')
  upsertLoan(@Param('id', ParseIntPipe) id: number, @Body() dto: Record<string, any>, @Req() req: any) {
    return this.leadsService.upsertLoanApplication(id, dto, req.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.leadsService.remove(id, req.user);
  }
}
