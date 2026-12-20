import { useState } from "react";

interface Props {
  theme: "dark" | "light";
  onChange: (t: "dark" | "light") => void;
}

/** Pill switch. The knob squashes and stretches as it slides; the page colors fade. */
export function ThemeToggle({ theme, onChange }: Props) {
  const [moving, setMoving] = useState(false);
  const day = theme === "light";

  const flip = () => {
    const root = document.documentElement;
    root.classList.add("theme-anim");
    setMoving(true);
    onChange(day ? "dark" : "light");
    window.setTimeout(() => {
      root.classList.remove("theme-anim");
      setMoving(false);
    }, 1000);
  };

  return (
    <button
      className={`mode ${moving ? "moving" : ""}`}
      role="switch"
      aria-checked={day}
      aria-label="Day mode"
      onClick={flip}
    >
      <span className="mode-knob" />
      <span className="mode-label night">Night</span>
      <span className="mode-label day">Day</span>
    </button>
  );
}
