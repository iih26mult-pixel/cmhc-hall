import { create } from "zustand";
import type { CampusId } from "@/data/program";
import {
  addMaterial,
  listMaterials,
  libraryIsMemoryOnly,
  removeMaterial,
  seedIfEmpty,
  type MaterialMeta,
  type NewMaterial,
} from "@/lib/library";

export type PanelState =
  | null
  | { kind: "library" }
  | { kind: "course"; code: string; backToLibrary: boolean };

type StudioState = {
  entered: boolean;
  mode: "cinematic" | "fps" | "orbit";
  campus: CampusId;
  termId: string;
  panel: PanelState;
  hoverId: string | null;
  viewerId: string | null;
  materials: MaterialMeta[];
  ready: boolean;
  notice: string | null;
  load: () => Promise<void>;
  enter: (mode: "fps" | "orbit") => void;
  setMode: (mode: "fps" | "orbit") => void;
  setCampus: (campus: CampusId) => void;
  setTerm: (termId: string) => void;
  setHover: (id: string | null) => void;
  openCourse: (code: string, opts?: { backToLibrary?: boolean }) => void;
  openLibrary: () => void;
  closePanel: () => void;
  openViewer: (id: string) => void;
  closeViewer: () => void;
  addItem: (input: NewMaterial) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const PREFS_KEY = "cmhc-hall-prefs";

function readPrefs(): { campus: CampusId; termId: string } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { campus: "tucson", termId: "all" };
    const parsed = JSON.parse(raw) as { campus?: string; termId?: string };
    return {
      campus: parsed.campus === "flagstaff" ? "flagstaff" : "tucson",
      termId: parsed.termId || "all",
    };
  } catch {
    return { campus: "tucson", termId: "all" };
  }
}

function writePrefs(campus: CampusId, termId: string) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ campus, termId }));
  } catch {
    /* ignore quota / private mode */
  }
}

export const useStudio = create<StudioState>((set, get) => ({
  entered: true,
  mode: "cinematic",
  campus: "tucson",
  termId: "all",
  panel: null,
  hoverId: null,
  viewerId: null,
  materials: [],
  ready: false,
  notice: null,
  load: async () => {
    const prefs = readPrefs();
    await seedIfEmpty();
    const materials = await listMaterials();
    set({
      materials,
      ready: true,
      campus: prefs.campus,
      termId: prefs.termId,
      notice: libraryIsMemoryOnly()
        ? "This browser will keep files only until you leave the page."
        : null,
    });
  },
  refresh: async () => {
    set({ materials: await listMaterials() });
  },
  enter: (mode) => set({ entered: true, mode }),
  setMode: (mode) => set({ mode, entered: true }),
  setCampus: (campus) => {
    writePrefs(campus, "all");
    set({ campus, termId: "all" });
  },
  setTerm: (termId) => {
    const campus = get().campus;
    writePrefs(campus, termId);
    set({ termId });
  },
  setHover: (hoverId) => {
    if (get().hoverId === hoverId) return;
    set({ hoverId });
  },
  openCourse: (code, opts) =>
    set({
      panel: { kind: "course", code, backToLibrary: Boolean(opts?.backToLibrary) },
      entered: true,
    }),
  openLibrary: () => set({ panel: { kind: "library" }, entered: true }),
  closePanel: () => set({ panel: null }),
  openViewer: (viewerId) => set({ viewerId }),
  closeViewer: () => set({ viewerId: null }),
  addItem: async (input) => {
    await addMaterial(input);
    set({ materials: await listMaterials() });
  },
  removeItem: async (id) => {
    await removeMaterial(id);
    set({
      materials: await listMaterials(),
      viewerId: get().viewerId === id ? null : get().viewerId,
    });
  },
}));
