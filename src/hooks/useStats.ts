import { useEffect, useState } from "react";
import type { Point, Snapshot } from "../types";

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
const MAX_POINTS = 900; // 15 minutes at 1 Hz

const toPoint = (s: Snapshot): Point => ({
  t: Date.now(),
  cpu: s.cpu.usage,
  mem: (s.memory.used / s.memory.total) * 100,
  up: s.network.upBps,
  down: s.network.downBps,
  gpu: s.gpu?.usage ?? 0,
});

/** Random-walk data so the UI can be designed and previewed in a plain browser. */
function createMock() {
  let cpu = 24, gpu = 38, mem = 37, up = 1.5e6, down = 6e6, t = 0;
  const walk = (v: number, step: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v + (Math.random() - 0.5) * step));
  return (): Snapshot => {
    t += 1;
    cpu = walk(cpu, 14, 6, 92);
    mem = walk(mem, 1.2, 30, 48);
    gpu = walk(gpu, 12, 4, 88);
    up = walk(up, 1.2e6, 2e5, 6e6);
    down = walk(down, 4e6, 5e5, 2.4e7);
    const total = 16 * 1024 ** 3;
    return {
      cpu: { name: "AMD Ryzen 7 7840U", usage: cpu, temp: 44 + cpu * 0.28, cores: 16 },
      memory: { used: (mem / 100) * total, total },
      gpu: { name: "GeForce RTX 4070", usage: gpu, temp: 38 + gpu * 0.35, vramUsed: (2.2 + gpu * 0.05) * 1024 ** 3, vramTotal: 12 * 1024 ** 3 },
      battery: { percent: 78, charging: false, minutesLeft: 312, health: 94 },
      disks: [
        { name: "Windows", mount: "C:", used: 212e9, total: 500e9 },
        { name: "Games", mount: "D:", used: 120e9, total: 931e9 },
      ],
      network: { upBps: up, downBps: down },
      processes: [
        { name: "Google Chrome", cpu: cpu * 0.2, memory: 712e6 },
        { name: "Discord", cpu: cpu * 0.12, memory: 418e6 },
        { name: "Spotify", cpu: cpu * 0.08, memory: 352e6 },
        { name: "Code", cpu: cpu * 0.06, memory: 296e6 },
        { name: "Windows Explorer", cpu: cpu * 0.03, memory: 224e6 },
      ].sort((a, b) => b.cpu - a.cpu),
      uptime: 8040 + t,
    };
  };
}

export function useStats() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [history, setHistory] = useState<Point[]>([]);

  useEffect(() => {
    let alive = true;
    let read: () => Promise<Snapshot>;

    if (isTauri) {
      read = async () => {
        const { invoke } = await import("@tauri-apps/api/core");
        return invoke<Snapshot>("get_stats");
      };
    } else {
      const mock = createMock();
      const seed: Point[] = [];
      for (let i = 0; i < 300; i++) seed.push({ ...toPoint(mock()), t: Date.now() - (300 - i) * 1000 });
      setHistory(seed);
      read = async () => mock();
    }

    const tick = async () => {
      try {
        const s = await read();
        if (!alive) return;
        setSnap(s);
        setHistory((h) => [...h, toPoint(s)].slice(-MAX_POINTS));
      } catch (err) {
        console.error("stats failed", err);
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return { snap, history };
}
