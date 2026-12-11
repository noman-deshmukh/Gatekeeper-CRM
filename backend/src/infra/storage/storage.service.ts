import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly uploadsDir = path.resolve(process.cwd(), 'uploads');
  private readonly s3: S3Client | null = null;
  private readonly bucket: string;
  private s3Ready = false;

  constructor() {
    this.bucket = process.env.S3_BUCKET || 'gatekeeper-uploads';
    if (process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY) {
      this.s3 = new S3Client({
        region: process.env.S3_REGION || 'ap-south-1',
        ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT } : {}),
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY,
          secretAccessKey: process.env.S3_SECRET_KEY,
        },
      });
    }
  }

  async onModuleInit() {
    await this.ensureBucket();
  }

  async ensureBucket() {
    if (!this.s3) return false;
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.s3Ready = true;
      return true;
    } catch {
      try {
        await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.s3Ready = true;
        this.logger.log(`Created S3 bucket "${this.bucket}"`);
        return true;
      } catch {
        this.s3Ready = false;
        return false;
      }
    }
  }

  isS3Ready() {
    return this.s3Ready;
  }

  async saveBase64File(input: {
    folder: string;
    fileName: string;
    contentType?: string;
    base64Data: string;
  }) {
    const cleanBase64 = input.base64Data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const safeName = `${Date.now()}-${input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const key = `${input.folder}/${safeName}`;

    if (this.s3) {
      try {
        await this.s3.send(
          new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: buffer,
            ContentType: input.contentType || 'application/octet-stream',
          }),
        );
        return { storage: 's3', bucket: this.bucket, key, size: buffer.length };
      } catch (err: any) {
        this.logger.warn(`S3 upload unavailable (${err?.message}); falling back to local disk`);
      }
    }

    const targetPath = path.join(this.uploadsDir, input.folder, safeName);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, buffer);
    return { storage: 'local', key, size: buffer.length };
  }

  async getFile(rawKey: string): Promise<{ buffer: Buffer; contentType: string } | null> {
    const safeKey = String(rawKey || '').replace(/^\/+/, '').replace(/\.\./g, '');
    if (!safeKey) return null;

    if (this.s3) {
      try {
        const res = await this.s3.send(
          new GetObjectCommand({ Bucket: this.bucket, Key: safeKey }),
        );
        const bytes = await res.Body?.transformToByteArray();
        if (bytes) {
          return {
            buffer: Buffer.from(bytes),
            contentType: res.ContentType || 'application/octet-stream',
          };
        }
      } catch {}
    }

    const localPath = path.resolve(this.uploadsDir, safeKey);
    if (localPath.startsWith(this.uploadsDir) && fs.existsSync(localPath)) {
      const ext = path.extname(localPath).toLowerCase();
      const mimeMap: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.pdf': 'application/pdf',
        '.txt': 'text/plain; charset=utf-8',
      };
      return {
        buffer: fs.readFileSync(localPath),
        contentType: mimeMap[ext] || 'application/octet-stream',
      };
    }
    return null;
  }
}
