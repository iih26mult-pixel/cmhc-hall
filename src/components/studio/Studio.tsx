import { Component, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Chrome } from "@/components/overlay/Chrome";
import { useStudio } from "@/lib/studio";

type BoundaryState = { error: string | null };

class HallBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error: error.message || "The hall could not start." };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="absolute inset-0 grid place-items-center bg-navy p-6 text-center">
          <div className="max-w-md">
            <p className="font-display text-2xl text-cream">The hall could not start.</p>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              The course shelves still work. Your files stay in this browser.
            </p>
            <p className="mt-3 text-xs break-words text-gold">{this.state.error}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const hallReady = typeof window === "undefined" ? null : import("./Hall");

export function Studio() {
  const load = useStudio((state) => state.load);
  const [HallView, setHallView] = useState<ComponentType | null>(null);

  useEffect(() => {
    let alive = true;
    void load();
    void (hallReady ?? import("./Hall")).then((mod) => {
      if (alive) setHallView(() => mod.Hall);
    });
    return () => {
      alive = false;
    };
  }, [load]);

  return (
    <div className="relative h-full min-h-0 w-full">
      <HallBoundary>
        {HallView ? (
          <div className="absolute inset-0">
            <HallView />
          </div>
        ) : (
          <div className="absolute inset-0 bg-navy" />
        )}
      </HallBoundary>
      <Chrome />
    </div>
  );
}
