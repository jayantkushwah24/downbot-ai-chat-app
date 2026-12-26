import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'New conversation'
    },
    lastMessage: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'lastUpdate' } }
);

conversationSchema.index({ userId: 1, lastUpdate: -1 });

export const ConversationModel = mongoose.model('Conversation', conversationSchema);
