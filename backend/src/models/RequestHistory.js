import mongoose from 'mongoose';

const requestHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accessWindow: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AccessWindow',
      default: null,
    },
    actionPerformed: {
      type: String,
      enum: ['CREATED', 'UPDATED', 'REVOKED', 'DELETED'],
      required: true,
    },
    previousValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

export const RequestHistory = mongoose.model('RequestHistory', requestHistorySchema);
