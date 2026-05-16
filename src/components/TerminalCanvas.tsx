import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebglAddon } from "@xterm/addon-webgl";
import "@xterm/xterm/css/xterm.css";

interface TerminalInstance {
  term: Terminal;
  fitAddon: FitAddon;
}

const terminalStore = new Map<string, TerminalInstance>();
const writerRegistry = new Map<string, (data: string) => void>();

export function writeToTerminal(id: string, data: string) {
  const writer = writerRegistry.get(id);
  if (writer) writer(data);
}

export function disposeTerminal(id: string) {
  const instance = terminalStore.get(id);
  if (instance) {
    instance.term.dispose();
    terminalStore.delete(id);
  }
  writerRegistry.delete(id);
}

function tryLoadWebgl(term: Terminal) {
  try {
    const webglAddon = new WebglAddon();
    webglAddon.onContextLoss(() => {
      webglAddon.dispose();
    });
    term.loadAddon(webglAddon);
  } catch (e) {
    console.warn("WebGL renderer not available, falling back to canvas:", e);
  }
}

interface TerminalCanvasProps {
  id: string;
  onWrite: (data: string) => void;
  onResize: (cols: number, rows: number) => void;
  error: string | null;
}

export function TerminalCanvas({
  id,
  onWrite,
  onResize,
  error,
}: TerminalCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onWriteRef = useRef(onWrite);
  onWriteRef.current = onWrite;
  const onResizeRef = useRef(onResize);
  onResizeRef.current = onResize;
  const lastResizeRef = useRef({ cols: 0, rows: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const existing = terminalStore.get(id);

    if (existing) {
      container.appendChild(existing.term.element!);

      requestAnimationFrame(() => {
        existing.fitAddon.fit();
        const { cols, rows } = existing.term;
        if (
          lastResizeRef.current.cols !== cols ||
          lastResizeRef.current.rows !== rows
        ) {
          lastResizeRef.current = { cols, rows };
          onResizeRef.current(cols, rows);
        }
        existing.term.focus();
      });

      writerRegistry.set(id, (data: string) => {
        existing.term.write(data);
      });

      tryLoadWebgl(existing.term);

      return () => {
        const el = existing.term.element;
        if (el && el.parentNode) {
          el.parentNode.removeChild(el);
        }
        writerRegistry.delete(id);
      };
    }

    const term = new Terminal({
      fontSize: 14,
      fontFamily:
        "'Cascadia Code', 'JetBrains Mono', 'Fira Code', Consolas, monospace",
      theme: {
        background: "#0c0c0c",
        foreground: "#f0f0f0",
        cursor: "#f0f0f0",
        selectionBackground: "#264f78",
      },
      cursorBlink: true,
      convertEol: false,
      scrollback: 3000,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(container);

    tryLoadWebgl(term);

    terminalStore.set(id, { term, fitAddon });

    writerRegistry.set(id, (data: string) => {
      term.write(data);
    });

    term.onData((data: string) => {
      onWriteRef.current(data);
    });

    term.onResize(({ cols, rows }) => {
      if (
        lastResizeRef.current.cols !== cols ||
        lastResizeRef.current.rows !== rows
      ) {
        lastResizeRef.current = { cols, rows };
        onResizeRef.current(cols, rows);
      }
    });

    fitAddon.fit();
    const { cols, rows } = term;
    lastResizeRef.current = { cols, rows };
    onResizeRef.current(cols, rows);
    term.focus();

    return () => {
      const el = term.element;
      if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
      writerRegistry.delete(id);
    };
  }, [id]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      const instance = terminalStore.get(id);
      if (!instance) return;
      try {
        instance.term.options.scrollback = 0;
        instance.fitAddon.fit();
        instance.term.options.scrollback = 3000;
      } catch {}
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [id]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: "100%",
          padding: "4px",
          boxSizing: "border-box",
        }}
      />
      {error && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ff4444",
            fontSize: 14,
            background: "rgba(12,12,12,0.85)",
            fontFamily: "sans-serif",
            padding: 20,
            textAlign: "center",
            whiteSpace: "pre-wrap",
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
