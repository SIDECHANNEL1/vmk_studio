import type { DeviceCapabilities, DeviceInfo } from "../rynk/loader";
import type { MinimalKeyRect } from "../toucanLayout";
import type {
  BoardDefinition,
  BoardEncoderSpec,
  BoardKeyPosition,
  BoardRepoProbeInput,
  MatrixCoord,
} from "./types";

/**
 * Raw ZMK centi-unit tuples transcribed directly from `hitsmaxft/zmk-keyboard-cornix`
 * (`cornix-layouts.dtsi`, `default_transform: keymap_transform_50` and `layout_50`, Apache-2.0).
 *
 * Tuple format: `[w, h, x, y, rot, rx, ry, row, col]`
 * Conversion: `w`, `h`, `x`, `y`, `rx`, `ry` are divided by 100 to obtain 1u top-left units;
 * `rot` is divided by 100 to obtain degrees. Right-half columns use `col >= 7` (`col-offset = <7>`).
 */
const CORNIX_LAYOUT_50_CENTI: ReadonlyArray<
  readonly [
    w: number,
    h: number,
    x: number,
    y: number,
    rot: number,
    rx: number,
    ry: number,
    row: number,
    col: number,
  ]
> = [
  // Row 0: left RC(0,0..5), right RC(0,12..7)
  [100, 100, 0, 50, 0, 0, 0, 0, 0],
  [100, 100, 100, 50, 0, 0, 0, 0, 1],
  [100, 100, 200, 25, 0, 0, 0, 0, 2],
  [100, 100, 300, 0, 0, 0, 0, 0, 3],
  [100, 100, 400, 25, 0, 0, 0, 0, 4],
  [100, 100, 500, 50, 0, 0, 0, 0, 5],
  [100, 100, 850, 50, 0, 0, 0, 0, 12],
  [100, 100, 950, 30, 0, 0, 0, 0, 11],
  [100, 100, 1050, 0, 0, 0, 0, 0, 10],
  [100, 100, 1150, 33, 0, 0, 0, 0, 9],
  [100, 100, 1250, 50, 0, 0, 0, 0, 8],
  [100, 100, 1350, 50, 0, 0, 0, 0, 7],
  // Row 1: left RC(1,0..5), right RC(1,12..7)
  [100, 100, 0, 150, 0, 0, 0, 1, 0],
  [100, 100, 100, 150, 0, 0, 0, 1, 1],
  [100, 100, 200, 125, 0, 0, 0, 1, 2],
  [100, 100, 300, 100, 0, 0, 0, 1, 3],
  [100, 100, 400, 125, 0, 0, 0, 1, 4],
  [100, 100, 500, 150, 0, 0, 0, 1, 5],
  [100, 100, 850, 150, 0, 0, 0, 1, 12],
  [100, 100, 950, 130, 0, 0, 0, 1, 11],
  [100, 100, 1050, 100, 0, 0, 0, 1, 10],
  [100, 100, 1150, 133, 0, 0, 0, 1, 9],
  [100, 100, 1250, 150, 0, 0, 0, 1, 8],
  [100, 100, 1350, 150, 0, 0, 0, 1, 7],
  // Row 2: left RC(2,0..5), encoder pushes RC(2,6) & RC(1,13), right RC(2,12..7)
  [100, 100, 0, 255, 0, 0, 0, 2, 0],
  [100, 100, 100, 255, 0, 0, 0, 2, 1],
  [100, 100, 200, 225, 0, 0, 0, 2, 2],
  [100, 100, 300, 200, 0, 0, 0, 2, 3],
  [100, 100, 400, 225, 0, 0, 0, 2, 4],
  [100, 100, 500, 255, 0, 0, 0, 2, 5],
  [100, 100, 600, 200, 0, 0, 0, 2, 6],
  [100, 100, 750, 200, 0, 0, 0, 1, 13],
  [100, 100, 850, 255, 0, 0, 0, 2, 12],
  [100, 100, 950, 230, 0, 0, 0, 2, 11],
  [100, 100, 1050, 200, 0, 0, 0, 2, 10],
  [100, 100, 1150, 233, 0, 0, 0, 2, 9],
  [100, 100, 1250, 255, 0, 0, 0, 2, 8],
  [100, 100, 1350, 255, 0, 0, 0, 2, 7],
  // Row 3: left RC(3,0..5) with rotated thumbs 42..43, right RC(3,12..7) with rotated thumbs 44..45
  [100, 100, 0, 355, 0, 0, 0, 3, 0],
  [100, 100, 100, 355, 0, 0, 0, 3, 1],
  [100, 100, 200, 330, 0, 0, 0, 3, 2],
  [100, 100, 350, 363, 0, 0, 0, 3, 3],
  [100, 100, 450, 370, 1193, 500, 475, 3, 4],
  [100, 100, 550, 365, 2300, 500, 475, 3, 5],
  [100, 100, 764, 538, -2300, 500, 475, 3, 12],
  [100, 100, 900, 375, -1193, 925, 475, 3, 11],
  [100, 100, 1000, 363, 0, 0, 0, 3, 10],
  [100, 100, 1150, 338, 0, 0, 0, 3, 9],
  [100, 100, 1250, 355, 0, 0, 0, 3, 8],
  [100, 100, 1350, 355, 0, 0, 0, 3, 7],
];

export const CORNIX_LEFT_ENCODER_INDEX = 30;
export const CORNIX_RIGHT_ENCODER_INDEX = 31;
export const CORNIX_CANVAS_PAD_X = 0.3;
export const CORNIX_CANVAS_PAD_Y = 0.25;
export const CORNIX_TENTING_ANGLES = [0, 6, 12, 18, 24] as const;

const CORNIX_KEYS: ReadonlyArray<BoardKeyPosition> = CORNIX_LAYOUT_50_CENTI.map(
  ([w, h, x, y, rot, rx, ry, row, col], index) => ({
    index,
    x: x / 100,
    y: y / 100,
    width: w / 100,
    height: h / 100,
    r: rot / 100,
    rx: rx / 100,
    ry: ry / 100,
    half: col >= 7 ? "right" : "left",
    matrix: { row, col },
    ...(index === CORNIX_LEFT_ENCODER_INDEX
      ? { encoder: "left" as const }
      : index === CORNIX_RIGHT_ENCODER_INDEX
        ? { encoder: "right" as const }
        : {}),
  })
);

const CORNIX_MATRIX_POSITIONS: ReadonlyArray<MatrixCoord> = CORNIX_KEYS.map(
  (k) => ({ row: k.matrix.row, col: k.matrix.col })
);

/**
 * EC11 encoder specifications extracted from `cornix_sensors.dtsi` and `cornix.keymap`.
 */
export const CORNIX_ENCODERS: ReadonlyArray<BoardEncoderSpec> = [
  {
    id: "left_encoder",
    rynkId: 0,
    side: "left",
    positionIndex: CORNIX_LEFT_ENCODER_INDEX,
    matrix: { row: 2, col: 6 },
    protocol: "alps,ec11",
    pins: "P1.04/P1.06",
    triggersPerRotation: 20,
    steps: 80,
    defaultBindings: {
      cw: "C_VOLUME_UP",
      ccw: "C_VOLUME_DOWN",
      sensorBinding: "&inc_dec_kp C_VOLUME_UP C_VOLUME_DOWN",
      cwLabel: "Volume Up",
      ccwLabel: "Volume Down",
    },
    pushDefaultBinding: "&kp CAPSLOCK",
    pushDefaultLabel: "Caps Lock",
  },
  {
    id: "right_encoder",
    rynkId: 1,
    side: "right",
    positionIndex: CORNIX_RIGHT_ENCODER_INDEX,
    matrix: { row: 1, col: 13 },
    protocol: "alps,ec11",
    pins: "P1.04/P1.06",
    triggersPerRotation: 20,
    steps: 80,
    defaultBindings: {
      cw: "PAGE_UP",
      ccw: "PAGE_DOWN",
      sensorBinding: "&inc_dec_kp PAGE_UP PAGE_DOWN",
      cwLabel: "Page Up",
      ccwLabel: "Page Down",
    },
    pushDefaultBinding: "&kp K_MUTE",
    pushDefaultLabel: "Mute",
  },
];

/**
 * Detects whether a physical layout matches the Cornix LP 50-position split footprint
 * (24 keys + 1 inner encoder push on each half, 14.5u horizontal span, no extra shift).
 */
export function isCornixSplitLayout(
  positions: ReadonlyArray<MinimalKeyRect>
): boolean {
  if (positions.length !== 50) return false;
  let leftCount = 0;
  let rightCount = 0;
  let minX = Infinity;
  let maxX = 0;
  let maxY = 0;
  for (const p of positions) {
    if (p.x < 7.0) leftCount += 1;
    if (p.x >= 7.0) rightCount += 1;
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x + p.width);
    maxY = Math.max(maxY, p.y + p.height);
  }
  if (leftCount !== 25 || rightCount !== 25) return false;
  if (minX < -0.1 || minX > 0.5) return false;
  if (maxX < 14.0 || maxX > 15.0) return false;
  if (maxY < 4.5 || maxY > 7.0) return false;

  const leftEnc = positions[CORNIX_LEFT_ENCODER_INDEX];
  const rightEnc = positions[CORNIX_RIGHT_ENCODER_INDEX];
  return (
    Math.abs(leftEnc.x - 6.0) < 0.25 &&
    Math.abs(leftEnc.y - 2.0) < 0.25 &&
    Math.abs(rightEnc.x - 7.5) < 0.25 &&
    Math.abs(rightEnc.y - 2.0) < 0.25
  );
}

export interface ParsedKeyboardTomlSummary {
  rows?: number;
  cols?: number;
  positions?: number;
  numBleProfiles?: number;
  keyboardName?: string;
}

function stripTomlInlineComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && line[i - 1] !== "\\") {
      inDouble = !inDouble;
    } else if (ch === "#" && !inSingle && !inDouble) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseTomlInt(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/_/g, "");
  if (!/^\d+$/.test(cleaned)) return undefined;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function countTopLevelArrayItems(arrayBody: string): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;
  let count = 0;

  for (let i = 0; i < arrayBody.length; i += 1) {
    const ch = arrayBody[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      hasToken = true;
      continue;
    }
    if (ch === '"' && !inSingle && arrayBody[i - 1] !== "\\") {
      inDouble = !inDouble;
      hasToken = true;
      continue;
    }
    if (inSingle || inDouble) continue;

    if (ch === "[" || ch === "{" || ch === "(") {
      depth += 1;
      hasToken = true;
    } else if (ch === "]" || ch === "}" || ch === ")") {
      depth = Math.max(0, depth - 1);
    } else if (ch === "," && depth === 0) {
      if (hasToken) {
        count += 1;
        hasToken = false;
      }
    } else if (!/\s/.test(ch)) {
      hasToken = true;
    }
  }

  if (hasToken) count += 1;
  return count;
}

/**
 * Minimal, dependency-free TOML reader extracting `[layout]` (`rows`, `cols`, `positions`
 * or `matrix_map`/`map`/`keys` entry count) and `[rmk]` (`num_ble_profiles`).
 */
export function parseKeyboardTomlSummary(
  tomlText: string
): ParsedKeyboardTomlSummary {
  if (!tomlText || !tomlText.trim()) return {};

  const cleanedLines = tomlText
    .split(/\r?\n/)
    .map((line) => stripTomlInlineComment(line));
  const summary: ParsedKeyboardTomlSummary = {};

  let section = "";
  let layoutKeyTableCount = 0;
  let i = 0;

  while (i < cleanedLines.length) {
    const trimmed = cleanedLines[i].trim();
    i += 1;
    if (!trimmed) continue;

    if (trimmed.startsWith("[[") && trimmed.endsWith("]]")) {
      section = trimmed.slice(2, -2).trim().toLowerCase();
      if (section === "layout.keys") {
        layoutKeyTableCount += 1;
      }
      continue;
    }
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      section = trimmed.slice(1, -1).trim().toLowerCase();
      continue;
    }

    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;

    const key = trimmed.slice(0, eqIdx).trim().toLowerCase();
    let val = trimmed.slice(eqIdx + 1).trim();

    // Assemble multiline triple-quoted strings or multiline bracketed arrays.
    if (val.startsWith('"""') || val.startsWith("'''")) {
      const delim = val.slice(0, 3);
      let body = val.slice(3);
      while (!body.includes(delim) && i < cleanedLines.length) {
        body += "\n" + cleanedLines[i];
        i += 1;
      }
      const endIdx = body.indexOf(delim);
      val = endIdx >= 0 ? body.slice(0, endIdx) : body;
      if (
        section === "layout" &&
        (key === "matrix_map" || key === "keymap" || key === "positions_map")
      ) {
        const tupleMatches = val.match(/\(\s*\d+\s*,\s*\d+[^)]*\)/g);
        if (tupleMatches && summary.positions === undefined) {
          summary.positions = tupleMatches.length;
        }
      }
      continue;
    }

    if (val.startsWith("[")) {
      let bracketBalance = 0;
      let combined = val;
      const countBrackets = (s: string) => {
        let delta = 0;
        for (const c of s) {
          if (c === "[") delta += 1;
          else if (c === "]") delta -= 1;
        }
        return delta;
      };
      bracketBalance += countBrackets(val);
      while (bracketBalance > 0 && i < cleanedLines.length) {
        const nextLine = cleanedLines[i];
        i += 1;
        combined += "\n" + nextLine;
        bracketBalance += countBrackets(nextLine);
      }
      if (
        section === "layout" &&
        (key === "positions" ||
          key === "map" ||
          key === "keys" ||
          key === "matrix_map") &&
        summary.positions === undefined
      ) {
        const openIdx = combined.indexOf("[");
        const closeIdx = combined.lastIndexOf("]");
        if (openIdx >= 0 && closeIdx > openIdx) {
          summary.positions = countTopLevelArrayItems(
            combined.slice(openIdx + 1, closeIdx)
          );
        }
      }
      continue;
    }

    if (section === "keyboard" && (key === "name" || key === "product_name")) {
      summary.keyboardName = val.replace(/^["']|["']$/g, "").trim();
    } else if (section === "layout") {
      if (key === "rows") {
        summary.rows = parseTomlInt(val);
      } else if (key === "cols" || key === "columns") {
        summary.cols = parseTomlInt(val);
      } else if (
        key === "positions" ||
        key === "num_positions" ||
        key === "keys"
      ) {
        const intVal = parseTomlInt(val);
        if (intVal !== undefined) {
          summary.positions = intVal;
        } else if (val.startsWith('"') || val.startsWith("'")) {
          const tupleMatches = val.match(/\(\s*\d+\s*,\s*\d+[^)]*\)/g);
          if (tupleMatches) summary.positions = tupleMatches.length;
        }
      } else if (key === "matrix_map") {
        const tupleMatches = val.match(/\(\s*\d+\s*,\s*\d+[^)]*\)/g);
        if (tupleMatches && summary.positions === undefined) {
          summary.positions = tupleMatches.length;
        }
      }
    } else if (section === "rmk" || section === "ble") {
      if (key === "num_ble_profiles") {
        summary.numBleProfiles = parseTomlInt(val);
      }
    }
  }

  if (summary.positions === undefined && layoutKeyTableCount > 0) {
    summary.positions = layoutKeyTableCount;
  }

  return summary;
}

export function matchesCornixKeyboardToml(tomlText: string): boolean {
  const parsed = parseKeyboardTomlSummary(tomlText);
  return (
    parsed.rows === 4 &&
    parsed.cols === 14 &&
    parsed.positions === 50 &&
    parsed.numBleProfiles === 5
  );
}

function matchesCornixRynkDevice(
  caps: DeviceCapabilities,
  deviceInfo?: DeviceInfo | null
): boolean {
  if (
    caps.num_rows !== 4 ||
    caps.num_cols !== 14 ||
    caps.num_encoders !== 2 ||
    !caps.is_split
  ) {
    return false;
  }
  const hasCornixProduct = Boolean(
    deviceInfo?.product_name && /cornix/i.test(deviceInfo.product_name)
  );
  const hasCornixManufacturer = Boolean(
    deviceInfo?.manufacturer && /cornix/i.test(deviceInfo.manufacturer)
  );
  return hasCornixProduct || hasCornixManufacturer;
}

function matchesCornixRepo(bundle: BoardRepoProbeInput): boolean {
  if (bundle.toucanJson && bundle.toucanJson.trim().length > 0) {
    return false;
  }
  return Boolean(
    bundle.keyboardToml && matchesCornixKeyboardToml(bundle.keyboardToml)
  );
}

export const cornixLpBoard: BoardDefinition = {
  id: "cornix-lp",
  name: "Cornix LP",
  shortName: "Cornix",
  matrix: {
    rows: 4,
    cols: 14,
    rightHalfColOffset: 7,
  },
  matrixPositions: CORNIX_MATRIX_POSITIONS,
  keys: CORNIX_KEYS,
  encoders: CORNIX_ENCODERS,
  split: {
    isSplit: true,
    centralSide: "left",
    left: {
      role: "central",
      transports: ["usb", "ble"],
      hasEncoder: true,
      batteryMah: 650,
      summary: "Central half · USB wired + BLE central · Left EC11 encoder",
    },
    right: {
      role: "peripheral",
      transports: ["ble"],
      hasEncoder: true,
      batteryMah: 650,
      summary: "Peripheral half · Wireless BLE link to left · Right EC11 encoder",
    },
    battery: {
      count: 2,
      capacityMahPerHalf: 650,
      summary: "2 x 650 mAh LiPo (one per half)",
    },
    numBleProfiles: 5,
    tentingAnglesDeg: CORNIX_TENTING_ANGLES,
    case: {
      widthMm: 142,
      depthMm: 91,
      heightMm: 15,
      heightWithEncoderMm: 24,
      weightGramsPerHalf: 278,
      material: "6063 CNC aluminium",
      plateMaterial: "FR4",
      switches: "Kailh Choc V2 hotswap (MX 19.05 mm pitch)",
      keycaps: "LAK low-profile PBT",
      tentingAnglesDeg: CORNIX_TENTING_ANGLES,
    },
  },
  firmware: {
    protocol: "rynk",
    boardDir: "examples/use_rust/cornix",
    keyboardToml: {
      rows: 4,
      cols: 14,
      positions: 50,
      numBleProfiles: 5,
    },
    build: {
      script: "scripts/build-uf2.sh",
      artifacts: [
        {
          half: "left",
          role: "central",
          name: "cornix_left",
          path: "dist/cornix_left.uf2",
          checksumPath: "dist/cornix_left.uf2.sha256",
        },
        {
          half: "right",
          role: "peripheral",
          name: "cornix_right",
          path: "dist/cornix_right.uf2",
          checksumPath: "dist/cornix_right.uf2.sha256",
        },
      ],
      checksumSuffix: ".sha256",
    },
    flash: {
      script: "scripts/flash-uf2.sh",
    },
    contractPendingVerification: true,
  },
  layout: {
    rynkFallbackName: "Cornix LP (50-key)",
    matchesLayout: isCornixSplitLayout,
    transformKeyRect: <T extends MinimalKeyRect>(rect: T): T => rect,
    getCanvasSize: (renderedPositions: ReadonlyArray<MinimalKeyRect>) => {
      let maxX = 0;
      let maxY = 0;
      for (const k of renderedPositions) {
        maxX = Math.max(maxX, k.x + k.width);
        maxY = Math.max(maxY, k.y + k.height);
      }
      return {
        width: maxX + CORNIX_CANVAS_PAD_X,
        height: maxY + CORNIX_CANVAS_PAD_Y,
      };
    },
    matchesRynkDevice: matchesCornixRynkDevice,
    matchesRepo: matchesCornixRepo,
  },
  visual: {
    rendererId: "cornix-lp",
    hasHardwareBackdrop: true,
    hasHardwareOverlay: true,
    has3dCasePreview: true,
  },
};
