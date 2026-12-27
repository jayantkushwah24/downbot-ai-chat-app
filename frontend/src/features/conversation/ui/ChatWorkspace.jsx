import {
  Bot,
  Crown,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { ThemeToggle } from '../../auth/ui/ThemeToggle.jsx';
import { useConversation } from '../hooks/useConversation.js';
import { ChatComposer } from './ChatComposer.jsx';
import { ChatMessage } from './ChatMessage.jsx';
import { ConversationSidebar } from './ConversationSidebar.jsx';

const prompts = [
  'Help me brainstorm a project idea',
  'Explain a complex topic simply',
  'Draft a thoughtful email'
];

export function ChatWorkspace() {
  const {
    user,
    logout,
    status: authStatus,
    error: authError
  } = useAuth();
  const {
    conversations,
    conversationTotal,
    currentConversationId,
    messages,
    listStatus,
    messagesStatus,
    isSending,
    isCreatingConversation,
    loadMoreStatus,
    error,
    notice,
    cancelStreaming,
    createNewConversation,
    loadMoreConversations,
    refreshConversations,
    selectConversation,
    sendMessage
  } = useConversation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const bottomRef = useRef(null);
  const currentConversation = useMemo(
    () => conversations.find((item) => item.id === currentConversationId),
    [conversations, currentConversationId]
  );
  const currentTitle = currentConversation?.title?.trim();
  const hasGeneratedCurrentTitle = currentTitle
    && currentTitle.toLowerCase() !== 'new conversation';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, messagesStatus]);

  async function handleSend(content) {
    setMobileSidebarOpen(false);
    return sendMessage(content);
  }

  async function handleLogout() {
    await logout();
  }

  async function handleNewChat() {
    setMobileSidebarOpen(false);
    await createNewConversation();
  }

  async function handleSelectConversation(conversationId) {
    setMobileSidebarOpen(false);
    await selectConversation(conversationId);
  }

  return (
    <div className="flex h-dvh min-h-[520px] overflow-hidden bg-[#f8f9fc] text-slate-900 dark:bg-[#17181f] dark:text-slate-100">
      <ConversationSidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        listStatus={listStatus}
        loadMoreStatus={loadMoreStatus}
        isCreatingConversation={isCreatingConversation}
        conversationTotal={conversationTotal}
        user={user}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onLoadMore={loadMoreConversations}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="z-10 flex h-[68px] shrink-0 items-center justify-between border-b border-slate-200/80 bg-[#f8f9fc]/90 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-[#17181f]/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <h1 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {hasGeneratedCurrentTitle
                ? currentTitle
                : currentConversation?.lastMessage?.trim()
                  ? 'Untitled chat'
                  : 'New chat'}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 sm:px-3 dark:border-slate-700 dark:bg-[#20222b] dark:text-slate-300"
              aria-label="Current subscription plan: Free"
              title="Current subscription plan"
            >
              <Crown size={14} className="text-amber-500" />
              <span className="sm:hidden">Free</span>
              <span className="hidden sm:inline">Free plan</span>
            </div>
            <ThemeToggle />
            <span className="mx-0.5 hidden h-6 w-px bg-slate-200 sm:block dark:bg-slate-700" />
            <button
              type="button"
              onClick={handleLogout}
              disabled={authStatus === 'loading'}
              className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 disabled:opacity-60 sm:px-3 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Log out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">
                {authStatus === 'loading' ? 'Signing out' : 'Log out'}
              </span>
            </button>
          </div>
        </header>

        {authError && (
          <div role="alert" className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 sm:mx-6 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            {authError}
          </div>
        )}

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {(error || notice) && (
              <div className="mx-auto mt-4 flex w-full max-w-[800px] items-start justify-between gap-4 px-4 sm:px-6">
                <div
                  role={error ? 'alert' : 'status'}
                  className={`flex-1 rounded-xl border px-4 py-3 text-sm ${
                    error
                      ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
                  }`}
                >
                  {error || notice}
                </div>
                {error && (
                  <button
                    type="button"
                    onClick={() => {
                      void refreshConversations();
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Refresh
                  </button>
                )}
              </div>
            )}

            {messagesStatus === 'loading' ? (
              <div className="flex h-full items-center justify-center" role="status" aria-label="Loading messages">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600 dark:border-slate-700 dark:border-t-indigo-300" />
              </div>
            ) : messages.length > 0 ? (
              <div className="mx-auto flex w-full max-w-[800px] flex-col gap-7 px-4 py-8 sm:gap-9 sm:px-6 sm:py-10">
                {messages.map((message) => (
                  <ChatMessage key={message.id} message={message} />
                ))}
                <div ref={bottomRef} />
              </div>
            ) : (
              <div className="flex min-h-full flex-col items-center justify-center px-5 pb-10 pt-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#272b40] text-white shadow-sm dark:bg-indigo-300 dark:text-slate-950">
                  <Bot size={28} strokeWidth={1.7} />
                </div>
                <p className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-indigo-600 dark:text-indigo-300">
                  <Sparkles size={13} />
                  Your AI workspace
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-slate-800 sm:text-[28px] dark:text-slate-100">
                  What can I help with?
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Ask a question, explore an idea, or bring a task you want to make easier.
                </p>
                <div className="mt-8 flex max-w-2xl flex-wrap justify-center gap-2.5">
                  {prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      disabled={isCreatingConversation}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-[#20222b] dark:text-slate-300 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-200"
                    >
                      <MessageSquare size={14} />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <ChatComposer
            isSending={isSending}
            isDisabled={isCreatingConversation}
            onSend={handleSend}
            onStop={cancelStreaming}
          />
        </section>
      </main>
    </div>
  );
}
