import { useTerminal } from "../hooks/useTerminal";
import { TerminalCanvas } from "./TerminalCanvas";

interface PanelProps {
  id: string;
  onSplitH: () => void;
  onSplitV: () => void;
  onClose: () => void;
}

const INITIAL_COLS = 80;
const INITIAL_ROWS = 24;

const panelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  height: "100%",
  width: "100%",
  background: "#0c0c0c",
  overflow: "hidden",
  borderRadius: 4,
};

const headerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 4,
  padding: "2px 8px",
  background: "#1a1a2e",
  userSelect: "none",
  flexShrink: 0,
  height: 28,
};

const termWrapperStyle: React.CSSProperties = {
  flex: 1,
  minHeight: 0,
  position: "relative",
};

const btnStyle: React.CSSProperties = {
  background: "transparent",
  border: "none",
  color: "#666",
  cursor: "pointer",
  fontSize: 12,
  padding: "2px 4px",
  lineHeight: 1,
  borderRadius: 2,
};

export function Panel({ id, onSplitH, onSplitV, onClose }: PanelProps) {
  const { write, resize, error } = useTerminal({
    id,
    initialCols: INITIAL_COLS,
    initialRows: INITIAL_ROWS,
  });

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>
        <span style={{ color: "#888", fontSize: 12, flex: 1 }}>cmd {id}</span>
        <button onClick={onSplitH} style={btnStyle} title="Horizontal Split">
          ═
        </button>
        <button onClick={onSplitV} style={btnStyle} title="Vertical Split">
          ║
        </button>
        {onClose && (
          <button onClick={onClose} style={btnStyle} title="Close Panel">
            ✕
          </button>
        )}
      </div>
      <div style={termWrapperStyle}>
        <TerminalCanvas
          id={id}
          onWrite={write}
          onResize={resize}
          error={error}
        />
      </div>
    </div>
  );
}
