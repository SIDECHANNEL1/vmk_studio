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

describe("EncoderRotationEditor Rynk writes", () => {
  it("writes the edited direction only and leaves the other direction intact", async () => {
    const store: EncoderAction = {
      clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } },
      counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
    };
    const set = vi.fn(async (layer: number, encoderId: number, next: EncoderAction) => {
      expect(layer).toBe(0);
      expect(encoderId).toBe(1);
      store.clockwise = next.clockwise;
      store.counter_clockwise = next.counter_clockwise;
    });
    const get = vi.fn(async () => ({ ...store }));
    const setBinding = vi.fn(async () => {
      throw new Error("encoder edits must not write key bindings");
    });
    const backend = {
      protocol: "rynk",
      getRynkEncoderAction: get,
      setRynkEncoderAction: set,
      setBinding,
    } as unknown as FirmwareBackend;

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
    fireEvent.click(screen.getByLabelText("Edit CW action"));
    const kind = await screen.findByLabelText("Rynk Action Type");
    fireEvent.change(kind, { target: { value: "consumer" } });

    await waitFor(() => expect(set).toHaveBeenCalledTimes(1));
    expect(set).toHaveBeenCalledWith(0, 1, {
      clockwise: { Single: { Key: { Consumer: "PlayPause" } } },
      counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
    });
    expect(setBinding).not.toHaveBeenCalled();
  });

  it("re-reads the device state when the panel is opened again", async () => {
    let stored: EncoderAction = {
      clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } },
      counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
    };
    const get = vi.fn(async () => ({ ...stored }));
    const backend = {
      protocol: "rynk",
      getRynkEncoderAction: get,
      setRynkEncoderAction: vi.fn(async () => {}),
    } as unknown as FirmwareBackend;

    const first = render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[0]}
        encoderId={0}
        layerIndex={1}
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );
    await waitFor(() => expect(get).toHaveBeenCalledWith(1, 0));
    first.unmount();

    // デバイス側が別経路で書き換わった後でも、開き直せば最新値を読み直す。
    stored = {
      clockwise: { Single: { Key: { Hid: "PageUp" } } },
      counter_clockwise: { Single: { Key: { Hid: "PageDown" } } },
    };
    render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[0]}
        encoderId={0}
        layerIndex={1}
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(get).toHaveBeenLastCalledWith(1, 0);
  });

  it("never writes the encoder push-switch key position", async () => {
    const set = vi.fn(async (layer: number, encoderId: number, action: EncoderAction) => {
      expect(layer).toBe(0);
      expect(encoderId).toBe(0);
      expect(action).toBeTruthy();
    });
    const setBinding = vi.fn(async () => {});
    const backend = {
      protocol: "rynk",
      getRynkEncoderAction: vi.fn(async () => ({
        clockwise: { Single: { Key: { Consumer: "VolumeIncrement" } } },
        counter_clockwise: { Single: { Key: { Consumer: "VolumeDecrement" } } },
      })),
      setRynkEncoderAction: set,
      setBinding,
    } as unknown as FirmwareBackend;

    render(
      <EncoderRotationEditor
        encoder={cornixLpBoard.encoders[0]}
        encoderId={0}
        layerIndex={0}
        backend={backend}
        capabilities={caps}
        deviceLocked={false}
      />
    );
    await screen.findByText("CW");
    fireEvent.click(screen.getByLabelText("Edit CCW action"));
    fireEvent.change(await screen.findByLabelText("Rynk Action Type"), {
      target: { value: "transparent" },
    });

    await waitFor(() => expect(set).toHaveBeenCalledTimes(1));
    expect(set.mock.calls[0][1]).toBe(0);
    expect(setBinding).not.toHaveBeenCalled();
  });
});
