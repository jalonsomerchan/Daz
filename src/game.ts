import { atmosphere, loadScenery, Scenery, type Role } from "./scenery";
import { displaySize, view, verticalOffset } from "./display";
import { Hazards } from "./hazards";
import { Sparks } from "./effects";
import Phaser from "phaser";
import { levels, terrain, tile as T } from "./maps";
import { MotionState, gravity } from "./movement";
import {
  bots,
  brain,
  advance,
  encounter,
  patrolBounds,
  type Brain,
  type Bounds,
} from "./enemies";
import { pattern } from "./bosses";
import { save, useStore, type Run } from "./store";
import { weapons, volley, cycle, consume } from "./weapons";
import { aim, read, pad, held } from "./controls";
import { fx } from "./audio";
type Sprite = Phaser.GameObjects.Sprite;
type Bot = {
  s: Sprite;
  x: number;
  y: number;
  hp: number;
  max: number;
  type: number;
  freeze: number;
  next: number;
  hit: number;
  boss: boolean;
  ai: Brain;
  bounds: Bounds;
};
type Shot = {
  s: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  gravity: number;
  id: number;
  end: number;
  hits: Set<Bot>;
};
export type Hud = {
  hp: number;
  max: number;
  weapon: number;
  ammo: number;
  coins: number;
  boss: number;
  time: number;
  notice: string;
};
export function launch(
  parent: HTMLElement,
  r: Run,
  trial: boolean,
  hud: (h: Hud) => void,
  done: (win: boolean) => void,
  pause: () => void,
) {
  const measure = () =>
    displaySize(
      parent.clientWidth || innerWidth,
      parent.clientHeight || innerHeight,
      devicePixelRatio,
    );
  let screen = measure();
  const level = levels[r.id],
    w = level.world,
    { spans, rooms, height, bridges } = terrain(level),
    last = spans.at(-1)!,
    width = (last.x + last.w) * T;
  const diff = useStore.getState().difficulty,
    max = [9, 6, 3][diff];
  class Game extends Phaser.Scene {
    hazards = new Hazards();
    scenery!: Scenery;
    rock!: Phaser.Tilemaps.TilemapLayer;
    sparks = new Sparks();

    p!: Phaser.Physics.Arcade.Sprite;
    bg!: Phaser.GameObjects.TileSprite;
    motion = new MotionState();
    mobs: Bot[] = [];
    shots: Shot[] = [];
    items: { s: Sprite; type: number; id: number }[] = [];
    lifts: { s: Phaser.Physics.Arcade.Sprite; y: number }[] = [];
    hp = max;
    gun = 0;
    safe = 0;
    reload = 0;
    t = 0;
    notice = "";
    until = 0;
    over = false;
    bossHP = 0;
    shade = 0;
    preload() {
      loadScenery(this.load, w);
      this.load.image("bg", "/bg" + w + ".png");
      this.load.image("ground", "/ground" + w + ".png");
      for (const key of ["hero", "items", "robots", "air", "land"])
        this.load.spritesheet(key, "/" + key + ".png", {
          frameWidth: 64,
          frameHeight: 64,
        });
    }
    create() {
      this.scenery = new Scenery(this, r.id);
      this.cameras.main.setBackgroundColor(atmosphere[w].color);
      this.bg = this.add
        .tileSprite(screen.left, screen.top - 12, view.width, view.height, "bg")
        .setScale(1, 1.1)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-3)
        .setAlpha(atmosphere[w].opacity);
      const data = Array.from({ length: height }, () =>
        Array<number>(width / T).fill(-1),
      );
      const map = this.make.tilemap({
        data,
        insertNull: true,
        tileWidth: T,
        tileHeight: T,
      });
      const tiles = map.addTilesetImage("ground", "ground", T, T, 0, 0, 1)!;
      const layer = (this.rock = map.createLayer(
        0,
        tiles,
      ) as Phaser.Tilemaps.TilemapLayer);
      layer.setVisible(false);
      const item = (x: number, y: number, type: number, size = 20) => {
        const id = this.items.length;
        const s = this.add
          .sprite(
            x,
            y,
            type === 6 ? "props" : "items",
            type === 6 ? 4 : type === 16 ? 15 : type,
          )
          .setDisplaySize(size, size)
          .setOrigin(0.5, 1)
          .setDepth(2);
        if (r.taken.includes(id)) s.setActive(false).setVisible(false);
        this.items.push({ s, type, id });
      };
      const floor = (
        x: number,
        y: number,
        len: number,
        depth: number,
        role: Role = "ledge",
      ) => {
        this.scenery.floor(x, y, len, depth, role);
        for (let j = 0; j < depth; j++)
          for (let a = 0; a < len; a++)
            layer.putTileAt(
              1 + (a % 4) + Math.min(j, 2) * 4,
              x + a,
              y + j,
              false,
            );
      };
      const spawn = (x: number, y: number, type: number, boss = false) => {
        const def = bots[type],
          hp = boss ? 36 + w * 5 : def.hp + diff - 1;
        const s = this.add
          .sprite(x, y, def.sheet, def.frame)
          .setDisplaySize(boss ? 82 : 36, boss ? 82 : 36)
          .setDepth(4);
        this.mobs.push({
          x,
          y,
          type,
          s,
          hp,
          max: hp,
          freeze: 0,
          next: 0,
          boss,
          ai: brain(x + y + type * 93),
          bounds: { range: 0, rise: 0 },
          hit: 0,
        });
      };
      spans.forEach(({ x, y, w: len, k, j, sector }, index) => {
        floor(x, y, len, 12, level.arena ? "arena" : "field");
        const left = x * T,
          top = y * T,
          mid = left + len * 12;
        if (k === "end") {
          if (level.arena) spawn(490, top - 44, w + 6, true);
          else item(left + 180, top, 15, 76);
          return;
        }
        if (k === "start") {
          if (!level.arena) {
            for (let a = 0; a < 5; a++) item(165 + a * 25, top - 30, 0, 16);
            item(345, top, 3, 28);
          }
          return;
        }
        if (!j && sector % 5 === 0 && sector) item(left + 24, top, 7, 48);
        // Reuse the old pickup slots so saved runs keep their crystals and ammo.
        const slot = level.legacySlots?.indexOf(sector) ?? -1;
        if (!j && slot >= 0) {
          const vault = rooms.filter(
            (room) => room.code === "L" || room.code === "R",
          )[slot];
          const crystal = vault.props.find((prop) => prop.type === 1)!;
          const gate = vault.props.filter(
            (prop) => prop.type === 6 && Math.abs(prop.x - crystal.x) < 10,
          );
          for (const prop of [...gate, crystal])
            item(prop.x * T, prop.y * T, prop.type, prop.size);
          vault.props = vault.props.filter(
            (prop) => prop !== crystal && !gate.includes(prop),
          );
        }
        if (k === "e" && j === 1) {
          // An elevated route, entered from the gallery over the lower tunnel.
          floor(x + 2, y - 8, 4, 1);
          floor(x + 9, y - 10, 4, 1);
          floor(x + 16, y - 12, 5, 1);
          floor(x + 24, y - 10, 5, 1);
          floor(x + 33, y - 8, 4, 1);
          item(left + 4 * T, top - 8 * T, 3, 24);
          item(left + 18 * T, top - 12 * T, 2, 23);
          spawn(left + 26 * T, top - 10 * T - 18, 5);
          for (let a = 9; a <= 12; a++)
            item(left + (a + 0.5) * T, top - 10 * T - 12, 0, 16);
        }
        if (k === "s" && !j) item((x + len - 2) * T, top, 4, 36);
        if ((k === "b" || k === "t" || k === "e") && (j || slot < 0)) {
          floor(x + 1, y - 4, len - 2, 1);
          for (let a = 2; a < len - 1; a += 2)
            item((x + a) * T, top - 105, 0, 17);
          if (k === "t") {
            item(mid, top, 6, 40);
            if (j === 1) floor(x + 3, y - 2, len - 6, 1);
          }
          if (w === 7 && k === "e" && j === 1) item(left + 48, top, 16, 48);
        }
        if ((k === "l" || k === "g" || w === 2 || w === 6) && j === 1) {
          const s = this.physics.add
            .sprite(mid, top - 60, "deck", 2)
            .setDisplaySize(90, 17)
            .setImmovable(true);
          const body = s.body as Phaser.Physics.Arcade.Body;
          body.allowGravity = false;
          body.checkCollision.down =
            body.checkCollision.left =
            body.checkCollision.right =
              false;
          this.lifts.push({ s, y: top - 84 });
          item(mid, top - 185, 2);
        }
        if (index > 1 && index % 5 === 1) item(left + 44, top, 3, 26);
        if (index % 12 === 0) item(mid, top - 64, 2);
        if (w && len >= 12 && k !== "t" && j === 0)
          this.hazards.add(this, mid, top, index);
        if (k === "g" || k === "f" || (w > 3 && index % 6 === 2))
          item(mid, top, 5, 26);
        if (len >= 8 || j % 2 === 0) {
          const type = encounter(
            w,
            r.id % 6,
            index,
            sector,
            ["t", "b", "e"].includes(k),
          );
          spawn(mid + 15, top - 19, type);
        }
        for (let a = 2; a < len - 1; a += 3)
          item((x + a) * T, top - 36 - 14 * Math.sin(a), 0, 16);
      });
      for (const room of rooms) {
        for (const rect of room.floors)
          floor(rect.x, rect.y, rect.w, rect.depth, "gallery");
        for (const prop of room.props)
          item(prop.x * T, prop.y * T, prop.type, prop.size);
        room.enemies.forEach((bot, i) => {
          const type =
            room.sector === 0 && r.id === 0
              ? i === 0
                ? 16
                : 24
              : encounter(
                  w,
                  r.id % 6,
                  room.sector * 3 + i + 1,
                  room.sector,
                  bot.type === 5,
                );
          spawn(bot.x * T, bot.y * T - 19, type);
        });
        for (const sign of room.signs)
          this.add
            .sprite(sign.x * T, sign.y * T, "items", 14)
            .setDisplaySize(36, 36)
            .setAngle(sign.angle)
            .setDepth(1);
      }
      for (const { platforms } of bridges) {
        platforms.forEach(({ x, y, w }, i) => {
          floor(x, y, w, 1, "bridge");
          const mid = (x + w / 2) * T;
          if (i === Math.floor(platforms.length / 2)) item(mid, y * T, 2, 25);
          else if (i % 5 === 3)
            spawn(mid, y * T - 19, [5, 28, 21, 31][(i + r.id) % 4]);
          else if (i % 5 === 4) item(mid, y * T, 3, 23);
          else
            for (let j = -1; j <= 1; j++) item(mid + j * 22, y * T - 15, 0, 16);
        });
      }
      layer.setCollisionBetween(1, 12);
      for (const m of this.mobs) {
        if (m.boss) continue;
        m.bounds = patrolBounds(m.x, m.y, (x, y) =>
          layer.hasTileAt(Math.floor(x / T), Math.floor(y / T)),
        );
        m.s.y = m.y - Math.min(bots[m.type].altitude, m.bounds.rise);
      }
      this.physics.world.setBounds(0, 0, width, height * T);
      this.p = this.physics.add
        .sprite(0, 0, "hero")
        .setScale(0.72)
        .setDepth(6)
        .setCollideWorldBounds(true);
      this.p.setBodySize(32, 50).setOffset(16, 13);
      this.physics.add.collider(this.p, layer);
      this.lifts.forEach(({ s }) => this.physics.add.collider(this.p, s));
      const cam = this.cameras.main;
      cam.setZoom(screen.zoom);
      this.respawn();
      cam
        .setBounds(0, 0, width, height * T)
        .startFollow(this.p, false, 0.14, 0.12, -55, 34);
      const resize = () => {
        const next = measure();
        if (next.zoom === screen.zoom) return;
        const { x, y } = cam.midPoint;
        screen = next;
        this.scale.setGameSize(screen.width, screen.height);
        cam.setZoom(screen.zoom).centerOn(x, y);
        this.bg.setPosition(screen.left, screen.top - 12);
      };
      window.addEventListener("resize", resize);
      this.events.once("shutdown", () =>
        window.removeEventListener("resize", resize),
      );
      this.events.once("destroy", () =>
        window.removeEventListener("resize", resize),
      );
      this.message(level.title);
    }
    message(s: string) {
      this.notice = s;
      this.until = this.t + 1800;
    }
    respawn() {
      const a = spans[r.checkpoint];
      this.cameras.main.followOffset.x = -55;
      this.p.setPosition((a.x + 2) * T, a.y * T - 28).setVelocity(0);
      this.motion = new MotionState();
      this.cameras.main.followOffset.y = 34;
      this.scenery.show(this.p.x, this.p.y);
      this.cameras.main.centerOn(this.p.x + 55, this.p.y - 34);
      this.safe = this.t + 1050;
      this.hp = max;
    }
    hurt(fall = false) {
      if (this.over || (!fall && this.safe > this.t)) return;
      fx(155, 35, 0.28);
      this.safe = this.t + 1300;
      if (useStore.getState().vibrate)
        pad()?.vibrationActuator?.playEffect("dual-rumble", {
          duration: 140,
          strongMagnitude: 0.5,
          weakMagnitude: 0.6,
        });
      if (fall || --this.hp <= 0) {
        if (--r.lives < 0) this.end(false);
        else {
          this.respawn();
          this.message("Vidas × " + r.lives);
        }
      }
    }
    end(win: boolean) {
      this.over = true;
      this.p.setFrame(win ? 12 : 13);
      this.physics.pause();
      r.explored = Math.round(
        (100 * r.visited.length) / (spans.length + rooms.length),
      );
      r.stars = win
        ? 1 +
          Number(r.secrets === 3 || (level.arena && r.lives === 3)) +
          Number(level.arena ? this.hp === max : r.explored >= 85)
        : 0;
      fx(win ? 420 : 210, win ? 1100 : 45, 0.55);
      this.time.delayedCall(800, () => done(win));
    }
    shoot(
      x: number,
      y: number,
      vx: number,
      vy: number,
      id: number,
      gravity = 0,
    ) {
      const color = weapons[id]?.color ?? 0xff452c;
      let b = this.shots.find((q) => !q.s.active);
      if (!b) {
        b = {
          s: this.add.rectangle(0, 0, 8, 4).setDepth(5),
          vx,
          vy,
          id,
          end: 0,
          gravity,
          hits: new Set(),
        };
        this.shots.push(b);
      }
      Object.assign(b, {
        vx,
        vy,
        id,
        gravity,
        end: this.t + (id === 3 ? 2200 : 1400),
      });
      b.hits.clear();
      b.s
        .setPosition(x, y)
        .setRotation(Math.atan2(vy, vx))
        .setActive(true)
        .setVisible(true)
        .setFillStyle(color)
        .setDisplaySize(
          id === 7 ? 48 : id === 4 ? 15 : 10,
          id === 7 ? 3 : id < 0 ? 10 : 6,
        );
    }
    hit(m: Bot, damage: number) {
      if (m.hp <= 0 || (m.boss && !pattern(w, this.t, m.hp / m.max).open))
        return;
      this.sparks.emit(this, m.s.x, m.s.y, 0xffbb33);
      m.hp -= damage;
      m.hit = this.t + 120;
      if (m.hp <= 0) {
        r.kills++;
        r.coins += bots[m.type].reward;
        this.tweens.add({
          targets: m.s,
          angle: 150,
          alpha: 0,
          y: m.s.y - 38,
          duration: 260,
          onComplete: () => m.s.destroy(),
        });
        fx(105, 20, 0.17);
        if (m.boss) this.end(true);
      }
    }
    update(_: number, ms: number) {
      if (this.over || !this.p) return;
      this.t += ms;
      r.time += ms;
      const t = this.t,
        p = this.p,
        a = read(),
        dt = Math.min(ms, 34) / 1000,
        body = p.body as Phaser.Physics.Arcade.Body,
        v = body.velocity,
        ground = body.blocked.down || body.touching.down;
      const M = this.motion;
      if (a[8] && !M.prev[8]) {
        M.prev = a;
        pause();
        return;
      }
      for (let i = 0; i < 8; i++)
        if (held.has("Digit" + (i + 1)) && (!i || r.ammo[i])) this.gun = i;
      if (a[7] && !M.prev[7]) {
        this.gun = cycle(r.ammo, this.gun);
        this.message(weapons[this.gun].name);
      }
      if (M.step(t, dt, a, ground, v, w === 4)) fx(270, 780, 0.14);
      const slide =
        (a[2] && ground) ||
        (body.height < 23 &&
          [-10, 0, 10].some((dx) =>
            this.rock.hasTileAtWorldXY(p.x + dx, p.y - 11),
          ));
      this.hazards.update(w, t, p, () => this.hurt());
      p.setBodySize(32, slide ? 23 : 50, false).setOffset(16, slide ? 40 : 13);
      if (w === 9 && ground)
        v.x = Math.max(-380, Math.min(380, v.x + Math.sin(p.x / 170) * 24));
      if (w === 4 && !ground) v.x += Math.sin(t / 850) * 4;
      const direction = aim(a, M.face, ground);
      const facing = a[4] && direction.x ? Math.sign(direction.x) : M.face;
      p.setFlipX(facing < 0);
      const spin = M.spin > t;
      const frame = spin
        ? 9
        : slide
          ? 8
          : !ground
            ? v.y < 0
              ? 6
              : 7
            : a[4]
              ? direction.y
                ? 0
                : 10
              : v.x * M.face < 0
                ? 5
                : Math.abs(v.x) > 240
                  ? [2, 3, 14, 3][Math.floor(t / 78) % 4]
                  : v.x
                    ? Math.abs(v.x) > 150
                      ? 4
                      : 1
                    : t % 3000 < 130
                      ? 15
                      : 0;
      p.setFrame(
        this.safe - t > 1120 && this.safe - t < 1300 ? 11 : frame,
      ).setAlpha(this.safe > t && Math.floor(t / 80) % 2 ? 0.55 : 1);
      this.scenery.show(
        this.cameras.main.midPoint.x,
        this.cameras.main.midPoint.y,
      );
      const worldLeft = this.cameras.main.scrollX + screen.left;
      this.bg.tilePositionX = worldLeft * 0.22;
      this.lifts.forEach(({ s, y }) =>
        s.setVelocityY((y + Math.sin(t / 550) * 60 - s.y) * 9),
      );
      const idx = spans.findLastIndex((s) => s.x * T <= p.x),
        span = spans[Math.max(0, idx)];
      // During a jump out of a junction, the old sector may be several
      // screens above the player. Keep tracking the exit until landing.
      const connection = rooms.find(
        (room) => room.left === span.x + span.w && p.x >= room.left * T,
      );
      const room =
        connection && p.x < (connection.left + connection.width) * T
          ? connection
          : undefined;
      const baseline = room?.base ?? connection?.exit ?? span.y;
      const next = spans[idx + 1];
      let floorY = baseline * T;
      if (room) {
        floorY = room.base * T;
        for (const f of room.floors) {
          if (p.x >= f.x * T && p.x < (f.x + f.w) * T && f.y * T >= p.y - 2)
            floorY = Math.min(floorY, f.y * T);
        }
      } else if (next && next.x * T - p.x < 150)
        floorY = Math.max(floorY, next.y * T);
      const underground =
        room && room.base > room.entry && p.y > room.entry * T + T * 3;
      this.shade +=
        (Number(!!underground) - this.shade) * (1 - Math.exp(-dt * 6));
      this.bg.setTint(
        Phaser.Display.Color.GetColor(
          255 - Math.round(151 * this.shade),
          255 - Math.round(126 * this.shade),
          255 - Math.round(97 * this.shade),
        ),
      );
      const offset = this.cameras.main.followOffset;
      offset.y +=
        (verticalOffset(floorY - p.y, v.y) - offset.y) *
        (1 - Math.exp(-dt * 10));
      offset.x +=
        ((M.face < 0 ? 48 : -55) - offset.x) * (1 - Math.exp(-dt * 5));
      if (p.y > baseline * T + 195) {
        this.hurt(true);
        return;
      }
      const visited = room ? spans.length + rooms.indexOf(room) : idx;
      if (!r.visited.includes(visited) && ground) r.visited.push(visited);
      if (a[4] && t >= this.reload) {
        const id = this.gun,
          gun = weapons[id];
        this.reload = t + gun.delay;
        const muzzleX = p.x + (direction.x ? direction.x * 19 : facing * 12);
        const muzzleY = p.y + 4 + direction.y * 19;
        this.sparks.emit(this, muzzleX, muzzleY, gun.color, 4);
        for (const { vx, vy } of volley(id, direction))
          this.shoot(muzzleX, muzzleY, vx, vy, id);
        this.gun = consume(r.ammo, id);
        fx(490 + id * 110, 110 + id * 30);
      }
      for (const { s, type, id } of this.items) {
        if (
          !s.active ||
          Math.abs(s.x - p.x) > s.displayWidth / 2 + 11 ||
          p.y < s.y - s.displayHeight - 21 ||
          p.y > s.y + 9
        )
          continue;
        if (type === 16) {
          p.setPosition((span.x + span.w - 2) * T, span.y * T - 30);
          fx(990, 120);
          continue;
        }
        if (type === 15) {
          this.end(true);
          return;
        }
        if (type === 5) {
          this.hurt();
          continue;
        }
        if (type === 4 && v.y < 0) continue;
        if (type === 4) {
          p.setVelocityY(-700);
          fx(210, 990);
          continue;
        }
        if (type === 6 && !spin && (!slide || s.displayWidth !== 40)) {
          p.x = s.x + Math.sign(p.x - s.x || -1) * 32;
          continue;
        }
        if (type === 6 && slide && !spin) continue;
        if (type === 7) {
          r.taken.push(id);
          r.checkpoint = spans.findIndex((a) => a.x * T + 24 === s.x);
          this.message("Punto de control");
          if (!trial) void save({ save: structuredClone(r) });
        }
        if (type === 0) r.coins++;
        else this.sparks.emit(this, s.x, s.y - 10, 0xffdb40);
        if (type === 1) {
          r.secrets++;
          this.message("Secretos " + r.secrets + " / 3");
        }
        if (type === 2) {
          if (this.hp === max) r.lives++;
          else this.hp = Math.min(max, this.hp + 2);
        }
        if (type === 3) {
          const n = 1 + ((idx + r.id) % 7);
          r.ammo[n] = weapons[n].cap;
          this.gun = n;
          this.message(weapons[n].name);
        }
        fx(790, 1350);
        s.setActive(false).setVisible(false);
        if (type !== 7) r.taken.push(id);
      }
      for (const m of this.mobs) {
        if (
          m.hp <= 0 ||
          ((Math.abs(m.x - p.x) > 430 || Math.abs(m.y - p.y) > 245) && !m.boss)
        )
          continue;
        const d = bots[m.type],
          s = m.s;

        if (m.boss) {
          const b = pattern(w, t, m.hp / m.max);
          this.bossHP = m.hp / m.max;
          s.setPosition(b.x, m.y + b.y).setTint(
            b.warn ? 0xff5533 : b.open ? 0xffffff : 0x79aaff,
          );
          if (b.fire && m.next <= b.cycle) {
            m.next = b.cycle + 1;
            for (let j = 0; j < b.count; j++) {
              const angle =
                Math.atan2(p.y - s.y, p.x - s.x) +
                (j - (b.count - 1) / 2) * b.spread;
              this.shoot(
                s.x,
                s.y,
                Math.cos(angle) * 195,
                Math.sin(angle) * 195,
                -1,
              );
            }
          }
          s.setFlipX(p.x > s.x).setAngle(Math.sin(t / 130) * 4);
        } else if (m.freeze <= t) {
          const ai = m.ai;
          advance(ai, m.type, dt * 1000, p.x - m.x, p.y - m.y, m.bounds);
          s.setPosition(m.x + ai.x, m.y - ai.y)
            .setFlipX(p.x > s.x)
            .setAngle(ai.angle)
            .setTint(ai.warning ? 0xff8a54 : 0xffffff);
          if (d.sheet !== "robots") s.setFrame(d.frame + ai.pose);
          if (ai.shoot) {
            const dx = p.x - s.x,
              dy = p.y - s.y;
            if (d.move === "mortar") {
              const flight = 0.95,
                g = 660;
              this.shoot(
                s.x,
                s.y,
                dx / flight,
                dy / flight - (g * flight) / 2,
                -1,
                g,
              );
            } else {
              const angle = Math.atan2(dy, dx);
              const fan =
                d.move === "orbit"
                  ? [-0.19, 0.19]
                  : d.move === "drift"
                    ? [-0.38, 0, 0.38]
                    : [0];
              const speed = d.move === "strafe" ? 200 : 155;
              for (const offset of fan)
                this.shoot(
                  s.x,
                  s.y,
                  Math.cos(angle + offset) * speed,
                  Math.sin(angle + offset) * speed,
                  -1,
                );
            }
          }
        }
        s.setAlpha(m.hit > t ? 0.4 : 1);
        if (Math.hypot(s.x - p.x, s.y - p.y) < (m.boss ? 52 : 32)) {
          if (!m.boss && v.y > 80 && p.y < s.y - 13) {
            this.hit(m, 4);
            p.setVelocityY(-325);
          } else if (spin && m.hit < t) this.hit(m, 5);
          else if (!spin && m.freeze < t) this.hurt();
        }
      }
      const layer = this.rock;
      for (const q of this.shots) {
        const s = q.s;
        if (!s.active) continue;
        const kill = () => s.setVisible(false).setActive(false);
        if (q.end < t) {
          kill();
          continue;
        }
        q.vy += q.gravity * dt;
        s.x += q.vx * dt;
        s.y += q.vy * dt;
        const kind = weapons[q.id]?.kind;
        if (kind === "laser" || kind === "blast" || kind === "freeze")
          this.sparks.emit(this, s.x, s.y, weapons[q.id].color, 1);
        if (layer?.hasTileAtWorldXY(s.x, s.y)) {
          if (kind === "bounce") {
            if (layer.hasTileAtWorldXY(s.x, s.y - q.vy * dt)) q.vx *= -1;
            else q.vy *= -1;
            s.setRotation(Math.atan2(q.vy, q.vx));
            s.x += q.vx * dt;
            s.y += q.vy * dt;
          } else {
            kill();
            continue;
          }
        }
        if (q.id < 0) {
          if (Math.hypot(p.x - s.x, p.y - s.y) < 19) {
            kill();
            if (!spin) this.hurt();
          }
          continue;
        }
        for (const m of this.mobs) {
          if (
            m.hp <= 0 ||
            q.hits.has(m) ||
            Math.hypot(s.x - m.s.x, s.y - m.s.y) > (m.boss ? 42 : 23)
          )
            continue;
          q.hits.add(m);
          this.hit(m, weapons[q.id].damage);
          if (kind === "freeze" && !m.boss) {
            m.freeze = t + 1800;
            m.s.setTint(0x55ffff);
          }
          if (kind === "blast") this.sparks.emit(this, s.x, s.y, 0xff7022, 32);
          if (kind === "blast" || kind === "chain") {
            let from = m;
            for (const other of this.mobs)
              if (
                other !== m &&
                other.hp > 0 &&
                Math.hypot(other.s.x - from.s.x, other.s.y - from.s.y) <
                  (kind === "chain" ? 220 : 105)
              ) {
                this.hit(other, 4);
                if (kind === "chain") {
                  const bolt = this.add
                    .line(
                      0,
                      0,
                      from.s.x,
                      from.s.y,
                      other.s.x,
                      other.s.y,
                      0xcd86ff,
                    )
                    .setOrigin(0)
                    .setDepth(7);
                  this.time.delayedCall(100, () => bolt.destroy());
                  from = other;
                }
              }
          }
          if (kind !== "laser") {
            kill();
            break;
          }
        }
      }
      hud({
        hp: this.hp,
        max,
        weapon: this.gun,
        ammo: r.ammo[this.gun],
        coins: r.coins,
        boss: this.bossHP,
        time: r.time,
        notice: this.until > t ? this.notice : "",
      });
    }
  }
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: screen.width,
    height: screen.height,
    antialias: true,
    roundPixels: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: "arcade", arcade: { gravity: { x: 0, y: gravity } } },
    scene: Game,
    audio: { noAudio: true },
  });
}
