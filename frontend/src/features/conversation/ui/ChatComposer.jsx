import { ArrowUp, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function ChatComposer({ isSending, isDisabled = false, onSend, onStop }) {
  const [draft, setDraft] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = '0px';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
  }, [draft]);

  async function handleSubmit(event) {
    event.preventDefault();
    const content = draft.trim();

    if (!content || isSending || isDisabled) {
      return;
    }

    setDraft('');
    const sent = await onSend(content);

    if (!sent) {
      setDraft((currentDraft) => currentDraft || content);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="mx-auto w-full max-w-[800px] px-4 pb-3 sm:px-6 sm:pb-5">
      <form
        onSubmit={handleSubmit}
        className="rounded-[26px] border border-slate-200 bg-white p-2 shadow-[0_8px_30px_-18px_rgba(36,44,72,0.25)] transition focus-within:border-slate-300 dark:border-slate-700 dark:bg-[#1b1d25] dark:focus-within:border-slate-600"
      >
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={30000}
          disabled={isDisabled}
          placeholder="Message Downbot..."
          aria-label="Message Downbot"
          className="block max-h-[180px] min-h-[46px] w-full resize-none bg-transparent px-3 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <div className="flex items-center justify-between px-1 pb-0.5">
          <span className="pl-2 text-[11px] text-slate-400 dark:text-slate-500">
            {draft.length > 27000 ? `${draft.length}/30000` : 'Shift + Enter for a new line'}
          </span>
          {isSending ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              aria-label="Stop generating"
              title="Stop generating"
            >
              <Square size={14} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim() || isDisabled}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#272b40] text-white transition hover:bg-[#3b4261] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-indigo-300 dark:text-slate-950 dark:hover:bg-indigo-200 dark:disabled:bg-slate-700 dark:disabled:text-slate-500"
              aria-label="Send message"
              title="Send message"
            >
              <ArrowUp size={18} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </form>
      <p className="mt-2.5 text-center text-[10px] text-slate-400 dark:text-slate-500">
        Downbot can make mistakes. Check important information.
      </p>
    </div>
  );
}
