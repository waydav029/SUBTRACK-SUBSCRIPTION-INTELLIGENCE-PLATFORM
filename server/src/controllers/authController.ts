import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../utils/validation.js';

function signToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        workspaceName: parsed.workspaceName || `${parsed.name.split(' ')[0]}'s Workspace`,
        defaultCurrency: parsed.defaultCurrency || 'INR',
      },
      select: {
        id: true,
        name: true,
        email: true,
        workspaceName: true,
        defaultCurrency: true,
        dateFormat: true,
        themePreference: true,
        createdAt: true,
      },
    });

    const token = signToken(user.id, user.email);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const token = signToken(user.id, user.email);
    res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        workspaceName: user.workspaceName,
        defaultCurrency: user.defaultCurrency,
        dateFormat: user.dateFormat,
        themePreference: user.themePreference,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }
    res.status(200).json({ user: req.user });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Do not leak user existence in standard message
      res.status(200).json({
        message: 'If an account matches this email, a reset token has been generated.',
      });
      return;
    }

    const resetToken = crypto.randomInt(100000, 999999).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpiresAt: expires,
      },
    });

    // Development-only flow clearly separated from production email delivery
    if (env.nodeEnv !== 'production') {
      res.status(200).json({
        message:
          'Development mode: password reset code generated locally (no external email sent).',
        devResetToken: resetToken,
        expiresAt: expires.toISOString(),
      });
      return;
    }

    res.status(200).json({
      message: 'If an account matches this email, password reset instructions have been sent.',
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, token, newPassword } = resetPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (
      !user ||
      !user.resetToken ||
      !user.resetTokenExpiresAt ||
      user.resetToken !== token ||
      user.resetTokenExpiresAt < new Date()
    ) {
      throw new AppError('Invalid or expired password reset code', 400, 'INVALID_RESET_TOKEN');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiresAt: null,
      },
    });

    res.status(200).json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
}
