import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PrismaClient } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { build } from 'vite';

export default async function setup() {
  // Keep Playwright's accounts and files separate from any running development server.
  const dir = mkdtempSync(join(tmpdir(), 'bookshelf-playwright-'));
  const dbPath = join(dir, 'shelves.db');
  let prisma: PrismaClient | undefined;
  let app: FastifyInstance | undefined;

  async function cleanup() {
    await app?.close();
    await prisma?.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  }

  try {
    writeFileSync(dbPath, '');
    process.env.DATABASE_URL = `file:${dbPath}`;
    process.env.STATIC_DIR = join(dir, 'frontend');
    process.env.UPLOADS_DIR = join(dir, 'uploads');
    process.env.COOKIE_SECURE = 'false';
    process.env.GOOGLE_BOOKS_API_KEY = '';
    process.env.GEMINI_API_KEY = '';
    execFileSync('npm', ['run', 'db:push', '--workspace=backend']);
    execFileSync('npm', ['run', 'build', '--workspace=packages/shared']);
    await build({ root: 'frontend', build: { outDir: process.env.STATIC_DIR }, logLevel: 'error' });

    // Import after db:push has generated Prisma Client, even on a fresh checkout.
    const { PrismaClient } = await import('@prisma/client');
    const { buildApp } = await import('../backend/src/app.js');
    const { hashPassword } = await import('../backend/src/lib/password.js');
    prisma = new PrismaClient();
    const password = randomUUID();
    await prisma.user.create({
      data: { username: 'admin', passwordHash: await hashPassword(password), isAdmin: true },
    });

    // Parallel admin and reader sign-ins all share the same loopback address.
    app = await buildApp({ prisma, disableRateLimit: true });
    process.env.PLAYWRIGHT_TEST_BASE_URL = await app.listen({ host: '127.0.0.1', port: 0 });
    process.env.E2E_ADMIN_PASSWORD = password;
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
