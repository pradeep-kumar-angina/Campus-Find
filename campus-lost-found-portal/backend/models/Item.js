import mongoose from 'mongoose';
import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from '../utils/constants.js';

const itemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [120, 'Item name must not exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ITEM_CATEGORIES,
        message: 'Invalid item category',
      },
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description must not exceed 1500 characters'],
    },
    listingType: {
      type: String,
      required: [true, 'Listing type (lost or found) is required'],
      enum: {
        values: ITEM_TYPES,
        message: 'Listing type must be lost or found',
      },
      lowercase: true,
    },
    campusLocation: {
      type: String,
      required: [true, 'Campus location is required'],
      trim: true,
      maxlength: [100, 'Campus location must not exceed 100 characters'],
    },
    dateLostOrFound: {
      type: Date,
      required: [true, 'Date lost or found is required'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'Open',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

itemSchema.index({ itemName: 'text', description: 'text' });
itemSchema.index({ listingType: 1, category: 1, campusLocation: 1, status: 1 });
itemSchema.index({ reporterId: 1, createdAt: -1 });

const Item = mongoose.models.Item || mongoose.model('Item', itemSchema);
export default Item;
