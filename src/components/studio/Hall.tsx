import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  GROUP_LABEL,
  courseByCode,
  courses,
  poseByCode,
  poses,
  sequences,
  type Course,
  type Pose,
} from "@/data/program";
import { useStudio } from "@/lib/studio";
import { clearWalk, peekWalk, requestWalk, useWalkGoal } from "./walk";
import { HeadsetRig } from "./HeadsetRig";
import { useHeadset } from "./headset";
import { clampSpot, pushCircle } from "./space";
import { stick } from "./stick";
import type { ControlsProbe } from "./controls-probe";

const WOOD = "#6b442c";
const WOOD_DARK = "#4a2e1c";
const PLASTER = "#f3ecdf";
const NAVY = "#123056";
const GOLD = "#e2b340";

function makeFloorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#6e4630";
  ctx.fillRect(0, 0, 512, 512);
  const plank = 64;
  for (let y = 0; y < 512; y += plank) {
    ctx.fillStyle = (y / plank) % 2 === 0 ? "#7c5338" : "#65422c";
    ctx.fillRect(0, y + 1, 512, plank - 3);
    ctx.strokeStyle = "rgba(36,18,10,0.45)";
    ctx.strokeRect(0.5, y + 0.5, 511, plank - 2);
    for (let k = 0; k < 3; k += 1) {
      const x = ((y * 3 + k * 170) % 470) + 16;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x, y + plank - 8);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 7);
  texture.anisotropy = 8;
  return texture;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, max: number, limit: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, limit);
}

function makePlaque(course: Course) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#102033";
  ctx.fillRect(0, 0, 640, 400);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, 640, 12);
  ctx.font = "600 26px Georgia, serif";
  ctx.fillStyle = GOLD;
  ctx.fillText(GROUP_LABEL[course.group].toUpperCase(), 36, 58);
  ctx.font = "650 72px Georgia, serif";
  ctx.fillStyle = "#f6f1e6";
  ctx.fillText(course.code, 36, 148);
  ctx.font = "500 30px Georgia, serif";
  ctx.fillStyle = "#d5deea";
  const lines = wrapLines(ctx, course.title, 560, 4);
  lines.forEach((row, index) => ctx.fillText(row, 36, 214 + index * 38));
  ctx.font = "600 24px Georgia, serif";
  ctx.fillStyle = GOLD;
  ctx.fillText(`${course.units} units`, 36, 368);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeSign() {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#102033";
  ctx.fillRect(0, 0, 1280, 640);
  ctx.fillStyle = GOLD;
  ctx.fillRect(80, 86, 160, 8);
  ctx.font = "600 36px Georgia, serif";
  ctx.fillText("NORTHERN ARIZONA UNIVERSITY", 80, 150);
  ctx.font = "650 84px Georgia, serif";
  ctx.fillStyle = "#f6f1e6";
  ctx.fillText("Clinical Mental", 80, 280);
  ctx.fillText("Health Counseling", 80, 380);
  ctx.font = "500 32px Georgia, serif";
  ctx.fillStyle = "#d5deea";
  ctx.fillText("60 units   ·   practicum and internship   ·   a study hall", 80, 500);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Room({ floor, sign }: { floor: THREE.Texture; sign: THREE.Texture }) {
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        userData={{ floor: true }}
        onClick={(event) => {
          event.stopPropagation();
          const dx = event.point.x - event.camera.position.x;
          const dz = event.point.z - event.camera.position.z;
          const len = Math.hypot(dx, dz) || 1;
          const stand = clampSpot(event.point.x - (dx / len) * 0.65, event.point.z - (dz / len) * 0.65);
          const yaw = Math.atan2(-(event.point.x - stand.x), -(event.point.z - stand.z));
          beginWalk(stand.x, stand.z, yaw, event.point.x, event.point.z);
        }}
      >
        <planeGeometry args={[12, 28]} />
        <meshStandardMaterial map={floor} roughness={0.86} metalness={0} />
      </mesh>
      <mesh position={[0, 4.45, 0]}>
        <boxGeometry args={[12, 0.16, 28]} />
        <meshStandardMaterial color="#e6dece" roughness={0.9} />
      </mesh>
      {[-8, -2.6, 2.6, 8].map((z) => (
        <mesh key={z} position={[0, 4.22, z]}>
          <boxGeometry args={[11.4, 0.22, 0.28]} />
          <meshStandardMaterial color={WOOD_DARK} roughness={0.72} />
        </mesh>
      ))}
      <mesh position={[-6.05, 2.2, 0]}>
        <boxGeometry args={[0.24, 4.5, 28]} />
        <meshStandardMaterial color={PLASTER} roughness={0.92} />
      </mesh>
      <mesh position={[-5.9, 0.7, 0]}>
        <boxGeometry args={[0.08, 1.4, 27.4]} />
        <meshStandardMaterial color={NAVY} roughness={0.8} />
      </mesh>
      <mesh position={[6.05, 0.55, 0]}>
        <boxGeometry args={[0.24, 1.1, 28]} />
        <meshStandardMaterial color={NAVY} roughness={0.8} />
      </mesh>
      <mesh position={[6.05, 4.15, 0]}>
        <boxGeometry args={[0.24, 0.7, 28]} />
        <meshStandardMaterial color={PLASTER} roughness={0.9} />
      </mesh>
      {Array.from({ length: 8 }, (_, index) => -12.2 + index * 3.5).map((z) => (
        <mesh key={z} position={[5.95, 2.55, z]}>
          <boxGeometry args={[0.16, 2.5, 0.18]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
      ))}
      <mesh position={[5.72, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[26.6, 2.35]} />
        <meshStandardMaterial
          color="#c5d9ee"
          transparent
          opacity={0.16}
          roughness={0.05}
          metalness={0.1}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 2.2, -13.9]}>
        <boxGeometry args={[12, 4.5, 0.24]} />
        <meshStandardMaterial color={PLASTER} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.7, -13.74]}>
        <boxGeometry args={[11.6, 1.4, 0.08]} />
        <meshStandardMaterial color={NAVY} />
      </mesh>
      <mesh
        position={[0, 2.35, -13.7]}
        onClick={(event) => {
          event.stopPropagation();
          beginWalk(0, -11.15, 0, 0, -13.6);
        }}
        userData={{ sign: true }}
      >
        <planeGeometry args={[5.4, 2.7]} />
        <meshStandardMaterial map={sign} roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.2, 13.9]}>
        <boxGeometry args={[12, 4.5, 0.24]} />
        <meshStandardMaterial color={PLASTER} roughness={0.92} />
      </mesh>
      <group position={[0, 0, 13.55]}>
        <mesh position={[-0.68, 1.25, 0]}>
          <boxGeometry args={[1.15, 2.5, 0.08]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
        <mesh position={[0.68, 1.25, 0]}>
          <boxGeometry args={[1.15, 2.5, 0.08]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
        <mesh position={[-0.08, 1.15, 0.06]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0.08, 1.15, 0.06]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.3} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[2.15, 48]} />
        <meshStandardMaterial color={NAVY} roughness={0.95} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <torusGeometry args={[2.15, 0.025, 8, 48]} />
        <meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 10.55]}>
        <boxGeometry args={[3.2, 0.02, 0.08]} />
        <meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Peaks() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[18, -0.05, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#6d5a42" />
      </mesh>
      <group position={[14.5, 0, -1]}>
        <mesh position={[0, 2.4, 0]}>
          <coneGeometry args={[3.6, 5.4, 6]} />
          <meshStandardMaterial color="#5c7090" flatShading />
        </mesh>
        <mesh position={[0, 4.7, 0]}>
          <coneGeometry args={[1.15, 1.35, 6]} />
          <meshStandardMaterial color="#f4f7fb" flatShading />
        </mesh>
        <mesh position={[3.1, 1.6, 2]}>
          <coneGeometry args={[2.5, 3.5, 6]} />
          <meshStandardMaterial color="#6a7e98" flatShading />
        </mesh>
        <mesh position={[3.1, 3.15, 2]}>
          <coneGeometry args={[0.75, 0.85, 6]} />
          <meshStandardMaterial color="#f4f7fb" flatShading />
        </mesh>
      </group>
      {[
        [11.5, -8],
        [12.2, -4],
        [11.2, 1.5],
        [12.4, 5],
        [11.4, 8.5],
      ].map(([x, z]) => (
        <group key={`${x}-${z}`} position={[x ?? 0, 0, z ?? 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.9, 6]} />
            <meshStandardMaterial color="#4a3424" />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <coneGeometry args={[0.55, 1.5, 7]} />
            <meshStandardMaterial color="#2c4634" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Table() {
  const seats = useRef<THREE.InstancedMesh>(null);
  const backs = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + 0.35;
      dummy.position.set(Math.cos(angle) * 2.28, 0.48, Math.sin(angle) * 2.28);
      dummy.lookAt(0, 0.48, 0);
      dummy.updateMatrix();
      seats.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(
        Math.cos(angle) * 2.28 - Math.cos(angle) * 0.02,
        0.78,
        Math.sin(angle) * 2.28 - Math.sin(angle) * 0.02,
      );
      dummy.translateZ(-0.2);
      dummy.updateMatrix();
      backs.current?.setMatrixAt(i, dummy.matrix);
    }
    if (seats.current) seats.current.instanceMatrix.needsUpdate = true;
    if (backs.current) backs.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.12, 0.16, 0.76, 12]} />
        <meshStandardMaterial color={WOOD_DARK} />
      </mesh>
      <mesh
        position={[0, 0.78, 0]}
        onClick={(event) => {
          event.stopPropagation();
          beginWalk(0, 2.45, 0, 0, 0);
        }}
        userData={{ table: true }}
      >
        <cylinderGeometry args={[1.38, 1.38, 0.1, 32]} />
        <meshStandardMaterial color={WOOD} roughness={0.62} />
      </mesh>
      <mesh position={[-0.15, 0.88, 0.1]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.42, 0.05, 0.3]} />
        <meshStandardMaterial color={NAVY} />
      </mesh>
      <mesh position={[0.28, 0.86, -0.05]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[0.28, 0.06, 0.2]} />
        <meshStandardMaterial color="#8d5a32" />
      </mesh>
      <instancedMesh ref={seats} args={[undefined, undefined, 6]}>
        <boxGeometry args={[0.42, 0.07, 0.42]} />
        <meshStandardMaterial color={WOOD_DARK} />
      </instancedMesh>
      <instancedMesh ref={backs} args={[undefined, undefined, 6]}>
        <boxGeometry args={[0.42, 0.36, 0.06]} />
        <meshStandardMaterial color={WOOD_DARK} />
      </instancedMesh>
    </group>
  );
}

function Lamps() {
  return (
    <group>
      {[-6.2, 0, 6.2].map((z) => (
        <group key={z} position={[0, 4.15, z]}>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.4, 6]} />
            <meshStandardMaterial color="#2a241c" />
          </mesh>
          <mesh position={[0, -0.48, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshStandardMaterial color="#fff4dd" emissive="#ffd7a1" emissiveIntensity={1.6} />
          </mesh>
          <pointLight position={[0, -0.55, 0]} intensity={8} distance={10} color="#ffd7a8" />
        </group>
      ))}
    </group>
  );
}

function Lectern({ pose }: { pose: Pose }) {
  const course = courseByCode(pose.code);
  const texture = useMemo(() => (course ? makePlaque(course) : null), [course]);
  const hoverId = useStudio((state) => state.hoverId);
  const activeCode = useStudio((state) =>
    state.panel?.kind === "course" ? state.panel.code : null,
  );
  const campus = useStudio((state) => state.campus);
  const termId = useStudio((state) => state.termId);
  const count = useStudio(
    (state) => state.materials.filter((item) => item.courseId === pose.code).length,
  );
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!course || !texture) return null;
  const term = sequences[campus].find((item) => item.id === termId);
  const dim = term ? !term.codes.includes(course.code) : false;
  const goalCode = useWalkGoal()?.openCode ?? null;
  const hot = hoverId === course.code || activeCode === course.code || goalCode === course.code;
  const glow = !dim && (count > 0 || Boolean(term));
  return (
    <group position={[pose.x, 0, pose.z]} rotation={[0, pose.rotY, 0]} scale={hot ? 1.04 : 1}>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.32, 0.38, 0.16, 6]} />
        <meshStandardMaterial color={WOOD_DARK} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.14, 0.9, 0.14]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      <group position={[0, 1.12, 0.05]} rotation={[-0.38, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.58, 0.045]} />
          <meshStandardMaterial color={hot ? "#1a3d66" : NAVY} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.82, 0.5]} />
          <meshStandardMaterial map={texture} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.27, 0.03]}>
          <boxGeometry args={[0.92, 0.035, 0.05]} />
          <meshStandardMaterial
            color={hot ? "#ffd978" : GOLD}
            emissive={hot ? GOLD : "#000000"}
            emissiveIntensity={hot ? 0.45 : 0}
            metalness={0.35}
            roughness={0.35}
          />
        </mesh>
      </group>
      {glow ? (
        <mesh position={[0, 1.52, 0]}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshStandardMaterial color="#fff1c9" emissive={GOLD} emissiveIntensity={0.9} />
        </mesh>
      ) : null}
      <mesh
        position={[0, 0.85, 0.1]}
        userData={{ station: course.code }}
        onClick={(event) => {
          event.stopPropagation();
          const studio = useStudio.getState();
          const alreadyThere = peekWalk()?.openCode === course.code || studio.hoverId === course.code;
          if (alreadyThere && studio.mode !== "cinematic") {
            studio.openCourse(course.code);
            return;
          }
          beginWalk(pose.standX, pose.standZ, pose.faceYaw, pose.x, pose.z, course.code);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
          useStudio.getState().setHover(course.code);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          if (useStudio.getState().hoverId === course.code) useStudio.getState().setHover(null);
        }}
      >
        <boxGeometry args={[1.05, 1.55, 0.7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

type OrbitHandle = { target: THREE.Vector3; update: () => void; enabled: boolean };

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function beginWalk(x: number, z: number, yaw: number, lookX: number, lookZ: number, openCode?: string) {
  const studio = useStudio.getState();
  if (studio.mode === "cinematic") studio.setMode("orbit");
  requestWalk({ x, z, yaw, lookX, lookZ, openCode });
}

function Rig({ orbitRef }: { orbitRef: RefObject<OrbitHandle | null> }) {
  const { camera, scene, gl } = useThree();
  const keys = useRef(new Set<string>());
  const injected = useRef(false);
  const yaw = useRef(0);
  const pitch = useRef(-0.05);
  const pos = useRef(new THREE.Vector3(0, 1.64, 12.15));
  const speed = useRef(0);
  const targets = useRef<THREE.Object3D[]>([]);
  const raycaster = useRef(new THREE.Raycaster());
  const direction = useRef(new THREE.Vector3());
  const lastHover = useRef<string | null>(null);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const reduce = useRef(false);
  const prevMode = useRef(useStudio.getState().mode);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const found: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj.userData.station) found.push(obj);
    });
    targets.current = found;
  }, [scene]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (event.code === "Escape") {
        const studio = useStudio.getState();
        if (studio.viewerId) studio.closeViewer();
        else if (studio.panel) studio.closePanel();
        else if (document.pointerLockElement) document.exitPointerLock();
      }
      if (typing || injected.current) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
        event.preventDefault();
      }
      keys.current.add(event.code);
      if (event.code === "KeyE") {
        const id = useStudio.getState().hoverId;
        if (id && useStudio.getState().mode === "fps") useStudio.getState().openCourse(id);
      }
    };
    const up = (event: KeyboardEvent) => {
      if (!injected.current) keys.current.delete(event.code);
    };
    const blur = () => {
      if (!injected.current) keys.current.clear();
    };
    const mouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      if (useStudio.getState().mode !== "fps" || useStudio.getState().panel) return;
      yaw.current -= event.movementX * 0.0022;
      pitch.current = THREE.MathUtils.clamp(
        pitch.current - event.movementY * 0.0022,
        -1.15,
        1.15,
      );
    };
    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      if (useStudio.getState().mode !== "fps") return;
      const ui = (event.target as HTMLElement | null)?.closest("[data-ui]");
      if (ui) return;
      look.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const pointerMove = (event: PointerEvent) => {
      const drag = look.current;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      yaw.current -= dx * 0.005;
      pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.005, -1.15, 1.15);
    };
    const pointerUp = (event: PointerEvent) => {
      if (look.current?.id === event.pointerId) look.current = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("mousemove", mouseMove);
    window.addEventListener("pointerdown", pointerDown);
    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", pointerUp);
    const probe: ControlsProbe = {
      getYaw: () => yaw.current,
      getSpeed: () => speed.current,
      getPos: () => ({ x: pos.current.x, z: pos.current.z }),
      getCam: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }),
      setKeys: (codes) => {
        injected.current = codes.length > 0;
        keys.current = new Set(codes);
        if (codes.length) useStudio.getState().setMode("fps");
      },
      reset: () => {
        pos.current.set(0, 1.64, 9.2);
        yaw.current = 0;
        pitch.current = 0;
        speed.current = 0;
        clearWalk();
      },
    };
    window.__controlsTest = probe;
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", pointerUp);
      if (window.__controlsTest === probe) delete window.__controlsTest;
    };
  }, [gl]);

  useFrame((state, delta) => {
    if (gl.xr.isPresenting) return;
    const dt = Math.min(delta, 0.05);
    const studio = useStudio.getState();
    const lambda = reduce.current ? 28 : 3.4;

    if (prevMode.current !== studio.mode) {
      if (studio.mode === "fps") {
        const dir = camera.getWorldDirection(direction.current);
        const spot = clampSpot(camera.position.x, camera.position.z);
        pos.current.set(spot.x, 1.64, spot.z);
        yaw.current = Math.atan2(-dir.x, -dir.z);
        pitch.current = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
      }
      if (studio.mode === "orbit" && orbitRef.current) {
        const dir = camera.getWorldDirection(direction.current);
        orbitRef.current.target.set(
          camera.position.x + dir.x * 3,
          1.15,
          camera.position.z + dir.z * 3,
        );
        orbitRef.current.update();
      }
      prevMode.current = studio.mode;
    }

    const goal = peekWalk();
    if (orbitRef.current) orbitRef.current.enabled = studio.mode === "orbit" && !goal;

    if (studio.mode === "cinematic" && !goal) {
      if (reduce.current) {
        camera.position.set(6.4, 3.3, 8.6);
      } else {
        const t = state.clock.elapsedTime;
        const angle = t * 0.13;
        camera.position.set(
          Math.sin(angle) * 8.4,
          3.05 + Math.sin(t * 0.25) * 0.12,
          Math.cos(angle) * 7.6,
        );
      }
      camera.lookAt(0, 1.15, -0.4);
      return;
    }

    const arrive = () => {
      const done = peekWalk();
      if (!done) return;
      clearWalk();
      if (done.openCode) useStudio.getState().openCourse(done.openCode);
    };

    if (goal && studio.mode !== "fps") {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.68, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.z, lambda, dt);
      const target = orbitRef.current?.target;
      if (target) {
        target.x = THREE.MathUtils.damp(target.x, goal.lookX, lambda, dt);
        target.y = THREE.MathUtils.damp(target.y, 1.05, lambda, dt);
        target.z = THREE.MathUtils.damp(target.z, goal.lookZ, lambda, dt);
      }
      camera.lookAt(goal.lookX, 1.05, goal.lookZ);
      const dist = Math.hypot(camera.position.x - goal.x, camera.position.z - goal.z);
      if (dist < 0.12) {
        camera.position.set(goal.x, 1.68, goal.z);
        orbitRef.current?.target.set(goal.lookX, 1.05, goal.lookZ);
        orbitRef.current?.update();
        arrive();
      }
      return;
    }

    if (studio.mode !== "fps") return;

    const blocked = Boolean(studio.panel || studio.viewerId);
    let mx = blocked ? 0 : stick.x;
    let mz = blocked ? 0 : stick.y;
    if (!blocked) {
      const held = keys.current;
      if (held.has("KeyW") || held.has("ArrowUp")) mz += 1;
      if (held.has("KeyS") || held.has("ArrowDown")) mz -= 1;
      if (held.has("KeyD") || held.has("ArrowRight")) mx += 1;
      if (held.has("KeyA") || held.has("ArrowLeft")) mx -= 1;
    }
    const mag = Math.hypot(mx, mz);
    if (mag > 1) {
      mx /= mag;
      mz /= mag;
    }
    if (goal && mag > 0.05) clearWalk();
    const active = peekWalk();
    const beforeX = pos.current.x;
    const beforeZ = pos.current.z;
    if (active) {
      pos.current.x = THREE.MathUtils.damp(pos.current.x, active.x, lambda, dt);
      pos.current.z = THREE.MathUtils.damp(pos.current.z, active.z, lambda, dt);
      yaw.current = dampAngle(yaw.current, active.yaw, lambda, dt);
      pitch.current = THREE.MathUtils.damp(pitch.current, -0.12, lambda, dt);
      const dist = Math.hypot(pos.current.x - active.x, pos.current.z - active.z);
      const turn = Math.abs(
        Math.atan2(Math.sin(active.yaw - yaw.current), Math.cos(active.yaw - yaw.current)),
      );
      if (dist < 0.08 && turn < 0.08) {
        pos.current.set(active.x, 1.64, active.z);
        yaw.current = active.yaw;
        arrive();
      }
    } else if (!blocked) {
      const sprint = keys.current.has("ShiftLeft") || keys.current.has("ShiftRight");
      const pace = sprint ? 5.3 : 3.15;
      const facing = yaw.current;
      const fx = -Math.sin(facing);
      const fz = -Math.cos(facing);
      const rx = Math.cos(facing);
      const rz = -Math.sin(facing);
      pos.current.x += (fx * mz + rx * mx) * pace * dt;
      pos.current.z += (fz * mz + rz * mx) * pace * dt;
      pos.current.x = THREE.MathUtils.clamp(pos.current.x, -5.15, 5.15);
      pos.current.z = THREE.MathUtils.clamp(pos.current.z, -12.35, 12.45);
      pushCircle(pos.current, 0, 0, 1.78);
      for (const course of courses) {
        const place = poseByCode[course.code];
        if (place) pushCircle(pos.current, place.x, place.z, 0.72);
      }
    }
    speed.current = Math.hypot(pos.current.x - beforeX, pos.current.z - beforeZ) / dt;
    const moving = speed.current > 0.2 && !reduce.current;
    const bob = moving ? Math.sin(state.clock.elapsedTime * 9) * 0.03 : 0;
    camera.position.set(pos.current.x, 1.64 + bob, pos.current.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;
    camera.rotation.z = 0;
    if (!studio.panel && !studio.viewerId) {
      raycaster.current.set(camera.position, camera.getWorldDirection(direction.current));
      raycaster.current.far = 3.6;
      const hits = raycaster.current.intersectObjects(targets.current, false);
      const id = (hits[0]?.object.userData.station as string | undefined) ?? null;
      if (id !== lastHover.current) {
        lastHover.current = id;
        studio.setHover(id);
      }
    }
  });

  return null;
}

function Marker() {
  const goal = useWalkGoal();
  if (!goal) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[goal.lookX, 0.045, goal.lookZ]}>
      <ringGeometry args={[0.22, 0.36, 28]} />
      <meshBasicMaterial color={GOLD} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  );
}

function Scene() {
  const floor = useMemo(() => makeFloorTexture(), []);
  const sign = useMemo(() => makeSign(), []);
  const orbitRef = useRef<OrbitHandle>(null);
  const mode = useStudio((state) => state.mode);
  const gliding = Boolean(useWalkGoal());
  const presenting = useHeadset().presenting;
  useEffect(
    () => () => {
      floor.dispose();
      sign.dispose();
    },
    [floor, sign],
  );
  return (
    <>
      <color attach="background" args={["#8eafd0"]} />
      <fog attach="fog" args={["#9ebbd4", 26, 54]} />
      <hemisphereLight args={["#d7e7f6", "#6a4a32", 0.95]} />
      <ambientLight intensity={0.28} />
      <directionalLight position={[12, 16, 8]} intensity={2.8} color="#fff4e2" />
      <directionalLight position={[-6, 8, -6]} intensity={0.45} color="#9dbbdb" />
      <Room floor={floor} sign={sign} />
      <Peaks />
      <Table />
      <Lamps />
      {poses.map((pose) => (
        <Lectern key={pose.code} pose={pose} />
      ))}
      <Marker />
      <HeadsetRig />
      <Rig orbitRef={orbitRef} />
      <OrbitControls
        ref={(node) => {
          orbitRef.current = node;
        }}
        enabled={mode === "orbit" && !gliding && !presenting}
        enablePan={false}
        enableDamping={false}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={1.4}
        maxDistance={16}
        target={[0, 1.15, 0]}
      />
    </>
  );
}

export function Hall() {
  return (
    <Canvas
      className="touch-none h-full w-full"
      camera={{ fov: 58, near: 0.08, far: 90, position: [6.4, 3.3, 8.6] }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
    >
      <Scene />
    </Canvas>
  );
}
