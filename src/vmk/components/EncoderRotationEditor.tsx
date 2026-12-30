import { useCallback, useEffect, useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import type { BoardEncoderSpec } from "../boards";
import type {
  FirmwareBackend,
  FirmwareBackendCapabilities,
} from "../backends/types";
import { formatRynkKeyActionSummary } from "../rynk/adapter";
import type { EncoderAction, KeyAction } from "../rynk/loader";
import { RynkActionEditor } from "./RynkActionEditor";

export interface EncoderRotationEditorProps {
  /** Board specification of the selected encoder. */
  encoder: BoardEncoderSpec;
  /** Encoder index the firmware uses for its Rynk encoder commands. */
  encoderId: number;
  layerIndex: number;
  layerName?: string;
  backend: FirmwareBackend;
  capabilities: FirmwareBackendCapabilities;
  deviceLocked: boolean;
  guardEnabled?: boolean;
  onRequestUnlock?: () => void;
}

type Direction = "clockwise" | "counter_clockwise";

/**
 * Live editor for the clockwise / counter-clockwise actions of one rotary
 * encoder. The push switch of the encoder is an ordinary matrix key and stays
 * in the key editor; this panel covers the two rotation directions that no
 * matrix position can express.
 */
export const EncoderRotationEditor = ({
  encoder,
  encoderId,
  layerIndex,
  layerName,
  backend,
  capabilities,
  deviceLocked,
  guardEnabled,
  onRequestUnlock,
}: EncoderRotationEditorProps) => {
  const [action, setAction] = useState<EncoderAction | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Direction | null>(null);

  const read = backend.getRynkEncoderAction;
  const write = backend.setRynkEncoderAction;

  useEffect(() => {
    let cancelled = false;
    setAction(null);
    setLoadError(null);
    setEditing(null);
    if (!read) return;
    read
      .call(backend, layerIndex, encoderId)
      .then((loaded) => {
        if (!cancelled) setAction(loaded);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to read encoder action");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [backend, read, layerIndex, encoderId]);

  const update = useCallback(
    (direction: Direction, next: KeyAction) => {
      if (!action || !write) return;
      const previous = action;
      const updated: EncoderAction = { ...action, [direction]: next };
      setAction(updated);
      write
        .call(backend, layerIndex, encoderId, updated)
        .catch((err: unknown) => {
          setAction(previous);
          setLoadError(err instanceof Error ? err.message : "Failed to write encoder action");
        });
    },
    [action, backend, encoderId, layerIndex, write]
  );

  if (!read || !write) return null;

  const rows: Array<{ direction: Direction; label: string; icon: JSX.Element }> = [
    { direction: "clockwise", label: "CW", icon: <RotateCw className="w-3 h-3" /> },
    { direction: "counter_clockwise", label: "CCW", icon: <RotateCcw className="w-3 h-3" /> },
  ];

  const editingAction =
    editing && action ? (editing === "clockwise" ? action.clockwise : action.counter_clockwise) : undefined;

  return (
    <section
      className="mb-3 rounded-lg border border-border bg-surface p-3"
      data-encoder-id={encoderId}
      data-encoder-side={encoder.side}
    >
      <header className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium">
          {encoder.side === "left" ? "Left" : "Right"} encoder rotation
          <span className="ml-2 font-normal opacity-70">
            {encoder.pins} · {encoder.triggersPerRotation} detents/rev
            {layerName ? ` · ${layerName}` : ""}
          </span>
        </div>
      </header>

      {loadError ? (
        <p className="mt-2 text-xs text-red-400">{loadError}</p>
      ) : action == null ? (
        <p className="mt-2 text-xs opacity-65">Reading encoder actions...</p>
      ) : (
        <div className="mt-2 space-y-1">
          {rows.map(({ direction, label, icon }) => (
            <div
              key={direction}
              className="flex items-center justify-between gap-2 text-xs"
              data-encoder-direction={direction}
            >
              <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase opacity-80">
                {icon}
                {label}
              </span>
              <span className="flex-1 truncate text-right font-mono text-[11px]">
                {formatRynkKeyActionSummary(action[direction])}
              </span>
              <button
                type="button"
                className="rounded-md border border-border px-2 py-0.5 text-[11px] hover:text-foreground"
                aria-label={`Edit ${label} action`}
                onClick={() => setEditing(editing === direction ? null : direction)}
              >
                {editing === direction ? "Close" : "Edit"}
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && editingAction ? (
        <div className="mt-3 border-t border-border pt-3">
          <RynkActionEditor
            action={editingAction}
            layers={[{ id: layerIndex, name: layerName ?? `Layer ${layerIndex}` }]}
            capabilities={capabilities}
            deviceLocked={deviceLocked}
            guardEnabled={guardEnabled}
            onRequestUnlock={onRequestUnlock}
            onActionChanged={(next) => update(editing, next)}
          />
        </div>
      ) : null}
    </section>
  );
};
