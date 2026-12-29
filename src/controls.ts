import { useStore } from "./store";
export const touches = new Set<number>();
export const pad = () =>
  Array.from(navigator.getGamepads?.() || []).find(Boolean);
export function buttons(g?: Gamepad | null) {
  const b = (i: number) => !!g?.buttons[i]?.pressed;
  return [
    b(14) || (g?.axes[0] ?? 0) < -0.45,
    b(15) || (g?.axes[0] ?? 0) > 0.45,
    b(13) || (g?.axes[1] ?? 0) > 0.45,
    b(0),
    b(2) || b(7),
    b(1),
    b(5),
    b(3),
    b(9),
    b(12) || (g?.axes[1] ?? 0) < -0.45,
  ];
}
export const held = new Set<string>();
export const pressed = new Set<string>();
export function read() {
  const p = buttons(pad());
  const state = useStore
    .getState()
    .keys.map(
      (code, i) =>
        pressed.has(code) || held.has(code) || touches.has(i) || p[i],
    );
  pressed.clear();
  return state;
}

// Dragging the fire button can aim independently of movement.
export const fireDrag = { x: 0, y: 0 };
export function clearTouches() {
  touches.clear();
  fireDrag.x = fireDrag.y = 0;
}
export function aim(
  keys: boolean[],
  face: number,
  ground: boolean,
  drag = fireDrag,
) {
  const horizontal = Number(!!keys[1]) - Number(!!keys[0]);
  const vertical = keys[9] ? -1 : keys[2] && !ground ? 1 : 0;
  const x = drag.y ? drag.x : vertical ? horizontal : face;
  const y = drag.y || vertical;
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length };
}
