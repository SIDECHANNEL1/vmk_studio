// @vitest-environment happy-dom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import Keyboard from "../../keyboard/Keyboard";
import { PhysicalLayout, type KeyPosition } from "../../keyboard/PhysicalLayout";
import { UndoRedoContext, type DoCallback } from "../../undoRedo";
import { BackendContext, DEFAULT_LOCK_STATUS } from "../backends/BackendContext";
import { RynkFirmwareBackend, type RynkClientLike } from "../backends/rynkBackend";
import { boardKeysToPhysicalKeyDefs, cornixLpBoard } from "../boards";
import { CornixCase3D } from "../components/CornixCase3D";
import { VisualRepoKeymapEditor } from "../components/VisualRepoKeymapEditor";
import { BuildAndFlashView } from "../components/BuildAndFlashView";
import { BUNDLE_FILES, buildFirmwareModel, type FirmwareBundle } from "../firmwareOps";
import type { DeviceCapabilities, DeviceInfo, Key, KeyAction } from "../rynk/loader";
import type {
  SnapshotSummary,
  StudioSnapshot,
  VmkWorkspaceStatus,
} from "../types";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeCornixKeyPositions(): KeyPosition[] {
  return cornixLpBoard.keys.map((k, idx) => ({
    id: `cornix-pos-${idx}`,
    x: k.x,
    y: k.y,
    width: k.width,
    height: k.height,
    r: k.r,
    rx: k.rx,
    ry: k.ry,
    children: <span>K{idx}</span>,
  }));
}

function makeCornixFirmwareModel() {
  const emptyTexts = Object.fromEntries(
    Object.keys(BUNDLE_FILES).map((k) => [k, ""])
  ) as Record<keyof typeof BUNDLE_FILES, string>;
  const defaultBindings = Array.from({ length: 50 }, (_, idx) => {
    if (idx === 30) return "&kp CAPSLOCK";
    if (idx === 31) return "&kp K_MUTE";
    return "&kp A";
  }).join(" ");

  const bundle: FirmwareBundle = {
    ...emptyTexts,
    repoPath: "/tmp/cornix-repo",
    keyboardToml:
      "[layout]\nrows = 4\ncols = 14\npositions = 50\n[rmk]\nnum_ble_profiles = 5\n",
    keymap: `/ {\n  keymap {\n    compatible = "zmk,keymap";\n    default_layer {\n      bindings = <${defaultBindings}>;\n    };\n  };\n};\n`,
    dtsFiles: [],
    dirtyFiles: [],
    existingEditable: [],
  };
  const model = buildFirmwareModel(bundle);
  expect(model.physicalLayout).toEqual(boardKeysToPhysicalKeyDefs(cornixLpBoard));
  return model;
}

describe("Cornix LP 2D physical layout, 3D case preview, and editor DOM integration", () => {
  it("renders 50 clickable keys in PhysicalLayout with Cornix backdrop, encoder markers, and unblocked clicks on 30 & 31", () => {
    const onPositionClicked = vi.fn();
    const { container } = render(
      <PhysicalLayout
        positions={makeCornixKeyPositions()}
        board={cornixLpBoard}
        oneU={48}
        onPositionClicked={onPositionClicked}
      />
    );

    const buttons = container.querySelectorAll("button");
    expect(buttons).toHaveLength(50);

    // Cornix CNC aluminium backdrop and non-intercepting hardware overlay render
    expect(
      container.querySelector('[data-board-backdrop="cornix-lp"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-board-overlay="cornix-lp"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-cornix-knob="left"]')
    ).not.toBeNull();
    expect(
      container.querySelector('[data-cornix-knob="right"]')
    ).not.toBeNull();

    // Encoder attributes & accessible labels exist exclusively on key positions 30 and 31
    expect(buttons[30].getAttribute("data-encoder")).toBe("left");
    expect(buttons[31].getAttribute("data-encoder")).toBe("right");
    expect(buttons[0].getAttribute("data-encoder")).toBeNull();
    expect(buttons[29].getAttribute("data-encoder")).toBeNull();
    expect(
      screen.getByRole("img", {
        name: /Left EC11 encoder.*Volume Up.*Volume Down/i,
      })
    ).toBeTruthy();
    expect(
      screen.getByRole("img", {
        name: /Right EC11 encoder.*Page Up.*Page Down/i,
      })
    ).toBeTruthy();

    // Clicking positions 30 and 31 triggers onPositionClicked with exact keymap index
    fireEvent.click(buttons[30]);
    fireEvent.click(buttons[31]);
    fireEvent.click(buttons[49]);
    expect(onPositionClicked).toHaveBeenNthCalledWith(1, 30);
    expect(onPositionClicked).toHaveBeenNthCalledWith(2, 31);
    expect(onPositionClicked).toHaveBeenNthCalledWith(3, 49);
  });

  it("renders CornixCase3D with both halves, 50 keycaps, two knobs, tenting controls, and WebGL-free fallback", () => {
    const onSelectPosition = vi.fn();
    const { container, unmount } = render(
      <CornixCase3D onSelectPosition={onSelectPosition} />
    );

    const root = container.querySelector('[data-board="cornix-lp"]');
    expect(root).not.toBeNull();
    expect(root?.getAttribute("data-tenting-angle")).toBe("12");

    expect(container.querySelector('[data-half="left"]')).not.toBeNull();
    expect(container.querySelector('[data-half="right"]')).not.toBeNull();
    expect(container.querySelectorAll("[data-cornix-keycap]")).toHaveLength(50);
    expect(container.querySelectorAll('[data-keycap-half="left"]')).toHaveLength(25);
    expect(container.querySelectorAll('[data-keycap-half="right"]')).toHaveLength(25);
    expect(container.querySelector('[data-encoder="left"]')).not.toBeNull();
    expect(container.querySelector('[data-encoder="right"]')).not.toBeNull();

    // Switching tenting angle to 18 degrees updates data-tenting-angle
    const btn18 = screen.getByRole("button", { name: /Tenting 18 degrees/i });
    fireEvent.click(btn18);
    expect(root?.getAttribute("data-tenting-angle")).toBe("18");
    expect(btn18.getAttribute("aria-pressed")).toBe("true");

    // Clicking a keycap in 3D view forwards its logical position index
    const pos30Cap = container.querySelector<HTMLButtonElement>(
      '[data-cornix-keycap="30"]'
    );
    expect(pos30Cap).not.toBeNull();
    fireEvent.click(pos30Cap!);
    expect(onSelectPosition).toHaveBeenCalledWith(30);

    // Drag orbit captures the pointer and ignores stale moves with no button held
    const stage = container.querySelector<HTMLDivElement>("[data-cornix-3d-stage]");
    expect(stage).not.toBeNull();
    const captureSpy = vi.fn();
    stage!.setPointerCapture = captureSpy;

    // Keycap button pointerdown does not start a camera drag
    fireEvent.pointerDown(pos30Cap!, {
      pointerId: 3,
      clientX: 40,
      clientY: 40,
      buttons: 1,
    });
    expect(captureSpy).not.toHaveBeenCalled();

    fireEvent.pointerDown(stage!, {
      pointerId: 7,
      clientX: 100,
      clientY: 100,
      buttons: 1,
    });
    expect(captureSpy).toHaveBeenCalledWith(7);

    fireEvent.pointerMove(stage!, {
      pointerId: 7,
      clientX: 140,
      clientY: 80,
      buttons: 1,
    });
    const movedYaw = root?.getAttribute("data-camera-yaw");
    const movedPitch = root?.getAttribute("data-camera-pitch");
    expect(movedYaw).toBe("14");
    expect(movedPitch).toBe("40");

    // Simulate release missed outside stage: move with buttons === 0 clears drag state
    fireEvent.pointerMove(stage!, {
      pointerId: 7,
      clientX: 220,
      clientY: 20,
      buttons: 0,
    });
    expect(root?.getAttribute("data-camera-yaw")).toBe(movedYaw);
    expect(root?.getAttribute("data-camera-pitch")).toBe(movedPitch);

    // Subsequent move without a fresh pointerDown stays stationary
    fireEvent.pointerMove(stage!, {
      pointerId: 7,
      clientX: 260,
      clientY: 10,
      buttons: 1,
    });
    expect(root?.getAttribute("data-camera-yaw")).toBe(movedYaw);
    expect(root?.getAttribute("data-camera-pitch")).toBe(movedPitch);

    unmount();

    // Verify flat fallback path when CSS.supports is unavailable or returns false
    const origCss = globalThis.CSS;
    vi.stubGlobal("CSS", { supports: () => false });
    try {
      const fallbackRender = render(<CornixCase3D defaultTentingAngle={6} />);
      const fallbackRoot = fallbackRender.container.querySelector(
        '[data-board="cornix-lp"]'
      );
      expect(fallbackRoot?.getAttribute("data-render-mode")).toBe("flat-fallback");
      expect(fallbackRoot?.getAttribute("data-tenting-angle")).toBe("6");
      expect(
        fallbackRender.container.querySelectorAll("[data-cornix-keycap]")
      ).toHaveLength(50);
    } finally {
      vi.stubGlobal("CSS", origCss);
    }
  });

  it("wires Cornix LP 50-key editing, 2D/3D stage toggle, and firmware contract into VisualRepoKeymapEditor and BuildAndFlashView", () => {
    const cornixModel = makeCornixFirmwareModel();
    const { container } = render(
      <VisualRepoKeymapEditor
        firmwareModel={cornixModel}
        snapshots={[]}
        onModelUpdated={vi.fn()}
        onOpenConnect={vi.fn()}
        onEditKeymapFile={vi.fn()}
      />
    );

    // Defaults to 2D layout view with Cornix backdrop and no Toucan LCD/trackpad buttons
    expect(
      container.querySelector('[data-board-backdrop="cornix-lp"]')
    ).not.toBeNull();
    expect(container.querySelector('[data-vmk-hardware="lcd"]')).toBeNull();
    expect(container.querySelector('[data-vmk-hardware="trackpad"]')).toBeNull();

    // Selecting encoder push position 30 opens encoder detail banner and binding editor
    const pos30Button = container.querySelector<HTMLButtonElement>(
      'button[data-encoder="left"]'
    );
    expect(pos30Button).not.toBeNull();
    fireEvent.click(pos30Button!);
    expect(
      container.querySelector('[data-selected-encoder="left"]')
    ).not.toBeNull();
    expect(screen.getByText(/L0 · #30/)).toBeTruthy();

    // Toggling to 3D Case view mounts CornixCase3D, and toggling back restores 2D layout
    fireEvent.click(screen.getByRole("button", { name: "3D Case" }));
    expect(container.querySelector('[data-board="cornix-lp"]')).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "2D Layout" }));
    expect(
      container.querySelector('[data-board-backdrop="cornix-lp"]')
    ).not.toBeNull();

    cleanup();

    // BuildAndFlashView surfaces the Cornix LP firmware contract from the board registry
    const buildRender = render(
      <BuildAndFlashView
        status={null}
        customPaths={{}}
        firmwareModel={cornixModel}
        onPathsChanged={vi.fn()}
        onRefreshStatus={async () => {}}
      />
    );
    const contractSection = buildRender.container.querySelector(
      '[data-firmware-contract="cornix-lp"]'
    );
    expect(contractSection).not.toBeNull();
    expect(contractSection?.textContent).toContain("examples/use_rust/cornix");
    expect(contractSection?.textContent).toContain("4×14 matrix");
    expect(contractSection?.textContent).toContain("50 positions");
    expect(contractSection?.textContent).toContain("5 BLE profiles");
    expect(contractSection?.textContent).toContain("scripts/build-uf2.sh");
    expect(contractSection?.textContent).toContain("dist/cornix_left.uf2");
    expect(contractSection?.textContent).toContain("dist/cornix_right.uf2");
    expect(contractSection?.textContent).toContain("scripts/flash-uf2.sh");
  });

  it("keeps Toucan-only build and host-test actions disabled for Cornix LP while flashing uses the board's own artifacts", () => {
    const cornixModel = makeCornixFirmwareModel();
    const toucanWorkspaceStatus: VmkWorkspaceStatus = {
      paths: {
        firmwareRepoPath: "/tmp/toucan-repo",
        zmkAppPath: "/tmp/zmk/app",
        westPath: "/usr/local/bin/west",
        backupsDir: "/tmp/backups",
        toolsDir: "/tmp/tools",
      },
      repoExists: true,
      zmkAppExists: true,
      westExists: true,
      gitBranch: "main",
      gitHead: "abc1234",
      dirtyFiles: [],
      artifacts: {
        left: {
          name: "cornix_left",
          half: "left",
          path: "/tmp/toucan-repo/dist/cornix_left.uf2",
          exists: true,
          bytes: 412672,
          sha256: "11112222333344445555666677778888",
          checksumMatches: true,
        },
        right: {
          name: "cornix_right",
          half: "right",
          path: "/tmp/toucan-repo/dist/cornix_right.uf2",
          exists: true,
          bytes: 356352,
          sha256: "9999aaaabbbbccccddddeeeeffff0000",
          checksumMatches: true,
        },
      },
      bootloader: {
        mounted: false,
        volumePath: "",
        isXiaoNrf52840: false,
        detectedHalf: "unknown",
        detectedMarkers: [],
      },
      usbKeyboardConnected: false,
      usbProducts: [],
      helperInstalled: true,
      helperRunning: true,
      availableScripts: ["test-cg-toggle.sh"],
    };

    const { container } = render(
      <BuildAndFlashView
        status={toucanWorkspaceStatus}
        customPaths={{}}
        firmwareModel={cornixModel}
        onPathsChanged={vi.fn()}
        onRefreshStatus={async () => {}}
      />
    );

    expect(
      container.querySelector('[data-contract-execution-guard="cornix-lp"]')
    ).not.toBeNull();
    expect(
      (screen.getByRole("button", { name: "Rebuild" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Run All Host Tests",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "test-cg-toggle.sh",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Verify" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (
        screen.getByRole("button", {
          name: "Build Both Halves",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    // フラッシュだけはボード登録の artifacts で有効になる。
    expect(
      (
        screen.getByRole("button", {
          name: "Flash Left Half",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    expect(
      (
        screen.getByRole("button", {
          name: "Flash Right Half",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    expect(container.textContent).toContain("cornix_left.uf2");
    expect(container.textContent).not.toContain("toucan_left_zg_studio.uf2");

    // Switching target to Toucan 2 restores the full Toucan build & flash workflow
    const toucanOption = container.querySelector<HTMLButtonElement>(
      '[data-build-board-option="toucan2"]'
    );
    expect(toucanOption).not.toBeNull();
    fireEvent.click(toucanOption!);

    expect(
      container.querySelector('[data-contract-execution-guard="cornix-lp"]')
    ).toBeNull();
    expect(
      (screen.getByRole("button", { name: "Verify" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (
        screen.getByRole("button", {
          name: "Build Both Halves",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    expect(
      (
        screen.getByRole("button", {
          name: "Flash Left Half",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    expect(
      (
        screen.getByRole("button", {
          name: "Flash Right Half",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
  });

  it("renders snapshot bindings on 3D keycaps when VisualRepoKeymapEditor is in snapshot view", async () => {
    const cornixModel = makeCornixFirmwareModel();
    const snapSummary: SnapshotSummary = {
      path: "/tmp/backups/cornix-snap.json",
      relPath: "cornix-snap.json",
      name: "cornix-snap",
      mtimeIso: "2026-01-01T00:00:00.000Z",
      device: "Cornix LP",
      layerCount: 2,
    };
    const mockSnapshot: StudioSnapshot = {
      device: "Cornix LP",
      saved_at: "2026-01-01T00:00:00.000Z",
      behavior_ids: [1, 2],
      behaviors: {
        1: { id: 1, displayName: "Key Press" },
        2: { id: 2, displayName: "Bluetooth" },
      },
      layers: [
        {
          id: 0,
          name: "SnapBase",
          bindings: Array.from({ length: 50 }, (_, idx) =>
            idx === 0
              ? { behavior_id: 1, param1: 0x070014, param2: 0 } // Q
              : idx === 1
                ? { behavior_id: 2, param1: 3, param2: 2 } // BT_SEL 2 -> BT2
                : { behavior_id: 1, param1: 0x07001a, param2: 0 } // W
          ),
        },
        {
          id: 1,
          name: "SnapNav",
          bindings: Array.from({ length: 50 }, (_, idx) =>
            idx === 0
              ? { behavior_id: 1, param1: 0x07001d, param2: 0 } // Z
              : { behavior_id: 1, param1: 0x07001b, param2: 0 } // X
          ),
        },
      ],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ snapshot: mockSnapshot }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const { container } = render(
      <VisualRepoKeymapEditor
        firmwareModel={cornixModel}
        snapshots={[snapSummary]}
        onModelUpdated={vi.fn()}
        onOpenConnect={vi.fn()}
        onEditKeymapFile={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "3D Case" }));
    expect(
      container.querySelector('[data-cornix-keycap="0"]')?.textContent
    ).toBe("A");

    fireEvent.click(screen.getByRole("button", { name: "Snapshots (1)" }));

    await waitFor(() => {
      expect(
        container.querySelector('[data-cornix-keycap="0"]')?.textContent
      ).toBe("Q");
    });
    expect(
      container.querySelector('[data-cornix-keycap="1"]')?.textContent
    ).toBe("BT2");

    // Switching to snapshot layer 1 updates 3D keycaps from SnapNav
    fireEvent.click(screen.getByRole("button", { name: /SnapNav/ }));
    expect(
      container.querySelector('[data-cornix-keycap="0"]')?.textContent
    ).toBe("Z");
  });

  it("provides live layer binding labels and translates 3D selections when firmware layout order differs from static Cornix order", async () => {
    const caps: DeviceCapabilities = {
      num_layers: 2,
      num_rows: 4,
      num_cols: 14,
      num_encoders: 2,
      max_combos: 0,
      max_combo_keys: 0,
      max_macros: 0,
      macro_space_size: 0,
      macros_writable: false,
      max_morses: 0,
      max_patterns_per_key: 0,
      max_forks: 0,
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
    const deviceInfo: DeviceInfo = {
      rmk_version: { major: 0, minor: 8, patch: 0 },
      vendor_id: 0x4c4b,
      product_id: 0x4650,
      manufacturer: "Hitsmaxft",
      product_name: "Cornix LP",
      serial_number: "rynk:cornix-swapped",
    };

    // Build a firmware variant that swaps entries 0 (RC(0,0)) and 1 (RC(0,1))
    const variantKeys: Key[] = cornixLpBoard.keys.map((k) => ({
      row: k.matrix.row,
      col: k.matrix.col,
      rect: {
        x: k.x + k.width / 2,
        y: k.y + k.height / 2,
        w: k.width,
        h: k.height,
      },
      r: k.r ?? 0,
      rect2: undefined,
      pivot: undefined,
    }));
    const swapped0 = variantKeys[0];
    variantKeys[0] = variantKeys[1]; // activeIdx 0 -> RC(0,1) at x=1
    variantKeys[1] = swapped0; // activeIdx 1 -> RC(0,0) at x=0

    const stride = caps.num_rows * caps.num_cols;
    const flatMatrix: KeyAction[] = Array.from(
      { length: caps.num_layers * stride },
      () => "Transparent"
    );
    // Layer 0: RC(0,0) = Q, RC(0,1) = W
    flatMatrix[0 * stride + 0 * 14 + 0] = { Single: { Key: { Hid: "Q" } } };
    flatMatrix[0 * stride + 0 * 14 + 1] = { Single: { Key: { Hid: "W" } } };
    // Layer 1: RC(0,0) = Kc1 ("1"), RC(0,1) = Kc2 ("2")
    flatMatrix[1 * stride + 0 * 14 + 0] = { Single: { Key: { Hid: "Kc1" } } };
    flatMatrix[1 * stride + 0 * 14 + 1] = { Single: { Key: { Hid: "Kc2" } } };

    const setKeyCalls: Array<{
      layer: number;
      row: number;
      col: number;
      action: KeyAction;
    }> = [];

    const mockClient: RynkClientLike = {
      get_version: async () => ({ major: 0, minor: 3 }),
      get_capabilities: async () => caps,
      get_device_info: async () => deviceInfo,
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
      get_layout: async () => ({
        default_variant: 0,
        variants: [{ name: "Cornix Swapped", keys: variantKeys, encoders: [] }],
      }),
      get_key: async (layer, row, col) =>
        flatMatrix[layer * stride + row * caps.num_cols + col],
      set_key: async (layer, row, col, action) => {
        setKeyCalls.push({ layer, row, col, action });
        flatMatrix[layer * stride + row * caps.num_cols + col] = action;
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

    const runUndoable = async (dc: DoCallback) => {
      await dc();
    };

    try {
      const { container } = render(
        <BackendContext.Provider
          value={{
            backend,
            lockStatus: { ...DEFAULT_LOCK_STATUS, locked: false },
            unsaved: false,
            liveStatus: {},
            requestUnlock: vi.fn(),
          }}
        >
          <UndoRedoContext.Provider value={runUndoable}>
            <Keyboard deviceName="Cornix LP" />
          </UndoRedoContext.Provider>
        </BackendContext.Provider>
      );

      const view3dBtn = await screen.findByRole("button", { name: "3D Case" });
      fireEvent.click(view3dBtn);

      // Leftmost top 3D keycap (static index 0 = RC(0,0)) displays Q, while static index 1 (RC(0,1)) displays W
      const cap0 = container.querySelector<HTMLButtonElement>(
        '[data-cornix-keycap="0"]'
      );
      const cap1 = container.querySelector<HTMLButtonElement>(
        '[data-cornix-keycap="1"]'
      );
      expect(cap0?.textContent).toBe("Q");
      expect(cap1?.textContent).toBe("W");

      // Switching layers updates 3D keycap labels live
      fireEvent.click(screen.getByRole("option", { name: "Layer 1" }));
      await waitFor(() => {
        expect(cap0?.textContent).toBe("1");
      });
      expect(cap1?.textContent).toBe("2");

      // Switch back to Layer 0, click static keycap 0, and verify it selects active index 1 (RC(0,0))
      fireEvent.click(screen.getByRole("option", { name: "Layer 0" }));
      await waitFor(() => {
        expect(cap0?.textContent).toBe("Q");
      });

      fireEvent.click(cap0!);
      expect(screen.getByText("Key #1 (r0, c0)")).toBeTruthy();

      // Editing the selected key writes to RC(0,0) and updates the 3D label on static keycap 0
      const hidSelect = screen.getByLabelText("HID Keycode") as HTMLSelectElement;
      fireEvent.change(hidSelect, { target: { value: "Z" } });

      await waitFor(() => {
        expect(setKeyCalls).toEqual([
          {
            layer: 0,
            row: 0,
            col: 0,
            action: { Single: { Key: { Hid: "Z" } } },
          },
        ]);
      });
      await waitFor(() => {
        expect(cap0?.textContent).toBe("Z");
      });
    } finally {
      await backend.disconnect();
    }
  });
});
