mod stats;

use std::sync::Mutex;
use stats::{Monitor, Snapshot};

#[tauri::command]
fn get_stats(state: tauri::State<'_, Mutex<Monitor>>) -> Snapshot {
    state.lock().unwrap().snapshot()
}

pub fn run() {
    tauri::Builder::default()
        .manage(Mutex::new(Monitor::new()))
        .invoke_handler(tauri::generate_handler![get_stats])
        .run(tauri::generate_context!())
        .expect("error while running Thrum");
}
