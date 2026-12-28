import { useSyncExternalStore } from "react";

export type WalkRequest = {
  x: number;
  z: number;
  yaw: number;
  lookX: number;
  lookZ: number;
  /** Open this course shelf once the walk arrives. */
  openCode?: string;
};

let goal: WalkRequest | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function requestWalk(walk: WalkRequest) {
  goal = walk;
  emit();
}

export function peekWalk() {
  return goal;
}

export function clearWalk() {
  if (!goal) return;
  goal = null;
  emit();
}

export function useWalkGoal() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => goal,
  );
}
