import Dexie from "dexie";
import { create } from "zustand";
export const keys = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowDown",
  "Space",
  "KeyX",
  "KeyC",
  "ShiftLeft",
  "KeyZ",
  "Escape",
  "ArrowUp",
];
export const labels = [
  "Izquierda",
  "Derecha",
  "Deslizar",
  "Saltar",
  "Disparar",
  "Girar",
  "Impulso",
  "Arma",
  "Pausa",
  "Apuntar arriba",
];
export const fresh = () => ({
  id: 0,
  explored: 0,
  checkpoint: 0,
  time: 0,
  kills: 0,
  coins: 0,
  secrets: 0,
  lives: 3,
  ammo: Array(8).fill(0) as number[],
  taken: [] as number[],
  visited: [] as number[],
  stars: 0,
});
export type Run = ReturnType<typeof fresh>;
export const initial = {
  open: 0,
  unlocked: [] as number[],
  save: null as Run | null,
  best: {} as Record<number, Run>,
  difficulty: 1,
  volume: 0.4,
  vibrate: true,
  size: 1,
  keys,
  contrast: false,
};
const db = new Dexie("daz");
db.version(1).stores({ data: "" });
export const useStore = create(() => initial);
export async function restore() {
  const data = await db.table("data").get("profile");
  if (data) {
    if (data.keys.length === keys.length - 1) {
      // Keep any previously remapped bindings intact.
      data.keys.push(
        [
          "ArrowUp",
          "KeyW",
          "KeyI",
          "KeyU",
          "KeyQ",
          "KeyE",
          "KeyA",
          "KeyD",
          "KeyV",
          "KeyF",
        ].find((code) => !data.keys.includes(code)),
      );
    }
    useStore.setState(data);
  }
}
export function save(p: Partial<typeof initial>) {
  useStore.setState(p);
  return db.table("data").put(useStore.getState(), "profile");
}
export function available(id: number, profile = useStore.getState()) {
  return id <= profile.open || profile.unlocked.includes(id);
}
export function unlockStage(id: number) {
  if (available(id)) return;
  return save({ unlocked: [...useStore.getState().unlocked, id] });
}
export function progress(
  open: number,
  unlocked: number[],
  id: number,
  best: Record<number, Run>,
) {
  // A shortcut never grants access to the intervening campaign.
  if (id > open) {
    const next = Math.min(59, id + 1);
    return {
      open,
      unlocked: unlocked.includes(next) ? unlocked : [...unlocked, next],
    };
  }
  if (id === open) while (open < 59 && (open === id || best[open])) open++;
  return { open, unlocked: unlocked.filter((n) => n > open) };
}
export function finish(r: Run, trial: boolean) {
  const { open, unlocked, best, save: resume } = useStore.getState(),
    old = best[r.id];
  return save({
    ...progress(open, unlocked, r.id, best),
    save: trial || resume?.id !== r.id ? resume : null,
    best: {
      ...best,
      [r.id]: {
        ...r,
        time: Math.min(old?.time ?? Infinity, r.time),
        stars: Math.max(old?.stars || 0, r.stars),
      },
    },
  });
}
