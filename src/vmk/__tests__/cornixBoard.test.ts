import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  BOARDS,
  CORNIX_LEFT_ENCODER_INDEX,
  CORNIX_RIGHT_ENCODER_INDEX,
  cornixLpBoard,
  detectBoardFromDevice,
  detectBoardFromRepo,
  getBoard,
  getBoardForLayout,
  getEncoderAtPosition,
  isCornixSplitLayout,
  listBoards,
  matchesCornixKeyboardToml,
  parseKeyboardTomlSummary,
  toucan2Board,
} from "../boards";
import {
  isToucanSplitLayout,
  TOUCAN_CANVAS_HEIGHT,
  TOUCAN_CANVAS_WIDTH,
  TOUCAN_CHOC_Y_SCALE,
  TOUCAN_RIGHT_HALF_SHIFT_U,
  transformToucanKeyRect,
} from "../toucanLayout";
import { BUNDLE_FILES, buildFirmwareModel, type FirmwareBundle } from "../firmwareOps";
import { buildRynkProjectedLayouts } from "../rynk/adapter";
import { RynkFirmwareBackend, type RynkClientLike } from "../backends/rynkBackend";
import type { DeviceCapabilities, DeviceInfo, EncoderAction, KeyAction } from "../rynk/loader";
import * as devServer from "../../../scripts/vmk-dev-plugin";

// Expected 50 [x, y, width, height, r, rx, ry] values in 1u units / degrees from reference/cornix-layouts.dtsi
const EXPECTED_CORNIX_50_COORDS: ReadonlyArray<
  readonly [number, number, number, number, number, number, number]
> = [
  // Row 0 (0..11)
  [0, 0.5, 1, 1, 0, 0, 0],
  [1, 0.5, 1, 1, 0, 0, 0],
  [2, 0.25, 1, 1, 0, 0, 0],
  [3, 0, 1, 1, 0, 0, 0],
  [4, 0.25, 1, 1, 0, 0, 0],
  [5, 0.5, 1, 1, 0, 0, 0],
  [8.5, 0.5, 1, 1, 0, 0, 0],
  [9.5, 0.3, 1, 1, 0, 0, 0],
  [10.5, 0, 1, 1, 0, 0, 0],
  [11.5, 0.33, 1, 1, 0, 0, 0],
  [12.5, 0.5, 1, 1, 0, 0, 0],
  [13.5, 0.5, 1, 1, 0, 0, 0],
  // Row 1 (12..23)
  [0, 1.5, 1, 1, 0, 0, 0],
  [1, 1.5, 1, 1, 0, 0, 0],
  [2, 1.25, 1, 1, 0, 0, 0],
  [3, 1, 1, 1, 0, 0, 0],
  [4, 1.25, 1, 1, 0, 0, 0],
  [5, 1.5, 1, 1, 0, 0, 0],
  [8.5, 1.5, 1, 1, 0, 0, 0],
  [9.5, 1.3, 1, 1, 0, 0, 0],
  [10.5, 1, 1, 1, 0, 0, 0],
  [11.5, 1.33, 1, 1, 0, 0, 0],
  [12.5, 1.5, 1, 1, 0, 0, 0],
  [13.5, 1.5, 1, 1, 0, 0, 0],
  // Row 2 (24..37, including encoder pushes 30 and 31)
  [0, 2.55, 1, 1, 0, 0, 0],
  [1, 2.55, 1, 1, 0, 0, 0],
  [2, 2.25, 1, 1, 0, 0, 0],
  [3, 2, 1, 1, 0, 0, 0],
  [4, 2.25, 1, 1, 0, 0, 0],
  [5, 2.55, 1, 1, 0, 0, 0],
  [6, 2, 1, 1, 0, 0, 0],
  [7.5, 2, 1, 1, 0, 0, 0],
  [8.5, 2.55, 1, 1, 0, 0, 0],
  [9.5, 2.3, 1, 1, 0, 0, 0],
  [10.5, 2, 1, 1, 0, 0, 0],
  [11.5, 2.33, 1, 1, 0, 0, 0],
  [12.5, 2.55, 1, 1, 0, 0, 0],
  [13.5, 2.55, 1, 1, 0, 0, 0],
  // Row 3 (38..49, rotated thumbs at 42..45)
  [0, 3.55, 1, 1, 0, 0, 0],
  [1, 3.55, 1, 1, 0, 0, 0],
  [2, 3.3, 1, 1, 0, 0, 0],
  [3.5, 3.63, 1, 1, 0, 0, 0],
  [4.5, 3.7, 1, 1, 11.93, 5, 4.75],
  [5.5, 3.65, 1, 1, 23, 5, 4.75],
  [7.64, 5.38, 1, 1, -23, 5, 4.75],
  [9, 3.75, 1, 1, -11.93, 9.25, 4.75],
  [10, 3.63, 1, 1, 0, 0, 0],
  [11.5, 3.38, 1, 1, 0, 0, 0],
  [12.5, 3.55, 1, 1, 0, 0, 0],
  [13.5, 3.55, 1, 1, 0, 0, 0],
];

// Expected 50 [row, col] entries from default_transform: keymap_transform_50
const EXPECTED_CORNIX_MATRIX: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
  [0, 12], [0, 11], [0, 10], [0, 9], [0, 8], [0, 7],
  [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5],
  [1, 12], [1, 11], [1, 10], [1, 9], [1, 8], [1, 7],
  [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5],
  [2, 6], [1, 13],
  [2, 12], [2, 11], [2, 10], [2, 9], [2, 8], [2, 7],
  [3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5],
  [3, 12], [3, 11], [3, 10], [3, 9], [3, 8], [3, 7],
];

const CORNIX_CAPS: DeviceCapabilities = {
  num_layers: 3,
  num_rows: 4,
  num_cols: 14,
  num_encoders: 2,
  max_combos: 8,
  max_combo_keys: 4,
  max_macros: 8,
  macro_space_size: 256,
  macros_writable: true,
  max_morses: 4,
  max_patterns_per_key: 4,
  max_forks: 4,
  storage_enabled: true,
  lighting_enabled: false,
  is_split: true,
  num_split_peripherals: 1,
  ble_enabled: true,
  num_ble_profiles: 5,
  max_connections: 2,
  dongle_profile: undefined,
  max_payload_size: 240,
  max_bulk_keys: 16,
  max_bulk_items: 4,
  bulk_transfer_supported: true,
};

const CORNIX_DEVICE_INFO: DeviceInfo = {
  rmk_version: { major: 0, minor: 8, patch: 0 },
  vendor_id: 0x4c4b,
  product_id: 0x4650,
  manufacturer: "Hitsmaxft",
  product_name: "Cornix LP",
  serial_number: "rynk:cornix-0001",
};

function makeEmptyBundle(overrides: Partial<FirmwareBundle> = {}): FirmwareBundle {
  const emptyTexts = Object.fromEntries(
    Object.keys(BUNDLE_FILES).map((k) => [k, ""])
  ) as Record<keyof typeof BUNDLE_FILES, string>;
  return {
    ...emptyTexts,
    repoPath: "/tmp/mock-repo",
    dtsFiles: [],
    dirtyFiles: [],
    existingEditable: [],
    ...overrides,
  };
}

const tempDirs: string[] = [];
afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe("Board registry and Cornix LP definition", () => {
  it("registers both toucan2 and cornix-lp while keeping Toucan layout exports intact", () => {
    const boards = listBoards();
    expect(boards.map((b) => b.id)).toEqual(["toucan2", "cornix-lp"]);
    expect(BOARDS.toucan2).toBe(toucan2Board);
    expect(BOARDS["cornix-lp"]).toBe(cornixLpBoard);
    expect(getBoard("cornix-lp")).toBe(cornixLpBoard);
    expect(getBoard("toucan2")).toBe(toucan2Board);
    expect(getBoard("unknown-board")).toBeUndefined();

    // Toucan constants and helpers remain unchanged
    expect(TOUCAN_CHOC_Y_SCALE).toBe(0.92);
    expect(TOUCAN_RIGHT_HALF_SHIFT_U).toBe(3.45);
    expect(TOUCAN_CANVAS_WIDTH).toBeGreaterThan(17);
    expect(TOUCAN_CANVAS_HEIGHT).toBeGreaterThan(5);
    expect(typeof isToucanSplitLayout).toBe("function");
    expect(typeof transformToucanKeyRect).toBe("function");
  });

  it("matches all 50 Cornix LP physical key coordinates and half splits from cornix-layouts.dtsi", () => {
    expect(cornixLpBoard.keys).toHaveLength(50);

    cornixLpBoard.keys.forEach((key, idx) => {
      expect(key.index).toBe(idx);
      const [ex, ey, ew, eh, er, erx, ery] = EXPECTED_CORNIX_50_COORDS[idx];
      expect(key.x).toBe(ex);
      expect(key.y).toBe(ey);
      expect(key.width).toBe(ew);
      expect(key.height).toBe(eh);
      expect(key.r ?? 0).toBe(er);
      expect(key.rx ?? 0).toBe(erx);
      expect(key.ry ?? 0).toBe(ery);
    });

    const leftPositions = cornixLpBoard.keys.filter((k) => k.half === "left");
    const rightPositions = cornixLpBoard.keys.filter((k) => k.half === "right");
    expect(leftPositions).toHaveLength(25);
    expect(rightPositions).toHaveLength(25);
    expect(leftPositions.filter((k) => !k.encoder)).toHaveLength(24);
    expect(rightPositions.filter((k) => !k.encoder)).toHaveLength(24);

    // Cornix transformKeyRect keeps 1:1 square MX pitch with no Choc Y scale or right-half shift
    const rightKeySample = cornixLpBoard.keys[6];
    expect(cornixLpBoard.layout.transformKeyRect(rightKeySample, 6)).toEqual(rightKeySample);

    // Layout detection matches Cornix 50-key, rejects Toucan 42-key and generic 4x14 grids
    expect(cornixLpBoard.layout.matchesLayout(cornixLpBoard.keys)).toBe(true);
    expect(isCornixSplitLayout(cornixLpBoard.keys)).toBe(true);
    expect(getBoardForLayout(cornixLpBoard.keys)?.id).toBe("cornix-lp");

    expect(cornixLpBoard.layout.matchesLayout(toucan2Board.keys)).toBe(false);
    expect(getBoardForLayout(toucan2Board.keys)?.id).toBe("toucan2");

    const generic4x14 = Array.from({ length: 56 }, (_, i) => ({
      x: i % 14,
      y: Math.floor(i / 14),
      width: 1,
      height: 1,
    }));
    expect(cornixLpBoard.layout.matchesLayout(generic4x14)).toBe(false);
    expect(cornixLpBoard.layout.matchesLayout(generic4x14.slice(0, 50))).toBe(false);
    expect(getBoardForLayout(generic4x14)).toBeUndefined();
  });

  it("maps all 50 matrix positions in keymap_transform_50 order with right-half col >= 7", () => {
    expect(cornixLpBoard.matrix).toEqual({
      rows: 4,
      cols: 14,
      rightHalfColOffset: 7,
    });
    expect(cornixLpBoard.matrixPositions).toHaveLength(50);

    cornixLpBoard.matrixPositions.forEach((pos, idx) => {
      const [row, col] = EXPECTED_CORNIX_MATRIX[idx];
      expect(pos).toEqual({ row, col });
      expect(cornixLpBoard.keys[idx].matrix).toEqual({ row, col });
    });

    // Explicit spot checks from brief
    expect(cornixLpBoard.matrixPositions[6]).toEqual({ row: 0, col: 12 });
    expect(cornixLpBoard.matrixPositions[11]).toEqual({ row: 0, col: 7 });
    expect(cornixLpBoard.matrixPositions[30]).toEqual({ row: 2, col: 6 });
    expect(cornixLpBoard.matrixPositions[31]).toEqual({ row: 1, col: 13 });
    expect(cornixLpBoard.matrixPositions[44]).toEqual({ row: 3, col: 12 });
    expect(cornixLpBoard.matrixPositions[49]).toEqual({ row: 3, col: 7 });

    for (const key of cornixLpBoard.keys) {
      if (key.half === "right") {
        expect(key.matrix.col).toBeGreaterThanOrEqual(7);
      } else {
        expect(key.matrix.col).toBeLessThan(7);
      }
    }
  });

  it("exposes EC11 encoder specifications and position lookup at indices 30 and 31", () => {
    expect(cornixLpBoard.encoders).toHaveLength(2);
    const [leftEnc, rightEnc] = cornixLpBoard.encoders;

    expect(leftEnc).toMatchObject({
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
      },
      pushDefaultBinding: "&kp CAPSLOCK",
    });

    expect(rightEnc).toMatchObject({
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
      },
      pushDefaultBinding: "&kp K_MUTE",
    });

    expect(getEncoderAtPosition(cornixLpBoard, 30)).toBe(leftEnc);
    expect(getEncoderAtPosition(cornixLpBoard, 31)).toBe(rightEnc);
    expect(getEncoderAtPosition(cornixLpBoard, 29)).toBeUndefined();
    expect(getEncoderAtPosition(toucan2Board, 30)).toBeUndefined();
  });

  it("records split roles, hardware dimensions, and RMK/Rynk firmware contract", () => {
    expect(cornixLpBoard.split.isSplit).toBe(true);
    expect(cornixLpBoard.split.centralSide).toBe("left");
    expect(cornixLpBoard.split.left.role).toBe("central");
    expect(cornixLpBoard.split.left.transports).toEqual(["usb", "ble"]);
    expect(cornixLpBoard.split.right.role).toBe("peripheral");
    expect(cornixLpBoard.split.right.transports).toEqual(["ble"]);
    expect(cornixLpBoard.split.battery).toMatchObject({
      count: 2,
      capacityMahPerHalf: 650,
    });
    expect(cornixLpBoard.split.tentingAnglesDeg).toEqual([0, 6, 12, 18, 24]);
    expect(cornixLpBoard.split.case).toMatchObject({
      widthMm: 142,
      depthMm: 91,
      heightMm: 15,
      heightWithEncoderMm: 24,
      weightGramsPerHalf: 278,
    });

    expect(cornixLpBoard.firmware).toMatchObject({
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
        checksumSuffix: ".sha256",
        artifacts: [
          {
            half: "left",
            role: "central",
            path: "dist/cornix_left.uf2",
            checksumPath: "dist/cornix_left.uf2.sha256",
          },
          {
            half: "right",
            role: "peripheral",
            path: "dist/cornix_right.uf2",
            checksumPath: "dist/cornix_right.uf2.sha256",
          },
        ],
      },
      flash: {
        script: "scripts/flash-uf2.sh",
      },
    });
  });
});

describe("Rynk adapter and RynkFirmwareBackend Cornix LP support", () => {
  it("projects Cornix LP (50-key) + Matrix (4x14) for Cornix devices and plain matrix for generic 4x14 devices", () => {
    const cornixProjected = buildRynkProjectedLayouts(
      { default_variant: 0, variants: [] },
      CORNIX_CAPS,
      CORNIX_DEVICE_INFO
    );

    expect(cornixProjected.activeLayoutIndex).toBe(0);
    expect(cornixProjected.layouts).toHaveLength(2);
    expect(cornixProjected.layouts[0].physicalLayout.name).toBe("Cornix LP (50-key)");
    expect(cornixProjected.layouts[0].physicalLayout.keys).toHaveLength(50);
    expect(cornixProjected.layouts[0].matrixPositions[30]).toEqual({ row: 2, col: 6 });
    expect(cornixProjected.layouts[0].matrixPositions[31]).toEqual({ row: 1, col: 13 });
    expect(cornixProjected.layouts[0].physicalLayout.keys[44]).toEqual({
      x: 764,
      y: 538,
      width: 100,
      height: 100,
      r: -2300,
      rx: 500,
      ry: 475,
    });
    expect(cornixProjected.layouts[1].physicalLayout.name).toBe("Matrix (4x14)");
    expect(cornixProjected.layouts[1].physicalLayout.keys).toHaveLength(56);

    // Generic 4x14 split device without Cornix identity falls back to plain matrix only
    const genericSplit4x14 = buildRynkProjectedLayouts(
      { default_variant: 0, variants: [] },
      CORNIX_CAPS,
      {
        ...CORNIX_DEVICE_INFO,
        manufacturer: "Generic",
        product_name: "Custom 4x14 Split",
      }
    );
    expect(genericSplit4x14.layouts).toHaveLength(1);
    expect(genericSplit4x14.layouts[0].physicalLayout.name).toBe("Matrix (4x14)");
    expect(genericSplit4x14.layouts[0].physicalLayout.keys).toHaveLength(56);

    // Non-split 4x14 device without product name does not match Cornix
    expect(
      detectBoardFromDevice({ ...CORNIX_CAPS, is_split: false }, null)
    ).toBeUndefined();
    const nonSplit4x14 = buildRynkProjectedLayouts(
      null,
      { ...CORNIX_CAPS, is_split: false },
      null
    );
    expect(nonSplit4x14.layouts).toHaveLength(1);
    expect(nonSplit4x14.layouts[0].physicalLayout.name).toBe("Matrix (4x14)");
  });

  it("reads and edits all 50 Cornix positions including encoder pushes 30 (2,6) and 31 (1,13) via RynkFirmwareBackend", async () => {
    const stride = CORNIX_CAPS.num_rows * CORNIX_CAPS.num_cols; // 56 slots per layer
    const flatMatrix: KeyAction[] = Array.from(
      { length: CORNIX_CAPS.num_layers * stride },
      () => "Transparent"
    );
    flatMatrix[2 * 14 + 6] = { Single: { Key: { Hid: "CapsLock" } } };
    flatMatrix[1 * 14 + 13] = { Single: { Key: { Consumer: "Mute" } } };

    const setKeyCalls: Array<{
      layer: number;
      row: number;
      col: number;
      action: KeyAction;
    }> = [];

    const mockClient: RynkClientLike = {
      get_version: async () => ({ major: 0, minor: 3 }),
      get_capabilities: async () => CORNIX_CAPS,
      get_device_info: async () => CORNIX_DEVICE_INFO,
      get_lock_status: async () => ({
        locked: false,
        unlocking: false,
        remaining_keys: 0,
        key_positions: [],
      }),
      unlock_poll: async () => ({
        locked: false,
        unlocking: false,
        remaining_keys: 0,
        key_positions: [],
      }),
      lock: async () => {},
      get_layout: async () => ({ default_variant: 0, variants: [] }),
      get_key: async (layer, row, col) =>
        flatMatrix[layer * stride + row * CORNIX_CAPS.num_cols + col],
      set_key: async (layer, row, col, action) => {
        setKeyCalls.push({ layer, row, col, action });
        flatMatrix[layer * stride + row * CORNIX_CAPS.num_cols + col] = action;
      },
      read_all_keymap: async () => [...flatMatrix],
      get_current_layer: async () => 0,
      get_default_layer: async () => 0,
      get_wpm: async () => 0,
      get_battery_status: async () => "Unavailable",
      get_connection_status: async () => ({
        usb: "Configured",
        ble: [],
        selected: 0,
        preferred: "Usb",
      }),
      storage_reset: async () => {},
      next_topic: () => new Promise(() => {}),
    };

    const backend = await RynkFirmwareBackend.fromClient(mockClient, {
      transportLabel: "WebHID",
      fallbackLabel: "Cornix LP",
      closeLink: async () => {},
    });

    try {
      const km = await backend.getKeymap();
      expect(km.layers).toHaveLength(3);
      expect(km.layers[0].bindings).toHaveLength(50);

      expect(backend.getKeyMatrixPosition(30)).toEqual({ row: 2, col: 6 });
      expect(backend.getKeyMatrixPosition(31)).toEqual({ row: 1, col: 13 });
      expect(backend.getRynkAction(0, 30)).toEqual({
        Single: { Key: { Hid: "CapsLock" } },
      });
      expect(backend.getRynkAction(0, 31)).toEqual({
        Single: { Key: { Consumer: "Mute" } },
      });

      const nextLeftEncAction: KeyAction = { Single: { Key: { Hid: "Escape" } } };
      const nextRightEncAction: KeyAction = {
        Single: { Key: { Consumer: "PlayPause" } },
      };
      await backend.setRynkAction(0, 30, nextLeftEncAction);
      await backend.setRynkAction(0, 31, nextRightEncAction);

      expect(setKeyCalls).toEqual([
        { layer: 0, row: 2, col: 6, action: nextLeftEncAction },
        { layer: 0, row: 1, col: 13, action: nextRightEncAction },
      ]);
      expect(backend.getRynkAction(0, 30)).toEqual(nextLeftEncAction);
      expect(backend.getRynkAction(0, 31)).toEqual(nextRightEncAction);
    } finally {
      await backend.disconnect();
    }
  });

  it("reads and writes the two EC11 rotation actions through the Rynk encoder commands", async () => {
    const encoderMap: EncoderAction[] = [
      { clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } }, counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } } },
      { clockwise: { Single: { Key: { Hid: "PageUp" } } }, counter_clockwise: { Single: { Key: { Hid: "PageDown" } } } },
    ];
    const calls: Array<{ encoderId: number; layer: number; action: EncoderAction }> = [];

    const mockClient: RynkClientLike = {
      get_version: async () => ({ major: 0, minor: 3 }),
      get_capabilities: async () => CORNIX_CAPS,
      get_device_info: async () => CORNIX_DEVICE_INFO,
      get_lock_status: async () => ({ locked: false, unlocking: false, remaining_keys: 0, key_positions: [] }),
      unlock_poll: async () => ({ locked: false, unlocking: false, remaining_keys: 0, key_positions: [] }),
      lock: async () => {},
      get_layout: async () => ({ default_variant: 0, variants: [] }),
      get_key: async () => "Transparent",
      set_key: async () => {},
      read_all_keymap: async () => [],
      get_encoder: async (encoderId, layer) => {
        expect(layer).toBe(0);
        return encoderMap[encoderId];
      },
      set_encoder: async (encoderId, layer, action) => {
        calls.push({ encoderId, layer, action });
        encoderMap[encoderId] = action;
      },
      get_current_layer: async () => 0,
      get_default_layer: async () => 0,
      get_wpm: async () => 0,
      get_battery_status: async () => "Unavailable",
      get_connection_status: async () => ({ usb: "Configured", ble: [], selected: 0, preferred: "Usb" }),
      storage_reset: async () => {},
      next_topic: () => new Promise(() => {}),
    };

    const backend = await RynkFirmwareBackend.fromClient(mockClient, {
      transportLabel: "WebHID",
      fallbackLabel: "Cornix LP",
      closeLink: async () => {},
    });

    try {
      expect(backend.capabilities.supportsEncoderActions).toBe(true);

      const left = await backend.getRynkEncoderAction!(0, 0);
      expect(left.clockwise).toEqual({ Single: { Key: { Consumer: "VolumeIncrement" } } });

      const next: EncoderAction = {
        clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } },
        counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
      };
      await backend.setRynkEncoderAction!(0, 1, next);
      expect(calls).toEqual([{ encoderId: 1, layer: 0, action: next }]);
      expect(encoderMap[1]).toEqual(next);
    } finally {
      await backend.disconnect();
    }
  });
});

describe("Repo-side Cornix LP detection via keyboard.toml", () => {
  it("detects Cornix LP from keyboard.toml (both numeric positions and RMK matrix_map tuples) and populates 50 physicalLayout keys", async () => {
    const cornixToml = `
      # Cornix LP RMK configuration
      [rmk]
      num_ble_profiles = 5 # 5 host profiles

      [layout]
      cols = 14
      rows = 4
      positions = 50
    `;

    expect(matchesCornixKeyboardToml(cornixToml)).toBe(true);
    expect(detectBoardFromRepo({ keyboardToml: cornixToml })?.id).toBe("cornix-lp");

    const model = buildFirmwareModel(makeEmptyBundle({ keyboardToml: cornixToml }));
    expect(model.boardId).toBe("cornix-lp");
    expect(model.physicalLayout).toHaveLength(50);

    // Cornix keyboard.toml + keymap (without toucan.json) still resolves to cornix-lp
    const modelWithKeymap = buildFirmwareModel(
      makeEmptyBundle({
        keyboardToml: cornixToml,
        keymap:
          '/ { keymap { compatible = "zmk,keymap"; default_layer { bindings = <&kp A>; }; }; };',
      })
    );
    expect(modelWithKeymap.boardId).toBe("cornix-lp");
    expect(modelWithKeymap.physicalLayout).toHaveLength(50);

    // Keymap-only repo without keyboard.toml or toucan.json still resolves to toucan2
    const keymapOnlyModel = buildFirmwareModel(
      makeEmptyBundle({
        keymap:
          '/ { keymap { compatible = "zmk,keymap"; base { bindings = <&kp Q>; }; }; };',
      })
    );
    expect(keymapOnlyModel.boardId).toBe("toucan2");
    expect(model.physicalLayout[30]).toMatchObject({ x: 6, y: 2, w: 1, h: 1 });
    expect(model.physicalLayout[31]).toMatchObject({ x: 7.5, y: 2, w: 1, h: 1 });
    expect(model.physicalLayout[44]).toMatchObject({
      x: 7.64,
      y: 5.38,
      w: 1,
      h: 1,
      r: -23,
      rx: 5,
      ry: 4.75,
    });

    // Also verify RMK multiline matrix_map style with 50 (row,col) tuples
    const tuples50 = EXPECTED_CORNIX_MATRIX.map(([r, c]) => `(${r},${c})`).join(" ");
    const matrixMapToml = `
      [layout]
      rows = 4
      cols = 14
      matrix_map = """
      ${tuples50}
      """
      [rmk]
      num_ble_profiles = 5
    `;
    expect(matchesCornixKeyboardToml(matrixMapToml)).toBe(true);

    // Also verify array-valued matrix_map forms (nested [row, col] arrays and quoted tuple items)
    const nestedArrayItems50 = EXPECTED_CORNIX_MATRIX.map(
      ([r, c]) => `[${r}, ${c}]`
    ).join(",\n        ");
    const arrayMatrixMapToml = `
      [layout]
      rows = 4
      cols = 14
      matrix_map = [
        ${nestedArrayItems50},
      ]
      [rmk]
      num_ble_profiles = 5
    `;
    expect(parseKeyboardTomlSummary(arrayMatrixMapToml)).toMatchObject({
      rows: 4,
      cols: 14,
      positions: 50,
      numBleProfiles: 5,
    });
    expect(matchesCornixKeyboardToml(arrayMatrixMapToml)).toBe(true);
    expect(detectBoardFromRepo({ keyboardToml: arrayMatrixMapToml })?.id).toBe(
      "cornix-lp"
    );

    const quotedTupleArrayItems50 = EXPECTED_CORNIX_MATRIX.map(
      ([r, c]) => `"(${r},${c})"`
    ).join(", ");
    const quotedArrayMatrixMapToml = `
      [layout]
      rows = 4
      cols = 14
      matrix_map = [${quotedTupleArrayItems50}]
      [rmk]
      num_ble_profiles = 5
    `;
    expect(matchesCornixKeyboardToml(quotedArrayMatrixMapToml)).toBe(true);

    const shortArrayMatrixMapToml = `
      [layout]
      rows = 4
      cols = 14
      matrix_map = [${EXPECTED_CORNIX_MATRIX.slice(0, 49)
        .map(([r, c]) => `[${r}, ${c}]`)
        .join(", ")}]
      [rmk]
      num_ble_profiles = 5
    `;
    expect(parseKeyboardTomlSummary(shortArrayMatrixMapToml).positions).toBe(49);
    expect(matchesCornixKeyboardToml(shortArrayMatrixMapToml)).toBe(false);

    // End-to-end filesystem read through devServer.readFirmwareModel
    const tmpRepo = await fs.mkdtemp(path.join(os.tmpdir(), "vmk-cornix-toml-"));
    tempDirs.push(tmpRepo);
    await fs.writeFile(path.join(tmpRepo, "keyboard.toml"), cornixToml, "utf8");

    const diskModel = await devServer.readFirmwareModel(tmpRepo);
    expect(diskModel.boardId).toBe("cornix-lp");
    expect(diskModel.physicalLayout).toHaveLength(50);

    // When toucan.json is present, existing Toucan behaviour wins unchanged
    const toucanModel = buildFirmwareModel(
      makeEmptyBundle({
        toucanJson: '{"layouts":{"default":{"layout":[{"x":0,"y":0,"w":1,"h":1}]}}}',
        keyboardToml: cornixToml,
      })
    );
    expect(toucanModel.boardId).toBe("toucan2");
    expect(toucanModel.physicalLayout).toEqual([{ x: 0, y: 0, w: 1, h: 1 }]);
  });
});
