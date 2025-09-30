import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FilesDbService {
  constructor(private prisma: PrismaService) {}

  create(data: {
    ownerId: string;
    name: string;
    key: string;
    bucket: string;
    contentType: string;
    size: number;
    metadata?: any;
  }) {
    return this.prisma.fileObject.create({ data });
  }

  findById(id: string) {
    return this.prisma.fileObject.findUnique({ where: { id } });
  }

  updateKeyAndName(id: string, key: string, name: string) {
    return this.prisma.fileObject.update({
      where: { id },
      data: { key, name },
    });
  }

  list(limit = 20, cursor?: string) {
    return this.prisma.fileObject.findMany({
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: 'desc' },
    });
  }
}
