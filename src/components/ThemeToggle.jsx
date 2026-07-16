import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle theme"
      className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground hover:bg-accent"
    >
      <Sun className={"h-4 w-4 transition-all duration-300 " + (isDark ? "scale-0 -rotate-90 absolute" : "scale-100 rotate-0")} />
      <Moon className={"h-4 w-4 transition-all duration-300 " + (isDark ? "scale-100 rotate-0" : "scale-0 rotate-90 absolute")} />
    </button>
  );
}
