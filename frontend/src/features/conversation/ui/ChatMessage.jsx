import { Bot, CircleStop } from 'lucide-react';

export function ChatMessage({ message }) {
  const isUser = message.role === 'user';

  return (
    <article className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#272b40] text-white dark:bg-indigo-300 dark:text-slate-950">
          <Bot size={17} />
        </span>
      )}
      <div
        className={`max-w-[min(86%,680px)] rounded-3xl px-4 py-3.5 text-[14px] leading-7 sm:px-5 ${
          isUser
            ? 'rounded-br-lg bg-[#eff1f7] text-slate-800 dark:bg-slate-800 dark:text-slate-100'
            : 'min-w-0 flex-1 text-slate-800 dark:text-slate-100'
        }`}
      >
        {message.content ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : message.streaming ? (
          <span className="inline-flex items-center gap-2 text-sm text-slate-400" role="status">
            <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
            Thinking
          </span>
        ) : null}
        {message.streaming && message.content && (
          <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded-full bg-indigo-500 align-middle" aria-label="Generating response" />
        )}
        {message.partial && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <CircleStop size={13} />
            Response stopped before completion
          </p>
        )}
      </div>
    </article>
  );
}
