mod cmd;

use cmd::{TerminalOutput, TerminalSize, TerminalState};
use tauri::{AppHandle, Emitter, State};
use tokio::sync::mpsc;

struct AppState {
    terminal: TerminalState,
}

#[tauri::command]
async fn spawn_terminal(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    let (tx, mut rx) = mpsc::unbounded_channel::<TerminalOutput>();

    let app_clone = app.clone();
    tokio::spawn(async move {
        while let Some(output) = rx.recv().await {
            let _ = app_clone.emit("terminal-output", &output);
        }
    });

    state
        .terminal
        .spawn(id, TerminalSize { cols, rows }, tx)
        .await
}

#[tauri::command]
async fn write_terminal(
    state: State<'_, AppState>,
    id: String,
    data: String,
) -> Result<(), String> {
    state.terminal.write(&id, &data).await
}

#[tauri::command]
async fn resize_terminal(
    state: State<'_, AppState>,
    id: String,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    state
        .terminal
        .resize(&id, TerminalSize { cols, rows })
        .await
}

#[tauri::command]
async fn kill_terminal(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    state.terminal.kill(&id).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(AppState {
            terminal: TerminalState::new(),
        })
        .invoke_handler(tauri::generate_handler![
            spawn_terminal,
            write_terminal,
            resize_terminal,
            kill_terminal,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
