import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../utils/constants.js';

const claimSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item reference is required'],
    },
    claimantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Claimant reference is required'],
    },
    description: {
      type: String,
      required: [true, 'Claim explanation is required'],
      trim: true,
      minlength: [10, 'Please explain why this item belongs to you (at least 10 characters)'],
      maxlength: [1200, 'Claim explanation must not exceed 1200 characters'],
    },
    verificationDetails: {
      type: String,
      required: [true, 'Verification details are required'],
      trim: true,
      minlength: [5, 'Please provide specific verification details (serial, marks, contents)'],
      maxlength: [800, 'Verification details must not exceed 800 characters'],
    },
    status: {
      type: String,
      enum: CLAIM_STATUSES,
      default: 'Pending',
    },
    adminResponse: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Response must not exceed 600 characters'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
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

claimSchema.index({ itemId: 1, claimantId: 1 }, { unique: true });
claimSchema.index({ claimantId: 1, status: 1 });

const Claim = mongoose.models.Claim || mongoose.model('Claim', claimSchema);
export default Claim;
