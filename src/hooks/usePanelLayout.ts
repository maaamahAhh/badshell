import { useCallback, useRef, useState } from "react";
import type { PanelNode } from "../types";
import { killTerminal } from "./useTerminal";

function generateId(counter: number): string {
  return `term-${counter}-${Date.now().toString(36)}`;
}

function findLeafIds(node: PanelNode): string[] {
  if (node.type === "leaf") return [node.id];
  return [...findLeafIds(node.children[0]), ...findLeafIds(node.children[1])];
}

export function usePanelLayout() {
  const [root, setRoot] = useState<PanelNode>(() => ({
    type: "leaf",
    id: generateId(0),
  }));
  const [leafCount, setLeafCount] = useState(1);
  const counterRef = useRef(1);

  const splitPanel = useCallback(
    (targetId: string, direction: "horizontal" | "vertical") => {
      const newId = generateId(counterRef.current);
      counterRef.current += 1;

      setRoot((prev) => {
        function replace(node: PanelNode): PanelNode {
          if (node.type === "leaf" && node.id === targetId) {
            return {
              type: "split",
              direction,
              children: [
                { type: "leaf", id: targetId },
                { type: "leaf", id: newId },
              ],
              sizes: [0.5, 0.5],
            };
          }
          if (node.type === "split") {
            return {
              ...node,
              children: [replace(node.children[0]), replace(node.children[1])],
            };
          }
          return node;
        }

        return replace(prev);
      });
      setLeafCount((n) => n + 1);
    },
    [],
  );

  const closePanel = useCallback((targetId: string) => {
    killTerminal(targetId);

    setRoot((prev) => {
      function remove(node: PanelNode): PanelNode | null {
        if (node.type === "leaf") {
          return node.id === targetId ? null : node;
        }
        const c0 = remove(node.children[0]);
        const c1 = remove(node.children[1]);
        if (c0 === null) return c1;
        if (c1 === null) return c0;
        return { ...node, children: [c0, c1] };
      }

      if (findLeafIds(prev).length <= 1) return prev;
      return remove(prev) ?? prev;
    });
    setLeafCount((n) => Math.max(1, n - 1));
  }, []);

  const leafIds = findLeafIds(root);

  return {
    root,
    leafIds,
    leafCount,
    splitPanel,
    closePanel,
  };
}
