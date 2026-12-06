import mongoose, { type Document, Schema, type Types } from 'mongoose';

export type LinkStatus = 'active' | 'inactive';

export interface ILink extends Document {
  userId?: Types.ObjectId | null;
  originalUrl: string;
  shortCode: string;
  clicks: number;
  status: LinkStatus;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const linkSchema = new Schema<ILink>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
      index: true,
    },
    originalUrl: {
      type: String,
      required: true,
      trim: true,
    },
    shortCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    clicks: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

linkSchema.index({ userId: 1, createdAt: -1 });
linkSchema.index({ expiresAt: 1 });

export const Link = mongoose.model<ILink>('Link', linkSchema);

