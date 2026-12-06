import bcrypt from 'bcrypt';
import { Router, type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { createHttpError } from '../middleware/errorHandler';
import { authRateLimiter } from '../middleware/rateLimiter';
import { type IUser, User } from '../models/User';

const authRouter = Router();

const BCRYPT_SALT_ROUNDS = 12;

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password must be at most 128 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

function formatUser(user: IUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signToken(user: IUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

authRouter.post(
  '/register',
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, password } = registerSchema.parse(req.body);

      const existing = await User.exists({ email });
      if (existing) {
        next(createHttpError(409, 'Email is already registered'));
        return;
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
      const user = await User.create({ name, email, passwordHash });
      const token = signToken(user);

      res.status(201).json({
        success: true,
        data: {
          user: formatUser(user),
          token,
        },
      });
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        next(createHttpError(409, 'Email is already registered'));
        return;
      }
      next(err);
    }
  }
);

authRouter.post(
  '/login',
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) {
        next(createHttpError(401, 'Invalid email or password'));
        return;
      }

      const passwordMatch = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatch) {
        next(createHttpError(401, 'Invalid email or password'));
        return;
      }

      const token = signToken(user);

      res.status(200).json({
        success: true,
        data: {
          user: formatUser(user),
          token,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.get(
  '/me',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await User.findById(req.user!.id);
      if (!user) {
        next(createHttpError(401, 'User not found'));
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          user: formatUser(user),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default authRouter;

