import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { S3Service } from './s3.service';
import { FilesDbService } from './files.db.service';
import { UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Controller('files')
export class FilesController {
  private readonly logger = new Logger(FilesController.name);
  constructor(
    private readonly s3: S3Service,
    private readonly filesDb: FilesDbService,
  ) {}

  @Post('upload')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    if (!file) throw new BadRequestException('file is required');
    const key = `uploads/${Date.now()}_${file.originalname}`;
    await this.s3.uploadBuffer(key, file.buffer, file.mimetype);

    const row = await this.filesDb.create({
      ownerId: req.user.userId,
      name: file.originalname,
      key,
      bucket: process.env.AWS_S3_BUCKET!,
      contentType: file.mimetype,
      size: file.size,
    });
    return { id: row.id, key: row.key, message: 'uploaded' };
  }

  @Get(':id/presigned')
  async presignedById(@Param('id') id: string) {
    const f = await this.filesDb.findById(id);
    if (!f) throw new BadRequestException('file not found');
    const url = await this.s3.getPresignedUrl(f.key);
    return { url };
  }

  @Get()
  async list(@Query('limit') limit = '20', @Query('cursor') cursor?: string) {
    const n = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    return this.filesDb.list(n, cursor);
  }

  @Patch(':id/rename')
  async rename(@Param('id') id: string, @Body('newName') newName?: string) {
    if (!newName) throw new BadRequestException('newName is required');
    const f = await this.filesDb.findById(id);
    if (!f) throw new BadRequestException('file not found');

    const newKey = f.key.replace(/[^/]+$/, newName);
    await this.s3.rename(f.key, newKey);
    const updated = await this.filesDb.updateKeyAndName(id, newKey, newName);
    return { id: updated.id, key: updated.key, name: updated.name };
  }
}
