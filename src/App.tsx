import { useEffect, useEffectEvent, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Play,
  Map,
  Settings,
  ChartNoAxesColumn,
  Lock,
  ChevronLeft,
  ChevronRight,
  Pause,
  Star,
  Timer,
  Volume2,
  VolumeX,
  Gamepad2,
  X,
  Heart,
  ArrowUp,
  ChevronsUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Zap,
  Flame,
  Snowflake,
  MoveHorizontal,
  Orbit,
  ChevronsRight,
  Waypoints,
  Crosshair,
  Wind,
  RotateCw,
  Repeat,
  Keyboard,
  Skull,
} from "lucide-react";
import { Howler } from "howler";
import { levels, worlds } from "./maps";
import {
  available,
  unlockStage,
  fresh,
  finish,
  useStore,
  save,
  labels,
  type Run,
} from "./store";
import {
  fireDrag,
  clearTouches,
  pressed,
  held,
  touches,
  buttons,
  pad,
} from "./controls";
import { weapons } from "./weapons";
import { fx } from "./audio";
import type { Hud } from "./game";
const two = (n: number) => String(n).padStart(2, "0");
const clock = (ms: number) =>
  Math.floor(ms / 60000) + ":" + two(Math.floor(ms / 1000) % 60);
const rounds = [
  Crosshair,
  ChevronsRight,
  Waypoints,
  Orbit,
  Flame,
  Snowflake,
  Zap,
  MoveHorizontal,
];
const icons = [
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ChevronsUp,
  Crosshair,
  RotateCw,
  Wind,
  Repeat,
  null,
  ArrowUp,
];
export default function App() {
  const profile = useStore(),
    { open, best, save: resume } = profile;
  const [page, set] = useState("home"),
    [world, W] = useState(Math.floor(open / 6)),
    [trial, mode] = useState(false),
    [bind, B] = useState(-1),
    [run, R] = useState<Run>(),
    [h, H] = useState<Hud>(),
    [mute, M] = useState(false);
  const [taps, countTap] = useState({ id: -1, count: 0 });
  function choose(id: number) {
    if (available(id, profile)) {
      countTap({ id: -1, count: 0 });
      if (!trial || best[id]) void start(id, false, trial);
      return;
    }
    const count = taps.id === id ? taps.count + 1 : 1;
    countTap({ id, count });
    if (count === 15) {
      void unlockStage(id);
      fx(540, 1200, 0.32);
    }
  }
  function changeWorld(id: number) {
    countTap({ id: -1, count: 0 });
    W(id);
  }
  const game = useRef<Phaser.Game | null>(null),
    mount = useRef<HTMLDivElement>(null);
  const back = () => {
    B(-1);
    set(run ? "pause" : "home");
  };
  const menuBack = useEffectEvent(back);
  function pause() {
    if (game.current) {
      game.current.scene.getScenes(true)[0]?.scene.pause();
      held.clear();
      pressed.clear();
      clearTouches();
      set("pause");
    }
  }
  function play() {
    held.clear();
    pressed.clear();
    clearTouches();
    game.current?.scene.getScenes(false)[0]?.scene.resume();
    set("play");
  }
  function quit() {
    game.current?.destroy(true);
    game.current = null;
    R(undefined);
    H(undefined);
    set("home");
  }
  async function start(id: number, load = false, timed = false) {
    if (!available(id, profile)) return;

    void Howler.ctx?.resume();
    fx(450, 900);
    const r = load && resume ? structuredClone(resume) : { ...fresh(), id };
    mode(timed);
    R(r);
    set("play");
    held.clear();
    pressed.clear();
    clearTouches();
    const { launch } = await import("./game");
    game.current = launch(
      mount.current!,
      r,
      timed,
      H,
      (win) => {
        if (win) void finish(r, timed);
        set(win ? "win" : "lost");
      },
      pause,
    );
  }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (bind >= 0) {
        const keys = [...profile.keys];
        const old = keys.indexOf(e.code);
        if (old >= 0) keys[old] = keys[bind];
        keys[bind] = e.code;
        void save({ keys });
        B(-1);
        return;
      }
      if (page === "play") {
        if (!e.repeat) pressed.add(e.code);
        held.add(e.code);
        e.preventDefault();
      } else if (e.code === "Escape") {
        if (page === "pause") play();
        else if (!["home", "win", "lost"].includes(page)) menuBack();
      } else if (
        e.code.startsWith("Arrow") &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        move(["ArrowLeft", "ArrowUp"].includes(e.code) ? -1 : 1);
      }
    };
    const up = (e: KeyboardEvent) => held.delete(e.code);
    const blur = () => {
      if (page === "play") pause();
    };
    function move(dir: number) {
      const list = Array.from(
        document.querySelectorAll<HTMLElement>("button:not(:disabled),input"),
      );
      const n = list.indexOf(document.activeElement as HTMLElement);
      list[n < 0 ? 0 : (n + dir + list.length) % list.length]?.focus();
    }
    let prev = buttons(pad());
    const timer = setInterval(() => {
      const a = buttons(pad()),
        press = (i: number) => a[i] && !prev[i];
      prevCheck();
      function prevCheck() {
        if (page !== "play") {
          if (
            document.activeElement instanceof HTMLInputElement &&
            (press(0) || press(1))
          ) {
            const input = document.activeElement;
            if (press(0)) input.stepDown();
            else input.stepUp();
            if (input.min === "0") void save({ volume: +input.value });
            else void save({ size: +input.value });
          } else if (press(0) || press(9)) move(-1);
          else if (press(1) || press(2)) move(1);
          if (press(3)) {
            if (document.activeElement === document.body) move(1);
            else (document.activeElement as HTMLElement)?.click();
          }
          if (press(5) || press(8)) {
            if (page === "pause") play();
            else if (!["home", "win", "lost"].includes(page)) menuBack();
          }
        }
        prev = a;
      }
    }, 40);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [page, bind, profile.keys]);
  const records = Object.values(best);
  const toggle = () => {
    Howler.mute(!mute);
    M(!mute);
  };
  return (
    <main className={profile.contrast ? "contrast" : ""}>
      <div ref={mount} id="game" />
      {page === "home" && (
        <motion.section
          className="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <header>
            <span>
              <Gamepad2 /> ARCADE
            </span>
            <aside>
              <button aria-label="Sonido" onClick={toggle}>
                {mute ? <VolumeX /> : <Volume2 />}
              </button>
              <button aria-label="Ajustes" onClick={() => set("settings")}>
                <Settings />
              </button>
            </aside>
          </header>
          <article>
            <div className="brand">
              <h1>DAZ</h1>
              <strong>FURIA DE TASMANIA</strong>
            </div>
            <nav>
              <button
                className="primary"
                onClick={() => start(resume?.id ?? open, !!resume)}
              >
                <Play fill="currentColor" />
                {resume || open ? "Continuar" : "Jugar"}
                <ChevronRight />
              </button>
              <button
                onClick={() => {
                  mode(false);
                  changeWorld(Math.floor(open / 6));
                  set("map");
                }}
              >
                <Map />
                Mapa de mundos
                <ChevronRight />
              </button>
              <button onClick={() => set("stats")}>
                <ChartNoAxesColumn />
                Estadísticas
                <ChevronRight />
              </button>
            </nav>
          </article>
          <footer>
            <span>
              <Keyboard /> Teclado
            </span>
            <span>
              <Gamepad2 /> Mando
            </span>
            <b>
              <Star fill="currentColor" />{" "}
              {records.reduce((a, b) => a + b.stars, 0)} / 180
            </b>
          </footer>
        </motion.section>
      )}
      {page === "play" && h && (
        <>
          <div className="hud">
            <span>
              <Heart fill="#ff4242" />
              {h.hp}/{h.max}
            </span>
            <span>
              <img src="/items.png" />
              {h.coins}
            </span>
            <span style={{ color: "#" + weapons[h.weapon].color.toString(16) }}>
              <Crosshair />
              {weapons[h.weapon].name} {h.ammo || "∞"}
            </span>
            {trial && clock(h.time)}
            <button aria-label="Pausa" onClick={pause}>
              <Pause />
            </button>
          </div>
          <div className="arsenal">
            {rounds.map((Icon, i) =>
              !i || run?.ammo[i] ? (
                <button
                  key={i}
                  aria-label={weapons[i].name}
                  className={h.weapon === i ? "active" : ""}
                  onClick={() => {
                    held.add("Digit" + (i + 1));
                    setTimeout(() => held.delete("Digit" + (i + 1)), 120);
                  }}
                >
                  <Icon />
                </button>
              ) : null,
            )}
          </div>
          {h.boss > 0 && <progress value={h.boss} />}{" "}
          {h.notice && <output>{h.notice}</output>}
          <div
            className="touch"
            style={{ fontSize: profile.size * 11 + "vmin" }}
          >
            {icons.map(
              (Icon, i) =>
                Icon && (
                  <button
                    key={i}
                    aria-label={labels[i]}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touches.add(i);
                    }}
                    onPointerMove={(e) => {
                      if (
                        i !== 4 ||
                        !e.currentTarget.hasPointerCapture(e.pointerId)
                      )
                        return;
                      const box = e.currentTarget.getBoundingClientRect();
                      const dx = e.clientX - box.left - box.width / 2,
                        dy = e.clientY - box.top - box.height / 2;
                      fireDrag.y =
                        Math.abs(dy) > box.height * 0.38 ? Math.sign(dy) : 0;
                      fireDrag.x =
                        Math.abs(dx) >
                        Math.max(box.width * 0.32, Math.abs(dy) * 0.42)
                          ? Math.sign(dx)
                          : 0;
                    }}
                    onLostPointerCapture={() => {
                      touches.delete(i);
                      if (i === 4) fireDrag.x = fireDrag.y = 0;
                    }}
                  >
                    <Icon />
                  </button>
                ),
            )}
          </div>
        </>
      )}
      {!["home", "play"].includes(page) && (
        <div className="overlay">
          <motion.div className="panel" initial={{ y: 15 }} animate={{ y: 0 }}>
            {!["pause", "win", "lost"].includes(page) && (
              <button className="close" onClick={back}>
                <X />
              </button>
            )}
            {page === "map" && (
              <>
                <h2>Mapa de mundos</h2>
                <div className="worlds">
                  {worlds.map((v, i) => (
                    <button
                      key={i}
                      aria-label={v.name}
                      className={world === i ? "active" : ""}
                      style={{
                        backgroundImage:
                          "linear-gradient(transparent,#05152c),url(/bg" +
                          i +
                          ".png)",
                      }}
                      onClick={() => changeWorld(i)}
                    >
                      {i * 6 > open &&
                      !profile.unlocked.some(
                        (id) => Math.floor(id / 6) === i,
                      ) ? (
                        <Lock />
                      ) : (
                        two(i + 1)
                      )}
                    </button>
                  ))}
                </div>
                <h3>
                  <button
                    disabled={!world}
                    onClick={() => changeWorld(world - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  {worlds[world].name}
                  <button
                    disabled={world === 9}
                    onClick={() => changeWorld(world + 1)}
                  >
                    <ChevronRight />
                  </button>
                </h3>
                <button onClick={() => mode(!trial)}>
                  <Timer />
                  {trial ? "Contrarreloj" : "Campaña"} · Cambiar modo
                </button>
                <div className="grid">
                  {levels.map(
                    (l, i) =>
                      l.world === world && (
                        <button
                          key={i}
                          disabled={trial && !best[i]}
                          className={available(i, profile) ? "" : "locked"}
                          onClick={() => choose(i)}
                        >
                          {l.arena ? <Skull /> : two((i % 6) + 1)} {l.title}{" "}
                          {!available(i, profile) ? (
                            <span>
                              {taps.id === i && taps.count > 0
                                ? taps.count + "/15"
                                : null}
                              <Lock />
                            </span>
                          ) : taps.id === i && taps.count === 15 ? (
                            <span role="status">¡Abierto!</span>
                          ) : best[i] ? (
                            "★".repeat(best[i].stars)
                          ) : (
                            <Play />
                          )}
                        </button>
                      ),
                  )}
                </div>
              </>
            )}
            {page === "settings" && (
              <>
                <h2>Ajustes</h2>
                <h3>Dificultad</h3>
                <div className="row">
                  {["Fácil", "Normal", "Difícil"].map((s, i) => (
                    <button
                      key={i}
                      disabled={!!run}
                      className={profile.difficulty === i ? "active" : ""}
                      onClick={() => save({ difficulty: i })}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <label>
                  Volumen
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={profile.volume}
                    onChange={(e) => save({ volume: +e.target.value })}
                  />
                </label>
                <label>
                  Tamaño táctil
                  <input
                    type="range"
                    min=".7"
                    max="1.25"
                    step=".05"
                    value={profile.size}
                    onChange={(e) => save({ size: +e.target.value })}
                  />
                </label>
                <div className="row">
                  <button onClick={() => save({ vibrate: !profile.vibrate })}>
                    Vibración · {profile.vibrate ? "Sí" : "No"}
                  </button>
                  <button onClick={() => save({ contrast: !profile.contrast })}>
                    Contraste · {profile.contrast ? "Alto" : "Normal"}
                  </button>
                </div>
                <h3>Teclado y mando</h3>
                <div className="grid">
                  {labels.map((s, i) => (
                    <button key={i} onClick={() => B(i)}>
                      {s} ·{" "}
                      {
                        ["←", "→", "↓", "A", "X", "B", "RB", "Y", "Start", "↑"][
                          i
                        ]
                      }{" "}
                      <em>
                        {bind === i
                          ? "Pulsa una tecla"
                          : profile.keys[i].replace("Key", "")}
                      </em>
                    </button>
                  ))}
                </div>
              </>
            )}
            {page === "stats" && (
              <>
                <h2>Estadísticas</h2>
                <h3>{records.length} / 60 etapas completadas</h3>
                {!records.length && (
                  <p>Completa tu primera etapa para registrar una marca.</p>
                )}
                {records.map((r) => (
                  <p key={r.id}>
                    {levels[r.id].title} · {clock(r.time)} · {r.kills} bajas ·{" "}
                    {r.coins} monedas · {r.secrets} secretos · {r.explored}%
                    explorado · {"★".repeat(r.stars)}
                  </p>
                ))}
              </>
            )}
            {page === "pause" && (
              <>
                <h2>Pausa</h2>
                <button className="primary" onClick={play}>
                  Continuar
                </button>
                <button onClick={() => set("settings")}>
                  Ajustes y controles
                </button>
                <button onClick={quit}>Volver al inicio</button>
              </>
            )}
            {(page === "win" || page === "lost") && run && (
              <>
                <h2>{page === "win" ? "¡Victoria!" : "Fin de partida"}</h2>
                <h3>
                  {levels[run.id].title} {"★".repeat(run.stars)}
                </h3>
                <p>
                  {clock(run.time)} · {run.kills} bajas · {run.coins} monedas ·{" "}
                  {run.secrets} secretos · {run.explored}% explorado
                </p>
                <button className="primary" onClick={quit}>
                  Volver al inicio
                </button>
              </>
            )}
          </motion.div>
        </div>
      )}
    </main>
  );
}
