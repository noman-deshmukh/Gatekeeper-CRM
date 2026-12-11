import { Body, Controller, Get, NotFoundException, Post, Query, Res } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { Public } from '../../common/auth.guard';
import { StorageService } from './storage.service';

class UploadFileDto {
  @IsString()
  folder: string;

  @IsString()
  fileName: string;

  @IsOptional()
  @IsString()
  contentType?: string;

  @IsString()
  base64Data: string;
}

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  upload(@Body() dto: UploadFileDto) {
    return this.storageService.saveBase64File(dto);
  }

  @Public()
  @Get('file')
  async download(@Query('key') key: string, @Res() res: any) {
    const file = await this.storageService.getFile(key);
    if (!file) throw new NotFoundException('File not found');
    res.setHeader('Content-Type', file.contentType);
    res.send(file.buffer);
  }
}
