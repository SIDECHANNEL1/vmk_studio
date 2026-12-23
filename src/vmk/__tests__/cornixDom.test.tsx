// @vitest-environment happy-dom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PhysicalLayout, type KeyPosition } from "../../keyboard/PhysicalLayout";
import { boardKeysToPhysicalKeyDefs, cornixLpBoard } from "../boards";
import { CornixCase3D } from "../components/CornixCase3D";
import { VisualRepoKeymapEditor } from "../components/VisualRepoKeymapEditor";
import { BuildAndFlashView } from "../components/BuildAndFlashView";
import { BUNDLE_FILES, buildFirmwareModel, type FirmwareBundle } from "../firmwareOps";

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
});
