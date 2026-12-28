import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { courseByCode, poseByCode } from "@/data/program";
import { useStudio } from "@/lib/studio";
import { registerHeadsetRenderer, setHeadset, useHeadset } from "./headset";
import { clampSpot } from "./space";

const GOLD = "#e2b340";
const UP = new THREE.Vector3(0, 1, 0);

type Aim =
  | { kind: "station"; code: string; distance: number }
  | { kind: "floor"; point: THREE.Vector3; distance: number }
  | { kind: "seat"; point: THREE.Vector3; distance: number };

function classify(object: THREE.Object3D, point: THREE.Vector3, distance: number): Aim | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (typeof current.userData.station === "string") {
      return { kind: "station", code: current.userData.station, distance };
    }
    if (current.userData.table) return { kind: "seat", point: new THREE.Vector3(0, 0, 2.45), distance };
    if (current.userData.sign) return { kind: "seat", point: new THREE.Vector3(0, 0, -11.15), distance };
    if (current.userData.floor) return { kind: "floor", point: point.clone(), distance };
    current = current.parent;
  }
  return null;
}

function stickAxes(gamepad: Gamepad) {
  const primary = [gamepad.axes[2] || 0, gamepad.axes[3] || 0] as const;
  const fallback = [gamepad.axes[0] || 0, gamepad.axes[1] || 0] as const;
  return Math.hypot(primary[0], primary[1]) >= Math.hypot(fallback[0], fallback[1])
    ? primary
    : fallback;
}

function makeShelfTexture(code: string) {
  const course = courseByCode(code);
  const items = useStudio.getState().materials.filter((item) => item.courseId === code);
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx || !course) return null;
  ctx.fillStyle = "#102033";
  ctx.fillRect(0, 0, 640, 420);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, 640, 10);
  ctx.font = "600 28px Georgia, serif";
  ctx.fillText(course.code, 36, 64);
  ctx.font = "500 26px Georgia, serif";
  ctx.fillStyle = "#f6f1e6";
  const title = course.title.length > 42 ? `${course.title.slice(0, 40)}…` : course.title;
  ctx.fillText(title, 36, 108);
  ctx.font = "500 24px Georgia, serif";
  ctx.fillStyle = "#d5deea";
  if (items.length === 0) {
    ctx.fillText("Nothing on this shelf yet.", 36, 180);
    ctx.fillText("Add files from the computer.", 36, 216);
  } else {
    items.slice(0, 5).forEach((item, index) => {
      const label = item.title.length > 36 ? `${item.title.slice(0, 34)}…` : item.title;
      ctx.fillText(label, 36, 176 + index * 40);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shiftSpace(gl: THREE.WebGLRenderer, x: number, z: number) {
  const space = gl.xr.getReferenceSpace();
  if (!space) return;
  const next = space.getOffsetReferenceSpace(new XRRigidTransform({ x, y: 0, z }));
  gl.xr.setReferenceSpace(next);
}

export function HeadsetRig() {
  const { gl, scene } = useThree();
  const raycaster = useRef(new THREE.Raycaster());
  const head = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const controllers = useRef<THREE.Group[]>([]);
  const hover = useRef<string | null>(null);

  useEffect(() => {
    registerHeadsetRenderer(gl);

    const aimController = (controller: THREE.Group): Aim | null => {
      const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
      const worldQuat = new THREE.Quaternion();
      controller.getWorldQuaternion(worldQuat);
      const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat);
      raycaster.current.set(origin, direction);
      raycaster.current.far = 8;
      const hits = raycaster.current.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const aim = classify(hit.object, hit.point, hit.distance);
        if (!aim) continue;
        const line = controller.children.find((child) => child instanceof THREE.Line);
        if (line) line.scale.z = Math.max(0.3, hit.distance);
        return aim;
      }
      return null;
    };

    const made = [0, 1].map((index) => {
      const controller = gl.xr.getController(index);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0, -1),
        ]),
        new THREE.LineBasicMaterial({ color: GOLD }),
      );
      line.scale.z = 2.4;
      line.raycast = () => undefined;
      const wand = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.016, 0.09),
        new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.4, roughness: 0.32 }),
      );
      wand.position.z = -0.045;
      wand.raycast = () => undefined;
      controller.add(line);
      controller.add(wand);
      const onSelect = () => {
        const aim = aimController(controller);
        if (!aim) return;
        if (aim.kind === "station") {
          useStudio.getState().openCourse(aim.code);
          return;
        }
        const spot = clampSpot(aim.point.x, aim.point.z);
        const cam = gl.xr.getCamera();
        cam.getWorldPosition(head.current);
        shiftSpace(gl, head.current.x - spot.x, head.current.z - spot.z);
      };
      controller.addEventListener("select", onSelect);
      return { controller, onSelect };
    });
    controllers.current = made.map((item) => item.controller);

    const onStart = () => {
      for (const item of made) scene.add(item.controller);
      setHeadset({ presenting: true, note: null });
    };
    const onEnd = () => {
      for (const item of made) scene.remove(item.controller);
      hover.current = null;
      setHeadset({ presenting: false, note: null });
    };
    gl.xr.addEventListener("sessionstart", onStart);
    gl.xr.addEventListener("sessionend", onEnd);
    return () => {
      gl.xr.removeEventListener("sessionstart", onStart);
      gl.xr.removeEventListener("sessionend", onEnd);
      for (const item of made) {
        item.controller.removeEventListener("select", item.onSelect);
        scene.remove(item.controller);
      }
      registerHeadsetRenderer(null);
    };
  }, [gl, scene]);

  useFrame((_, delta) => {
    if (!gl.xr.isPresenting) return;
    const dt = Math.min(delta, 0.05);
    const session = gl.xr.getSession();
    const cam = gl.xr.getCamera();
    cam.getWorldDirection(forward.current);
    forward.current.y = 0;
    if (forward.current.lengthSq() < 1e-6) forward.current.set(0, 0, -1);
    forward.current.normalize();
    right.current.crossVectors(UP, forward.current).normalize();

    let sx = 0;
    let sy = 0;
    if (session) {
      for (const source of session.inputSources) {
        const pad = source.gamepad;
        if (!pad) continue;
        const [x, y] = stickAxes(pad);
        if (Math.hypot(x, y) > Math.hypot(sx, sy)) {
          sx = x;
          sy = y;
        }
      }
    }
    if (Math.hypot(sx, sy) > 0.18) {
      const pace = 2.2 * dt;
      cam.getWorldPosition(head.current);
      const nx = head.current.x + right.current.x * sx * pace + forward.current.x * -sy * pace;
      const nz = head.current.z + right.current.z * sx * pace + forward.current.z * -sy * pace;
      const spot = clampSpot(nx, nz);
      shiftSpace(gl, head.current.x - spot.x, head.current.z - spot.z);
    }

    let found: string | null = null;
    for (const controller of controllers.current) {
      const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
      const worldQuat = new THREE.Quaternion();
      controller.getWorldQuaternion(worldQuat);
      const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat);
      raycaster.current.set(origin, direction);
      raycaster.current.far = 8;
      const hits = raycaster.current.intersectObjects(scene.children, true);
      let aimed = false;
      for (const hit of hits) {
        const aim = classify(hit.object, hit.point, hit.distance);
        if (!aim) continue;
        const line = controller.children.find((child) => child instanceof THREE.Line);
        if (line) line.scale.z = Math.max(0.3, hit.distance);
        if (aim.kind === "station" && !found) found = aim.code;
        aimed = true;
        break;
      }
      if (!aimed) {
        const line = controller.children.find((child) => child instanceof THREE.Line);
        if (line) line.scale.z = 2.4;
      }
    }
    if (found !== hover.current) {
      hover.current = found;
      useStudio.getState().setHover(found);
    }
  });

  return <ShelfBoard />;
}

function ShelfBoard() {
  const presenting = useHeadset().presenting;
  const panel = useStudio((state) => state.panel);
  const materials = useStudio((state) => state.materials);
  const code = panel?.kind === "course" ? panel.code : null;
  const signature = materials
    .filter((item) => item.courseId === code)
    .map((item) => item.title)
    .join("|");
  const texture = useMemo(() => (code ? makeShelfTexture(code) : null), [code, signature]);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!presenting || !code || !texture) return null;
  const pose = poseByCode[code];
  if (!pose) return null;
  const side = pose.x < 0 ? 1 : -1;
  return (
    <mesh
      position={[pose.x + side * 0.46, 1.42, pose.z]}
      rotation={[0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
    >
      <planeGeometry args={[0.7, 0.46]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
