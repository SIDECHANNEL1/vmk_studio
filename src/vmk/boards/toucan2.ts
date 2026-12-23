import type { DeviceCapabilities, DeviceInfo, KeyAction } from "../rynk/loader";
import {
  isToucanSplitLayout,
  TOUCAN_CANVAS_HEIGHT,
  TOUCAN_CANVAS_WIDTH,
  transformToucanKeyRect,
  type MinimalKeyRect,
} from "../toucanLayout";
import type {
  BoardDefinition,
  BoardKeyPosition,
  BoardRepoProbeInput,
  MatrixCoord,
} from "./types";

/**
 * Standard beekeeb Toucan 2 42-key split coordinates (in 1u top-left units),
 * matching `config/toucan.json` and `isToucanSplitLayout` in `toucanLayout.ts`.
 */
const TOUCAN_42_RAW_KEYS: ReadonlyArray<{
  row: number;
  col: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
}> = [
  // Row 0
  { row: 0, col: 0, x: 0, y: 0.375 },
  { row: 0, col: 1, x: 1, y: 0.375 },
  { row: 0, col: 2, x: 2, y: 0.125 },
  { row: 0, col: 3, x: 3, y: 0 },
  { row: 0, col: 4, x: 4, y: 0.125 },
  { row: 0, col: 5, x: 5, y: 0.25 },
  { row: 0, col: 6, x: 8, y: 0.25 },
  { row: 0, col: 7, x: 9, y: 0.125 },
  { row: 0, col: 8, x: 10, y: 0 },
  { row: 0, col: 9, x: 11, y: 0.125 },
  { row: 0, col: 10, x: 12, y: 0.375 },
  { row: 0, col: 11, x: 13, y: 0.375 },
  // Row 1
  { row: 1, col: 0, x: 0, y: 1.375 },
  { row: 1, col: 1, x: 1, y: 1.375 },
  { row: 1, col: 2, x: 2, y: 1.125 },
  { row: 1, col: 3, x: 3, y: 1 },
  { row: 1, col: 4, x: 4, y: 1.125 },
  { row: 1, col: 5, x: 5, y: 1.25 },
  { row: 1, col: 6, x: 8, y: 1.25 },
  { row: 1, col: 7, x: 9, y: 1.125 },
  { row: 1, col: 8, x: 10, y: 1 },
  { row: 1, col: 9, x: 11, y: 1.125 },
  { row: 1, col: 10, x: 12, y: 1.375 },
  { row: 1, col: 11, x: 13, y: 1.375 },
  // Row 2
  { row: 2, col: 0, x: 0, y: 2.375 },
  { row: 2, col: 1, x: 1, y: 2.375 },
  { row: 2, col: 2, x: 2, y: 2.125 },
  { row: 2, col: 3, x: 3, y: 2 },
  { row: 2, col: 4, x: 4, y: 2.125 },
  { row: 2, col: 5, x: 5, y: 2.25 },
  { row: 2, col: 6, x: 8, y: 2.25 },
  { row: 2, col: 7, x: 9, y: 2.125 },
  { row: 2, col: 8, x: 10, y: 2 },
  { row: 2, col: 9, x: 11, y: 2.125 },
  { row: 2, col: 10, x: 12, y: 2.375 },
  { row: 2, col: 11, x: 13, y: 2.375 },
  // Row 3 (6 thumbs: cols 3..8)
  { row: 3, col: 3, x: 3.7, y: 3.3 },
  { row: 3, col: 4, x: 4.8, y: 3.45 },
  { row: 3, col: 5, x: 5.9, y: 3.75 },
  { row: 3, col: 6, x: 7.5, y: 3.75 },
  { row: 3, col: 7, x: 8.6, y: 3.45 },
  { row: 3, col: 8, x: 9.7, y: 3.3 },
];

const TOUCAN_KEYS: ReadonlyArray<BoardKeyPosition> = TOUCAN_42_RAW_KEYS.map(
  (k, index) => ({
    index,
    x: k.x,
    y: k.y,
    width: k.w ?? 1,
    height: k.h ?? 1,
    r: k.r ?? 0,
    rx: 0,
    ry: 0,
    half: k.col >= 6 ? "right" : "left",
    matrix: { row: k.row, col: k.col },
  })
);

const TOUCAN_MATRIX_POSITIONS: ReadonlyArray<MatrixCoord> = TOUCAN_KEYS.map(
  (k) => ({ row: k.matrix.row, col: k.matrix.col })
);

function matchesToucanRynkDevice(
  caps: DeviceCapabilities,
  deviceInfo?: DeviceInfo | null,
  flatActions?: ReadonlyArray<KeyAction>
): boolean {
  return (
    caps.num_rows === 4 &&
    caps.num_cols === 12 &&
    (Boolean(
      deviceInfo?.product_name && /toucan|vmk/i.test(deviceInfo.product_name)
    ) ||
      (flatActions !== undefined &&
        flatActions.length >= 48 &&
        [36, 37, 38, 45, 46, 47].every((idx) => flatActions[idx] === "No")))
  );
}

function matchesToucanRepo(bundle: BoardRepoProbeInput): boolean {
  if (bundle.toucanJson && bundle.toucanJson.trim().length > 0) {
    return true;
  }
  if (bundle.keyboardToml && bundle.keyboardToml.trim().length > 0) {
    return false;
  }
  return Boolean(bundle.keymap && bundle.keymap.trim().length > 0);
}

export const toucan2Board: BoardDefinition = {
  id: "toucan2",
  name: "Toucan 2",
  shortName: "Toucan 2",
  matrix: {
    rows: 4,
    cols: 12,
    rightHalfColOffset: 6,
  },
  matrixPositions: TOUCAN_MATRIX_POSITIONS,
  keys: TOUCAN_KEYS,
  encoders: [],
  split: {
    isSplit: true,
    centralSide: "left",
    left: {
      role: "central",
      transports: ["usb", "ble"],
      hasEncoder: false,
      summary: "Main keyboard · USB & Bluetooth · Sharp Memory LCD",
    },
    right: {
      role: "peripheral",
      transports: ["ble"],
      hasEncoder: false,
      summary: "Trackpad side · Wireless split · Azoteq TPS43",
    },
    battery: {
      count: 2,
      capacityMahPerHalf: 150,
      summary: "Dual split LiPo (one per half)",
    },
    numBleProfiles: 5,
    tentingAnglesDeg: [0],
    case: {
      widthMm: 136,
      depthMm: 96,
      heightMm: 14,
      material: "3D-printed shell + anodised aluminium plate",
      plateMaterial: "Anodised aluminium",
      switches: "Kailh Choc v1 low-profile (18 x 17 mm pitch)",
      keycaps: "Choc v1 low-profile",
      tentingAnglesDeg: [0],
    },
  },
  firmware: {
    protocol: "zmk",
    boardDir: ".",
    build: {
      script: "scripts/build.sh",
      artifacts: [
        {
          half: "left",
          role: "central",
          name: "toucan_left_zg_studio",
          path: "dist/toucan_left_zg_studio.uf2",
          checksumPath: "dist/toucan_left_zg_studio.uf2.sha256",
        },
        {
          half: "right",
          role: "peripheral",
          name: "toucan_right",
          path: "dist/toucan_right.uf2",
          checksumPath: "dist/toucan_right.uf2.sha256",
        },
      ],
      checksumSuffix: ".sha256",
    },
    flash: {
      script: "flash_left_once.py / flash_right_once.py",
    },
    contractPendingVerification: false,
  },
  layout: {
    rynkFallbackName: "Toucan 2 (42-key)",
    matchesLayout: (positions: ReadonlyArray<MinimalKeyRect>) =>
      isToucanSplitLayout([...positions]),
    transformKeyRect: transformToucanKeyRect,
    getCanvasSize: () => ({
      width: TOUCAN_CANVAS_WIDTH,
      height: TOUCAN_CANVAS_HEIGHT,
    }),
    matchesRynkDevice: matchesToucanRynkDevice,
    matchesRepo: matchesToucanRepo,
  },
  visual: {
    rendererId: "toucan2",
    hasHardwareBackdrop: true,
    hasHardwareOverlay: true,
    has3dCasePreview: false,
  },
};
