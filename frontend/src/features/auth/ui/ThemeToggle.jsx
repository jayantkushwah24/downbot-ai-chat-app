import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../../app/ThemeProvider.jsx';

const themeOrder = ['system', 'light', 'dark'];
const themeLabels = {
  system: 'System',
  light: 'Light',
  dark: 'Dark'
};

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const currentIndex = themeOrder.indexOf(theme);
  const nextTheme = themeOrder[(currentIndex + 1) % themeOrder.length];
  const Icon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const label = theme === 'system' ? `System, currently ${resolvedTheme}` : themeLabels[theme];

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:focus:ring-indigo-950"
      aria-label={`Theme: ${label}. Switch to ${themeLabels[nextTheme]} theme.`}
      title={`Theme: ${label}`}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{themeLabels[theme]}</span>
    </button>
  );
}
