import mongoose, { type Document, Schema, type Types } from 'mongoose';

export type DeviceCategory = 'desktop' | 'mobile' | 'tablet' | 'bot' | 'other';

export interface IClickEvent extends Document {
  linkId: Types.ObjectId;
  userId?: Types.ObjectId | null;
  visitorId: string;
  referrer: string;
  browser: string;
  os: string;
  device: DeviceCategory;
  clickedAt: Date;
}

const clickEventSchema = new Schema<IClickEvent>(
  {
    linkId: {
      type: Schema.Types.ObjectId,
      ref: 'Link',
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
    },
    visitorId: {
      type: String,
      required: true,
      trim: true,
    },
    referrer: {
      type: String,
      default: 'Direct',
      trim: true,
    },
    browser: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    os: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    device: {
      type: String,
      enum: ['desktop', 'mobile', 'tablet', 'bot', 'other'],
      default: 'other',
    },
    clickedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

clickEventSchema.index({ linkId: 1, clickedAt: -1 });
clickEventSchema.index({ userId: 1, clickedAt: -1 });
clickEventSchema.index({ linkId: 1, visitorId: 1 });
clickEventSchema.index({ userId: 1, visitorId: 1 });

export const ClickEvent = mongoose.model<IClickEvent>('ClickEvent', clickEventSchema);

