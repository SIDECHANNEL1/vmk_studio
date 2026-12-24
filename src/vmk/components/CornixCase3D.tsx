import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  CORNIX_TENTING_ANGLES,
  cornixLpBoard,
} from "../boards/cornix";
import type { BoardKeyPosition } from "../boards/types";

export type CornixTentingAngle = (typeof CORNIX_TENTING_ANGLES)[number];

export interface CornixCase3DProps {
  defaultTentingAngle?: CornixTentingAngle;
  selectedPosition?: number;
  onSelectPosition?: (positionIndex: number) => void;
  activeLayerBindings?: ReadonlyArray<string>;
}

function detectCss3dSupport(): boolean {
  try {
    if (typeof CSS === "undefined" || typeof CSS.supports !== "function") {
      return false;
    }
    return CSS.supports("transform-style", "preserve-3d");
  } catch {
    return false;
  }
}

function compactBindingLabel(expr: string | undefined, fallbackIndex: number): string {
  if (!expr) return String(fallbackIndex);
  const cleaned = expr.trim();
  if (!cleaned) return String(fallbackIndex);
  if (cleaned === "&trans") return "▽";
  if (cleaned === "&none") return "∅";
  if (!cleaned.startsWith("&")) {
    return cleaned
      .replace(/^C_VOLUME_/, "VOL")
      .replace(/^PAGE_/, "PG")
      .slice(0, 5);
  }
  const parts = cleaned.split(/\s+/);
  const token =
    (parts.length > 1 ? parts[parts.length - 1] : parts[0].replace(/^&/, "")) ||
    String(fallbackIndex);
  return token.replace(/^C_VOLUME_/, "VOL").replace(/^PAGE_/, "PG").slice(0, 5);
}

// 1u = 19.05 mm MX spacing -> 28 px per 1u gives proportional 142 x 91 x 15 mm halves (24 mm w/ knob).
const UNIT_PX = 28;
const MM_TO_PX = UNIT_PX / 19.05;
const CASE_WIDTH_PX = Math.round(cornixLpBoard.split.case.widthMm * MM_TO_PX); // ~209 px (7.45u)
const CASE_DEPTH_PX = Math.round(100 * MM_TO_PX); // ~147 px covering 91 mm body + angled thumb arc
const CASE_THICKNESS_PX = Math.round(cornixLpBoard.split.case.heightMm * MM_TO_PX); // ~22 px (15 mm)
const KNOB_PROTRUSION_PX = Math.round(
  ((cornixLpBoard.split.case.heightWithEncoderMm ?? 24) -
    cornixLpBoard.split.case.heightMm) *
    MM_TO_PX
); // ~13 px (+9 mm -> 24 mm total)

const LEFT_HALF_KEYS = cornixLpBoard.keys.filter((k) => k.half === "left");
const RIGHT_HALF_KEYS = cornixLpBoard.keys.filter((k) => k.half === "right");

function keyStyleInHalf(key: BoardKeyPosition, halfOriginX: number): CSSProperties {
  const padX = 0.25;
  const padY = 0.25;
  const left = (key.x - halfOriginX + padX) * UNIT_PX;
  const top = (key.y + padY) * UNIT_PX;
  const width = key.width * UNIT_PX - 3;
  const height = key.height * UNIT_PX - 3;

  let transform: string | undefined;
  let transformOrigin: string | undefined;
  if (key.r) {
    const ox = ((key.rx ?? key.x) - key.x) * UNIT_PX;
    const oy = ((key.ry ?? key.y) - key.y) * UNIT_PX;
    transformOrigin = `${ox}px ${oy}px`;
    transform = `rotate(${key.r}deg)`;
  }

  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    transformOrigin,
    transform,
  };
}

function HalfCase3D({
  half,
  keys,
  tentingAngle,
  supports3d,
  selectedPosition,
  onSelectPosition,
  activeLayerBindings,
}: {
  half: "left" | "right";
  keys: ReadonlyArray<BoardKeyPosition>;
  tentingAngle: number;
  supports3d: boolean;
  selectedPosition?: number;
  onSelectPosition?: (positionIndex: number) => void;
  activeLayerBindings?: ReadonlyArray<string>;
}) {
  // Left half keys start at x=0..7.0; right half keys start at x=7.5..14.5 (inner wall at 7.30u).
  const halfOriginX = half === "left" ? 0 : 7.3;
  const encoder = cornixLpBoard.encoders.find((e) => e.side === half);
  // Lift inner edge upward (+Z) toward the centre split gap while outer pinky edge stays on the desk.
  const tentRotateY = half === "left" ? -tentingAngle : tentingAngle;
  const tentOrigin = half === "left" ? "0% 50% 0px" : "100% 50% 0px";

  const halfTransform = supports3d
    ? `rotateY(${tentRotateY}deg) translateZ(${CASE_THICKNESS_PX}px)`
    : undefined;

  return (
    <div
      data-half={half}
      className="relative select-none"
      style={{
        width: `${CASE_WIDTH_PX}px`,
        height: `${CASE_DEPTH_PX}px`,
        transformStyle: supports3d ? "preserve-3d" : undefined,
        transformOrigin: tentOrigin,
        transform: halfTransform,
        transition: "transform 180ms ease-out",
      }}
    >
      {/* Top 6063 CNC anodised aluminium bezel face */}
      <div
        className="absolute inset-0 rounded-[14px] border border-white/35"
        style={{
          background:
            "linear-gradient(145deg, #e3e7ed 0%, #c3c9d3 48%, #98a0ad 100%)",
          boxShadow: supports3d
            ? "inset 0 1px 1px rgba(255,255,255,0.65), 0 14px 26px rgba(0,0,0,0.38)"
            : "0 6px 16px rgba(0,0,0,0.28)",
        }}
      >
        {/* Recessed FR4 switch plate */}
        <div
          className="absolute inset-[7px] rounded-[10px] border border-amber-400/20"
          style={{
            background: "linear-gradient(160deg, #1b1e24 0%, #111318 100%)",
            boxShadow: "inset 0 2px 5px rgba(0,0,0,0.65)",
          }}
        />

        {/* Inner controller & 650 mAh battery module badge */}
        <div
          className="absolute top-[11px] px-1.5 py-1 rounded bg-zinc-900/90 border border-white/15 font-mono text-[8px] leading-tight text-zinc-300"
          style={
            half === "left"
              ? { right: "11px", textAlign: "right" }
              : { left: "11px", textAlign: "left" }
          }
        >
          <div className="font-semibold text-zinc-100">
            {half === "left" ? "CENTRAL" : "PERIPH"}
          </div>
          <div className="text-[7px] text-zinc-400">650mAh</div>
        </div>
      </div>

      {/* Extruded 15 mm CNC aluminium side walls (rendered when CSS preserve-3d is supported) */}
      {supports3d && (
        <>
          {/* Front palm-facing wall */}
          <div
            aria-hidden="true"
            className="absolute left-[8px] right-[8px] bottom-0 origin-bottom border-t border-white/20"
            style={{
              height: `${CASE_THICKNESS_PX}px`,
              background: "linear-gradient(180deg, #9aa2af 0%, #6f7683 100%)",
              transform: "rotateX(-90deg)",
            }}
          />
          {/* Back rear wall */}
          <div
            aria-hidden="true"
            className="absolute left-[8px] right-[8px] top-0 origin-top"
            style={{
              height: `${CASE_THICKNESS_PX}px`,
              background: "linear-gradient(180deg, #7c8390 0%, #595f6b 100%)",
              transform: "rotateX(90deg)",
            }}
          />
          {/* Left wall */}
          <div
            aria-hidden="true"
            className="absolute top-[8px] bottom-[8px] left-0 origin-left"
            style={{
              width: `${CASE_THICKNESS_PX}px`,
              background: "linear-gradient(90deg, #8b93a0 0%, #686f7c 100%)",
              transform: "rotateY(-90deg)",
            }}
          />
          {/* Right wall */}
          <div
            aria-hidden="true"
            className="absolute top-[8px] bottom-[8px] right-0 origin-right"
            style={{
              width: `${CASE_THICKNESS_PX}px`,
              background: "linear-gradient(90deg, #a8b0bd 0%, #737b88 100%)",
              transform: "rotateY(90deg)",
            }}
          />
        </>
      )}

      {/* 25 keycap positions on this half (24 LAK low-profile PBT keycaps + 1 encoder push base) */}
      {keys.map((k) => {
        const isSelected = selectedPosition === k.index;
        const isEncoderPos = Boolean(k.encoder);
        const label = compactBindingLabel(activeLayerBindings?.[k.index], k.index);
        const baseStyle = keyStyleInHalf(k, halfOriginX);

        return (
          <button
            key={k.index}
            type="button"
            data-cornix-keycap={String(k.index)}
            data-keycap-half={half}
            onClick={() => onSelectPosition?.(k.index)}
            aria-label={
              isEncoderPos && encoder
                ? `Cornix key ${k.index} (${half} EC11 encoder push: ${encoder.pushDefaultLabel})`
                : `Cornix key ${k.index}`
            }
            className={`absolute rounded-[5px] flex items-center justify-center font-mono text-[7.5px] font-medium transition-colors ${
              onSelectPosition ? "cursor-pointer" : "cursor-default"
            } ${
              isSelected
                ? "bg-[#FC4C01] text-white border border-[#FC4C01]"
                : "bg-[#f3f4f6] dark:bg-[#2a2d34] text-zinc-800 dark:text-zinc-200 border border-black/15 dark:border-white/15"
            }`}
            style={{
              ...baseStyle,
              transform: supports3d
                ? `${baseStyle.transform ? `${baseStyle.transform} ` : ""}translateZ(5px)`
                : baseStyle.transform,
              boxShadow: isSelected
                ? "0 2px 0 #b53500, 0 4px 10px rgba(252,76,1,0.4)"
                : "0 2px 0 rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.22)",
            }}
          >
            {!isEncoderPos && <span className="truncate px-0.5">{label}</span>}
          </button>
        );
      })}

      {/* Raised 24 mm EC11 machined rotary encoder knob */}
      {encoder && (() => {
        const encKey = cornixLpBoard.keys[encoder.positionIndex];
        const cx = (encKey.x - halfOriginX + 0.25 + encKey.width / 2) * UNIT_PX;
        const cy = (encKey.y + 0.25 + encKey.height / 2) * UNIT_PX;
        const knobDiameter = Math.round(UNIT_PX * 0.92);

        return (
          <div
            role="img"
            data-encoder={half}
            aria-label={`${
              half === "left" ? "Left" : "Right"
            } EC11 rotary encoder knob (24 mm height): CW ${
              encoder.defaultBindings.cwLabel
            }, CCW ${encoder.defaultBindings.ccwLabel}, push ${
              encoder.pushDefaultLabel
            }`}
            className="pointer-events-none absolute rounded-full flex items-center justify-center"
            style={{
              left: `${cx - knobDiameter / 2}px`,
              top: `${cy - knobDiameter / 2}px`,
              width: `${knobDiameter}px`,
              height: `${knobDiameter}px`,
              transformStyle: supports3d ? "preserve-3d" : undefined,
              transform: supports3d
                ? `translateZ(${5 + KNOB_PROTRUSION_PX}px)`
                : undefined,
              background:
                "radial-gradient(circle at 35% 30%, #f4f6f9 0%, #aeb6c3 52%, #59606d 100%)",
              border: "1.5px solid #fc4c01",
              boxShadow:
                "0 5px 10px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.8)",
            }}
          >
            {/* Indicator notch + label */}
            <div className="w-3.5 h-3.5 rounded-full bg-zinc-800/85 border border-white/25 flex items-center justify-center">
              <span className="font-mono text-[6.5px] font-bold text-[#FC4C01]">
                {half === "left" ? "VOL" : "PG"}
              </span>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/**
 * Self-contained CSS 3D Cornix LP hardware preview (6063 CNC aluminium halves,
 * 50-position keycap/encoder grid, 24 mm EC11 knobs, and 0/6/12/18/24° tenting).
 * Requires zero WebGL or external assets and degrades gracefully to a flat layout if CSS 3D is unsupported.
 */
export function CornixCase3D({
  defaultTentingAngle = 12,
  selectedPosition,
  onSelectPosition,
  activeLayerBindings,
}: CornixCase3DProps) {
  const [tentingAngle, setTentingAngle] =
    useState<CornixTentingAngle>(defaultTentingAngle);
  const [pitch, setPitch] = useState(34);
  const [yaw, setYaw] = useState(0);
  const [supports3d] = useState<boolean>(() => detectCss3dSupport());

  const dragRef = useRef<{
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
  } | null>(null);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (typeof e.currentTarget.setPointerCapture === "function") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events without an active pointer.
      }
    }
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yaw,
      startPitch: pitch,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (e.buttons === 0) {
      dragRef.current = null;
      return;
    }
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextYaw = Math.max(
      -50,
      Math.min(50, Math.round(dragRef.current.startYaw + dx * 0.35))
    );
    const nextPitch = Math.max(
      10,
      Math.min(68, Math.round(dragRef.current.startPitch - dy * 0.3))
    );
    setYaw(nextYaw);
    setPitch(nextPitch);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (
      typeof e.currentTarget.hasPointerCapture === "function" &&
      typeof e.currentTarget.releasePointerCapture === "function"
    ) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if pointer capture was already released.
      }
    }
    dragRef.current = null;
  };

  const handleLostPointerCapture = () => {
    dragRef.current = null;
  };

  return (
    <div
      role="region"
      aria-label="Cornix LP 3D case preview"
      data-board="cornix-lp"
      data-tenting-angle={String(tentingAngle)}
      data-render-mode={supports3d ? "css-3d" : "flat-fallback"}
      data-camera-pitch={String(pitch)}
      data-camera-yaw={String(yaw)}
      className="w-full max-w-4xl rounded-2xl bg-surface/90 border border-border p-4 flex flex-col gap-3 text-xs"
    >
      {/* Controls Bar: Tenting Angle (0 / 6 / 12 / 18 / 24 deg) + Accessible Orbit Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mr-1">
            Tenting
          </span>
          {CORNIX_TENTING_ANGLES.map((angle) => {
            const active = tentingAngle === angle;
            return (
              <button
                key={angle}
                type="button"
                data-tenting-option={String(angle)}
                aria-pressed={active}
                aria-label={`Tenting ${angle} degrees`}
                onClick={() => setTentingAngle(angle)}
                className={`h-7 px-2.5 rounded-lg border font-mono text-[11px] transition-colors ${
                  active
                    ? "bg-[#FC4C01] border-[#FC4C01] text-white font-semibold"
                    : "bg-recess border-border text-foreground hover:bg-muted"
                }`}
              >
                {angle}°
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            aria-label="Orbit yaw left"
            onClick={() => setYaw((y) => Math.max(-50, y - 10))}
            className="h-7 px-2 rounded-lg bg-recess border border-border font-mono text-[11px] text-foreground hover:bg-muted"
          >
            Yaw −
          </button>
          <button
            type="button"
            aria-label="Orbit yaw right"
            onClick={() => setYaw((y) => Math.min(50, y + 10))}
            className="h-7 px-2 rounded-lg bg-recess border border-border font-mono text-[11px] text-foreground hover:bg-muted"
          >
            Yaw +
          </button>
          <button
            type="button"
            aria-label="Tilt pitch down"
            onClick={() => setPitch((p) => Math.max(10, p - 8))}
            className="h-7 px-2 rounded-lg bg-recess border border-border font-mono text-[11px] text-foreground hover:bg-muted"
          >
            Pitch −
          </button>
          <button
            type="button"
            aria-label="Tilt pitch up"
            onClick={() => setPitch((p) => Math.min(68, p + 8))}
            className="h-7 px-2 rounded-lg bg-recess border border-border font-mono text-[11px] text-foreground hover:bg-muted"
          >
            Pitch +
          </button>
          <button
            type="button"
            aria-label="Reset 3D view"
            onClick={() => {
              setPitch(34);
              setYaw(0);
              setTentingAngle(defaultTentingAngle);
            }}
            className="h-7 px-2.5 rounded-lg bg-recess border border-border text-[11px] text-muted-foreground hover:text-foreground"
          >
            Reset
          </button>
        </div>
      </div>

      {/* 3D Viewport Stage */}
      <div
        data-cornix-3d-stage
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handleLostPointerCapture}
        className="relative w-full min-h-[250px] py-7 px-4 rounded-xl bg-recess border border-border flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
        style={{
          perspective: supports3d ? "1100px" : undefined,
        }}
      >
        <div
          className="flex items-center justify-center gap-6"
          style={{
            transformStyle: supports3d ? "preserve-3d" : undefined,
            transform: supports3d
              ? `rotateX(${pitch}deg) rotateZ(${yaw}deg)`
              : undefined,
            transition: dragRef.current ? undefined : "transform 160ms ease-out",
          }}
        >
          <HalfCase3D
            half="left"
            keys={LEFT_HALF_KEYS}
            tentingAngle={tentingAngle}
            supports3d={supports3d}
            selectedPosition={selectedPosition}
            onSelectPosition={onSelectPosition}
            activeLayerBindings={activeLayerBindings}
          />
          <HalfCase3D
            half="right"
            keys={RIGHT_HALF_KEYS}
            tentingAngle={tentingAngle}
            supports3d={supports3d}
            selectedPosition={selectedPosition}
            onSelectPosition={onSelectPosition}
            activeLayerBindings={activeLayerBindings}
          />
        </div>
      </div>

      {/* Hardware Provenance & Spec Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
        <span>
          {cornixLpBoard.split.case.material} · {cornixLpBoard.split.case.widthMm}×
          {cornixLpBoard.split.case.depthMm}×{cornixLpBoard.split.case.heightMm} mm (
          {cornixLpBoard.split.case.heightWithEncoderMm} mm w/ EC11) · ~
          {cornixLpBoard.split.case.weightGramsPerHalf} g/half
        </span>
        <span>
          Tent {tentingAngle}° · Pitch {pitch}° · Yaw {yaw}°
        </span>
      </div>
    </div>
  );
}
