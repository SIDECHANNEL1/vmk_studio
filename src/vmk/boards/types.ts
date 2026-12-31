import type { DeviceCapabilities, DeviceInfo, KeyAction } from "../rynk/loader";
import type { MinimalKeyRect } from "../toucanLayout";
import type { FirmwareProtocol } from "../backends/types";

export type BoardId = "toucan2" | "cornix-lp";

export type BoardHalf = "left" | "right";

export interface MatrixCoord {
  row: number;
  col: number;
}

export interface BoardKeyPosition {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  r?: number;
  rx?: number;
  ry?: number;
  half: BoardHalf;
  matrix: MatrixCoord;
  encoder?: BoardHalf;
}

export interface BoardEncoderSpec {
  id: string;
  /** Encoder index the firmware uses for Rynk encoder commands (0-based, keymap order). */
  rynkId?: number;
  side: BoardHalf;
  positionIndex: number;
  matrix: MatrixCoord;
  protocol: string;
  pins: string;
  triggersPerRotation: number;
  steps: number;
  defaultBindings: {
    cw: string;
    ccw: string;
    sensorBinding: string;
    cwLabel: string;
    ccwLabel: string;
  };
  pushDefaultBinding: string;
  pushDefaultLabel: string;
}

export interface BoardHalfRoleSpec {
  role: "central" | "peripheral";
  transports: ReadonlyArray<"usb" | "ble">;
  hasEncoder: boolean;
  batteryMah?: number;
  summary: string;
}

export interface BoardCaseMetadata {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  heightWithEncoderMm?: number;
  weightGramsPerHalf?: number;
  material: string;
  plateMaterial: string;
  switches: string;
  keycaps: string;
  tentingAnglesDeg: ReadonlyArray<number>;
}

export interface BoardSplitSpec {
  isSplit: boolean;
  centralSide: BoardHalf;
  left: BoardHalfRoleSpec;
  right: BoardHalfRoleSpec;
  battery: {
    count: number;
    capacityMahPerHalf: number;
    summary: string;
  };
  numBleProfiles: number;
  tentingAnglesDeg: ReadonlyArray<number>;
  case: BoardCaseMetadata;
}

export interface BoardFirmwareArtifactSpec {
  half: BoardHalf;
  role: "central" | "peripheral";
  name: string;
  path: string;
  checksumPath: string;
}

export interface BoardKeyboardTomlContract {
  rows: number;
  cols: number;
  positions: number;
  numBleProfiles: number;
}

export interface BoardFirmwareSpec {
  protocol: FirmwareProtocol;
  boardDir: string;
  keyboardToml?: BoardKeyboardTomlContract;
  build: {
    script: string;
    artifacts: ReadonlyArray<BoardFirmwareArtifactSpec>;
    checksumSuffix: string;
  };
  flash: {
    script: string;
  };
  contractPendingVerification?: boolean;
}

export interface BoardRepoProbeInput {
  toucanJson?: string;
  keyboardToml?: string;
  keymap?: string;
}

export interface BoardLayoutHooks {
  rynkFallbackName: string;
  matchesLayout(positions: ReadonlyArray<MinimalKeyRect>): boolean;
  transformKeyRect<T extends MinimalKeyRect>(rect: T, index?: number): T;
  getCanvasSize(renderedPositions: ReadonlyArray<MinimalKeyRect>): {
    width: number;
    height: number;
  };
  matchesRynkDevice(
    caps: DeviceCapabilities,
    deviceInfo?: DeviceInfo | null,
    flatActions?: ReadonlyArray<KeyAction>
  ): boolean;
  matchesRepo(bundle: BoardRepoProbeInput): boolean;
}

export interface BoardVisualMetadata {
  rendererId: BoardId;
  hasHardwareBackdrop: boolean;
  hasHardwareOverlay: boolean;
  has3dCasePreview: boolean;
}

export interface BoardDefinition {
  id: BoardId;
  name: string;
  shortName: string;
  matrix: {
    rows: number;
    cols: number;
    rightHalfColOffset: number;
  };
  matrixPositions: ReadonlyArray<MatrixCoord>;
  keys: ReadonlyArray<BoardKeyPosition>;
  encoders: ReadonlyArray<BoardEncoderSpec>;
  split: BoardSplitSpec;
  firmware: BoardFirmwareSpec;
  layout: BoardLayoutHooks;
  visual: BoardVisualMetadata;
}
