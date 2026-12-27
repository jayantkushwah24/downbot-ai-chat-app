import { Bot, LoaderCircle, Plus, X } from 'lucide-react';

export function ConversationSidebar({
  conversations,
  currentConversationId,
  listStatus,
  loadMoreStatus,
  isCreatingConversation,
  conversationTotal,
  user,
  mobileOpen,
  onClose,
  onNewChat,
  onSelectConversation,
  onLoadMore
}) {
  const visibleConversations = conversations.filter((conversation) => {
    const title = conversation.title?.trim();
    const hasGeneratedTitle = title && title.toLowerCase() !== 'new conversation';
    return hasGeneratedTitle || Boolean(conversation.lastMessage?.trim());
  });

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[288px] flex-col border-r border-slate-200 bg-white transition-transform dark:border-slate-800 dark:bg-[#11131a] lg:static lg:z-auto lg:w-[276px] lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        aria-label="Conversation sidebar"
      >
        <div className="flex h-[68px] items-center justify-between px-5">
          <a href="/" className="flex items-center gap-2.5" aria-label="Downbot home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#272b40] text-white dark:bg-indigo-300 dark:text-slate-950">
              <Bot size={19} strokeWidth={1.8} />
            </span>
            <span className="text-[17px] font-semibold tracking-[-0.04em] text-slate-900 dark:text-slate-100">downbot</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-3 pb-5">
          <button
            type="button"
            onClick={onNewChat}
            disabled={isCreatingConversation}
            className="flex h-11 w-full items-center gap-3 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isCreatingConversation
              ? <LoaderCircle size={17} className="animate-spin" />
              : <Plus size={17} />}
            {isCreatingConversation ? 'Creating chat...' : 'New chat'}
          </button>
        </div>

        <div className="mb-2 px-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
          Your conversations
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-4" aria-label="Your conversations">
          {visibleConversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelectConversation(conversation.id)}
              className={`group mb-1 flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                conversation.id === currentConversationId
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
              aria-current={conversation.id === currentConversationId ? 'page' : undefined}
            >
              <span className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500">
                <Bot size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">
                  {conversation.title?.trim()
                    && conversation.title.trim().toLowerCase() !== 'new conversation'
                    ? conversation.title
                    : 'Untitled chat'}
                </span>
              </span>
            </button>
          ))}

          {listStatus === 'loading' && visibleConversations.length === 0 && (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-slate-400" role="status">
              <LoaderCircle size={14} className="animate-spin" />
              Loading conversations
            </div>
          )}
          {listStatus !== 'loading' && visibleConversations.length === 0 && (
            <p className="px-3 py-3 text-xs leading-5 text-slate-400 dark:text-slate-500">
              Your conversations will appear here after you send a message.
            </p>
          )}
          {conversations.length < conversationTotal && (
            <button
              type="button"
              onClick={onLoadMore}
              disabled={loadMoreStatus === 'loading'}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              {loadMoreStatus === 'loading' && <LoaderCircle size={13} className="animate-spin" />}
              Load more
            </button>
          )}
        </nav>

        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                {user?.name || 'Your account'}
              </span>
              <span className="block truncate text-[11px] text-slate-400 dark:text-slate-500">
                {user?.email}
              </span>
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
