import type { DeviceCapabilities, DeviceInfo, KeyAction } from "../rynk/loader";
import type { MinimalKeyRect } from "../toucanLayout";
import type { PhysicalKeyDef } from "../types";
import { cornixLpBoard } from "./cornix";
import { toucan2Board } from "./toucan2";
import type {
  BoardDefinition,
  BoardEncoderSpec,
  BoardId,
  BoardRepoProbeInput,
} from "./types";

export const BOARDS: Readonly<Record<BoardId, BoardDefinition>> = {
  toucan2: toucan2Board,
  "cornix-lp": cornixLpBoard,
};

const BOARD_LIST: ReadonlyArray<BoardDefinition> = [
  toucan2Board,
  cornixLpBoard,
];

export function listBoards(): ReadonlyArray<BoardDefinition> {
  return BOARD_LIST;
}

export function getBoard(id: BoardId | string | undefined | null): BoardDefinition | undefined {
  if (!id) return undefined;
  return (BOARDS as Record<string, BoardDefinition | undefined>)[id];
}

export function getBoardForLayout(
  positions: ReadonlyArray<MinimalKeyRect>
): BoardDefinition | undefined {
  for (const board of BOARD_LIST) {
    if (board.layout.matchesLayout(positions)) {
      return board;
    }
  }
  return undefined;
}

export function detectBoardFromRepo(
  bundle: BoardRepoProbeInput
): BoardDefinition | undefined {
  for (const board of BOARD_LIST) {
    if (board.layout.matchesRepo(bundle)) {
      return board;
    }
  }
  return undefined;
}

export function detectBoardFromDevice(
  caps: DeviceCapabilities,
  deviceInfo?: DeviceInfo | null,
  flatActions?: ReadonlyArray<KeyAction>
): BoardDefinition | undefined {
  for (const board of BOARD_LIST) {
    if (board.layout.matchesRynkDevice(caps, deviceInfo, flatActions)) {
      return board;
    }
  }
  return undefined;
}

export function detectBoardFromProductName(
  productName: string | undefined | null
): BoardDefinition | undefined {
  if (!productName) return undefined;
  if (/cornix/i.test(productName)) return cornixLpBoard;
  if (/toucan/i.test(productName)) return toucan2Board;
  return undefined;
}

export function getEncoderAtPosition(
  board: BoardDefinition | undefined | null,
  positionIndex: number | undefined
): BoardEncoderSpec | undefined {
  if (!board || positionIndex === undefined) return undefined;
  return board.encoders.find((enc) => enc.positionIndex === positionIndex);
}

export function boardKeysToPhysicalKeyDefs(
  board: BoardDefinition
): PhysicalKeyDef[] {
  return board.keys.map((k) => ({
    x: k.x,
    y: k.y,
    w: k.width,
    h: k.height,
    ...(k.r
      ? {
          r: k.r,
          rx: k.rx ?? 0,
          ry: k.ry ?? 0,
        }
      : {}),
  }));
}
