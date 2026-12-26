import { Bot, Check, Sparkles } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle.jsx';

const highlights = [
  'One account, all your AI conversations',
  'A calmer space to think and create',
  'Your workspace, ready when you are'
];

export function AuthLayout({ children }) {
  return (
    <main className="min-h-screen bg-[#f6f7fb] transition-colors dark:bg-slate-950 lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#202747] px-12 py-11 text-white dark:bg-[#10182e] lg:flex lg:flex-col xl:px-20">
        <div className="absolute -left-44 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#4f5c9e]/20 blur-3xl" />
        <div className="absolute -bottom-44 -right-32 h-[32rem] w-[32rem] rounded-full bg-[#6979cb]/20 blur-3xl" />

        <a href="/" className="relative inline-flex w-fit items-center gap-3" aria-label="Downbot home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10">
            <Bot size={22} strokeWidth={1.8} />
          </span>
          <span className="text-xl font-semibold tracking-[-0.04em]">downbot</span>
        </a>

        <div className="relative my-auto max-w-lg py-20">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-indigo-100">
            <Sparkles size={14} />
            A little more room to think
          </div>
          <h1 className="max-w-md text-5xl font-semibold leading-[1.12] tracking-[-0.055em] xl:text-6xl">
            Your AI ideas, all in one place.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-indigo-100/70">
            A thoughtful home for the conversations and tools that move your work forward.
          </p>
          <ul className="mt-11 space-y-4">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-indigo-50/85">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-indigo-100">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <span className="relative text-xs text-indigo-100/55">A more thoughtful AI workspace</span>
      </aside>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-12 xl:px-20">
        <header className="mx-auto flex w-full max-w-[420px] items-center justify-between">
          <a href="/" className="inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#202747] text-white dark:bg-indigo-400 dark:text-slate-950">
              <Bot size={19} />
            </span>
            <span className="text-lg font-semibold tracking-[-0.04em] text-[#202747] dark:text-slate-100">downbot</span>
          </a>
          <span className="hidden lg:block" aria-hidden="true" />
          <ThemeToggle />
        </header>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">
          {children}
        </div>
        <footer className="mx-auto flex w-full max-w-[420px] items-center justify-between gap-4 text-xs text-slate-400 dark:text-slate-500">
          <span>© 2026 Downbot</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Private sessions
          </span>
        </footer>
      </section>
    </main>
  );
}
