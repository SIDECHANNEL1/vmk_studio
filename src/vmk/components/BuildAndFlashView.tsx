import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CommandJob,
  FirmwareModel,
  JobKind,
  VmkWorkspacePaths,
  VmkWorkspaceStatus,
} from "../types";
import {
  detectBoardFromProductName,
  getBoard,
  listBoards,
  toucan2Board,
  type BoardId,
} from "../boards";
import {
  cancelCommandJob,
  getJobStatus,
  getWorkspaceStatus,
  saveWorkspacePaths,
  startCommandJob,
} from "../api";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Hammer,
  RefreshCw,
  Settings2,
  Square,
  Terminal,
  Upload,
  XCircle,
} from "lucide-react";

interface BuildAndFlashViewProps {
  status: VmkWorkspaceStatus | null;
  customPaths: Partial<VmkWorkspacePaths>;
  firmwareModel?: FirmwareModel | null;
  boardId?: BoardId;
  connectedDeviceName?: string;
  onPathsChanged: (paths: Partial<VmkWorkspacePaths>) => void;
  onRefreshStatus: () => Promise<void>;
}

const INPUT_CLS =
  "h-8 px-2.5 rounded-lg bg-recess border border-border text-xs font-mono text-foreground focus:outline-none focus:border-[#FC4C01]";

export const BuildAndFlashView = ({
  status,
  customPaths,
  firmwareModel,
  boardId,
  connectedDeviceName,
  onPathsChanged,
  onRefreshStatus,
}: BuildAndFlashViewProps) => {
  const detectedBoard = useMemo(() => {
    if (boardId) return getBoard(boardId) ?? toucan2Board;
    if (firmwareModel?.boardId) return getBoard(firmwareModel.boardId) ?? toucan2Board;
    const fromDevice = detectBoardFromProductName(connectedDeviceName);
    if (fromDevice) return fromDevice;
    for (const usbName of status?.usbProducts ?? []) {
      const fromUsb = detectBoardFromProductName(usbName);
      if (fromUsb) return fromUsb;
    }
    return toucan2Board;
  }, [boardId, firmwareModel?.boardId, connectedDeviceName, status?.usbProducts]);

  const [selectedBoardId, setSelectedBoardId] = useState<BoardId>(detectedBoard.id);
  useEffect(() => {
    setSelectedBoardId(detectedBoard.id);
  }, [detectedBoard.id]);

  const activeBoard = getBoard(selectedBoardId) ?? toucan2Board;
  const isToucanExecutionBoard =
    activeBoard.id === "toucan2" &&
    !activeBoard.firmware.contractPendingVerification;
  // フラッシュはボード登録の artifacts があれば実行できる。ビルドとホストテストは
  // Toucan 2 のワークスペースジョブだけが配線済み。
  const flashReady = activeBoard.firmware.build.artifacts.length > 0;
  const artifactNames = useMemo(() => {
    const left = activeBoard.firmware.build.artifacts.find((a) => a.half === "left")?.name;
    const right = activeBoard.firmware.build.artifacts.find((a) => a.half === "right")?.name;
    return left && right ? { left, right } : undefined;
  }, [activeBoard]);

  // 選択中ボードの artifact 名で status を取り直す（親の status は Toucan 2 前提）。
  const [boardStatus, setBoardStatus] = useState<VmkWorkspaceStatus | null>(null);
  const statusPaths = status?.paths;
  const hasStatus = status !== null;
  useEffect(() => {
    // 親が status を取れていない（ブラウザのみ／ブリッジ無し）ときは何もしない。
    if (!artifactNames || !hasStatus) {
      setBoardStatus(null);
      return;
    }
    let cancelled = false;
    getWorkspaceStatus(statusPaths ?? customPaths, artifactNames)
      .then((st) => {
        if (!cancelled) setBoardStatus(st);
      })
      .catch(() => {
        if (!cancelled) setBoardStatus(null);
      });
    return () => {
      cancelled = true;
    };
  }, [artifactNames, statusPaths, customPaths, hasStatus]);
  const ws = boardStatus ?? status;
  const registeredBoards = useMemo(() => listBoards(), []);
  const [showSettings, setShowSettings] = useState(false);
  const [draftPaths, setDraftPaths] = useState<VmkWorkspacePaths>(
    status?.paths ?? {
      firmwareRepoPath: customPaths.firmwareRepoPath || "",
      zmkAppPath: customPaths.zmkAppPath || "",
      westPath: customPaths.westPath || "",
      backupsDir: customPaths.backupsDir || "",
      toolsDir: customPaths.toolsDir || "",
    }
  );
  const [activeJob, setActiveJob] = useState<CommandJob | null>(null);
  const [pendingFlash, setPendingFlash] = useState<{
    half: "left" | "right";
    missingCentralMarkers: boolean;
  } | null>(null);
  const logRef = useRef<HTMLPreElement>(null);
  const refreshRef = useRef(onRefreshStatus);
  refreshRef.current = onRefreshStatus;

  useEffect(() => {
    if (status?.paths) {
      setDraftPaths(status.paths);
    }
  }, [status?.paths]);

  const activeJobId = activeJob?.id;
  const activeJobStatus = activeJob?.status;
  useEffect(() => {
    if (!activeJobId || activeJobStatus !== "running") return;
    let cancelled = false;
    const poll = async () => {
      try {
        const latest = await getJobStatus(activeJobId);
        if (cancelled) return;
        setActiveJob(latest);
        if (latest.status !== "running") {
          refreshRef.current();
          if (latest.status === "succeeded") {
            toast.success(`${latest.kind} succeeded`);
          } else {
            toast.error(`${latest.kind} failed (exit ${latest.exitCode ?? "?"})`);
          }
        }
      } catch {
        // ignore transient poll errors
      }
    };
    poll();
    const timer = window.setInterval(poll, 350);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeJobId, activeJobStatus]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [activeJob?.output]);

  useEffect(() => {
    if (!flashReady) {
      setPendingFlash(null);
    }
  }, [flashReady]);

  const launchJob = async (kind: JobKind, scriptName?: string) => {
    const isFlash = kind === "flash-left" || kind === "flash-right";
    if (isFlash ? !flashReady : !isToucanExecutionBoard) {
      toast.warning(
        isFlash
          ? `${activeBoard.name} has no UF2 artifacts in the board definition`
          : `${activeBoard.name} build and host-test jobs are not wired yet`,
        {
          description: isFlash
            ? "Add the board's build.artifacts entry to flash it from the app."
            : "Select Toucan 2 to run ZMK workspace jobs.",
        }
      );
      return;
    }
    try {
      const job = await startCommandJob({
        kind,
        scriptName,
        paths: status?.paths || customPaths,
        artifactNames: isFlash ? artifactNames : undefined,
      });
      setActiveJob(job);
    } catch (e) {
      toast.error("Failed to start job", {
        description: e instanceof Error ? e.message : String(e),
      });
    }
  };

  const handleFlash = (half: "left" | "right") => {
    if (!ws || !flashReady) return;
    const bl = ws.bootloader;
    if (half === "right" && bl.mounted && bl.detectedHalf === "left") {
      toast.error("Cross-flash blocked", {
        description: `Mounted XIAO-BOOT contains central (LEFT) markers: ${bl.detectedMarkers.join(", ")}`,
      });
      return;
    }
    const missingCentralMarkers =
      half === "left" && bl.mounted && bl.detectedHalf === "right_or_other";
    setPendingFlash({ half, missingCentralMarkers });
  };

  const confirmPendingFlash = async () => {
    if (!pendingFlash) return;
    const { half } = pendingFlash;
    setPendingFlash(null);
    await launchJob(half === "left" ? "flash-left" : "flash-right");
  };

  const isRunning = activeJob?.status === "running";
  const testScripts = (status?.availableScripts || []).filter(
    (s) => s.startsWith("test-") && s !== "test-host.sh"
  );

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Test, Build &amp; Safe Flash
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Host C/Swift tests, west UF2 compilation, SHA-256 verification, and central-marker cross-flash protection.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div
                data-build-board-selector
                className="inline-flex items-center rounded-lg bg-surface p-0.5 border border-border text-xs"
              >
                {registeredBoards.map((b) => {
                  const active = b.id === activeBoard.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      data-build-board-option={b.id}
                      aria-pressed={active}
                      onClick={() => setSelectedBoardId(b.id)}
                      className={`h-7 px-2.5 rounded-md font-medium transition-colors ${
                        active
                          ? "bg-[#FC4C01] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {b.name}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onRefreshStatus()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-surface border border-border text-xs font-medium text-foreground hover:bg-muted"
              >
                <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-surface border border-border text-xs font-medium text-foreground hover:bg-muted"
              >
                <Settings2 className="w-3.5 h-3.5 text-muted-foreground" />
                Paths
              </button>
            </div>
          </div>

          {showSettings && (
            <div className="vmk-card rounded-2xl p-5 space-y-4 text-xs">
              <div className="font-semibold text-foreground">Workspace &amp; Toolchain Paths</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  [
                    ["firmwareRepoPath", "Firmware Repository"],
                    ["zmkAppPath", "ZMK_APP Directory"],
                    ["westPath", "west Binary"],
                    ["backupsDir", "Snapshots & Backups"],
                    ["toolsDir", "Flash Helpers (flash_*_once.py)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex flex-col gap-1">
                    <span className="text-muted-foreground font-medium">{label}</span>
                    <input
                      type="text"
                      value={draftPaths[key]}
                      onChange={(e) =>
                        setDraftPaths({ ...draftPaths, [key]: e.target.value })
                      }
                      className={INPUT_CLS}
                    />
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="h-8 px-3 rounded-lg bg-recess border border-border text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    saveWorkspacePaths(draftPaths);
                    onPathsChanged(draftPaths);
                    setShowSettings(false);
                    toast.success("Workspace paths updated");
                  }}
                  className="h-8 px-3.5 rounded-lg bg-[#FC4C01] text-white font-medium"
                >
                  Save Paths
                </button>
              </div>
            </div>
          )}

          {/* Board-Aware Firmware Contract Banner (for registered RMK/Rynk boards such as Cornix LP) */}
          {activeBoard.firmware.keyboardToml && (
            <section
              data-firmware-contract={activeBoard.id}
              className="vmk-card rounded-2xl p-5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">
                    {activeBoard.name} Firmware Source Contract
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-muted font-mono text-[10px] uppercase text-muted-foreground">
                    {activeBoard.firmware.protocol.toUpperCase()} / RMK
                  </span>
                </div>
                {activeBoard.firmware.contractPendingVerification && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-mono text-[10px]">
                    Sibling firmware contract · not yet on-device verified
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[11px]">
                <div className="p-3 rounded-xl bg-recess border border-border space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Board Target &amp; keyboard.toml
                  </div>
                  <div className="text-foreground">{activeBoard.firmware.boardDir}</div>
                  <div className="text-muted-foreground">
                    {activeBoard.firmware.keyboardToml.rows}×
                    {activeBoard.firmware.keyboardToml.cols} matrix ·{" "}
                    {activeBoard.firmware.keyboardToml.positions} positions ·{" "}
                    {activeBoard.firmware.keyboardToml.numBleProfiles} BLE profiles
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-recess border border-border space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Build Script &amp; UF2 Artifacts
                  </div>
                  <div className="text-foreground">{activeBoard.firmware.build.script}</div>
                  {activeBoard.firmware.build.artifacts.map((art) => (
                    <div key={art.half} className="text-muted-foreground truncate">
                      {art.path} ({art.role}) · {art.checksumPath}
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-recess border border-border space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Flash Script &amp; Split Roles
                  </div>
                  <div className="text-foreground">{activeBoard.firmware.flash.script}</div>
                  <div className="text-muted-foreground">
                    Left: {activeBoard.split.left.role} ({activeBoard.split.left.transports.join("+").toUpperCase()}) · Right:{" "}
                    {activeBoard.split.right.role} ({activeBoard.split.right.transports.join("+").toUpperCase()})
                  </div>
                </div>
              </div>

              {!isToucanExecutionBoard && (
                <div
                  data-contract-execution-guard={activeBoard.id}
                  className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {flashReady ? (
                      <>
                        {activeBoard.name} can be flashed from the app with its own UF2 images (
                        <code className="font-mono">{activeBoard.firmware.flash.script}</code>
                        ). Workspace host tests and UF2 build dispatch (
                        <code className="font-mono">{activeBoard.firmware.build.script}</code>
                        ) stay disabled while {activeBoard.name} is selected, so Toucan 2 jobs
                        never run against another board's checkout. Switch to{" "}
                        <strong>Toucan 2</strong> above to run those jobs.
                      </>
                    ) : (
                      <>
                        Contract preview only: workspace host tests, UF2 build dispatch (
                        <code className="font-mono">{activeBoard.firmware.build.script}</code>
                        ), and artifact inspection/flashing (
                        <code className="font-mono">{activeBoard.firmware.flash.script}</code>
                        ) are disabled while {activeBoard.name} is selected. Switch to{" "}
                        <strong>Toucan 2</strong> above to run active ZMK workspace jobs.
                      </>
                    )}
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Monochrome 4-Tile Hardware Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="vmk-card rounded-2xl p-4 space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Repository
              </div>
              <div className="font-semibold text-sm text-foreground truncate">
                {status?.repoExists
                  ? `${status.gitTag || status.gitBranch} · ${status.gitHead}`
                  : "Not found"}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {status?.dirtyFiles.length
                  ? `${status.dirtyFiles.length} modified file(s)`
                  : "Clean working tree"}
              </div>
            </div>

            <div className="vmk-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>USB Keyboard</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider ${
                    status?.usbKeyboardConnected
                      ? "bg-[#30D158]/15 text-[#30D158]"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {status?.usbKeyboardConnected ? "ONLINE" : "IDLE"}
                </span>
              </div>
              <div className="font-semibold text-sm text-foreground">
                {status?.usbKeyboardConnected ? "Left Half on USB" : "No Left Half on USB"}
              </div>
              <div className="text-[11px] font-mono text-muted-foreground">
                zmk:{status?.zmkAppExists ? "ok" : "missing"} · west:
                {status?.westExists ? "ok" : "missing"}
              </div>
            </div>

            <div className="vmk-card rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>XIAO-BOOT</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider ${
                    status?.bootloader.mounted
                      ? "bg-[#FC4C01]/15 text-[#FC4C01]"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {status?.bootloader.mounted ? "MOUNTED" : "STANDBY"}
                </span>
              </div>
              <div className="font-semibold text-sm text-foreground">
                {status?.bootloader.mounted
                  ? status.bootloader.detectedHalf === "left"
                    ? "Mounted: LEFT"
                    : "Mounted: RIGHT"
                  : "Waiting for Reset"}
              </div>
              <div className="text-[11px] text-muted-foreground truncate">
                {status?.bootloader.mounted
                  ? status.bootloader.boardId || status.bootloader.volumePath
                  : "Double-tap reset on USB to flash"}
              </div>
            </div>

            <div className="vmk-card rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <span>macOS Helper</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider ${
                    status?.helperRunning
                      ? "bg-[#30D158]/15 text-[#30D158]"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {status?.helperRunning ? "ACTIVE" : "OFF"}
                </span>
              </div>
              <div className="font-semibold text-sm text-foreground">
                {status?.helperRunning
                  ? "Running"
                  : status?.helperInstalled
                    ? "Stopped"
                    : "Not Installed"}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground truncate">
                  Pinch &amp; smart zoom
                </span>
                <button
                  type="button"
                  disabled={!isToucanExecutionBoard || isRunning || !status?.repoExists}
                  onClick={() => launchJob("helper-build-install")}
                  className="h-6 px-2 rounded-md bg-recess border border-border text-[11px] font-medium text-foreground hover:border-[#FC4C01] disabled:opacity-35 shrink-0"
                >
                  Rebuild
                </button>
              </div>
            </div>
          </div>

          {/* Step 1 & 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="vmk-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">1. Host Unit Tests</h3>
                </div>
                <button
                  type="button"
                  disabled={!isToucanExecutionBoard || isRunning || !status?.repoExists}
                  onClick={() => launchJob("test-host")}
                  className="h-8 px-3.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 disabled:opacity-35"
                >
                  Run All Host Tests
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Runs C host suites for CG toggle, QMK hold-tap, double-tap, split relay, and Swift helper core.
              </p>
              {testScripts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {testScripts.map((script) => (
                    <button
                      key={script}
                      type="button"
                      disabled={!isToucanExecutionBoard || isRunning}
                      onClick={() => launchJob("test-single", script)}
                      className="h-6 px-2 rounded-md bg-recess border border-border text-muted-foreground hover:text-foreground hover:border-foreground/25 font-mono text-[11px] disabled:opacity-35"
                    >
                      {script}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="vmk-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">2. Build &amp; Verify UF2</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isToucanExecutionBoard || isRunning || !status?.repoExists}
                    onClick={() => launchJob("verify-build")}
                    className="h-8 px-3 rounded-lg bg-recess border border-border text-xs font-medium text-foreground hover:bg-muted disabled:opacity-35"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    disabled={
                      !isToucanExecutionBoard ||
                      isRunning ||
                      !status?.repoExists ||
                      !status?.zmkAppExists
                    }
                    onClick={() => launchJob("build-firmware")}
                    className="h-8 px-3.5 rounded-lg bg-[#FC4C01] text-white text-xs font-medium hover:opacity-90 disabled:opacity-35"
                  >
                    Build Both Halves
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {isToucanExecutionBoard ? (
                  <>
                    Compiles <code>toucan_left_zg_studio.uf2</code> and{" "}
                    <code>toucan_right.uf2</code> via <code>scripts/build.sh</code>{" "}
                    with SHA-256 verification.
                  </>
                ) : (
                  <>
                    Disabled for {activeBoard.name}: backend dispatch currently targets
                    Toucan 2 (<code>scripts/build.sh</code>) rather than{" "}
                    <code>{activeBoard.firmware.build.script}</code>.
                  </>
                )}
              </p>
            </section>
          </div>

          {/* Step 3: Safe Flasher */}
          <section className="vmk-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">
                  3. Half-Guarded UF2 Flasher
                </h3>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                USB bootloader (XIAO-BOOT) · no Live Keymap connection required · preserves keymap &amp; BLE pairings
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {(["left", "right"] as const).map((half) => {
                const art = flashReady ? ws?.artifacts[half] : undefined;
                const contractArtifact = activeBoard.firmware.build.artifacts.find(
                  (a) => a.half === half
                );
                const lastFlash = art?.lastFlash;
                const mismatchWarning =
                  flashReady &&
                  ws?.bootloader.mounted &&
                  ((half === "right" && ws.bootloader.detectedHalf === "left") ||
                    (half === "left" && ws.bootloader.detectedHalf === "right_or_other"));

                return (
                  <div
                    key={half}
                    className={`p-4 rounded-xl bg-recess border space-y-3 ${
                      mismatchWarning ? "border-red-500/70" : "border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">
                          {half === "left" ? "Left Half" : "Right Half"}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {isToucanExecutionBoard
                            ? half === "left"
                              ? "Main keyboard · USB & Bluetooth"
                              : "Trackpad side · Wireless split"
                            : activeBoard.split[half].summary}
                        </div>
                      </div>
                      {art?.exists && lastFlash ? (
                        lastFlash.matchesBuilt ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#30D158]/15 text-[#30D158] text-[10px] font-mono font-semibold whitespace-nowrap shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            Up to date
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FC4C01]/15 text-[#FC4C01] text-[10px] font-mono font-semibold whitespace-nowrap shrink-0">
                            Update available
                          </span>
                        )
                      ) : art?.checksumMatches ? (
                        <span className="inline-flex items-center gap-1 text-[#30D158] text-[11px] font-mono whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          SHA-256 OK
                        </span>
                      ) : null}
                    </div>

                    {!flashReady ? (
                      <div className="text-xs text-muted-foreground">
                        Target artifact{" "}
                        <code className="font-mono">
                          {contractArtifact?.path ?? `${half}.uf2`}
                        </code>{" "}
                        is not inspected or flashed until {activeBoard.name} runtime dispatch
                        is wired.
                      </div>
                    ) : art?.exists ? (
                      <div className="font-mono text-[11px] space-y-0.5 text-muted-foreground">
                        <div className="truncate text-foreground/85">
                          {art.name}.uf2 · {art.bytes?.toLocaleString()} bytes
                        </div>
                        <div className="truncate">Built {art.sha256?.slice(0, 16)}…</div>
                        {lastFlash ? (
                          <div className="truncate">
                            {lastFlash.matchesBuilt
                              ? `Flashed ${lastFlash.flashedAt ? new Date(lastFlash.flashedAt).toLocaleString() : lastFlash.sha256.slice(0, 12)}`
                              : `Installed ${lastFlash.sha256.slice(0, 12)}… · flash to update`}
                          </div>
                        ) : (
                          <div>Not flashed via Studio yet</div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground">
                        Not built yet. Run Build Both Halves first.
                      </div>
                    )}

                    {mismatchWarning && (
                      <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-[11px]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Mounted XIAO-BOOT matches the{" "}
                          <strong>
                            {ws?.bootloader.detectedHalf === "left" ? "LEFT" : "RIGHT"}
                          </strong>{" "}
                          half. Cross-flashing is guarded.
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!flashReady || isRunning || !art?.exists}
                      onClick={() => handleFlash(half)}
                      className={`w-full h-8 rounded-lg font-medium text-xs transition-opacity disabled:opacity-35 ${
                        half === "left"
                          ? "bg-[#FC4C01] text-white hover:opacity-90"
                          : "bg-surface border border-border text-foreground hover:bg-muted"
                      }`}
                    >
                      Flash {half === "left" ? "Left Half" : "Right Half"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Live Job Console */}
      <div className="h-56 bg-surface border-t border-border flex flex-col">
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-border text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Terminal className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="font-medium text-foreground shrink-0">Output</span>
            {activeJob && (
              <>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0 ${
                    activeJob.status === "running"
                      ? "bg-[#FC4C01]/15 text-[#FC4C01]"
                      : activeJob.status === "succeeded"
                        ? "bg-[#30D158]/15 text-[#30D158]"
                        : "bg-red-500/15 text-red-400"
                  }`}
                >
                  {activeJob.status === "succeeded" && <CheckCircle2 className="w-3 h-3" />}
                  {activeJob.status === "failed" && <XCircle className="w-3 h-3" />}
                  {activeJob.status.toUpperCase()}
                </span>
                <code className="font-mono text-[11px] text-muted-foreground truncate">
                  {activeJob.command}
                </code>
              </>
            )}
          </div>
          {isRunning && activeJob && (
            <button
              type="button"
              onClick={async () => {
                await cancelCommandJob(activeJob.id);
                try {
                  const latest = await getJobStatus(activeJob.id);
                  setActiveJob(latest);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1 h-6 px-2.5 rounded-md bg-red-500/15 text-red-400 hover:bg-red-500/25 text-[11px] font-medium shrink-0"
            >
              <Square className="w-3 h-3" />
              Stop
            </button>
          )}
        </div>
        <pre
          ref={logRef}
          className="flex-1 px-4 py-3 font-mono text-[11px] leading-relaxed overflow-auto bg-recess text-foreground/85 whitespace-pre-wrap"
        >
          {activeJob?.output ||
            "Ready. Run a host test, firmware build, or half-guarded flash above."}
        </pre>
      </div>

      <ConfirmDialog
        open={pendingFlash !== null}
        title={pendingFlash?.half === "left" ? "Flash Left Half" : "Flash Right Half"}
        description={
          pendingFlash && ws?.artifacts[pendingFlash.half] ? (
            <div className="space-y-1">
              <p>Start safe single-write flash for this half?</p>
              <p className="font-mono text-[11px] text-foreground/80 truncate">
                {ws.artifacts[pendingFlash.half].name}.uf2 ·{" "}
                {ws.artifacts[pendingFlash.half].sha256?.slice(0, 12)}
              </p>
            </div>
          ) : (
            "Start safe single-write flash for this half?"
          )
        }
        warning={
          pendingFlash?.missingCentralMarkers
            ? "Mounted XIAO-BOOT does not show central (LEFT) markers. Confirm this is the LEFT half before continuing."
            : undefined
        }
        bullets={
          pendingFlash
            ? [
                "Settings partition & BLE bonds are preserved (no settings_reset).",
                `Put the ${pendingFlash.half.toUpperCase()} half into XIAO-BOOT bootloader when ready.`,
                "Do not touch the volume after copy begins.",
              ]
            : undefined
        }
        tone={pendingFlash?.missingCentralMarkers ? "warning" : "default"}
        confirmLabel={
          pendingFlash?.half === "left" ? "Start Left Flash" : "Start Right Flash"
        }
        onConfirm={() => {
          void confirmPendingFlash();
        }}
        onCancel={() => setPendingFlash(null)}
      />
    </div>
  );
};
