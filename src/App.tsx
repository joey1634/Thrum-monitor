import { useEffect, useState } from "react";
import { Bold } from "./Bold";
import { useStats } from "./hooks/useStats";

type Theme = "dark" | "light";

export default function App() {
  const { snap, history } = useStats();
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem("thrum-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const change = (t: Theme) => {
    setTheme(t);
    try {
      localStorage.setItem("thrum-theme", t);
    } catch {
      /* storage unavailable */
    }
  };

  if (!snap) return <div className="boot">Reading your system…</div>;
  return <Bold snap={snap} history={history} theme={theme} onTheme={change} />;
}
