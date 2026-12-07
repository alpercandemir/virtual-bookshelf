import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import type { BookshelfDto } from '@bookshelf/shared';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import { hashPassword } from '../lib/password.js';
import { createDefaultBookshelfForUser } from '../services/bookshelfService.js';

function extractCookie(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return '';
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const sessionCookie = list.find((c) => c.startsWith('bookshelf_session='));
  return sessionCookie ? sessionCookie.split(';')[0] : '';
}

async function createAndLoginUser(
  prisma: PrismaClient,
  app: FastifyInstance,
  username: string,
  password: string,
  seedSamples = false,
  isAdmin = false
) {
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { username: username.trim().toLowerCase(), passwordHash, isAdmin },
  });
  await createDefaultBookshelfForUser(prisma, user.id, { seedSamples });
  const loginRes = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { username, password },
  });
  return { user, loginRes, cookie: extractCookie(loginRes.headers['set-cookie']) };
}

describe('Phase 1: Authentication & Bookshelf Foundation', () => {
  let dbPath: string;
  let prisma: PrismaClient;
  let uploadsDir: string;
  const previousUploadsDir = process.env.UPLOADS_DIR;
  let app: FastifyInstance;

  beforeAll(async () => {
    dbPath = path.join(os.tmpdir(), `bookshelf-test-${Date.now()}.db`);
    fs.writeFileSync(dbPath, '', { flag: 'wx' });
    const dbUrl = `file:${dbPath}`;
    execSync('npx prisma db push --skip-generate', {
      cwd: path.resolve(process.cwd()),
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });
    prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bookshelf-backup-uploads-'));
    process.env.UPLOADS_DIR = uploadsDir;
    app = await buildApp({ prisma, disableRateLimit: true });
  });

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
    if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
    if (uploadsDir) fs.rmSync(uploadsDir, { recursive: true, force: true });
    if (previousUploadsDir === undefined) delete process.env.UPLOADS_DIR;
    else process.env.UPLOADS_DIR = previousUploadsDir;
  });

  it('disables self-registration, signs in existing users with HTTP-only cookies, and isolates per-user shelves', async () => {
    const disabledReg = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { username: 'alice_reader', password: 'StrongPassword123', seedSamples: false },
    });
    expect(disabledReg.statusCode).toBe(404);

    const { loginRes, cookie: cookieStr } = await createAndLoginUser(
      prisma,
      app,
      'alice_reader',
      'StrongPassword123',
      false
    );
    expect(loginRes.statusCode).toBe(200);
    const setCookie = loginRes.headers['set-cookie'];
    expect(cookieStr).toContain('bookshelf_session=');
    expect(String(setCookie)).toContain('HttpOnly');

    // Password must never be stored in plaintext
    const dbUser = await prisma.user.findUniqueOrThrow({ where: { username: 'alice_reader' } });
    expect(dbUser.passwordHash).toMatch(/^scrypt:/);
    expect(dbUser.passwordHash).not.toContain('StrongPassword123');

    // Unauthenticated access to bookshelf is rejected
    const unauth = await app.inject({ method: 'GET', url: '/api/bookshelf' });
    expect(unauth.statusCode).toBe(401);

    // Authenticated user gets their empty default 3-level bookshelf
    const shelfRes = await app.inject({
      method: 'GET',
      url: '/api/bookshelf',
      headers: { cookie: cookieStr },
    });
    expect(shelfRes.statusCode).toBe(200);
    const body = shelfRes.json();
    expect(body.bookshelf.visualTheme).toBe('walnut');
    expect(body.bookshelf.compartments).toHaveLength(5);

    // Update wood finish and layout levels, verify persistence
    const patchRes = await app.inject({
      method: 'PATCH',
      url: '/api/bookshelf',
      headers: { cookie: cookieStr },
      payload: { visualTheme: 'mahogany', name: 'Alice Study' },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().bookshelf.visualTheme).toBe('mahogany');
    expect(patchRes.json().bookshelf.name).toBe('Alice Study');

    // Seed sample books, then shrink layout to 1 level -> all sample books preserved!
    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/bookshelf/seed-samples',
      headers: { cookie: cookieStr },
    });
    expect(seedRes.statusCode).toBe(200);
    const seededCount = seedRes.json().bookshelf.compartments.reduce(
      (sum: number, c: { books: unknown[] }) => sum + c.books.length,
      0
    );
    expect(seededCount).toBeGreaterThanOrEqual(15);

    const shrinkRes = await app.inject({
      method: 'PUT',
      url: '/api/bookshelf/layout',
      headers: { cookie: cookieStr },
      payload: {
        levels: [{ row: 0, heightPx: 290, compartments: [{ column: 0, widthRatio: 1 }] }],
      },
    });
    expect(shrinkRes.statusCode).toBe(200);
    const afterShrinkCount = shrinkRes.json().bookshelf.compartments.reduce(
      (sum: number, c: { books: unknown[] }) => sum + c.books.length,
      0
    );
    expect(afterShrinkCount).toBe(seededCount);

    // Logout revokes session
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { cookie: cookieStr },
    });
    expect(logoutRes.statusCode).toBe(200);

    const afterLogout = await app.inject({
      method: 'GET',
      url: '/api/bookshelf',
      headers: { cookie: cookieStr },
    });
    expect(afterLogout.statusCode).toBe(401);

    // Login again with right password works; wrong password fails
    const badLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'alice_reader', password: 'WrongPassword!' },
    });
    expect(badLogin.statusCode).toBe(401);

    const goodLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'alice_reader', password: 'StrongPassword123' },
    });
    expect(goodLogin.statusCode).toBe(200);
    const loginCookie = extractCookie(goodLogin.headers['set-cookie']);
    expect(loginCookie).toContain('bookshelf_session=');

    // Multi-bookshelf creation, tagging, room theme, reordering, and deletion
    const createSecond = await app.inject({
      method: 'POST',
      url: '/api/bookshelves',
      headers: { cookie: loginCookie },
      payload: {
        name: '2026 Nordic Reads',
        tag: '2026',
        visualTheme: 'birch',
        roomTheme: 'nordic-billy',
        levelCount: 2,
      },
    });
    expect(createSecond.statusCode).toBe(201);
    const secondId = createSecond.json().bookshelf.id;
    expect(createSecond.json().bookshelves).toHaveLength(2);
    expect(createSecond.json().bookshelf.tag).toBe('2026');
    expect(createSecond.json().bookshelf.roomTheme).toBe('nordic-billy');

    const firstId = createSecond.json().bookshelves[0].id;
    const reorderRes = await app.inject({
      method: 'POST',
      url: '/api/bookshelves/reorder',
      headers: { cookie: loginCookie },
      payload: { bookshelfIds: [secondId, firstId] },
    });
    expect(reorderRes.statusCode).toBe(200);
    expect(reorderRes.json().bookshelves.map((s: { id: string }) => s.id)).toEqual([
      secondId,
      firstId,
    ]);

    const delShelf = await app.inject({
      method: 'DELETE',
      url: `/api/bookshelves/${secondId}`,
      headers: { cookie: loginCookie },
    });
    expect(delShelf.statusCode).toBe(200);
    expect(delShelf.json().bookshelves).toHaveLength(1);
  });

  it('issues 1-year (365-day) sessions by default and slides expiring sessions forward', async () => {
    const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;
    const { loginRes: reg, cookie: cookieStr } = await createAndLoginUser(
      prisma,
      app,
      'long_session_user',
      'StrongPassword123',
      false
    );
    expect(reg.statusCode).toBe(200);
    const setCookieHeader = String(reg.headers['set-cookie']);
    expect(setCookieHeader).toContain(`Max-Age=${ONE_YEAR_SECONDS}`);
    expect(setCookieHeader).toContain('Expires=');

    const dbUser = await prisma.user.findUniqueOrThrow({ where: { username: 'long_session_user' } });
    const session = await prisma.session.findFirstOrThrow({ where: { userId: dbUser.id } });
    const daysRemaining = (session.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(daysRemaining).toBeGreaterThan(364);
    expect(daysRemaining).toBeLessThanOrEqual(365.1);

    // Simulate an older 14-day session and verify sliding renewal extends it back to 1 year
    const tenDaysFromNow = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: tenDaysFromNow },
    });

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: cookieStr },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().user.username).toBe('long_session_user');
    expect(String(meRes.headers['set-cookie'])).toContain(`Max-Age=${ONE_YEAR_SECONDS}`);

    const renewed = await prisma.session.findUniqueOrThrow({ where: { id: session.id } });
    const renewedDays = (renewed.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(renewedDays).toBeGreaterThan(364);
  });

  it('exports one account and restores independent copies with reading data and uploaded art', async () => {
    const createAccount = async (username: string, seedSamples: boolean) => {
      const { loginRes, cookie } = await createAndLoginUser(
        prisma,
        app,
        username,
        'Password1234',
        seedSamples
      );
      expect(loginRes.statusCode).toBe(200);
      return { cookie };
    };
    const source = await createAccount('backup_source', true);
    const target = await createAccount('backup_target', false);
    const sourceLibrary = (await app.inject({ method: 'GET', url: '/api/bookshelves', headers: source })).json();
    const sourceShelf: BookshelfDto = sourceLibrary.bookshelves[0];
    const book = sourceShelf.compartments.flatMap((comp) => comp.books)[0];
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLdUAAAAASUVORK5CYII=', 'base64');
    const imageUrl = '/uploads/c2a978cf-1bbd-4838-81c8-72e074f89dc4.png';
    fs.writeFileSync(path.join(uploadsDir, path.basename(imageUrl)), png);
    const update = await app.inject({
      method: 'PATCH',
      url: `/api/bookshelf/books/${book.id}`,
      headers: source,
      payload: {
        orientation: 'leaning-right',
        visualOverrides: { notes: 'A private note', rating: 4, readingStatus: 'finished', customSpineUrl: imageUrl },
      },
    });
    expect(update.statusCode).toBe(200);

    const download = await app.inject({ method: 'GET', url: '/api/library/backup', headers: source });
    expect(download.statusCode).toBe(200);
    const backup = download.json();
    expect(backup).toMatchObject({ version: 1, images: { [imageUrl]: png.toString('base64') } });
    expect(backup.shelves).toHaveLength(1);
    expect(backup.shelves[0]).not.toHaveProperty('userId');

    const restore = (payload: object, headers?: { cookie: string }) => app.inject({
      method: 'POST', url: '/api/library/restore', headers, payload,
    });
    expect((await restore(backup)).statusCode).toBe(401);
    expect((await restore({ ...backup, images: {} }, target)).statusCode).toBe(400);
    expect((await restore(backup, target)).json()).toEqual({ restoredCount: 1 });

    const restored: BookshelfDto[] = (await app.inject({ method: 'GET', url: '/api/bookshelves', headers: target })).json().bookshelves;
    expect(restored).toHaveLength(2);
    expect(restored[1]).toMatchObject({ name: sourceShelf.name, configuration: sourceShelf.configuration });
    const restoredBook = restored[1].compartments.flatMap((comp) => comp.books)[0];
    expect(restoredBook.book).toMatchObject({
      title: book.book.title,
      providerBookId: book.book.providerBookId,
      physicalDimensions: book.book.physicalDimensions,
    });
    expect(restoredBook).toMatchObject({
      orientation: 'leaning-right',
      visualOverrides: { notes: 'A private note', rating: 4, readingStatus: 'finished' },
    });
    expect(restoredBook.visualOverrides.customSpineUrl).not.toBe(imageUrl);
    expect(fs.readFileSync(path.join(uploadsDir, path.basename(restoredBook.visualOverrides.customSpineUrl ?? '')))).toEqual(png);
  });

  it('enforces admin-only user management for listing, creating, updating, and deleting accounts', async () => {
    const regular = await createAndLoginUser(prisma, app, 'regular_reader', 'Password1234', false, false);
    const admin = await createAndLoginUser(prisma, app, 'chief_librarian', 'AdminPass1234!', false, true);

    expect(regular.loginRes.json().user.isAdmin).toBe(false);
    expect(admin.loginRes.json().user.isAdmin).toBe(true);

    // Non-admin is blocked with 403
    const forbiddenList = await app.inject({
      method: 'GET',
      url: '/api/admin/users',
      headers: { cookie: regular.cookie },
    });
    expect(forbiddenList.statusCode).toBe(403);

    // Admin can create a new user with sample classics
    const createdRes = await app.inject({
      method: 'POST',
      url: '/api/admin/users',
      headers: { cookie: admin.cookie },
      payload: {
        username: 'invited_reader',
        password: 'InvitedPass123',
        isAdmin: false,
        seedSamples: true,
      },
    });
    expect(createdRes.statusCode).toBe(201);
    const createdUser = createdRes.json().user;
    expect(createdUser.username).toBe('invited_reader');
    expect(createdUser.isAdmin).toBe(false);
    expect(createdUser.shelfCount).toBe(1);
    expect(createdUser.bookCount).toBeGreaterThanOrEqual(15);

    // Newly created user can sign in
    const invitedLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'invited_reader', password: 'InvitedPass123' },
    });
    expect(invitedLogin.statusCode).toBe(200);

    // Admin can reset password and promote to admin
    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/admin/users/${createdUser.id}`,
      headers: { cookie: admin.cookie },
      payload: { password: 'NewResetPass123', isAdmin: true },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().user.isAdmin).toBe(true);

    // Old password no longer works; new password works
    const oldPassLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'invited_reader', password: 'InvitedPass123' },
    });
    expect(oldPassLogin.statusCode).toBe(401);

    const newPassLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { username: 'invited_reader', password: 'NewResetPass123' },
    });
    expect(newPassLogin.statusCode).toBe(200);
    expect(newPassLogin.json().user.isAdmin).toBe(true);

    // Admin cannot demote or delete themselves
    const selfDemote = await app.inject({
      method: 'PATCH',
      url: `/api/admin/users/${admin.user.id}`,
      headers: { cookie: admin.cookie },
      payload: { isAdmin: false },
    });
    expect(selfDemote.statusCode).toBe(400);

    const selfDelete = await app.inject({
      method: 'DELETE',
      url: `/api/admin/users/${admin.user.id}`,
      headers: { cookie: admin.cookie },
    });
    expect(selfDelete.statusCode).toBe(400);

    // Admin can delete another user
    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/admin/users/${createdUser.id}`,
      headers: { cookie: admin.cookie },
    });
    expect(deleteRes.statusCode).toBe(200);

    const listRes = await app.inject({
      method: 'GET',
      url: '/api/admin/users',
      headers: { cookie: admin.cookie },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().users.some((u: { id: string }) => u.id === createdUser.id)).toBe(false);
  });
});
