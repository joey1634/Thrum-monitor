export interface Snapshot {
  cpu: { name: string; usage: number; temp: number | null; cores: number };
  memory: { used: number; total: number };
  battery: {
    percent: number;
    charging: boolean;
    minutesLeft: number | null;
    health: number | null;
  } | null;
  gpu: { name: string; usage: number; temp: number | null; vramUsed: number; vramTotal: number } | null;
  disks: { name: string; mount: string; used: number; total: number }[];
  network: { upBps: number; downBps: number };
  processes: { name: string; cpu: number; memory: number }[];
  uptime: number;
}

export interface Point {
  t: number;
  cpu: number;
  mem: number;
  up: number;
  down: number;
  gpu: number;
}
