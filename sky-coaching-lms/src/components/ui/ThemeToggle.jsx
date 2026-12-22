import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/format';

/** Round button that switches between light and dark mode. */
export default function ThemeToggle({ className }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={cn('flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-brand-700 transition hover:bg-brand-100', className)}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
