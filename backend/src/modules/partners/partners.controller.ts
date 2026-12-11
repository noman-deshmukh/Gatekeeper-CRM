import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { Roles } from '../../common/auth.guard';
import { PartnersService } from './partners.service';

class CreatePartnerDto {
  @IsString()
  name: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  societyName?: string;

  @IsOptional()
  @IsString()
  buildingWing?: string;

  @IsOptional()
  @IsString()
  language?: string;
}

@Controller('partners')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get()
  findAll(@Query('status') status?: string, @Query('tier') tier?: string, @Query('search') search?: string) {
    return this.partnersService.findAll({ status, tier, search });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.partnersService.findOne(id);
  }

  @Get(':id/wallet')
  getWallet(@Param('id', ParseIntPipe) id: number) {
    return this.partnersService.getWallet(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER', 'MARKETING_EXECUTIVE')
  create(@Body() dto: CreatePartnerDto, @Req() req: any) {
    return this.partnersService.create(dto, req.user);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'MARKETING_MANAGER', 'MARKETING_EXECUTIVE')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Record<string, any>, @Req() req: any) {
    return this.partnersService.updateVerification(id, dto, req.user);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.partnersService.remove(id, req.user);
  }
}
