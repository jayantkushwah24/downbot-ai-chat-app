import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

function authConfig(accessToken, signal) {
  return {
    signal,
    headers: { Authorization: `Bearer ${accessToken}` }
  };
}

export const conversationApi = {
  async list(accessToken, { limit = 50, offset = 0, signal } = {}) {
    const { data } = await client.get('/v1/conversation', {
      ...authConfig(accessToken, signal),
      params: { limit, offset }
    });
    return data.data;
  },

  async create(accessToken, { signal } = {}) {
    const { data } = await client.post(
      '/v1/conversation',
      {},
      authConfig(accessToken, signal)
    );
    return data.data.conversation;
  },

  async generateTitle(accessToken, conversationId, { signal } = {}) {
    const { data } = await client.post(
      `/v1/conversation/${encodeURIComponent(conversationId)}/title`,
      {},
      authConfig(accessToken, signal)
    );
    return data.data.title;
  },

  async messages(accessToken, conversationId, { limit = 50, offset = 0, signal } = {}) {
    const { data } = await client.get(
      `/v1/conversation/${encodeURIComponent(conversationId)}/messages`,
      {
        ...authConfig(accessToken, signal),
        params: { limit, offset }
      }
    );
    return data.data;
  },

  async streamMessage(accessToken, conversationId, content, { signal, onEvent }) {
    const response = await fetch(
      `/api/v1/conversation/${encodeURIComponent(conversationId)}/messages/stream`,
      {
        method: 'POST',
        credentials: 'include',
        signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'text/event-stream'
        },
        body: JSON.stringify({ content })
      }
    );

    if (!response.ok) {
      const responseData = await response.json().catch(() => null);
      throw new Error(
        responseData?.message ?? `Unable to send message (HTTP ${response.status}).`
      );
    }

    if (!response.body) {
      throw new Error('The server did not return a message stream.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let eventName = 'message';
    let dataLines = [];

    function dispatchEvent() {
      if (dataLines.length > 0) {
        let payload;

        try {
          payload = JSON.parse(dataLines.join('\n'));
        } catch {
          throw new Error('The server returned an invalid streaming event.');
        }

        onEvent(eventName, payload);
      }

      eventName = 'message';
      dataLines = [];
    }

    function processLine(line) {
      if (line === '') {
        dispatchEvent();
        return;
      }

      if (line.startsWith(':')) {
        return;
      }

      const separator = line.indexOf(':');
      const field = separator === -1 ? line : line.slice(0, separator);
      let value = separator === -1 ? '' : line.slice(separator + 1);

      if (value.startsWith(' ')) {
        value = value.slice(1);
      }

      if (field === 'event') {
        eventName = value;
      } else if (field === 'data') {
        dataLines.push(value);
      }
    }

    try {
      let done = false;

      while (!done) {
        const result = await reader.read();
        done = result.done;
        buffer += done ? decoder.decode() : decoder.decode(result.value, { stream: true });

        let newlineIndex = buffer.indexOf('\n');
        while (newlineIndex !== -1) {
          processLine(buffer.slice(0, newlineIndex).replace(/\r$/, ''));
          buffer = buffer.slice(newlineIndex + 1);
          newlineIndex = buffer.indexOf('\n');
        }
      }

      if (buffer) {
        processLine(buffer.replace(/\r$/, ''));
      }
      dispatchEvent();
    } finally {
      reader.releaseLock();
    }
  }
};

export function getConversationErrorMessage(error) {
  return error.response?.data?.message
    ?? error.message
    ?? 'Unable to load your conversations. Please try again.';
}
