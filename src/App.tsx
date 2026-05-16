import { PanelManager } from "./components/PanelManager";
import { usePanelLayout } from "./hooks/usePanelLayout";

export default function App() {
  const { root, splitPanel, closePanel } = usePanelLayout();

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#0c0c0c",
        overflow: "hidden",
      }}
    >
      <PanelManager
        node={root}
        onSplitPanel={splitPanel}
        onClosePanel={closePanel}
      />
    </div>
  );
}
