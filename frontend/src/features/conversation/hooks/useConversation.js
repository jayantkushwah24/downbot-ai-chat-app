import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { conversationApi, getConversationErrorMessage } from '../api/conversationApi.js';
import {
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
} from '../state/conversationSlice.js';

function createLocalMessage(role, content, streamId, extras = {}) {
  return {
    id: `${role}-${streamId}`,
    role,
    content,
    createdAt: new Date().toISOString(),
    streamId,
    ...extras
  };
}

export function useConversation() {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.auth.accessToken);
  const conversationState = useSelector((state) => state.conversation);
  const streamController = useRef(null);
  const historyController = useRef(null);
  const createController = useRef(null);
  const sendInProgress = useRef(false);

  const refreshConversations = useCallback(async (signal) => {
    if (!accessToken) {
      return;
    }

    dispatch(conversationListStarted());

    try {
      const result = await conversationApi.list(accessToken, { signal });
      dispatch(conversationListLoaded(result));
    } catch (error) {
      if (!signal?.aborted) {
        dispatch(conversationListFailed(getConversationErrorMessage(error)));
      }
    }
  }, [accessToken, dispatch]);

  const selectConversation = useCallback(async (conversationId) => {
    if (!accessToken || conversationState.currentConversationId === conversationId) {
      return;
    }

    streamController.current?.abort();
    historyController.current?.abort();
    createController.current?.abort();
    createController.current = null;
    const controller = new AbortController();
    historyController.current = controller;
    dispatch(conversationSelected(conversationId));

    try {
      const result = await conversationApi.messages(accessToken, conversationId, {
        signal: controller.signal
      });
      dispatch(messagesLoaded({
        conversationId,
        messages: result.messages
      }));

      const conversation = conversationState.conversations.find(
        (item) => item.id === conversationId
      );
      const needsTitle = conversation?.title?.trim().toLowerCase() === 'new conversation';

      if (needsTitle && result.messages.some((message) => message.role === 'user')) {
        try {
          const title = await conversationApi.generateTitle(accessToken, conversationId, {
            signal: controller.signal
          });

          if (!controller.signal.aborted) {
            dispatch(conversationTitleReceived({ conversationId, title }));
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            dispatch(titleGenerationFailed({
              message: `The conversation loaded, but its AI title could not be generated: ${getConversationErrorMessage(error)}`
            }));
          }
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        dispatch(messagesLoadFailed({
          conversationId,
          message: getConversationErrorMessage(error)
        }));
      }
    } finally {
      if (historyController.current === controller) {
        historyController.current = null;
      }
    }
  }, [
    accessToken,
    conversationState.conversations,
    conversationState.currentConversationId,
    dispatch
  ]);

  const loadMoreConversations = useCallback(async () => {
    if (!accessToken || conversationState.loadMoreStatus === 'loading') {
      return;
    }

    dispatch(conversationMoreStarted());

    try {
      const result = await conversationApi.list(accessToken, {
        limit: 100,
        offset: conversationState.conversations.length
      });
      dispatch(conversationMoreLoaded(result));
    } catch (error) {
      dispatch(conversationMoreFailed(getConversationErrorMessage(error)));
    }
  }, [
    accessToken,
    conversationState.conversations.length,
    conversationState.loadMoreStatus,
    dispatch
  ]);

  const createNewConversation = useCallback(async () => {
    if (
      !accessToken
      || conversationState.isCreatingConversation
      || createController.current
    ) {
      return false;
    }

    streamController.current?.abort();
    historyController.current?.abort();
    streamController.current = null;
    historyController.current = null;
    createController.current?.abort();
    const controller = new AbortController();
    createController.current = controller;
    dispatch(newConversationStarted());

    try {
      const conversation = await conversationApi.create(accessToken, {
        signal: controller.signal
      });

      if (controller.signal.aborted) {
        return false;
      }

      dispatch(conversationCreated(conversation));
      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        dispatch(newConversationFailed(getConversationErrorMessage(error)));
      }
      return false;
    } finally {
      if (createController.current === controller) {
        createController.current = null;
      }
    }
  }, [accessToken, conversationState.isCreatingConversation, dispatch]);

  const cancelStreaming = useCallback(() => {
    const controller = streamController.current;

    if (controller) {
      const streamId = controller.streamId;
      controller.abort();
      dispatch(streamCancelled({ streamId }));
      streamController.current = null;
    }
  }, [dispatch]);

  const sendMessage = useCallback(async (rawContent) => {
    const content = rawContent.trim();

    if (
      !accessToken
      || !content
      || sendInProgress.current
      || conversationState.isCreatingConversation
    ) {
      return false;
    }

    sendInProgress.current = true;
    dispatch(clearConversationFeedback());
    const controller = new AbortController();
    const streamId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    controller.streamId = streamId;
    streamController.current = controller;
    historyController.current?.abort();
    dispatch(messageSendStarted({ streamId }));
    let messageWasAdded = false;

    try {
      let conversationId = conversationState.currentConversationId;

      if (!conversationId) {
        const conversation = await conversationApi.create(accessToken, {
          signal: controller.signal
        });

        if (controller.signal.aborted) {
          return true;
        }

        conversationId = conversation.id;
        dispatch(conversationCreated(conversation));
      }

      dispatch(optimisticMessagesAdded({
        conversationId,
        streamId,
        userMessage: createLocalMessage('user', content, streamId, { pending: true }),
        assistantMessage: createLocalMessage('assistant', '', streamId, { streaming: true })
      }));
      messageWasAdded = true;
      dispatch(conversationActivityUpdated({
        conversationId,
        lastMessage: content
      }));

      await conversationApi.streamMessage(accessToken, conversationId, content, {
        signal: controller.signal,
        onEvent(eventName, payload) {
          if (controller.signal.aborted) {
            return;
          }

          if (eventName === 'start') {
            dispatch(serverUserMessageReceived({
              conversationId,
              streamId,
              message: payload.message
            }));
          } else if (eventName === 'token') {
            dispatch(streamDeltaReceived({
              conversationId,
              streamId,
              delta: payload.delta
            }));
          } else if (eventName === 'message') {
            dispatch(assistantMessageReceived({
              conversationId,
              streamId,
              message: payload.message
            }));
            dispatch(conversationActivityUpdated({
              conversationId,
              lastMessage: payload.message.content
            }));
          } else if (eventName === 'conversation_title') {
            dispatch(conversationTitleReceived({
              conversationId,
              title: payload.title
            }));
          } else if (eventName === 'title_error') {
            dispatch(titleGenerationFailed());
          } else if (eventName === 'error') {
            dispatch(streamFailed({
              streamId,
              message: payload.message
            }));
          }
        }
      });

      if (!controller.signal.aborted) {
        dispatch(streamCompleted({ streamId }));
        await refreshConversations();
      }

      return true;
    } catch (error) {
      if (!controller.signal.aborted) {
        dispatch(streamFailed({
          streamId,
          message: getConversationErrorMessage(error)
        }));
      }
      return messageWasAdded || controller.signal.aborted;
    } finally {
      sendInProgress.current = false;

      if (streamController.current === controller) {
        streamController.current = null;
      }
    }
  }, [accessToken, conversationState.currentConversationId, dispatch, refreshConversations]);

  useEffect(() => {
    const controller = new AbortController();
    void refreshConversations(controller.signal);

    return () => {
      controller.abort();
      streamController.current?.abort();
      historyController.current?.abort();
      createController.current?.abort();
      dispatch(resetConversations());
    };
  }, [dispatch, refreshConversations]);

  return {
    ...conversationState,
    cancelStreaming,
    createNewConversation,
    loadMoreConversations,
    refreshConversations,
    selectConversation,
    sendMessage
  };
}
