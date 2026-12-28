export type MaterialKind = "pdf" | "video" | "image" | "file" | "link" | "note";

export type MaterialRecord = {
  id: string;
  courseId: string;
  title: string;
  kind: MaterialKind;
  url?: string;
  note?: string;
  fileName?: string;
  mime?: string;
  blob?: Blob;
  createdAt: number;
};

export type MaterialMeta = Omit<MaterialRecord, "blob"> & { hasBlob: boolean };

export type NewMaterial = {
  courseId: string;
  title: string;
  kind: MaterialKind;
  url?: string;
  note?: string;
  file?: File;
};

const DB_NAME = "cmhc-hall";
const STORE = "materials";
const SEED_KEY = "cmhc-hall-seed-1";

let dbPromise: Promise<IDBDatabase> | null = null;
let memory: MaterialRecord[] | null = null;

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

export function libraryIsMemoryOnly(): boolean {
  return memory !== null;
}

async function ensure(): Promise<void> {
  if (memory) return;
  try {
    await openDb();
  } catch {
    memory = [];
  }
}

function toMeta(record: MaterialRecord): MaterialMeta {
  const { blob: _blob, ...rest } = record;
  return { ...rest, hasBlob: Boolean(record.blob) };
}

export async function listMaterials(): Promise<MaterialMeta[]> {
  await ensure();
  if (memory) return memory.map(toMeta).sort((a, b) => b.createdAt - a.createdAt);
  const db = await openDb();
  const rows = await request(db.transaction(STORE, "readonly").objectStore(STORE).getAll());
  return (rows as MaterialRecord[]).map(toMeta).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getMaterial(id: string): Promise<MaterialRecord | null> {
  await ensure();
  if (memory) return memory.find((row) => row.id === id) ?? null;
  const db = await openDb();
  const row = await request(db.transaction(STORE, "readonly").objectStore(STORE).get(id));
  return (row as MaterialRecord | undefined) ?? null;
}

export async function addMaterial(input: NewMaterial): Promise<MaterialMeta> {
  await ensure();
  const file = input.file;
  const record: MaterialRecord = {
    id: crypto.randomUUID(),
    courseId: input.courseId,
    title: input.title.trim() || file?.name || "Untitled",
    kind: input.kind,
    url: input.url?.trim() || undefined,
    note: input.note,
    fileName: file?.name,
    mime: file?.type || undefined,
    blob: file,
    createdAt: Date.now(),
  };
  if (memory) memory.unshift(record);
  else {
    const db = await openDb();
    await request(db.transaction(STORE, "readwrite").objectStore(STORE).put(record));
  }
  return toMeta(record);
}

export async function removeMaterial(id: string): Promise<void> {
  await ensure();
  if (memory) {
    memory = memory.filter((row) => row.id !== id);
    return;
  }
  const db = await openDb();
  await request(db.transaction(STORE, "readwrite").objectStore(STORE).delete(id));
}

const SEED_NOTE = `This hall is a shelf for the MA in Clinical Mental Health Counseling at Northern Arizona University.

Drop PDFs, slide decks, and videos onto a course, or paste a Canvas, Drive, or YouTube link. Files stay in this browser. Nothing is uploaded.

The North Valley & Tucson sequence is selected to start. Flagstaff is one tap away. The degree is 60 units: the core, EPS 669, a 3-unit elective, and 6 units of EPS 694. EPS 525 (or an equivalent statistics course) is the prerequisite.

The lecterns are ready for the classroom this can become — cases, skills practice, and quizzes — whenever you want to build that next.`;

let seedPromise: Promise<void> | null = null;

export function seedIfEmpty(): Promise<void> {
  if (!seedPromise) seedPromise = seedOnce();
  return seedPromise;
}

async function seedOnce(): Promise<void> {
  await ensure();
  try {
    if (localStorage.getItem(SEED_KEY)) return;
  } catch {
    return;
  }
  const existing = await listMaterials();
  if (existing.length > 0) {
    try {
      localStorage.setItem(SEED_KEY, "1");
    } catch {
      /* ignore */
    }
    return;
  }
  await addMaterial({
    courseId: "EPS 592",
    title: "How this hall works",
    kind: "note",
    note: SEED_NOTE,
  });
  try {
    localStorage.setItem(SEED_KEY, "1");
  } catch {
    /* ignore */
  }
}
