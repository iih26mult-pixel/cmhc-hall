import * as THREE from "three";
import { courses, poseByCode } from "@/data/program";

export function pushCircle(pos: THREE.Vector3, cx: number, cz: number, radius: number) {
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dist = Math.hypot(dx, dz);
  if (dist < radius) {
    const nx = dist < 1e-4 ? 1 : dx / dist;
    const nz = dist < 1e-4 ? 0 : dz / dist;
    pos.x = cx + nx * radius;
    pos.z = cz + nz * radius;
  }
}

/** Keep a standing spot inside the hall and out of the table and lecterns. */
export function clampSpot(x: number, z: number) {
  const spot = new THREE.Vector3(x, 0, z);
  spot.x = THREE.MathUtils.clamp(spot.x, -5.05, 5.05);
  spot.z = THREE.MathUtils.clamp(spot.z, -12.2, 12.3);
  pushCircle(spot, 0, 0, 1.9);
  for (const course of courses) {
    const place = poseByCode[course.code];
    if (place) pushCircle(spot, place.x, place.z, 0.78);
  }
  return spot;
}
