import { useSyncExternalStore } from "react";
import type { WebGLRenderer } from "three";

export type HeadsetState = {
  presenting: boolean;
  note: string | null;
};

const listeners = new Set<() => void>();
let state: HeadsetState = { presenting: false, note: null };
let renderer: WebGLRenderer | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

export function getHeadset() {
  return state;
}

export function setHeadset(next: HeadsetState) {
  state = next;
  emit();
}

export function useHeadset() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

export function registerHeadsetRenderer(gl: WebGLRenderer | null) {
  renderer = gl;
}

type XRSystemLike = {
  isSessionSupported: (mode: string) => Promise<boolean>;
  requestSession: (
    mode: string,
    options?: { optionalFeatures?: string[] },
  ) => Promise<XRSession>;
};

function xrSystem(): XRSystemLike | null {
  const nav = navigator as Navigator & { xr?: XRSystemLike };
  return nav.xr ?? null;
}

export async function enterHeadset() {
  const gl = renderer;
  if (!gl) {
    setHeadset({ presenting: false, note: "The hall is still starting." });
    return;
  }
  const xr = xrSystem();
  if (!xr) {
    setHeadset({
      presenting: false,
      note: "This browser has no headset support. Open the hall in the Quest browser, then press Headset.",
    });
    return;
  }
  let supported = false;
  try {
    supported = await xr.isSessionSupported("immersive-vr");
  } catch {
    supported = false;
  }
  if (!supported) {
    setHeadset({
      presenting: false,
      note: "No VR headset is connected. In the headset browser, open this page and press Headset.",
    });
    return;
  }
  try {
    gl.xr.enabled = true;
    gl.xr.setReferenceSpaceType("local-floor");
    const session = await xr.requestSession("immersive-vr", {
      optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"],
    });
    try {
      await gl.xr.setSession(session);
    } catch {
      try {
        await session.end();
      } catch {
        /* the first session is already closing */
      }
      gl.xr.setReferenceSpaceType("local");
      const again = await xr.requestSession("immersive-vr", {
        optionalFeatures: ["hand-tracking"],
      });
      await gl.xr.setSession(again);
    }
    setHeadset({ presenting: true, note: null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/cancel|dismiss|abort/i.test(message)) {
      setHeadset({ presenting: false, note: null });
      return;
    }
    setHeadset({
      presenting: false,
      note: "The headset did not start. Use the browser inside the headset and press Headset again.",
    });
  }
}

export async function exitHeadset() {
  const session = renderer?.xr.getSession();
  if (!session) {
    setHeadset({ presenting: false, note: null });
    return;
  }
  try {
    await session.end();
  } catch {
    setHeadset({ presenting: false, note: null });
  }
}
