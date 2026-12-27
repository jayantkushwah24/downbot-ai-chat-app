# Downbot

Downbot is an AI chat workspace starter with account registration, login, refresh-token rotation, logout, protected conversation and message history, and streamed Groq responses with automatic conversation titles. The backend is JavaScript with Express and MongoDB/Mongoose; the frontend is React, Vite, Tailwind CSS, and Redux Toolkit.

## Requirements

- Node.js 22.22 or newer
- npm
- A running MongoDB instance

## Run locally

1. Install dependencies:

   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. Configure the backend:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Set different, random values for `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` in `backend\.env`. The sample MongoDB URI uses a local database at `mongodb://127.0.0.1:27017/downbot`.
   Set `GROQ_API_KEY` in `backend\.env` to enable streamed AI replies and automatic titles. The API key remains on the backend.

3. Start the backend and frontend in separate terminals:

   ```powershell
   npm --prefix backend run dev
   npm --prefix frontend run dev
   ```

4. Open the Vite URL printed in the frontend terminal (usually `http://localhost:5173`).

The frontend uses Axios with the Vite `/api` proxy configured in `frontend\vite.config.js`. Requests are forwarded to `http://localhost:4000`; the backend does not enable CORS. Access tokens stay in Redux memory, and the rotating refresh token is stored in a seven-day HTTP-only cookie.

Login and registration are separate browser routes at `/login` and `/register`, handled by `react-router` (not `react-router-dom`).

The theme button cycles between System, Light, and Dark. System is the default and follows the operating system preference; explicit choices are saved in the browser.

After sign-in, the workspace shows the user's conversations in a sidebar and streams chat replies into the conversation view. The header includes the current Free plan label, theme control, and logout action. Subscription display is currently a UI label; billing and plan management are not connected to a backend.

Run `npm --prefix backend run build` to check backend entry-point syntax and `npm --prefix frontend run build` to create the production frontend bundle.

## Authentication API

All endpoints use the standard envelope. The refresh token is set as an HTTP-only cookie and is never included in JSON.

### `POST /api/v1/auth/register`

Request:

```json
{ "name": "Alex Doe", "email": "alex@example.com", "password": "downbot123" }
```

Success (`201`):

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "accessToken": "<access-token>",
    "user": { "id": "<user-id>", "name": "Alex Doe", "email": "alex@example.com" }
  }
}
```

### `POST /api/v1/auth/login`

Request:

```json
{ "email": "alex@example.com", "password": "downbot123" }
```

Success (`200`) returns the same `data` shape as registration. Invalid credentials return `401`:

```json
{
  "success": false,
  "message": "Invalid credentials",
  "errors": []
}
```

### `POST /api/v1/auth/refresh`

Request: send the HTTP-only refresh cookie; there is no JSON body. On success (`200`), the refresh token is rotated and a new access token and public user are returned:

```json
{
  "success": true,
  "message": "Session refreshed",
  "data": {
    "accessToken": "<new-access-token>",
    "user": { "id": "<user-id>", "name": "Alex Doe", "email": "alex@example.com" }
  }
}
```

### `POST /api/v1/auth/logout`

Request: send the HTTP-only refresh cookie; there is no JSON body. The stored refresh token and cookie are cleared. Success response (`200`):

```json
{ "success": true, "message": "Logout successful", "data": null }
```

### `GET /api/v1/auth/me`

Request: send `Authorization: Bearer <access-token>`. Success response (`200`):

```json
{
  "success": true,
  "message": "Profile retrieved",
  "data": { "id": "<user-id>", "name": "Alex Doe", "email": "alex@example.com" }
}
```

Validation and other failures use this envelope:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Enter a valid email address" }]
}
```

## Conversation models

- `ConversationModel` stores its owning `userId`, a title, the last-message preview, `createdAt`, and automatically maintained `lastUpdate`. Conversations are indexed by owner and most-recent update.
- `MessageModel` stores its `conversationId`, a `system`/`user`/`assistant` role, text content, optional response model, and timestamps. Messages are indexed chronologically by conversation.

## Conversation API

All routes require `Authorization: Bearer <access-token>`.

### `GET /api/v1/conversation`

Returns only conversations owned by the authenticated user, newest first. Ownership comes from the verified access token; a client-supplied user ID is ignored. Optional query parameters: `limit` (1-100, defaults to 50) and `offset` (defaults to 0).

### `POST /api/v1/conversation`

Creates a conversation. The title is optional; if omitted, it defaults to `"New conversation"`.

Request:

```json
{ "title": "A new idea" }
```

Success (`201`):

```json
{
  "success": true,
  "message": "Conversation created",
  "data": {
    "conversation": {
      "id": "<conversation-id>",
      "title": "A new idea",
      "lastMessage": "",
      "createdAt": "<timestamp>",
      "lastUpdate": "<timestamp>"
    }
  }
}
```

### `GET /api/v1/conversation/:conversationId/messages`

Returns that conversation's messages in chronological order within each page. Optional query parameters: `limit` (1-100) and `offset`; offset pages move from the newest messages toward older history.

### `POST /api/v1/conversation/:conversationId/messages/stream`

Stores the user's message and streams the Groq response as Server-Sent Events. Request:

```json
{ "content": "Explain how server-sent events work." }
```

The stream emits named events, each with a JSON `data:` payload: `start` (`{ conversationId, message }`), `token` (`{ delta }`), `message` (`{ message }`, including the stored assistant message and model), `conversation_title` (`{ title }`, on the first exchange), and `done` (`{ conversationId }`). Errors before streaming starts use the normal API error envelope; in-stream errors emit `error` (`{ message }`). Title-generation failures emit `title_error` without discarding the completed answer. Use `fetch` to make this POST request and read its response body as a stream.

