import { duration, gb, greeting, mb, rate, uptime } from "./format";
import type { Point, Snapshot } from "./types";
import { Chart } from "./components/Chart";
import { ThemeToggle } from "./components/ThemeToggle";
import { useClock } from "./hooks/useClock";

interface Props {
  snap: Snapshot;
  history: Point[];
  theme: "dark" | "light";
  onTheme: (t: "dark" | "light") => void;
}

/** Big numbers, one screen, no icons. The CPU column is the loud one. */
export function Bold({ snap, history, theme, onTheme }: Props) {
  const now = useClock();
  const cpu = Math.round(snap.cpu.usage);
  const ramPct = Math.round((snap.memory.used / snap.memory.total) * 100);
  const g = snap.gpu;
  const b = snap.battery;
  const recent = history.slice(-90);
  const hot = (snap.cpu.temp ?? 0) > 85 || (g?.temp ?? 0) > 85;
  const busy = snap.cpu.usage > 90;
  const status = hot ? "Running hot. Check airflow." : busy ? "Working hard right now." : "Everything is running smoothly.";

  return (
    <main className="bold">
      <header className="b-top">
        <div>
          <h1>{greeting(now)}.</h1>
          <p className={hot || busy ? "warn" : ""}>{status}</p>
        </div>
        <div className="b-right">
          <ThemeToggle theme={theme} onChange={onTheme} />
          <time dateTime={now.toISOString()}>
            <span>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
            <small>{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</small>
          </time>
        </div>
      </header>

      <section className="b-main">
        <article className="b-col b-loud">
          <h2>CPU</h2>
          <div className="b-trend"><Chart height={56} series={[{ data: recent.map((p) => p.cpu), color: "currentColor" }]} /></div>
          <strong className="b-num">{cpu}<i>%</i></strong>
          <div className="b-bar"><span style={{ width: `${cpu}%` }} /></div>
          <dl className="b-facts">
            <div><dt>Temperature</dt><dd>{snap.cpu.temp != null ? `${Math.round(snap.cpu.temp)}°C` : "n/a"}</dd></div>
            <div><dt>Threads</dt><dd>{snap.cpu.cores}</dd></div>
            <div><dt>Uptime</dt><dd>{uptime(snap.uptime)}</dd></div>
          </dl>
          <p className="b-name">{snap.cpu.name}</p>
        </article>

        <article className="b-col">
          <h2>RAM</h2>
          <div className="b-trend"><Chart height={56} series={[{ data: recent.map((p) => p.mem), color: "currentColor" }]} /></div>
          <strong className="b-num">{ramPct}<i>%</i></strong>
          <div className="b-bar"><span style={{ width: `${ramPct}%` }} /></div>
          <dl className="b-facts">
            <div><dt>In use</dt><dd>{gb(snap.memory.used)} GB</dd></div>
            <div><dt>Free</dt><dd>{gb(snap.memory.total - snap.memory.used)} GB</dd></div>
            <div><dt>Total</dt><dd>{gb(snap.memory.total)} GB</dd></div>
          </dl>
        </article>

        <article className="b-col">
          <h2>GPU</h2>
          <div className="b-trend">
            {g && <Chart height={56} series={[{ data: recent.map((p) => p.gpu), color: "currentColor" }]} />}
          </div>
          <strong className="b-num">{g ? Math.round(g.usage) : "—"}{g && <i>%</i>}</strong>
          <div className="b-bar"><span style={{ width: `${g ? g.usage : 0}%` }} /></div>
          {g ? (
            <>
              <dl className="b-facts">
                <div><dt>Temperature</dt><dd>{g.temp != null ? `${Math.round(g.temp)}°C` : "n/a"}</dd></div>
                <div><dt>VRAM used</dt><dd>{gb(g.vramUsed)} GB</dd></div>
                <div><dt>VRAM total</dt><dd>{gb(g.vramTotal)} GB</dd></div>
              </dl>
              <p className="b-name">{g.name}</p>
            </>
          ) : (
            <p className="b-name">No supported GPU found. NVIDIA cards work for now.</p>
          )}
        </article>
      </section>

      <footer className="b-foot">
        <dl>
          <div><dt>Upload</dt><dd>{rate(snap.network.upBps)} Mbps</dd></div>
          <div><dt>Download</dt><dd>{rate(snap.network.downBps)} Mbps</dd></div>
          {snap.disks[0] && (
            <div><dt>{snap.disks[0].name || "Drive"} {snap.disks[0].mount}</dt><dd>{Math.round((snap.disks[0].used / snap.disks[0].total) * 100)}% full</dd></div>
          )}
          {b && (
            <div>
              <dt>Battery{b.charging ? ", charging" : ""}</dt>
              <dd>{Math.round(b.percent)}%{b.minutesLeft != null ? ` · ${duration(b.minutesLeft)}` : ""}</dd>
            </div>
          )}
        </dl>
        <ul>
          {snap.processes.slice(0, 3).map((p) => (
            <li key={p.name}><span>{p.name}</span><span>{p.cpu.toFixed(1)}% · {mb(p.memory)}</span></li>
          ))}
        </ul>
      </footer>
    </main>
  );
}
