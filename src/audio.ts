import { Howl } from "howler";
import { useStore } from "./store";
const clips = new Map<string, Howl>();
// Short, square-wave arcade effects. PCM mono, 22050 Hz.
export function fx(hz: number, end = 70, len = 0.11) {
  const key = [hz, end, len].join("-");
  let clip = clips.get(key);
  if (!clip) {
    const rate = 22050,
      n = Math.round(rate * len);
    const raw = new Uint8Array(44 + n),
      view = new DataView(raw.buffer);
    const tag = (i: number, s: string) =>
      raw.set(new TextEncoder().encode(s), i);
    tag(0, "RIFF");
    view.setUint32(4, 36 + n, true);
    tag(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    tag(36, "data");
    view.setUint32(40, n, true);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      phase += (hz * (end / hz) ** (i / n)) / rate;
      raw[44 + i] = 128 + (phase % 1 < 0.5 ? 22 : -22) * (1 - i / n) ** 2;
    }
    clip = new Howl({
      src: ["data:audio/wav;base64," + btoa(String.fromCharCode(...raw))],
    });
    clips.set(key, clip);
  }
  clip.volume(useStore.getState().volume);
  clip.play();
}
