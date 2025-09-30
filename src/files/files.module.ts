import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { S3Service } from './s3.service';
import { FilesDbService } from './files.db.service';
import { PrismaService } from '../prisma.service';

@Module({
  controllers: [FilesController],
  providers: [S3Service, FilesDbService, PrismaService],
  exports: [S3Service, FilesDbService],
})
export class FilesModule {}
