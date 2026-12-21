import { Global, Injectable, Module, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import path from "node:path";

function resolveSqlitePath(filePath: string): string {
  if (path.isAbsolute(filePath)) return filePath;
  const fromCwd = path.resolve(process.cwd(), filePath);
  if (existsSync(fromCwd)) return fromCwd;
  // Prisma CLI sqlite URLs are relative to the schema directory.
  return path.resolve(process.cwd(), "prisma", filePath.replace(/^\.\//, ""));
}

function resolveDatabaseUrl(): string {
  const fromEnv = process.env.DATABASE_URL;
  if (fromEnv?.startsWith("postgresql:")) {
    return fromEnv;
  }
  if (fromEnv?.startsWith("file:")) {
    return `file:${resolveSqlitePath(fromEnv.slice("file:".length))}`;
  }
  // Stable local default: <cwd>/prisma/dev.db (run API from apps/api)
  const dbPath = path.resolve(process.cwd(), "prisma", "dev.db");
  return `file:${dbPath}`;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      datasources: {
        db: { url: resolveDatabaseUrl() },
      },
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
