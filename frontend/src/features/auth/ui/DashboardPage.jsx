import { Bot, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { AuthLayout } from './AuthLayout.jsx';
import { AuthMessage } from './AuthMessage.jsx';

export function DashboardPage() {
  const { user, logout, status, error } = useAuth();

  return (
    <AuthLayout>
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_16px_60px_-36px_rgba(32,39,71,0.25)] dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
          <Bot size={24} />
        </div>
        <p className="mt-8 text-sm font-medium text-indigo-600 dark:text-indigo-300">You’re all set</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-[#202747] dark:text-slate-100">
          Welcome, {user?.name}.
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Your Downbot account is ready. More room for good questions starts here.
        </p>
        <div className="mt-7 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500">Signed in as</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{user?.email}</p>
        </div>
        <div className="mt-5">
          <AuthMessage>{error}</AuthMessage>
        </div>
        <button
          type="button"
          onClick={logout}
          disabled={status === 'loading'}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800"
        >
          <LogOut size={16} />
          {status === 'loading' ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    </AuthLayout>
  );
}
