# Thrum
<img width="1919" height="908" alt="image" src="https://github.com/user-attachments/assets/f1c46191-2707-4c8a-9565-44ffa4c7bf7e" />
<img width="1917" height="907" alt="image" src="https://github.com/user-attachments/assets/de6b2ed0-37ff-43ce-a9f2-255492b0e0b7" />

A premium-looking system monitor for Windows, macOS and Linux. CPU, RAM, GPU, storage, network, top processes and battery (laptops only) in a dark, glassy dashboard.

Built with **Tauri 2** (Rust + `sysinfo` + `battery`) and **React + TypeScript**.

## Download

Get the latest installer for Windows, macOS or Linux from the [Releases page](../../releases/latest). Download it, open it, done. No coding tools needed.

> Windows may show "Windows protected your PC" on first launch because the app isn't code-signed yet. Click **More info**, then **Run anyway**.

## Build it yourself

Requirements: [Node 18+](https://nodejs.org), [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS.

```bash
npm install
npx tauri icon path/to/logo.png   # one-time: generates src-tauri/icons
npm run tauri dev                 # run the desktop app
npm run tauri build               # build an installer
```

Just want to tweak the design? `npm run dev` opens the UI in a browser with simulated data, no Rust needed.

## Notes

- The battery shows in the bottom strip only when a battery is detected, so desktops never see it.
- GPU stats work for NVIDIA graphics cards today (via NVML). On other GPUs the GPU column says none was found.
- CPU temperature depends on OS sensor access. On Windows, `sysinfo` often can't read it, so the UI shows "n/a". A LibreHardwareMonitor integration would fix that.
- Stats refresh every second from the `get_stats` command in `src-tauri/src/stats.rs`.

## Roadmap

- GPU support for AMD and Intel
- Compact always-on-top mini widget and tray icon
- Alerts (high temperature, low battery)
- Theme accents

## License

MIT
