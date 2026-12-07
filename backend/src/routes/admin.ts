import type { FastifyInstance } from 'fastify';
import type { PrismaClient } from '@prisma/client';
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  type AdminUserSummaryDto,
} from '@bookshelf/shared';
import { AppError } from '../lib/httpErrors.js';
import { hashPassword } from '../lib/password.js';
import { requireAdmin } from '../plugins/auth.js';
import { createDefaultBookshelfForUser } from '../services/bookshelfService.js';

async function getUserSummary(
  prisma: PrismaClient,
  userId: string
): Promise<AdminUserSummaryDto | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      isAdmin: true,
      createdAt: true,
      bookshelves: {
        select: {
          _count: {
            select: { shelfBooks: true },
          },
        },
      },
    },
  });

  if (!user) return null;

  return {
    id: user.id,
    username: user.username,
    isAdmin: user.isAdmin,
    createdAt: user.createdAt.toISOString(),
    shelfCount: user.bookshelves.length,
    bookCount: user.bookshelves.reduce((sum, s) => sum + s._count.shelfBooks, 0),
  };
}

export async function registerAdminRoutes(
  app: FastifyInstance,
  prisma: PrismaClient
): Promise<void> {
  app.get('/api/admin/users', async (request) => {
    requireAdmin(request);

    const rows = await prisma.user.findMany({
      orderBy: [{ isAdmin: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        username: true,
        isAdmin: true,
        createdAt: true,
        bookshelves: {
          select: {
            _count: {
              select: { shelfBooks: true },
            },
          },
        },
      },
    });

    const users: AdminUserSummaryDto[] = rows.map((user) => ({
      id: user.id,
      username: user.username,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt.toISOString(),
      shelfCount: user.bookshelves.length,
      bookCount: user.bookshelves.reduce((sum, s) => sum + s._count.shelfBooks, 0),
    }));

    return { users };
  });

  app.post('/api/admin/users', async (request, reply) => {
    requireAdmin(request);

    const parsed = adminCreateUserSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Invalid user details.',
        parsed.error.flatten()
      );
    }

    const usernameNormalized = parsed.data.username.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { username: usernameNormalized },
    });

    if (existing) {
      throw new AppError(409, 'USERNAME_TAKEN', 'That username is already taken.');
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        username: usernameNormalized,
        passwordHash,
        isAdmin: parsed.data.isAdmin,
      },
    });

    await createDefaultBookshelfForUser(prisma, created.id, {
      seedSamples: parsed.data.seedSamples,
    });

    const summary = await getUserSummary(prisma, created.id);
    return reply.status(201).send({ user: summary });
  });

  app.patch<{ Params: { userId: string } }>('/api/admin/users/:userId', async (request) => {
    const admin = requireAdmin(request);
    const { userId } = request.params;

    const parsed = adminUpdateUserSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message ?? 'Invalid update payload.',
        parsed.error.flatten()
      );
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (target.id === admin.id && parsed.data.isAdmin === false) {
      throw new AppError(
        400,
        'CANNOT_DEMOTE_SELF',
        'You cannot remove your own admin privileges.'
      );
    }

    const updateData: { passwordHash?: string; isAdmin?: boolean } = {};
    if (parsed.data.password !== undefined) {
      updateData.passwordHash = await hashPassword(parsed.data.password);
    }
    if (parsed.data.isAdmin !== undefined) {
      updateData.isAdmin = parsed.data.isAdmin;
    }

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    if (parsed.data.password !== undefined && target.id !== admin.id) {
      await prisma.session.deleteMany({ where: { userId } });
    }

    const summary = await getUserSummary(prisma, userId);
    return { user: summary };
  });

  app.delete<{ Params: { userId: string } }>('/api/admin/users/:userId', async (request) => {
    const admin = requireAdmin(request);
    const { userId } = request.params;

    if (userId === admin.id) {
      throw new AppError(400, 'CANNOT_DELETE_SELF', 'You cannot delete your own admin account.');
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    await prisma.user.delete({ where: { id: userId } });
    return { ok: true };
  });
}
