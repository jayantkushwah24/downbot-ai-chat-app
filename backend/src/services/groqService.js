import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const chatCompletionsUrl = 'https://api.groq.com/openai/v1/chat/completions';

async function requestCompletion(payload, signal) {
  if (!env.GROQ_API_KEY) {
    throw new AppError(503, 'Groq is not configured. Set GROQ_API_KEY on the server.');
  }

  let response;

  try {
    response = await fetch(chatCompletionsUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    console.error('Groq request could not be completed.', error);
    throw new AppError(502, 'The AI provider is unavailable.');
  }

  if (!response.ok) {
    console.error(`Groq returned HTTP ${response.status}.`);
    await response.body?.cancel();
    throw new AppError(502, 'The AI provider rejected the request.');
  }

  return response;
}

/**
 * Opens a Groq chat-completion stream.
 *
 * @param {{role: string, content: string}[]} messages
 * @param {AbortSignal} signal
 * @returns {Promise<Response>}
 * @throws {AppError} When Groq is unavailable or rejects the request.
 */
export async function createGroqChatStream(messages, signal) {
  const response = await requestCompletion(
    {
      model: env.GROQ_MODEL,
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 4096
    },
    signal
  );

  if (!response.body) {
    throw new AppError(502, 'The AI provider returned an empty stream.');
  }

  return response;
}

/**
 * Generates a short title from a conversation's first message.
 *
 * @param {string} prompt
 * @param {AbortSignal} signal
 * @returns {Promise<string>}
 * @throws {AppError} When Groq returns an unusable title.
 */
export async function generateConversationTitle(prompt, signal) {
  const response = await requestCompletion(
    {
      model: env.GROQ_TITLE_MODEL,
      messages: [
        {
          role: 'system',
          content: 'Create a concise conversation title of at most 8 words. Return only the title.'
        },
        { role: 'user', content: prompt }
      ],
      stream: false,
      temperature: 0.2,
      max_tokens: 32
    },
    signal
  );

  let result;

  try {
    result = await response.json();
  } catch (error) {
    console.error('Groq returned invalid title response JSON.', error);
    throw new AppError(502, 'The AI provider returned an invalid title response.');
  }

  const title = result.choices?.[0]?.message?.content
    ?.trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 120);

  if (!title) {
    throw new AppError(502, 'The AI provider could not generate a conversation title.');
  }

  return title;
}
