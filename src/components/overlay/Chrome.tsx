import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Footprints,
  Glasses,
  Library,
  Link2,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import {
  GROUP_LABEL,
  courseByCode,
  courses,
  neighbor,
  poseByCode,
  sequences,
  termsFor,
  type CampusId,
  type Course,
} from "@/data/program";
import { getMaterial, type MaterialKind, type MaterialMeta } from "@/lib/library";
import { useStudio } from "@/lib/studio";
import { clearStick, setStick } from "@/components/studio/stick";
import { requestWalk, useWalkGoal } from "@/components/studio/walk";
import { enterHeadset, exitHeadset, useHeadset } from "@/components/studio/headset";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium";
const btnGold = `${btn} bg-gold text-ink`;
const btnQuiet = `${btn} border border-cream/25 bg-navy/70 text-cream`;

function chooseMode(): "fps" | "orbit" {
  const coarse =
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 800;
  return coarse ? "orbit" : "fps";
}

function requestLock() {
  const canvas = document.querySelector("canvas");
  if (!canvas) return;
  try {
    const result = canvas.requestPointerLock();
    if (result && typeof (result as Promise<void>).catch === "function") {
      (result as Promise<void>).catch(() => undefined);
    }
  } catch {
    /* pointer lock is optional */
  }
}

function walkTo(code: string) {
  const pose = poseByCode[code];
  if (!pose) return;
  requestWalk({
    x: pose.standX,
    z: pose.standZ,
    yaw: pose.faceYaw,
    lookX: pose.x,
    lookZ: pose.z,
  });
}

function kindOfFile(file: File): MaterialKind {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return "pdf";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "image";
  return "file";
}

function TermRail() {
  const campus = useStudio((state) => state.campus);
  const termId = useStudio((state) => state.termId);
  const setCampus = useStudio((state) => state.setCampus);
  const setTerm = useStudio((state) => state.setTerm);
  const terms = sequences[campus];
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["tucson", "North Valley & Tucson"],
            ["flagstaff", "Flagstaff"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            className={campus === id ? btnGold : btnQuiet}
            onClick={() => setCampus(id as CampusId)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          className={`shrink-0 ${termId === "all" ? btnGold : btnQuiet}`}
          onClick={() => setTerm("all")}
        >
          All courses
        </button>
        {terms.map((term) => (
          <button
            key={term.id}
            className={`shrink-0 ${termId === term.id ? btnGold : btnQuiet}`}
            onClick={() => setTerm(term.id)}
          >
            {term.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const move = (clientX: number, clientY: number) => {
    const node = base.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setStick(dx, -dy);
  };
  return (
    <div
      ref={base}
      data-ui
      className="absolute bottom-6 left-4 z-20 size-28 touch-none rounded-full border border-cream/30 bg-navy/70 sm:hidden"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          move(event.clientX, event.clientY);
        }
      }}
      onPointerUp={() => clearStick()}
      onPointerCancel={() => clearStick()}
    >
      <span className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold" />
    </div>
  );
}

function openShelf(code: string) {
  const studio = useStudio.getState();
  if (studio.mode === "cinematic") studio.setMode("orbit");
  walkTo(code);
  studio.openCourse(code);
}

function CourseDock() {
  const materials = useStudio((state) => state.materials);
  const campus = useStudio((state) => state.campus);
  const termId = useStudio((state) => state.termId);
  const active = useStudio((state) => (state.panel?.kind === "course" ? state.panel.code : null));
  const term = sequences[campus].find((item) => item.id === termId);
  const list = courses.filter((course) => !term || term.codes.includes(course.code));
  return (
    <>
      <nav
        data-ui
        className="pointer-events-auto absolute top-36 bottom-16 left-3 z-20 hidden w-72 flex-col overflow-hidden rounded-2xl border border-gold/40 bg-navy/92 sm:flex"
      >
        <p className="px-3 pt-3 text-xs font-medium tracking-[0.16em] text-gold uppercase">
          MA Clinical Mental Health Counseling
        </p>
        <p className="font-display px-3 pb-2 text-lg text-cream">Every course</p>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {list.map((course) => {
            const count = materials.filter((item) => item.courseId === course.code).length;
            const on = active === course.code;
            return (
              <li key={course.code}>
                <button
                  className={`mb-1 flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-left ${on ? "bg-gold text-ink" : "text-cream"}`}
                  onClick={() => openShelf(course.code)}
                >
                  <span className={`w-20 shrink-0 text-xs font-medium ${on ? "text-ink" : "text-gold"}`}>
                    {course.code}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{course.title}</span>
                  <span className="text-xs">{count > 0 ? count : ""}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div
        data-ui
        className="pointer-events-auto absolute right-0 bottom-14 left-0 z-20 flex gap-2 overflow-x-auto px-3 sm:hidden"
      >
        {list.map((course) => (
          <button
            key={course.code}
            className={`shrink-0 ${active === course.code ? btnGold : btnQuiet}`}
            onClick={() => openShelf(course.code)}
          >
            {course.code}
          </button>
        ))}
      </div>
    </>
  );
}

function Hud() {
  const mode = useStudio((state) => state.mode);
  const setMode = useStudio((state) => state.setMode);
  const panel = useStudio((state) => state.panel);
  const hoverId = useStudio((state) => state.hoverId);
  const materials = useStudio((state) => state.materials);
  const openLibrary = useStudio((state) => state.openLibrary);
  const notice = useStudio((state) => state.notice);
  const hover = hoverId ? courseByCode(hoverId) : null;
  const goal = useWalkGoal();
  const headset = useHeadset();
  const shelves = new Set(materials.map((item) => item.courseId)).size;
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <header
        data-ui
        className="pointer-events-auto flex flex-col gap-3 bg-navy/80 p-3 sm:p-4"
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-xl leading-none text-cream sm:text-2xl">CMHC Hall</h1>
            <p className="mt-1 text-xs text-mist">
              {shelves} {shelves === 1 ? "shelf" : "shelves"} · {materials.length}{" "}
              {materials.length === 1 ? "item" : "items"}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 gap-2">
            <button
              className={headset.presenting ? btnGold : btnQuiet}
              aria-label={headset.presenting ? "Exit VR headset" : "Enter VR headset"}
              onClick={() => {
                if (headset.presenting) void exitHeadset();
                else void enterHeadset();
              }}
            >
              <Glasses className="size-4" aria-hidden />
              <span className="hidden sm:inline">{headset.presenting ? "Exit headset" : "Headset"}</span>
            </button>
            <button className={btnQuiet} onClick={() => openLibrary()}>
              <Library className="size-4" aria-hidden />
              <span className="hidden sm:inline">Library</span>
            </button>
            <button
              className={btnQuiet}
              onClick={() => {
                if (mode === "cinematic") setMode("orbit");
                else if (mode === "orbit") {
                  setMode("fps");
                  requestLock();
                } else setMode("orbit");
              }}
            >
              {mode === "fps" ? (
                <Compass className="size-4" aria-hidden />
              ) : (
                <Footprints className="size-4" aria-hidden />
              )}
              <span className="hidden sm:inline">
                {mode === "fps" ? "Orbit" : mode === "orbit" ? "Wander" : "Look around"}
              </span>
            </button>
          </div>
        </div>
        <TermRail />
      </header>
      {headset.note ? (
        <p className="pointer-events-none mx-auto mt-2 max-w-lg rounded-full bg-navy/85 px-4 py-2 text-center text-sm text-cream">
          {headset.note}
        </p>
      ) : notice ? (
        <p className="pointer-events-none mx-auto mt-2 max-w-md rounded-full bg-navy/80 px-3 py-1 text-center text-xs text-mist">
          {notice}
        </p>
      ) : null}
      {mode === "fps" && !panel ? (
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2">
          <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-gold" />
          <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gold" />
        </div>
      ) : null}
      {mode === "fps" && !panel ? <Joystick /> : null}
      <p className="pointer-events-none absolute bottom-4 left-1/2 w-[min(100%,36rem)] -translate-x-1/2 px-4 text-center text-sm text-cream">
        {hover ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-navy/85 px-4 py-2">
            <BookOpen className="size-4 text-gold" aria-hidden />
            {hover.code} · {hover.title}
          </span>
        ) : headset.presenting ? (
          <span className="text-cream">
            Stick moves · trigger on a lectern opens it · trigger on the floor jumps
          </span>
        ) : goal?.openCode ? (
          <span className="text-cream">Walking to {goal.openCode}</span>
        ) : goal ? (
          <span className="text-cream">Walking across the hall</span>
        ) : mode === "fps" ? (
          <span className="text-mist">WASD to walk · click the floor · E opens a lectern</span>
        ) : mode === "orbit" ? (
          <span className="text-mist">Drag to look · click a lectern, the table, or the floor</span>
        ) : (
          <span className="text-mist">Click a lectern to walk over to that course</span>
        )}
      </p>
    </div>
  );
}

function MaterialRow({ item }: { item: MaterialMeta }) {
  const openViewer = useStudio((state) => state.openViewer);
  const removeItem = useStudio((state) => state.removeItem);
  const [confirm, setConfirm] = useState(false);
  const Icon =
    item.kind === "video" ? Video : item.kind === "link" ? Link2 : item.kind === "note" ? FileText : BookOpen;
  return (
    <li className="flex items-center gap-2 rounded-xl border border-cream/15 bg-ink/40 px-2 py-2">
      <button className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left" onClick={() => openViewer(item.id)}>
        <Icon className="size-4 shrink-0 text-gold" aria-hidden />
        <span className="truncate text-sm text-cream">{item.title}</span>
      </button>
      {confirm ? (
        <button className={`${btn} bg-gold px-3 text-ink`} onClick={() => removeItem(item.id)}>
          Remove
        </button>
      ) : (
        <button
          className="inline-flex size-11 items-center justify-center rounded-full text-mist"
          aria-label={`Remove ${item.title}`}
          onClick={() => setConfirm(true)}
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  );
}

function AddForm({ courseId }: { courseId: string }) {
  const addItem = useStudio((state) => state.addItem);
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [tab, setTab] = useState<"file" | "link" | "note">("file");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hot, setHot] = useState(false);

  async function storeFile(file: File) {
    if (file.size > 120 * 1024 * 1024) {
      setError("That file is over 120 MB. Link it from Drive instead.");
      return;
    }
    setError(null);
    await addItem({
      courseId,
      title: title.trim() || file.name.replace(/\.[^.]+$/, ""),
      kind: kindOfFile(file),
      file,
    });
    setTitle("");
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (tab === "link") {
      const trimmed = url.trim();
      if (!trimmed) {
        setError("Paste a link first.");
        return;
      }
      const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      try {
        new URL(href);
      } catch {
        setError("That link does not look usable.");
        return;
      }
      await addItem({
        courseId,
        title: title.trim() || href,
        kind: "link",
        url: href,
      });
      setUrl("");
      setTitle("");
      return;
    }
    if (tab === "note") {
      if (!note.trim()) {
        setError("Write a note, or drop a file instead.");
        return;
      }
      await addItem({
        courseId,
        title: title.trim() || "Note",
        kind: "note",
        note: note.trim(),
      });
      setNote("");
      setTitle("");
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={`mt-4 rounded-2xl border border-dashed p-3 ${hot ? "border-gold bg-gold/10" : "border-cream/30"}`}
      onDragOver={(event) => {
        event.preventDefault();
        setHot(true);
      }}
      onDragLeave={() => setHot(false)}
      onDrop={(event) => {
        event.preventDefault();
        setHot(false);
        const file = event.dataTransfer.files?.[0];
        if (file) void storeFile(file);
      }}
    >
      <label className="block text-xs font-medium tracking-wide text-mist uppercase" htmlFor="material-title">
        Title
      </label>
      <input
        id="material-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Week 3 slides, session tape, reading…"
        className="mt-1 min-h-11 w-full rounded-xl border border-cream/20 bg-navy px-3 text-sm text-cream outline-none"
      />
      <div className="mt-3 flex gap-2">
        {(
          [
            ["file", "File"],
            ["link", "Link"],
            ["note", "Note"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? btnGold : btnQuiet}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "file" ? (
        <div className="mt-3">
          <input
            ref={fileRef}
            type="file"
            className="sr-only"
            accept="application/pdf,video/*,image/*,.ppt,.pptx,.doc,.docx"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void storeFile(file);
              event.target.value = "";
            }}
          />
          <button type="button" className={btnQuiet} onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" aria-hidden />
            Choose a PDF, video, or deck
          </button>
          <p className="mt-2 text-xs text-mist">Or drop it here. It never leaves this browser.</p>
        </div>
      ) : null}
      {tab === "link" ? (
        <div className="mt-3 flex flex-col gap-2">
          <label className="sr-only" htmlFor="material-url">
            Link
          </label>
          <input
            id="material-url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Canvas, Drive, or YouTube link"
            className="min-h-11 w-full rounded-xl border border-cream/20 bg-navy px-3 text-sm text-cream outline-none"
          />
          <button className={btnGold} type="submit">
            <Plus className="size-4" aria-hidden />
            Save link
          </button>
        </div>
      ) : null}
      {tab === "note" ? (
        <div className="mt-3 flex flex-col gap-2">
          <label className="sr-only" htmlFor="material-note">
            Note
          </label>
          <textarea
            id="material-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            placeholder="A reminder, a citation, a question for seminar."
            className="w-full rounded-xl border border-cream/20 bg-navy px-3 py-2 text-sm leading-relaxed text-cream outline-none"
          />
          <button className={btnGold} type="submit">
            <Plus className="size-4" aria-hidden />
            Save note
          </button>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-gold">{error}</p> : null}
    </form>
  );
}

function CoursePanel({ course, backToLibrary }: { course: Course; backToLibrary: boolean }) {
  const materials = useStudio((state) => state.materials);
  const campus = useStudio((state) => state.campus);
  const closePanel = useStudio((state) => state.closePanel);
  const openLibrary = useStudio((state) => state.openLibrary);
  const openCourse = useStudio((state) => state.openCourse);
  const setMode = useStudio((state) => state.setMode);
  const mode = useStudio((state) => state.mode);
  const mine = materials.filter((item) => item.courseId === course.code);
  const when = termsFor(course.code, campus);
  const step = (dir: 1 | -1) => {
    const next = neighbor(course.code, dir);
    if (mode === "cinematic") setMode(chooseMode());
    walkTo(next.code);
    openCourse(next.code, { backToLibrary });
  };
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-start gap-3 border-b border-cream/15 px-4 py-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-[0.16em] text-gold uppercase">
            {GROUP_LABEL[course.group]}
            {when.length ? ` · ${when.join(" · ")}` : ""}
          </p>
          <h2 className="font-display mt-1 text-2xl leading-tight text-cream">{course.code}</h2>
          <p className="mt-1 text-sm leading-snug text-mist">{course.title}</p>
        </div>
        <button className="inline-flex size-11 items-center justify-center rounded-full text-cream" onClick={() => (backToLibrary ? openLibrary() : closePanel())} aria-label="Close">
          {backToLibrary ? <ChevronLeft className="size-5" /> : <X className="size-5" />}
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <p className="text-sm leading-relaxed text-cream">{course.blurb}</p>
        <p className="mt-2 text-xs text-mist">{course.units} units</p>
        <button
          className={`${btnQuiet} mt-4`}
          onClick={() => {
            if (mode === "cinematic") setMode(chooseMode());
            walkTo(course.code);
          }}
        >
          <Footprints className="size-4" aria-hidden />
          Stand at this lectern
        </button>
        <h3 className="mt-6 text-sm font-medium text-cream">On this shelf</h3>
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-mist">Nothing here yet. Drop a reading, a clip, or a note.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {mine.map((item) => (
              <MaterialRow key={item.id} item={item} />
            ))}
          </ul>
        )}
        <AddForm courseId={course.code} />
      </div>
      <footer className="flex gap-2 border-t border-cream/15 p-3">
        <button className={`${btnQuiet} flex-1`} onClick={() => step(-1)}>
          <ChevronLeft className="size-4" aria-hidden />
          Previous
        </button>
        <button className={`${btnQuiet} flex-1`} onClick={() => step(1)}>
          Next
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </footer>
    </div>
  );
}

function LibraryPanel() {
  const materials = useStudio((state) => state.materials);
  const closePanel = useStudio((state) => state.closePanel);
  const openCourse = useStudio((state) => state.openCourse);
  const campus = useStudio((state) => state.campus);
  const termId = useStudio((state) => state.termId);
  const [query, setQuery] = useState("");
  const term = sequences[campus].find((item) => item.id === termId);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (term && !term.codes.includes(course.code)) return false;
      if (!q) return true;
      return (
        course.code.toLowerCase().includes(q) ||
        course.title.toLowerCase().includes(q)
      );
    });
  }, [query, term]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-cream/15 px-4 py-4">
        <h2 className="font-display flex-1 text-2xl text-cream">Course shelves</h2>
        <button className="inline-flex size-11 items-center justify-center rounded-full text-cream" aria-label="Close" onClick={() => closePanel()}>
          <X className="size-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <label className="sr-only" htmlFor="course-search">
          Search courses
        </label>
        <input
          id="course-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search EPS 660, ethics, practicum…"
          className="min-h-11 w-full rounded-xl border border-cream/20 bg-navy px-3 text-sm text-cream outline-none"
        />
        <ul className="mt-3 flex flex-col gap-2">
          {list.map((course) => {
            const count = materials.filter((item) => item.courseId === course.code).length;
            return (
              <li key={course.code}>
                <button
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-cream/15 px-3 py-2 text-left"
                  onClick={() => openCourse(course.code, { backToLibrary: true })}
                >
                  <span className="w-24 shrink-0 text-sm font-medium text-gold">{course.code}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-cream">{course.title}</span>
                  <span className="text-xs text-mist">{count || "—"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {list.length === 0 ? <p className="mt-4 text-sm text-mist">No course matches that.</p> : null}
      </div>
    </div>
  );
}

function Panel() {
  const panel = useStudio((state) => state.panel);
  if (!panel) return null;
  const course = panel.kind === "course" ? courseByCode(panel.code) : null;
  return (
    <aside
      data-ui
      className="absolute inset-x-0 bottom-0 z-30 flex h-5/6 flex-col overflow-hidden rounded-t-2xl border border-gold/40 bg-ink text-cream shadow-2xl sm:inset-y-0 sm:left-auto sm:h-auto sm:w-full sm:max-w-md sm:rounded-none"
    >
      {panel.kind === "library" || !course ? (
        <LibraryPanel />
      ) : (
        <CoursePanel course={course} backToLibrary={panel.backToLibrary} />
      )}
    </aside>
  );
}

function youtubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i,
  );
  return match?.[1] ?? null;
}

function frameFor(url: string): string | null {
  const yt = youtubeId(url);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`;
  const drive = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (drive?.[1]) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  if (/\.pdf($|\?)/i.test(url)) return url;
  return null;
}

function Viewer() {
  const viewerId = useStudio((state) => state.viewerId);
  const closeViewer = useStudio((state) => state.closeViewer);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<MaterialKind>("file");
  const [remote, setRemote] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [mime, setMime] = useState<string | null>(null);

  useEffect(() => {
    if (!viewerId) return;
    let revoked: string | null = null;
    let alive = true;
    void getMaterial(viewerId).then((record) => {
      if (!alive || !record) return;
      setTitle(record.title);
      setKind(record.kind);
      setNote(record.note ?? null);
      setMime(record.mime ?? null);
      setRemote(record.url ?? null);
      if (record.blob) {
        const url = URL.createObjectURL(record.blob);
        revoked = url;
        setBlobUrl(url);
      } else {
        setBlobUrl(null);
      }
    });
    return () => {
      alive = false;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [viewerId]);

  if (!viewerId) return null;
  const src = blobUrl || remote;
  const embed = remote ? frameFor(remote) : kind === "pdf" || mime === "application/pdf" ? src : null;
  const video = kind === "video" || (mime ?? "").startsWith("video/");
  const image = kind === "image" || (mime ?? "").startsWith("image/");

  return (
    <div data-ui className="absolute inset-0 z-40 flex flex-col bg-ink/95 p-3 sm:p-6">
      <header className="flex items-center gap-3">
        <h2 className="font-display min-w-0 flex-1 truncate text-xl text-cream">{title}</h2>
        {src && kind !== "note" ? (
          <a className={btnQuiet} href={src} target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" aria-hidden />
            Open
          </a>
        ) : null}
        <button className="inline-flex size-11 items-center justify-center rounded-full text-cream" aria-label="Close viewer" onClick={() => closeViewer()}>
          <X className="size-5" />
        </button>
      </header>
      <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-2xl border border-cream/15 bg-navy">
        {kind === "note" ? (
          <article className="h-full overflow-y-auto p-5 text-base leading-relaxed whitespace-pre-wrap text-cream">
            {note}
          </article>
        ) : video && src ? (
          <video className="h-full w-full" controls src={src} />
        ) : image && src ? (
          <img className="h-full w-full object-contain" alt="" src={src} />
        ) : embed ? (
          <iframe className="h-full w-full" title={title} src={embed} allow="fullscreen" />
        ) : src ? (
          <div className="grid h-full place-items-center p-6 text-center">
            <div>
              <p className="text-cream">This file opens in a new tab.</p>
              <a className={`${btnGold} mt-4`} href={src} target="_blank" rel="noreferrer">
                Open {title}
              </a>
            </div>
          </div>
        ) : (
          <p className="p-6 text-mist">Nothing to show yet.</p>
        )}
      </div>
    </div>
  );
}

export function Chrome() {
  const panel = useStudio((state) => state.panel);
  const viewerId = useStudio((state) => state.viewerId);
  useEffect(() => {
    if ((panel || viewerId) && document.pointerLockElement) document.exitPointerLock();
  }, [panel, viewerId]);
  return (
    <>
      <Hud />
      <CourseDock />
      <Panel />
      <Viewer />
    </>
  );
}
