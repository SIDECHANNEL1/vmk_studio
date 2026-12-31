# Cornix LP Support in VMK Studio

## Overview & Upstream Provenance

Cornix LP is a wireless/wired low-profile split mechanical keyboard housed in a 6063 CNC aluminium case (`142 × 91 × 15 mm` per half, `24 mm` at the rotary encoders, `~278 g` per half) with an FR4 switch plate, Kailh Choc V2 hotswap switches on standard `19.05 mm` (1u square MX) pitch, LAK low-profile PBT keycaps, `2 × 650 mAh` batteries, 5 BLE profiles, and selectable tenting angles (`0° / 6° / 12° / 18° / 24°`).

All physical key coordinates, matrix transform coordinates, and rotary encoder parameters in VMK Studio are transcribed directly from the upstream [`hitsmaxft/zmk-keyboard-cornix`](https://github.com/hitsmaxft/zmk-keyboard-cornix) hardware definition repository (licensed under Apache-2.0):

| Fact | Upstream Source File | Notes |
| --- | --- | --- |
| 50-key matrix transform (`default_transform: keymap_transform_50`) | `cornix-layouts.dtsi` | `4` rows × `14` columns; left columns `0..6`, right columns `7..13` |
| Right-half column offset (`col-offset = <7>`) | `cornix_right.dts` | Right-half matrix entries map to columns `7..13` |
| 50 physical key positions (`layout_50`) | `cornix-layouts.dtsi` | `<&key_physical_attrs w h x y rot rx ry>` divided by `100` from ZMK centi-units into 1u top-left units and degrees |
| Dual Alps EC11 rotary encoders (`left_encoder`, `right_encoder`) | `cornix_sensors.dtsi`, `cornix_left_common.dtsi`, `cornix_right.dts` | `compatible = "alps,ec11"`, `A = P1.04`, `B = P1.06`, `steps = <80>`, `triggers-per-rotation = <20>` |
| Default layer key & sensor bindings | `cornix.keymap` | Left CW/CCW: `C_VOLUME_UP` / `C_VOLUME_DOWN` (push `#30`: `&kp CAPSLOCK`); Right CW/CCW: `PAGE_UP` / `PAGE_DOWN` (push `#31`: `&kp K_MUTE`) |

---

## Board Abstraction Architecture

Board-specific geometry, matrix mappings, hardware chrome, and firmware build metadata live behind a shared board registry in `src/vmk/boards/` rather than ad-hoc conditional branches across UI components.

### `BoardDefinition` (`src/vmk/boards/types.ts`)

Each registered board (`"toucan2" | "cornix-lp"`) provides:

- **`id`, `name`, `shortName`**: stable identifier and human-readable display labels.
- **`matrix` & `matrixPositions`**: `{ rows, cols, rightHalfColOffset }` and the ordered `{ row, col }[]` map aligned 1-to-1 with keymap logical indices.
- **`keys`**: ordered `BoardKeyPosition[]` in 1u top-left coordinates (`x, y, width, height, r, rx, ry, half, matrix, encoder?`).
- **`encoders`**: `BoardEncoderSpec[]` with side, logical `positionIndex`, `{ row, col }`, protocol, GPIO pins, `steps`, `triggersPerRotation`, CW/CCW default sensor bindings, and push-switch default binding.
- **`split`**: central/peripheral roles, transports (`usb`, `ble`), battery capacity, BLE profile count, tenting angles, and physical case metadata (`widthMm`, `depthMm`, `heightMm`, `heightWithEncoderMm`, material, plate, switches, keycaps).
- **`firmware`**: protocol (`"zmk"` or `"rynk"`), `boardDir`, optional `keyboardToml` contract, build script and per-half `.uf2` / `.sha256` artifact paths, and flash script.
- **`layout`**: `rynkFallbackName`, `matchesLayout(positions)`, `transformKeyRect(rect, index)`, `getCanvasSize(renderedPositions)`, `matchesRynkDevice(caps, deviceInfo, flatActions)`, and `matchesRepo(bundle)`.
- **`visual`**: flags and renderer lookup id resolved through `src/vmk/boards/visuals.tsx` (`BoardCaseBackdrop`, `BoardHardwareOverlay`, `BoardCase3DPreview`).

### Preserving Toucan 2 Behaviour

Toucan 2 is registered as `toucan2Board` (`src/vmk/boards/toucan2.ts`). Its `layout.matchesLayout` and `layout.transformKeyRect` delegate directly to `isToucanSplitLayout` and `transformToucanKeyRect` in `src/vmk/toucanLayout.ts`, and its visual entry in `src/vmk/boards/visuals.tsx` renders `ToucanCaseBackdrop` and `ToucanHardwareModules` unchanged. All existing exports in `toucanLayout.ts` and `ToucanHardwareModules.tsx` remain intact.

### Three-Way Board Detection

1. **Repository detection (`detectBoardFromRepo` in `firmwareOps.ts`)**:
   - `BUNDLE_FILES` includes `keyboardToml: "keyboard.toml"` (mirrored in `src-tauri/src/vmk.rs` `FirmwareBundle`).
   - When `config/toucan.json` is present, Toucan 2 detection and layout loading behave identically to previous releases.
   - When `config/toucan.json` is absent and `keyboard.toml` matches the Cornix LP RMK contract (`[layout]` `rows = 4`, `cols = 14`, `50` positions via numeric `positions` or `matrix_map` / array entries, and `[rmk]` `num_ble_profiles = 5`), `buildFirmwareModel` sets `boardId: "cornix-lp"` and populates `physicalLayout` from `cornixLpBoard.keys`.
2. **Live Rynk device detection (`detectBoardFromDevice` in `rynk/adapter.ts`)**:
   - When a connected Rynk firmware provides embedded `layoutInfo.variants`, those firmware-supplied variants are used directly without override.
   - When `layoutInfo.variants` is empty, `buildRynkProjectedLayouts` queries the board registry. A Rynk device with `num_rows === 4`, `num_cols === 14`, `num_encoders === 2`, `is_split === true`, and `product_name` or `manufacturer` matching `/cornix/i` receives `[Cornix LP (50-key), Matrix (4x14)]` with `activeLayoutIndex: 0`. Generic `4×14` devices without Cornix identity fall back to `[Matrix (4x14)]`.
3. **Footprint detection (`getBoardForLayout` in `PhysicalLayout.tsx`)**:
   - `isCornixSplitLayout` matches the 50-position split geometry (25 left positions with `x < 7.0`, 25 right positions with `x >= 7.0`, `14.5u` span, and encoder push positions at `(6.0, 2.0)` and `(7.5, 2.0)`), rejecting Toucan 42-key layouts and `4×14` (56-key) matrix grids.

---

## Cornix LP Layout, Matrix & Encoder Data

### 50-Position Split Layout & Matrix Transform

Cornix LP uses a `4 × 14` electrical matrix with `50` logical positions (`25` per half: `24` regular keys + `1` EC11 encoder push switch):

- **Row 0 (`0..11`)**: `RC(0,0)..RC(0,5)` (left) and `RC(0,12)..RC(0,7)` (right)
- **Row 1 (`12..23`)**: `RC(1,0)..RC(1,5)` (left) and `RC(1,12)..RC(1,7)` (right)
- **Row 2 (`24..37`)**: `RC(2,0)..RC(2,5)`, **`RC(2,6)` (pos 30, left encoder push)**, **`RC(1,13)` (pos 31, right encoder push)**, and `RC(2,12)..RC(2,7)` (right)
- **Row 3 (`38..49`)**: `RC(3,0)..RC(3,5)` (left, with rotated inner thumbs `42` at `+11.93°` and `43` at `+23°`) and `RC(3,12)..RC(3,7)` (right, with rotated inner thumbs `44` at `-23°` and `45` at `-11.93°`)

Unlike Toucan 2's Choc v1 pitch (`18 × 17 mm`), Cornix LP uses MX switch spacing (`19.05 × 19.05 mm`) and already encodes the real centre split gap in `layout_50` (`x = 0..6` on the left, `x = 8.5..14.5` on the right, with encoders at `x = 6.0` and `x = 7.5`). Therefore `cornixLpBoard.layout.transformKeyRect` preserves 1:1 square key coordinates without Choc Y scaling or right-half horizontal shifting.

### Dual EC11 Encoders

| Side | Logical Index | Matrix `(row, col)` | Coordinates `(x, y)` | Hardware | Default CW / CCW | Default Push |
| --- | --- | --- | --- | --- | --- | --- |
| Left (Central) | `30` | `RC(2, 6)` | `(6.0u, 2.0u)` | Alps EC11 (`P1.04/P1.06`, 80 steps, 20 triggers/rev) | `C_VOLUME_UP` / `C_VOLUME_DOWN` | `&kp CAPSLOCK` |
| Right (Peripheral) | `31` | `RC(1, 13)` | `(7.5u, 2.0u)` | Alps EC11 (`P1.04/P1.06`, 80 steps, 20 triggers/rev) | `PAGE_UP` / `PAGE_DOWN` | `&kp K_MUTE` |

### Split Roles & Sibling Firmware Contract

- **Left half (`central`)**: USB wired + BLE central link, left EC11 encoder, `650 mAh` battery.
- **Right half (`peripheral`)**: wireless BLE peripheral link to the left half, right EC11 encoder, `650 mAh` battery.
- **RMK/Rynk firmware target**: `examples/use_rust/cornix/`
  - `keyboard.toml`: `[layout]` `rows = 4`, `cols = 14`, `50` positions; `[rmk]` `num_ble_profiles = 5`
  - Build script: `scripts/build-uf2.sh` producing `dist/cornix_left.uf2`, `dist/cornix_right.uf2`, `dist/cornix_left.uf2.sha256`, and `dist/cornix_right.uf2.sha256`
  - Flash script: `scripts/flash-uf2.sh`

### Build and Flash Path from the Desktop App

Build and Flash in the web app is gated on the desktop app (`src/components/ConnectModal.tsx`); the browser build only shows the firmware contract card.

1. **Build** - run `scripts/build-uf2.sh` in `examples/use_rust/cornix/` of the firmware checkout. The images land in that checkout's `dist/` directory:
   - `dist/cornix_left.uf2` plus `dist/cornix_left.uf2.sha256` - left half, which is the **central** (USB wired, BLE central). Flash this half first.
   - `dist/cornix_right.uf2` plus `dist/cornix_right.uf2.sha256` - right half, the **peripheral** (BLE peripheral to the left half).
2. **Artifact lookup** - the desktop app reads `<repo>/dist/<name>.uf2` and the matching `.sha256` (`inspect_artifact` in `src-tauri/src/vmk.rs`) and lists both halves from the board registry entry (`firmware.artifacts` in `src/vmk/boards/cornix.ts`).
3. **Flash** - put the half into bootloader mode; the app picks the UF2 volume by `INFO_UF2.TXT` / `CURRENT.UF2` and copies the image. Every flash writes a record to `<backups_dir>/vmk-flashes/flash-<half>-<timestamp>.json`; the right-half run also receives `--left-image` and a `--backup` copy of the right image taken before flashing.
4. **Verify** - the record carries the `sha256` of the image that was written, so it can be compared with `dist/<name>.uf2.sha256` after the fact.

**Where the wiring stands**: the flash job (`src-tauri/src/vmk.rs`, job kinds `flash-left` / `flash-right`) now takes the per-half artifact base names from the caller (`artifactNames`, defaulting to `toucan_left_zg_studio` / `toucan_right`), and the build job takes `buildScript` plus `buildCwd` (defaulting to `scripts/build.sh` in the repo root). The dev-server twin in `scripts/vmk-dev-plugin.ts` accepts the same options, so both paths resolve the board's UF2 the same way.

**Board-aware inspection and flashing**: `vmk_get_workspace_status` takes the same `artifactNames`, the Build & Flash view refetches the status with the active board's names and enables the flash buttons from that board's `build.artifacts` entry, so a Cornix LP UF2 is inspected and flashed from the desktop app without a shell. Workspace host tests and UF2 build dispatch stay gated to Toucan 2, so those jobs never run against another board's checkout.

---

## 2D Chrome, Live Editing & 3D Case Preview

### 2D Physical Layout & Keymap Editing

- **`CornixCaseBackdrop` & `CornixHardwareModules` (`src/vmk/components/CornixHardwareModules.tsx`)**: renders the top-view 6063 CNC anodised aluminium split shells, recessed FR4 switch plates, inner controller/battery decks, and concentric knurled EC11 encoder collars around positions `30` and `31`. Both SVG layers use `pointer-events-none` so clicks pass directly to all 50 key buttons.
- **Encoder Markers (`src/keyboard/Key.tsx`, `src/keyboard/PhysicalLayout.tsx`)**: positions `30` and `31` receive `data-encoder="left"` / `data-encoder="right"` attributes and accessible rotary indicator badges while remaining standard selectable buttons in the key grid.
- **End-to-End Key Editing**:
  - **Repository editor (`VisualRepoKeymapEditor.tsx`)**: all 50 positions (including `30` and `31`) are selectable and editable; selecting position `30` or `31` also surfaces an EC11 encoder summary banner above the push-binding controls.
  - **Live Rynk session (`RynkFirmwareBackend` + `adapter.ts`)**: `projectRynkKeymap` maps the flat `num_layers × 4 × 14` Rynk matrix onto `cornixLpBoard.matrixPositions`, and `getKeyMatrixPosition` routes live edits on position `30` to `set_key(layer, 2, 6)` and position `31` to `set_key(layer, 1, 13)`.

### 3D Case Preview (`src/vmk/components/CornixCase3D.tsx`)

- **Implementation choice — Pure CSS 3D Transforms**: `CornixCase3D` uses CSS perspective and `transform-style: preserve-3d` multi-face aluminium boxes (`142 × 91 × 15 mm` scale) with raised LAK keycaps and `24 mm` protruding EC11 knobs rather than WebGL / Three.js.
  - *Trade-off*: CSS 3D avoids adding large 3D runtime dependencies, requires zero external binary meshes or textures, renders deterministically in headless DOM environments (`happy-dom`) without a WebGL context, and never fails when GPU acceleration is unavailable, at the cost of analytical box/disc geometry rather than arbitrary fillet meshes.
- **Controls & Accessibility**: keyboard-accessible tenting buttons (`0°`, `6°`, `12°`, `18°`, `24°`, lifting both inner edges symmetrically toward the split centre), accessible Yaw/Pitch/Reset buttons plus pointer-drag orbit, and clickable 3D keycaps that forward selection back to the active editor.
- **Graceful Degradation**: probes `CSS.supports("transform-style", "preserve-3d")` inside a `try/catch` guard and falls back to `data-render-mode="flat-fallback"` when `CSS.supports` is unavailable or false.
- **App Integration**: mounted behind a `2D Layout` / `3D Case` stage toggle in `VisualRepoKeymapEditor.tsx` (and in live `Keyboard.tsx` when a Cornix LP layout is active), defaulting to `2D` so existing workflows remain unchanged.

---

## Files Added and Modified

### New Files

- `src/vmk/boards/types.ts` — `BoardDefinition` and board capability/layout/firmware interfaces.
- `src/vmk/boards/cornix.ts` — Cornix LP 50-position coordinates, matrix transform map, EC11 encoder definitions, split/case specs, and `keyboard.toml` parser.
- `src/vmk/boards/toucan2.ts` — Toucan 2 board definition wrapping existing `toucanLayout.ts` geometry and firmware metadata.
- `src/vmk/boards/registry.ts` — board registry (`BOARDS`, `listBoards`, `getBoard`, `getBoardForLayout`, `detectBoardFromRepo`, `detectBoardFromDevice`, `getEncoderAtPosition`).
- `src/vmk/boards/visuals.tsx` — board-id visual component lookup (`BoardCaseBackdrop`, `BoardHardwareOverlay`, `BoardCase3DPreview`).
- `src/vmk/boards/index.ts` — barrel exports for `src/vmk/boards`.
- `src/vmk/components/CornixHardwareModules.tsx` — 2D SVG CNC aluminium split backdrop and dual EC11 encoder chrome.
- `src/vmk/components/CornixCase3D.tsx` — self-contained CSS 3D Cornix LP case preview with tenting and orbit controls.
- `src/vmk/__tests__/cornixBoard.test.ts` — unit and integration coverage for board registry, 50-key coordinates, matrix mapping, encoders, Rynk adapter/backend editing, and `keyboard.toml` repo detection.
- `src/vmk/__tests__/cornixDom.test.tsx` — `happy-dom` rendering and interaction tests for `PhysicalLayout`, `CornixCase3D`, `VisualRepoKeymapEditor`, and `BuildAndFlashView`.
- `docs/cornix-lp-support.md` — architecture and provenance documentation.

### Modified Files

- `src/keyboard/Key.tsx` — optional `encoderSide` / `encoderLabel` props and accessible encoder marker on encoder push keys.
- `src/keyboard/PhysicalLayout.tsx` — optional `board` / `boardId` props and registry-driven backdrop, overlay, canvas sizing, and encoder tagging.
- `src/keyboard/Keyboard.tsx` — 2D / 3D Case stage toggle when a board with `has3dCasePreview` is active in live mode.
- `src/vmk/types.ts` — optional `boardId?: BoardId` on `FirmwareModel`.
- `src/vmk/firmwareOps.ts` — `keyboardToml: "keyboard.toml"` in `BUNDLE_FILES` and `detectBoardFromRepo` integration in `buildFirmwareModel`.
- `src-tauri/src/vmk.rs` — matching `keyboard_toml` field on `FirmwareBundle` and `read_opt("keyboard.toml")` in `vmk_read_firmware_bundle`.
- `src/vmk/rynk/adapter.ts` — registry-driven fallback layout projection in `buildRynkProjectedLayouts`.
- `src/vmk/components/VisualRepoKeymapEditor.tsx` — board resolution, 2D/3D stage toggle, and EC11 encoder inspector banner for positions `30` and `31`.
- `src/vmk/components/BuildAndFlashView.tsx` & `src/App.tsx` — board-aware firmware source contract card in Build & Flash.
- `tsconfig.node.json` — added `"src/vite-env.d.ts"` to `include` so `tsc -p tsconfig.node.json --noEmit` resolves Vite `*?url` asset imports traversed via `firmwareOps.ts` -> `boards/registry.ts` -> `rynk/loader.ts`.

---

## Real vs Placeholder Boundaries

- **Real & verified from upstream sources**:
  - All 50 key coordinates, rotations (`11.93°`, `23°`, `-23°`, `-11.93°`), rotation origins, and `RC(row, col)` matrix mappings match `hitsmaxft/zmk-keyboard-cornix` (`cornix-layouts.dtsi`, `cornix_right.dts`).
  - Dual EC11 encoder pins (`P1.04/P1.06`), steps (`80`), triggers per rotation (`20`), CW/CCW sensor bindings, and push-switch positions (`30` and `31`) match `cornix_sensors.dtsi` and `cornix.keymap`.
  - Live Rynk keymap projection and `(layer, row, col)` read/write routing through `RynkFirmwareBackend` operate end-to-end across all 50 positions.
  - Physical outer dimensions (`142 × 91 × 15 mm`, `24 mm` with encoder, tenting `0/6/12/18/24°`, `2 × 650 mAh`, 5 BLE profiles) reflect published Cornix LP hardware specifications.
- **Contract-level / not yet hardware-verified**:
  - Physical Cornix LP hardware was not connected during implementation; USB/BLE transport enumeration and bootloader volume markers have not been tested on a physical Cornix LP unit.
  - The RMK firmware directory (`examples/use_rust/cornix/`), `scripts/build-uf2.sh`, `scripts/flash-uf2.sh`, and `dist/cornix_{left,right}.uf2` artifacts are coded against the sibling firmware unit's contract and surfaced as contract metadata in `BuildAndFlashView` rather than executed as live shell jobs.
  - Rotary CW/CCW encoder actions are editable live through `EncoderRotationEditor`, which uses the `get_encoder` / `set_encoder` commands already exposed by `rynk-wasm`; the push switches at positions `30` and `31` stay in the ordinary key editor.

## Open Items

1. **On-device validation**: connect a flashed Cornix LP running the sibling RMK/Rynk firmware over USB and BLE to verify `DeviceInfo.product_name`, embedded `GetLayout` variants vs fallback projection, and key writes on hardware.
2. **Runtime build/flash job wiring**: once `examples/use_rust/cornix/scripts/build-uf2.sh` and `scripts/flash-uf2.sh` land in the firmware repository, wire Cornix UF2 artifact inspection and bootloader central-half marker checks in `vmk-dev-plugin.ts` and `src-tauri/src/vmk.rs`.
3. **Live rotary CW/CCW binding editor**: wired for Rynk firmware that reports encoders (`capabilities.supportsEncoderActions`); still to be exercised on a physical Cornix LP unit.
