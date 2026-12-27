import { ChatGroq } from '@langchain/groq';
import { AIMessage, HumanMessage, SystemMessage } from '@langchain/core/messages';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function createModel(model, { temperature, maxTokens, maxRetries = 1 }) {
  if (!env.GROQ_API_KEY) {
    throw new AppError(503, 'Groq is not configured. Set GROQ_API_KEY on the server.');
  }

  return new ChatGroq({
    apiKey: env.GROQ_API_KEY,
    model,
    temperature,
    maxTokens,
    maxRetries,
    timeout: 120000
  });
}

function toLangChainMessages(messages) {
  return messages.map(({ role, content }) => {
    if (role === 'system') {
      return new SystemMessage(content);
    }

    if (role === 'user') {
      return new HumanMessage(content);
    }

    if (role === 'assistant') {
      return new AIMessage(content);
    }

    throw new AppError(500, 'Conversation history contains an unsupported message role.');
  });
}

function getText(content) {
  if (typeof content === 'string') {
    return content;
  }

  if (!Array.isArray(content)) {
    return '';
  }

  return content
    .map((block) => {
      if (typeof block === 'string') {
        return block;
      }

      return block?.type === 'text' && typeof block.text === 'string'
        ? block.text
        : '';
    })
    .join('');
}

function throwProviderError(error, signal, operation) {
  if (signal?.aborted) {
    throw error;
  }

  console.error(`LangChain Groq ${operation} failed.`, error);
  throw new AppError(502, 'The AI provider is unavailable.');
}

/**
 * Streams model output through an onDelta callback and returns the saved text.
 *
 * @param {{role: string, content: string}[]} messages
 * @param {AbortSignal} signal
 * @param {(delta: string) => Promise<unknown>} onDelta
 * @returns {Promise<string>}
 */
export async function streamGroqChat(messages, signal, onDelta) {
  const model = createModel(env.GROQ_MODEL, {
    temperature: 0.7,
    maxTokens: 4096,
    maxRetries: 0
  });
  let content = '';

  try {
    const stream = await model.stream(toLangChainMessages(messages), { signal });

    for await (const chunk of stream) {
      const delta = getText(chunk.content);

      if (delta) {
        content += delta;
        await onDelta(delta);
      }
    }
  } catch (error) {
    throwProviderError(error, signal, 'response stream');
  }

  return content;
}

/**
 * Generates a concise, prompt-specific conversation title.
 *
 * @param {string} prompt
 * @param {AbortSignal} signal
 * @returns {Promise<string>}
 * @throws {AppError} When Groq cannot return a usable title.
 */
export async function generateConversationTitle(prompt, signal) {
  const model = createModel(env.GROQ_TITLE_MODEL, { temperature: 0.2, maxTokens: 48 });
  let response;

  try {
    response = await model.invoke(
      [
        new SystemMessage(
          "Create a short title for this chat based on the user's first message. " +
          "Describe the user's intent in 3 to 8 words. Return only the title, without quotes or punctuation."
        ),
        new HumanMessage(prompt)
      ],
      { signal }
    );
  } catch (error) {
    throwProviderError(error, signal, 'title generation');
  }

  const title = getText(response.content)
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '')
    .slice(0, 120);

  if (!title) {
    throw new AppError(502, 'The AI provider could not generate a conversation title.');
  }

  return title;
}
