use nvml_wrapper::{enum_wrappers::device::TemperatureSensor, Nvml};
use serde::Serialize;
use std::collections::HashMap;
use std::time::Instant;
use sysinfo::{Components, Disks, Networks, ProcessesToUpdate, System};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Cpu {
    name: String,
    usage: f32,
    temp: Option<f32>,
    cores: usize,
}

#[derive(Serialize)]
pub struct Memory {
    used: u64,
    total: u64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct BatteryInfo {
    percent: f32,
    charging: bool,
    minutes_left: Option<u32>,
    health: Option<f32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuInfo {
    name: String,
    usage: f32,
    temp: Option<f32>,
    vram_used: u64,
    vram_total: u64,
}

#[derive(Serialize)]
pub struct DiskInfo {
    name: String,
    mount: String,
    used: u64,
    total: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Network {
    up_bps: f64,
    down_bps: f64,
}

#[derive(Serialize)]
pub struct ProcInfo {
    name: String,
    cpu: f32,
    memory: u64,
}

#[derive(Serialize)]
pub struct Snapshot {
    cpu: Cpu,
    memory: Memory,
    battery: Option<BatteryInfo>,
    gpu: Option<GpuInfo>,
    disks: Vec<DiskInfo>,
    network: Network,
    processes: Vec<ProcInfo>,
    uptime: u64,
}

pub struct Monitor {
    sys: System,
    disks: Disks,
    nets: Networks,
    comps: Components,
    last: Instant,
    battery: Option<BatteryInfo>,
    nvml: Option<Nvml>,
    ticks: u32,
}

impl Monitor {
    pub fn new() -> Self {
        let mut sys = System::new_all();
        sys.refresh_all();
        Self {
            sys,
            disks: Disks::new_with_refreshed_list(),
            nets: Networks::new_with_refreshed_list(),
            comps: Components::new_with_refreshed_list(),
            last: Instant::now(),
            battery: read_battery(),
            // Fails quietly when there is no NVIDIA driver.
            nvml: Nvml::init().ok(),
            ticks: 0,
        }
    }

    pub fn snapshot(&mut self) -> Snapshot {
        let secs = self.last.elapsed().as_secs_f64().max(0.001);
        self.last = Instant::now();

        self.sys.refresh_cpu_usage();
        self.sys.refresh_memory();
        self.sys.refresh_processes(ProcessesToUpdate::All, true);
        self.disks.refresh();
        self.nets.refresh();
        self.comps.refresh();

        // Battery state changes slowly, so poll it every 5 seconds.
        self.ticks += 1;
        if self.ticks % 5 == 0 {
            self.battery = read_battery();
        }

        let cores = self.sys.cpus().len().max(1);
        let temp = self
            .comps
            .iter()
            .filter(|c| {
                let l = c.label().to_lowercase();
                l.contains("cpu") || l.contains("package") || l.contains("tctl") || l.contains("core")
            })
            .map(|c| c.temperature())
            .filter(|t| t.is_finite() && *t > 0.0)
            .fold(None, |max: Option<f32>, t| Some(max.map_or(t, |m| m.max(t))));

        let (rx, tx) = self
            .nets
            .iter()
            .fold((0u64, 0u64), |(r, t), (_, n)| (r + n.received(), t + n.transmitted()));

        // Merge helper processes (e.g. many Chrome workers) into one row per app.
        let mut by_name: HashMap<String, (f32, u64)> = HashMap::new();
        for p in self.sys.processes().values() {
            let name = p.name().to_string_lossy().into_owned();
            if name == "System Idle Process" {
                continue;
            }
            let e = by_name.entry(name).or_default();
            e.0 += p.cpu_usage() / cores as f32;
            e.1 += p.memory();
        }
        let mut processes: Vec<ProcInfo> = by_name
            .into_iter()
            .map(|(name, (cpu, memory))| ProcInfo { name, cpu, memory })
            .collect();
        processes.sort_by(|a, b| b.cpu.partial_cmp(&a.cpu).unwrap_or(std::cmp::Ordering::Equal));
        processes.truncate(6);

        Snapshot {
            cpu: Cpu {
                name: self.sys.cpus().first().map(|c| c.brand().trim().to_string()).unwrap_or_default(),
                usage: self.sys.global_cpu_usage(),
                temp,
                cores,
            },
            memory: Memory { used: self.sys.used_memory(), total: self.sys.total_memory() },
            battery: self.battery.clone(),
            gpu: self.nvml.as_ref().and_then(read_gpu),
            disks: self
                .disks
                .iter()
                .filter(|d| d.total_space() > 1_000_000_000)
                .take(4)
                .map(|d| DiskInfo {
                    name: d.name().to_string_lossy().into_owned(),
                    mount: d.mount_point().to_string_lossy().into_owned(),
                    used: d.total_space().saturating_sub(d.available_space()),
                    total: d.total_space(),
                })
                .collect(),
            network: Network { up_bps: tx as f64 / secs, down_bps: rx as f64 / secs },
            processes,
            uptime: System::uptime(),
        }
    }
}

/// Returns None on desktops, or when no battery is present.
fn read_battery() -> Option<BatteryInfo> {
    use battery::units::{ratio::percent, time::minute};
    use battery::State;

    let manager = battery::Manager::new().ok()?;
    let b = manager.batteries().ok()?.flatten().next()?;
    let charging = matches!(b.state(), State::Charging | State::Full);
    let time = if charging { b.time_to_full() } else { b.time_to_empty() };
    Some(BatteryInfo {
        percent: b.state_of_charge().get::<percent>(),
        charging,
        minutes_left: time.map(|t| t.get::<minute>().round() as u32),
        health: Some(b.state_of_health().get::<percent>()),
    })
}

/// NVIDIA GPUs only for now (AMD and Intel are on the roadmap).
fn read_gpu(nvml: &Nvml) -> Option<GpuInfo> {
    let d = nvml.device_by_index(0).ok()?;
    let mem = d.memory_info().ok()?;
    Some(GpuInfo {
        name: d.name().ok()?.replace("NVIDIA ", ""),
        usage: d.utilization_rates().ok()?.gpu as f32,
        temp: d.temperature(TemperatureSensor::Gpu).ok().map(|t| t as f32),
        vram_used: mem.used,
        vram_total: mem.total,
    })
}
