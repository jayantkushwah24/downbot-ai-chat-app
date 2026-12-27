import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  conversations: [],
  conversationTotal: 0,
  currentConversationId: null,
  messages: [],
  listStatus: 'idle',
  loadMoreStatus: 'idle',
  isCreatingConversation: false,
  messagesStatus: 'idle',
  isSending: false,
  error: null,
  notice: null,
  activeStreamId: null
};

const conversationSlice = createSlice({
  name: 'conversation',
  initialState,
  reducers: {
    conversationListStarted(state) {
      state.listStatus = 'loading';
      state.error = null;
    },
    conversationListLoaded(state, action) {
      const conversationsById = new Map(
        action.payload.conversations.map((conversation) => [conversation.id, conversation])
      );

      for (const conversation of state.conversations) {
        if (!conversationsById.has(conversation.id)) {
          conversationsById.set(conversation.id, conversation);
        }
      }

      state.conversations = [...conversationsById.values()].sort(
        (left, right) => Date.parse(right.lastUpdate) - Date.parse(left.lastUpdate)
      );
      state.conversationTotal = Math.max(
        action.payload.pagination.total,
        state.conversations.length
      );
      state.listStatus = 'ready';
      state.error = null;
    },
    conversationListFailed(state, action) {
      state.listStatus = 'ready';
      state.error = action.payload;
    },
    conversationMoreStarted(state) {
      state.loadMoreStatus = 'loading';
      state.error = null;
    },
    conversationMoreLoaded(state, action) {
      const knownIds = new Set(state.conversations.map((item) => item.id));
      state.conversations.push(
        ...action.payload.conversations.filter((item) => !knownIds.has(item.id))
      );
      state.conversationTotal = action.payload.pagination.total;
      state.loadMoreStatus = 'ready';
      state.error = null;
    },
    conversationMoreFailed(state, action) {
      state.loadMoreStatus = 'ready';
      state.error = action.payload;
    },
    newConversationStarted(state) {
      state.currentConversationId = null;
      state.messages = [];
      state.messagesStatus = 'idle';
      state.isSending = false;
      state.isCreatingConversation = true;
      state.activeStreamId = null;
      state.error = null;
      state.notice = null;
    },
    newConversationFailed(state, action) {
      state.isCreatingConversation = false;
      state.error = action.payload;
    },
    conversationCreated(state, action) {
      state.conversations = [
        action.payload,
        ...state.conversations.filter((item) => item.id !== action.payload.id)
      ];
      state.conversationTotal += 1;
      state.currentConversationId = action.payload.id;
      state.messages = [];
      state.messagesStatus = 'ready';
      state.isCreatingConversation = false;
      state.error = null;
      state.notice = null;
    },
    conversationSelected(state, action) {
      state.currentConversationId = action.payload;
      state.messages = [];
      state.messagesStatus = action.payload ? 'loading' : 'idle';
      state.isSending = false;
      state.isCreatingConversation = false;
      state.activeStreamId = null;
      state.error = null;
      state.notice = null;
    },
    messagesLoaded(state, action) {
      if (state.currentConversationId !== action.payload.conversationId) {
        return;
      }

      state.messages = action.payload.messages;
      state.messagesStatus = 'ready';
    },
    messagesLoadFailed(state, action) {
      if (state.currentConversationId !== action.payload.conversationId) {
        return;
      }

      state.messagesStatus = 'ready';
      state.error = action.payload.message;
    },
    messageSendStarted(state, action) {
      state.isSending = true;
      state.activeStreamId = action.payload.streamId;
      state.error = null;
      state.notice = null;
    },
    optimisticMessagesAdded(state, action) {
      if (state.currentConversationId !== action.payload.conversationId) {
        return;
      }

      state.messages.push(action.payload.userMessage, action.payload.assistantMessage);
      state.isSending = true;
      state.activeStreamId = action.payload.streamId;
      state.error = null;
      state.notice = null;
    },
    serverUserMessageReceived(state, action) {
      if (
        state.currentConversationId !== action.payload.conversationId
        || state.activeStreamId !== action.payload.streamId
      ) {
        return;
      }

      const pendingMessage = [...state.messages].reverse().find(
        (message) => message.pending && message.role === 'user'
      );

      if (pendingMessage) {
        Object.assign(pendingMessage, action.payload.message);
        delete pendingMessage.pending;
      }
    },
    streamDeltaReceived(state, action) {
      if (
        state.currentConversationId !== action.payload.conversationId
        || state.activeStreamId !== action.payload.streamId
      ) {
        return;
      }

      const assistantMessage = [...state.messages].reverse().find(
        (message) => message.streaming && message.streamId === action.payload.streamId
      );

      if (assistantMessage) {
        assistantMessage.content += action.payload.delta;
      }
    },
    assistantMessageReceived(state, action) {
      if (
        state.currentConversationId !== action.payload.conversationId
        || state.activeStreamId !== action.payload.streamId
      ) {
        return;
      }

      const messageIndex = state.messages.findLastIndex(
        (message) => message.streaming && message.streamId === action.payload.streamId
      );

      if (messageIndex !== -1) {
        state.messages[messageIndex] = action.payload.message;
      }
    },
    conversationTitleReceived(state, action) {
      const conversation = state.conversations.find(
        (item) => item.id === action.payload.conversationId
      );

      if (conversation) {
        conversation.title = action.payload.title;
      }
    },
    conversationActivityUpdated(state, action) {
      const conversation = state.conversations.find(
        (item) => item.id === action.payload.conversationId
      );

      if (conversation) {
        conversation.lastMessage = action.payload.lastMessage;
        conversation.lastUpdate = new Date().toISOString();
      }
    },
    streamFailed(state, action) {
      if (state.activeStreamId !== action.payload.streamId) {
        return;
      }

      const messageIndex = state.messages.findLastIndex(
        (message) => message.streaming && message.streamId === action.payload.streamId
      );

      if (messageIndex !== -1) {
        if (state.messages[messageIndex].content) {
          state.messages[messageIndex].streaming = false;
          state.messages[messageIndex].partial = true;
        } else {
          state.messages.splice(messageIndex, 1);
        }
      }

      const pendingUserIndex = state.messages.findLastIndex(
        (message) => message.pending && message.streamId === action.payload.streamId
      );

      if (pendingUserIndex !== -1) {
        state.messages.splice(pendingUserIndex, 1);
      }

      state.isSending = false;
      state.error = action.payload.message;
    },
    streamCompleted(state, action) {
      if (state.activeStreamId !== action.payload.streamId) {
        return;
      }

      const assistantMessage = state.messages.find(
        (message) => message.streaming && message.streamId === action.payload.streamId
      );

      if (assistantMessage) {
        assistantMessage.streaming = false;
      }

      state.isSending = false;
      state.activeStreamId = null;
    },
    streamCancelled(state, action) {
      if (state.activeStreamId !== action.payload.streamId) {
        return;
      }

      const messageIndex = state.messages.findLastIndex(
        (message) => message.streaming && message.streamId === action.payload.streamId
      );

      if (messageIndex !== -1) {
        if (state.messages[messageIndex].content) {
          state.messages[messageIndex].streaming = false;
          state.messages[messageIndex].partial = true;
        } else {
          state.messages.splice(messageIndex, 1);
        }
      }

      state.isSending = false;
      state.activeStreamId = null;
      state.notice = 'Response stopped.';
    },
    titleGenerationFailed(state, action) {
      state.notice = action.payload?.message
        ?? 'Your reply was saved, but its conversation title could not be generated.';
    },
    clearConversationFeedback(state) {
      state.error = null;
      state.notice = null;
    },
    resetConversations() {
      return initialState;
    }
  }
});

export const {
  assistantMessageReceived,
  clearConversationFeedback,
  conversationActivityUpdated,
  conversationCreated,
  conversationListFailed,
  conversationListLoaded,
  conversationListStarted,
  conversationMoreFailed,
  conversationMoreLoaded,
  conversationMoreStarted,
  conversationSelected,
  conversationTitleReceived,
  messagesLoaded,
  messagesLoadFailed,
  messageSendStarted,
  newConversationFailed,
  newConversationStarted,
  optimisticMessagesAdded,
  resetConversations,
  serverUserMessageReceived,
  streamCancelled,
  streamCompleted,
  streamDeltaReceived,
  streamFailed,
  titleGenerationFailed
} = conversationSlice.actions;

export default conversationSlice.reducer;
