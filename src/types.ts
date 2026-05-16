export interface TerminalOutput {
  id: string;
  data: string;
}

export type SplitDirection = "horizontal" | "vertical";

export type PanelNode =
  | { type: "leaf"; id: string }
  | {
      type: "split";
      direction: SplitDirection;
      children: [PanelNode, PanelNode];
      sizes: [number, number];
    };
