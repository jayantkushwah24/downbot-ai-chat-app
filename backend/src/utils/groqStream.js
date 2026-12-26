import { AppError } from './AppError.js';

/**
 * Parses Groq's OpenAI-compatible SSE stream and forwards each text delta.
 *
 * @param {ReadableStream<Uint8Array>} stream
 * @param {(delta: string) => Promise<void>} onDelta
 * @returns {Promise<string>}
 * @throws {AppError} When the provider emits malformed stream data.
 */
export async function consumeGroqStream(stream, onDelta) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let content = '';
  let complete = false;

  async function consumeLine(line) {
    const trimmedLine = line.replace(/\r$/, '');

    if (!trimmedLine.startsWith('data:')) {
      return false;
    }

    const payload = trimmedLine.slice(5).trim();

    if (!payload) {
      return false;
    }

    if (payload === '[DONE]') {
      return true;
    }

    let chunk;

    try {
      chunk = JSON.parse(payload);
    } catch (error) {
      throw new AppError(502, 'The AI provider returned malformed stream data.');
    }

    const delta = chunk.choices?.[0]?.delta?.content;

    if (typeof delta === 'string' && delta.length > 0) {
      content += delta;
      await onDelta(delta);
    }

    return false;
  }

  try {
    while (!complete) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode(value) : decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (await consumeLine(line)) {
          complete = true;
          break;
        }
      }

      if (done) {
        if (buffer && await consumeLine(buffer)) {
          complete = true;
        }
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }

  return content;
}
