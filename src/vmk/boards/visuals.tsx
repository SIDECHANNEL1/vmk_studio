import type { ReactElement } from "react";
import {
  ToucanCaseBackdrop,
  ToucanHardwareModules,
  type ToucanHardwareOverlayProps,
} from "../components/ToucanHardwareModules";
import {
  CornixCaseBackdrop,
  CornixHardwareModules,
} from "../components/CornixHardwareModules";
import { CornixCase3D, type CornixCase3DProps } from "../components/CornixCase3D";
import type { BoardId } from "./types";

export interface BoardBackdropRenderProps {
  boardId: BoardId;
  oneU: number;
  canvasWidth: number;
  canvasHeight: number;
}

export interface BoardOverlayRenderProps {
  boardId: BoardId;
  oneU: number;
  canvasWidth: number;
  canvasHeight: number;
  toucanHardware?: ToucanHardwareOverlayProps;
}

export interface BoardCase3DRenderProps extends CornixCase3DProps {
  boardId: BoardId;
}

interface BoardVisualRenderer {
  renderBackdrop: (props: Omit<BoardBackdropRenderProps, "boardId">) => ReactElement | null;
  renderOverlay: (props: Omit<BoardOverlayRenderProps, "boardId">) => ReactElement | null;
  renderCase3D: (props: Omit<BoardCase3DRenderProps, "boardId">) => ReactElement | null;
}

const BOARD_VISUAL_RENDERERS: Readonly<Record<BoardId, BoardVisualRenderer>> = {
  toucan2: {
    renderBackdrop: ({ oneU }) => <ToucanCaseBackdrop oneU={oneU} />,
    renderOverlay: ({ oneU, toucanHardware }) =>
      toucanHardware ? (
        <ToucanHardwareModules oneU={oneU} {...toucanHardware} />
      ) : null,
    renderCase3D: () => null,
  },
  "cornix-lp": {
    renderBackdrop: ({ oneU, canvasWidth, canvasHeight }) => (
      <CornixCaseBackdrop
        oneU={oneU}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
      />
    ),
    renderOverlay: ({ oneU, canvasWidth, canvasHeight, toucanHardware }) => (
      <CornixHardwareModules
        oneU={oneU}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        activeLayerName={toucanHardware?.activeLayerName}
      />
    ),
    renderCase3D: (props) => <CornixCase3D {...props} />,
  },
};

export function BoardCaseBackdrop({
  boardId,
  ...rest
}: BoardBackdropRenderProps) {
  return BOARD_VISUAL_RENDERERS[boardId]?.renderBackdrop(rest) ?? null;
}

export function BoardHardwareOverlay({
  boardId,
  ...rest
}: BoardOverlayRenderProps) {
  return BOARD_VISUAL_RENDERERS[boardId]?.renderOverlay(rest) ?? null;
}

export function BoardCase3DPreview({
  boardId,
  ...rest
}: BoardCase3DRenderProps) {
  return BOARD_VISUAL_RENDERERS[boardId]?.renderCase3D(rest) ?? null;
}
