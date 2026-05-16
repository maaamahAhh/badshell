use conpty::Process;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use tokio::sync::{mpsc, RwLock};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct TerminalSize {
    pub cols: u16,
    pub rows: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalOutput {
    pub id: String,
    pub data: String,
}

struct SendProcess(Process);

unsafe impl Send for SendProcess {}
unsafe impl Sync for SendProcess {}

struct TerminalEntry {
    proc: Arc<Mutex<SendProcess>>,
    writer: Arc<Mutex<dyn Write + Send>>,
}

impl Clone for TerminalEntry {
    fn clone(&self) -> Self {
        TerminalEntry {
            proc: self.proc.clone(),
            writer: self.writer.clone(),
        }
    }
}

pub struct TerminalState {
    terminals: Arc<RwLock<HashMap<String, TerminalEntry>>>,
}

impl TerminalState {
    pub fn new() -> Self {
        TerminalState {
            terminals: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    async fn get_entry(&self, id: &str) -> Result<TerminalEntry, String> {
        self.terminals
            .read()
            .await
            .get(id)
            .cloned()
            .ok_or_else(|| format!("terminal {id} not found"))
    }

    pub async fn spawn(
        &self,
        id: String,
        size: TerminalSize,
        output_tx: mpsc::UnboundedSender<TerminalOutput>,
    ) -> Result<(), String> {
        let (entry, mut reader) = {
            let cmd = std::process::Command::new("cmd.exe");
            let mut proc = Process::spawn(cmd)
                .map_err(|e| format!("spawn failed: {e}"))?;

            proc.resize(size.cols as i16, size.rows as i16)
                .map_err(|e| format!("resize failed: {e}"))?;

            let writer = proc
                .input()
                .map_err(|e| format!("get input writer failed: {e}"))?;

            let reader = proc
                .output()
                .map_err(|e| format!("get output reader failed: {e}"))?;

            let entry = TerminalEntry {
                proc: Arc::new(Mutex::new(SendProcess(proc))),
                writer: Arc::new(Mutex::new(writer)),
            };
            (entry, reader)
        };

        let id_clone = id.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 65536];
            loop {
                match reader.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let data = String::from_utf8_lossy(&buf[..n]).to_string();
                        if output_tx
                            .send(TerminalOutput {
                                id: id_clone.clone(),
                                data,
                            })
                            .is_err()
                        {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
        });

        self.terminals.write().await.insert(id, entry);

        Ok(())
    }

    pub async fn write(&self, id: &str, data: &str) -> Result<(), String> {
        let entry = self.get_entry(id).await?;
        let mut writer = entry.writer.lock().map_err(|e| format!("lock failed: {e}"))?;
        writer
            .write_all(data.as_bytes())
            .map_err(|e| format!("write failed: {e}"))?;
        writer.flush().map_err(|e| format!("flush failed: {e}"))?;
        Ok(())
    }

    pub async fn resize(&self, id: &str, size: TerminalSize) -> Result<(), String> {
        let entry = self.get_entry(id).await?;
        let mut proc = entry.proc.lock().map_err(|e| format!("lock failed: {e}"))?;
        proc.0
            .resize(size.cols as i16, size.rows as i16)
            .map_err(|e| format!("resize failed: {e}"))?;
        Ok(())
    }

    pub async fn kill(&self, id: &str) -> Result<(), String> {
        let entry = self.terminals.write().await.remove(id);
        if let Some(entry) = entry {
            let mut proc = entry.proc.lock().map_err(|e| format!("lock failed: {e}"))?;
            proc.0.exit(1).map_err(|e| format!("kill failed: {e}"))?;
        }
        Ok(())
    }
}
