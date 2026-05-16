import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { TerminalOutput } from "../types";
import { writeToTerminal } from "../components/TerminalCanvas";

const spawnedTerminals = new Set<string>();
const readyTerminals = new Set<string>();
const pendingResizes = new Map<string, { cols: number; rows: number }>();
const resizeInFlight = new Set<string>();

export function killTerminal(id: string) {
  spawnedTerminals.delete(id);
  readyTerminals.delete(id);
  pendingResizes.delete(id);
  resizeInFlight.delete(id);
  invoke("kill_terminal", { id }).catch(() => {});
}

async function sendResize(id: string) {
  resizeInFlight.add(id);
  while (pendingResizes.has(id)) {
    const { cols, rows } = pendingResizes.get(id)!;
    pendingResizes.delete(id);
    try {
      await invoke("resize_terminal", { id, cols, rows });
    } catch (err) {
      console.error("resize failed:", err);
    }
  }
  resizeInFlight.delete(id);
}

interface UseTerminalOptions {
  id: string;
  initialCols: number;
  initialRows: number;
}

export function useTerminal({ id, initialCols, initialRows }: UseTerminalOptions) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!spawnedTerminals.has(id)) {
      spawnedTerminals.add(id);
      invoke("spawn_terminal", { id, cols: initialCols, rows: initialRows })
        .then(() => {
          readyTerminals.add(id);
          setError(null);
          if (pendingResizes.has(id) && !resizeInFlight.has(id)) {
            sendResize(id);
          }
        })
        .catch((err: string) => {
          setError(`无法启动终端: ${err}`);
        });
    }

    const unlistenPromise = listen<TerminalOutput>("terminal-output", (event) => {
      if (event.payload.id !== id) return;
      writeToTerminal(id, event.payload.data);
    });

    return () => {
      unlistenPromise.then((fn) => fn());
    };
  }, [id, initialCols, initialRows]);

  const write = useCallback(
    (data: string) => {
      invoke("write_terminal", { id, data }).catch(() => {});
    },
    [id],
  );

  const resize = useCallback(
    (newCols: number, newRows: number) => {
      pendingResizes.set(id, { cols: newCols, rows: newRows });

      if (readyTerminals.has(id) && !resizeInFlight.has(id)) {
        sendResize(id);
      }
    },
    [id],
  );

  return { write, resize, error };
}
