const GB = 1024 ** 3;
const MB = 1024 ** 2;

export const gb = (bytes: number) => (bytes / GB).toFixed(1);
export const mb = (bytes: number) => `${Math.round(bytes / MB).toLocaleString()} MB`;

export function rate(bytesPerSec: number) {
  const mbps = (bytesPerSec * 8) / 1e6;
  return mbps >= 100 ? `${Math.round(mbps)}` : mbps.toFixed(1);
}

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function uptime(seconds: number) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export function greeting(date: Date) {
  const h = date.getHours();
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
