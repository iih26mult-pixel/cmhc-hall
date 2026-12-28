/** Virtual joystick. x is strafe (right positive), y is forward (positive). */
export const stick = { x: 0, y: 0 };

export function setStick(x: number, y: number) {
  const len = Math.hypot(x, y);
  if (len > 1) {
    stick.x = x / len;
    stick.y = y / len;
  } else {
    stick.x = x;
    stick.y = y;
  }
}

export function clearStick() {
  stick.x = 0;
  stick.y = 0;
}
