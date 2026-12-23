import { cornixLpBoard } from "../boards/cornix";

export interface CornixHardwareOverlayProps {
  oneU: number;
  canvasWidth: number;
  canvasHeight: number;
  activeLayerName?: string;
}

/**
 * Top-view 6063 CNC anodised aluminium split case backdrop for Cornix LP (142 x 91 x 15 mm per half),
 * drawn in 1u key-pitch coordinates (1u = 19.05 mm MX spacing) with recessed FR4 switch plates
 * and inner controller/encoder bays around the real 3u alpha gap.
 */
export function CornixCaseBackdrop({
  oneU,
  canvasWidth,
  canvasHeight,
}: {
  oneU: number;
  canvasWidth: number;
  canvasHeight: number;
}) {
  const W = canvasWidth * oneU;
  const H = canvasHeight * oneU;
  const u = (val: number) => val * oneU;

  // Cornix LP halves mirror across x = 7.25u (left cols 0..6, right cols 8.5..14.5; encoders at 6.0 and 7.5).
  const L = (x: number, y: number) => `${u(x)} ${u(y)}`;
  const R = (x: number, y: number) => `${u(14.5 - x)} ${u(y)}`;

  const buildOuterPath = (pt: (x: number, y: number) => string) =>
    [
      `M ${pt(-0.24, 0.42)}`,
      `Q ${pt(-0.24, 0.22)} ${pt(-0.04, 0.22)}`,
      `L ${pt(1.86, 0.22)}`,
      `L ${pt(2.04, 0.02)}`,
      `L ${pt(2.86, 0.02)}`,
      `L ${pt(2.98, -0.22)}`,
      `L ${pt(4.02, -0.22)}`,
      `L ${pt(4.14, 0.02)}`,
      `L ${pt(5.06, 0.22)}`,
      `L ${pt(6.94, 0.22)}`,
      `Q ${pt(7.14, 0.22)} ${pt(7.14, 0.42)}`,
      `L ${pt(7.14, 3.38)}`,
      `Q ${pt(7.14, 3.62)} ${pt(7.02, 3.84)}`,
      `L ${pt(6.66, 5.04)}`,
      `Q ${pt(6.56, 5.28)} ${pt(6.32, 5.20)}`,
      `L ${pt(5.18, 4.86)}`,
      `Q ${pt(4.28, 4.68)} ${pt(3.38, 4.68)}`,
      `L ${pt(2.02, 4.54)}`,
      `L ${pt(1.82, 4.74)}`,
      `L ${pt(-0.04, 4.74)}`,
      `Q ${pt(-0.24, 4.74)} ${pt(-0.24, 4.54)}`,
      `Z`,
    ].join(" ");

  const buildFr4PlatePath = (pt: (x: number, y: number) => string) =>
    [
      `M ${pt(-0.08, 0.48)}`,
      `L ${pt(1.92, 0.48)}`,
      `L ${pt(2.04, 0.20)}`,
      `L ${pt(2.94, 0.20)}`,
      `L ${pt(3.00, -0.06)}`,
      `L ${pt(4.00, -0.06)}`,
      `L ${pt(4.06, 0.20)}`,
      `L ${pt(5.04, 0.44)}`,
      `L ${pt(6.02, 0.44)}`,
      `L ${pt(6.02, 1.92)}`,
      `L ${pt(7.02, 1.92)}`,
      `L ${pt(7.02, 3.12)}`,
      `L ${pt(6.54, 4.94)}`,
      `Q ${pt(6.46, 5.10)} ${pt(6.28, 5.04)}`,
      `L ${pt(5.16, 4.70)}`,
      `Q ${pt(4.26, 4.52)} ${pt(3.40, 4.52)}`,
      `L ${pt(2.02, 4.38)}`,
      `L ${pt(1.84, 4.58)}`,
      `L ${pt(-0.08, 4.58)}`,
      `Z`,
    ].join(" ");

  const screwCoords: ReadonlyArray<[number, number]> = [
    [-0.12, 0.36],
    [6.98, 0.36],
    [-0.12, 4.58],
    [6.98, 3.34],
  ];

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      data-board-backdrop="cornix-lp"
      className="pointer-events-none absolute top-0 left-0 z-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cornix-cnc-alu" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d9dde3" />
          <stop offset="45%" stopColor="#bfc5ce" />
          <stop offset="100%" stopColor="#9aa1ad" />
        </linearGradient>
        <linearGradient id="cornix-cnc-bevel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eef1f5" />
          <stop offset="100%" stopColor="#858c98" />
        </linearGradient>
        <linearGradient id="cornix-fr4-plate" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d2026" />
          <stop offset="100%" stopColor="#121418" />
        </linearGradient>
        <filter
          id="cornix-case-shadow"
          x="-10%"
          y="-10%"
          width="120%"
          height="128%"
        >
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="6"
            floodColor="#000000"
            floodOpacity="0.30"
          />
        </filter>
      </defs>

      {/* Left Half: 6063 CNC Aluminium Body + FR4 Plate + Inner Deck */}
      <g filter="url(#cornix-case-shadow)" data-backdrop-half="left">
        <path
          d={buildOuterPath(L)}
          fill="url(#cornix-cnc-alu)"
          stroke="url(#cornix-cnc-bevel)"
          strokeWidth="1.5"
        />
        <path
          d={buildFr4PlatePath(L)}
          fill="url(#cornix-fr4-plate)"
          stroke="rgba(212, 168, 83, 0.28)"
          strokeWidth="0.9"
        />
        {/* Inner controller & 650 mAh battery bay above left EC11 */}
        <rect
          x={u(6.10)}
          y={u(0.46)}
          width={u(0.90)}
          height={u(1.36)}
          rx={u(0.10)}
          fill="rgba(20, 23, 28, 0.82)"
          stroke="rgba(255, 255, 255, 0.16)"
          strokeWidth="0.8"
        />
        {screwCoords.map(([sx, sy], idx) => (
          <circle
            key={`ls-${idx}`}
            cx={u(sx)}
            cy={u(sy)}
            r={u(0.045)}
            fill="#666d78"
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.5"
          />
        ))}
      </g>

      {/* Right Half: 6063 CNC Aluminium Body + FR4 Plate + Inner Deck */}
      <g filter="url(#cornix-case-shadow)" data-backdrop-half="right">
        <path
          d={buildOuterPath(R)}
          fill="url(#cornix-cnc-alu)"
          stroke="url(#cornix-cnc-bevel)"
          strokeWidth="1.5"
        />
        <path
          d={buildFr4PlatePath(R)}
          fill="url(#cornix-fr4-plate)"
          stroke="rgba(212, 168, 83, 0.28)"
          strokeWidth="0.9"
        />
        {/* Inner peripheral controller & 650 mAh battery bay above right EC11 */}
        <rect
          x={u(7.50)}
          y={u(0.46)}
          width={u(0.90)}
          height={u(1.36)}
          rx={u(0.10)}
          fill="rgba(20, 23, 28, 0.82)"
          stroke="rgba(255, 255, 255, 0.16)"
          strokeWidth="0.8"
        />
        {screwCoords.map(([sx, sy], idx) => (
          <circle
            key={`rs-${idx}`}
            cx={u(14.5 - sx)}
            cy={u(sy)}
            r={u(0.045)}
            fill="#666d78"
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.5"
          />
        ))}
      </g>
    </svg>
  );
}

/**
 * Non-intercepting SVG chrome overlay (`pointer-events-none`) rendering Cornix LP's
 * dual EC11 rotary encoder collars at positions 30 (x=6.0, y=2.0) and 31 (x=7.5, y=2.0)
 * plus split role / CW-CCW function callouts on each inner controller deck.
 */
export function CornixHardwareModules({
  oneU,
  canvasWidth,
  canvasHeight,
}: CornixHardwareOverlayProps) {
  const W = canvasWidth * oneU;
  const H = canvasHeight * oneU;
  const u = (val: number) => val * oneU;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      data-board-overlay="cornix-lp"
      className="pointer-events-none absolute top-0 left-0 z-20 overflow-visible select-none"
    >
      {cornixLpBoard.encoders.map((enc) => {
        const keyPos = cornixLpBoard.keys[enc.positionIndex];
        const cx = u(keyPos.x + keyPos.width / 2);
        const cy = u(keyPos.y + keyPos.height / 2);
        const outerR = u(0.54);
        const innerR = u(0.47);
        const deckCenterX = enc.side === "left" ? u(6.55) : u(7.95);
        const sideTitle = enc.side === "left" ? "Left" : "Right";
        const roleBadge = enc.side === "left" ? "CENTRAL" : "PERIPH";
        const shortCw = enc.side === "left" ? "VOL+" : "PGUP";
        const shortCcw = enc.side === "left" ? "VOL-" : "PGDN";

        return (
          <g
            key={enc.id}
            role="img"
            data-cornix-knob={enc.side}
            aria-label={`${sideTitle} EC11 rotary encoder (position ${enc.positionIndex}): CW ${enc.defaultBindings.cwLabel}, CCW ${enc.defaultBindings.ccwLabel}, push ${enc.pushDefaultLabel}`}
          >
            {/* Inner deck role & rotary silkscreen callout */}
            <text
              x={deckCenterX}
              y={u(0.76)}
              textAnchor="middle"
              fill="#e4e7ec"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize={Math.max(7, Math.round(0.14 * oneU))}
              fontWeight="700"
            >
              {roleBadge}
            </text>
            <text
              x={deckCenterX}
              y={u(1.06)}
              textAnchor="middle"
              fill="#9ca3af"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize={Math.max(6, Math.round(0.125 * oneU))}
            >
              EC11 · 20T
            </text>
            <text
              x={deckCenterX}
              y={u(1.42)}
              textAnchor="middle"
              fill="#fc4c01"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize={Math.max(6, Math.round(0.125 * oneU))}
              fontWeight="700"
            >
              {shortCcw} / {shortCw}
            </text>
            <text
              x={deckCenterX}
              y={u(1.68)}
              textAnchor="middle"
              fill="#cbd5e1"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontSize={Math.max(6, Math.round(0.115 * oneU))}
            >
              #{enc.positionIndex} PUSH
            </text>

            {/* Knurled aluminium collar surrounding the 1u encoder push keycap */}
            <circle
              cx={cx}
              cy={cy}
              r={outerR}
              fill="none"
              stroke="#fc4c01"
              strokeOpacity="0.65"
              strokeWidth={Math.max(1.4, 0.03 * oneU)}
              strokeDasharray={`${0.07 * oneU} ${0.045 * oneU}`}
            />
            <circle
              cx={cx}
              cy={cy}
              r={innerR}
              fill="none"
              stroke="rgba(226, 232, 240, 0.45)"
              strokeWidth="1"
            />
          </g>
        );
      })}
    </svg>
  );
}
