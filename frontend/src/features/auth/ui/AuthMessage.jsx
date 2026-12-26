export function AuthMessage({ children }) {
  if (!children) {
    return null;
  }

  return (
    <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
      {children}
    </p>
  );
}
