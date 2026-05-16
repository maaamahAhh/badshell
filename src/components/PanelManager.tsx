import type { PanelNode } from "../types";
import { Panel } from "./Panel";

interface PanelManagerProps {
  node: PanelNode;
  onSplitPanel: (id: string, direction: "horizontal" | "vertical") => void;
  onClosePanel: (id: string) => void;
}

function getNodeKey(node: PanelNode): string {
  if (node.type === "leaf") return node.id;
  const c0 = getNodeKey(node.children[0]);
  const c1 = getNodeKey(node.children[1]);
  return `${c0}|${c1}`;
}

export function PanelManager({
  node,
  onSplitPanel,
  onClosePanel,
}: PanelManagerProps) {
  if (node.type === "leaf") {
    return (
      <Panel
        id={node.id}
        onSplitH={() => onSplitPanel(node.id, "horizontal")}
        onSplitV={() => onSplitPanel(node.id, "vertical")}
        onClose={() => onClosePanel(node.id)}
      />
    );
  }

  const isHorizontal = node.direction === "horizontal";
  const [s0, s1] = node.sizes;
  const total = s0 + s1 || 1;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: isHorizontal ? "column" : "row",
        width: "100%",
        height: "100%",
        background: "#0c0c0c",
      }}
    >
      <div
        style={{
          flex: s0 / total,
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <PanelManager
          key={getNodeKey(node.children[0])}
          node={node.children[0]}
          onSplitPanel={onSplitPanel}
          onClosePanel={onClosePanel}
        />
      </div>
      <div
        style={{
          width: isHorizontal ? "100%" : 2,
          height: isHorizontal ? 2 : "100%",
          background: "#2a2a3e",
          flexShrink: 0,
        }}
      />
      <div
        style={{
          flex: s1 / total,
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <PanelManager
          key={getNodeKey(node.children[1])}
          node={node.children[1]}
          onSplitPanel={onSplitPanel}
          onClosePanel={onClosePanel}
        />
      </div>
    </div>
  );
}
