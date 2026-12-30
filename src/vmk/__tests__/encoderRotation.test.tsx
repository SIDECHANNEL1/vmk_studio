// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EncoderRotationEditor } from "../components/EncoderRotationEditor";
import { cornixLpBoard } from "../boards";
import type { FirmwareBackend, FirmwareBackendCapabilities } from "../backends/types";
import type { EncoderAction } from "../rynk/loader";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const caps = {
  protocol: "rynk",
  supportsEncoderActions: true,
  numEncoders: 2,
} as unknown as FirmwareBackendCapabilities;

const encoderAction: EncoderAction = {
  clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } },
  counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
};

function makeBackend() {
  const get = vi.fn(async () => encoderAction);
  const set = vi.fn(async () => {});
  const backend = {
    protocol: "rynk",
    getRynkEncoderAction: get,
    setRynkEncoderAction: set,
  } as unknown as FirmwareBackend;
  return { backend, get, set };
}

describe("EncoderRotationEditor", () => {
  it("reads both rotation directions of the selected encoder", async () => {
    const { backend, get } = makeBackend();
    render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[0]}
        encoderId={0}
        layerIndex={2}
        layerName="V"
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );

    await waitFor(() => expect(get).toHaveBeenCalledWith(2, 0));
    expect(await screen.findByText("CW")).toBeTruthy();
    expect(await screen.findByText("CCW")).toBeTruthy();
    expect(screen.getByText(/Left encoder rotation/)).toBeTruthy();
    expect(screen.getByText(/20 detents\/rev/)).toBeTruthy();
  });

  it("opens the action editor for the chosen direction only", async () => {
    const { backend, set } = makeBackend();
    render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[1]}
        encoderId={1}
        layerIndex={0}
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );

    await screen.findByText("CW");
    fireEvent.click(screen.getByLabelText("Edit CCW action"));
    expect(await screen.findByLabelText("Edit CCW action")).toBeTruthy();
    expect(screen.getByText("Close")).toBeTruthy();
    expect(set).not.toHaveBeenCalled();
  });

  it("hides itself when the firmware has no encoder commands", async () => {
    const backend = { protocol: "rynk" } as unknown as FirmwareBackend;
    const { container } = render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[0]}
        encoderId={0}
        layerIndex={0}
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );
    expect(container.innerHTML).toBe("");
  });
});
