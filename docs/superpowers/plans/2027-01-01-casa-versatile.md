# Casa Versatile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Casa Versatile, a browser app that reconfigures a sample apartment by moving interior walls and changing their functions, shown on a floor plan and in 3D.

**Architecture:** A single apartment state is owned by a store. Pure rules validate moves, openings, functions, scenes, and merged room names. The plan view and the Three.js view read that state and send commands. Persistence saves the current state and edited scenes to `localStorage`.

**Tech Stack:** Vite, TypeScript, Vitest, Three.js, plain HTML/CSS, `localStorage`.

## Global Constraints

- The app runs in the browser, with no account and no server.
- The UI language is Italian.
- Grid step is 50 cm. Envelope is 20 cells wide and 14 cells deep, equal to 10 m × 7 m.
- Exterior walls stay fixed, closed, and full. They are not selectable for movement.
- An interior wall moves only perpendicular to its length, one cell at a time.
- A move is rejected if the wall leaves the envelope, overlaps another wall, or a room would fall below 4 m².
- An open or retracted wall can move only after it is closed again.
- A rejected action leaves state unchanged and shows a short reason.
- Wall states are exactly `chiusa`, `aperta`, and `ritirata`.
- Wall functions are exactly `piena`, `luce`, `schermo`, `deposito`, and `trasparenza`.
- Scenes are exactly Giorno, Notte, Ospiti, and Lavoro.
- Invalid saved data restores the sample apartment and shows: `Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.`
- If the 3D view fails, the plan stays usable and the app shows that the 3D view did not start.
- On narrow screens the plan stacks above the 3D view.
- Furniture does not block wall movement.
- Out of scope: accounts, server sync, drawing a plan from scratch, real home devices, physics, and first-person walking.

## File Structure

- Create: `package.json` — scripts and dependencies.
- Create: `tsconfig.json` — TypeScript config.
- Create: `vite.config.ts` — Vite and Vitest config.
- Create: `index.html` — app shell.
- Create: `src/styles.css` — layout, plan, and narrow-screen stacking.
- Create: `src/main.ts` — bootstraps store, views, and persistence.
- Create: `src/model/types.ts` — shared types.
- Create: `src/model/apartment.ts` — sample apartment, cells, and scene snapshots.
- Create: `src/rules/geometry.ts` — areas, overlaps, and wall movement.
- Create: `src/rules/rooms.ts` — merged room labels.
- Create: `src/rules/commands.ts` — state, function, scene, save, and reset commands.
- Create: `src/persistence/storage.ts` — load, validate, and save.
- Create: `src/state/store.ts` — command dispatch and subscriptions.
- Create: `src/ui/plan.ts` — 2D plan, selection, and wall hit testing.
- Create: `src/ui/controls.ts` — scene buttons and selected-wall actions.
- Create: `src/ui/view3d.ts` — Three.js rendering.
- Create: `tests/apartment.test.ts`
- Create: `tests/geometry.test.ts`
- Create: `tests/rooms.test.ts`
- Create: `tests/commands.test.ts`
- Create: `tests/storage.test.ts`
- Modify: `README.md` — how to run and use the app.

## Sample Layout

Cell coordinates use `x` from 0 to 19 and `y` from 0 to 13. A room rectangle is `[x0, x1) × [y0, y1)`.

| Room id | Name | Cells | Area |
| --- | --- | --- | --- |
| `ingresso` | Ingresso | x 0–4, y 0–8 | 8 m² |
| `soggiorno` | Soggiorno | x 4–12, y 0–8 | 16 m² |
| `studio` | Studio | x 12–20, y 0–4 | 8 m² |
| `camera` | Camera | x 12–20, y 4–14 | 20 m² |
| `cucina` | Cucina | x 0–8, y 8–14 | 12 m² |
| `bagno` | Bagno | x 8–12, y 8–14 | 6 m² |

Interior walls, all initially `chiusa` and `piena`:

| Wall id | Orientation | Position | Span | Rooms |
| --- | --- | --- | --- | --- |
| `w-ingresso-soggiorno` | verticale | x=4 | y 0–8 | ingresso, soggiorno |
| `w-ingresso-cucina` | orizzontale | y=8 | x 0–4 | ingresso, cucina |
| `w-soggiorno-cucina` | orizzontale | y=8 | x 4–8 | soggiorno, cucina |
| `w-soggiorno-studio` | verticale | x=12 | y 0–4 | soggiorno, studio |
| `w-soggiorno-camera` | verticale | x=12 | y 4–8 | soggiorno, camera |
| `w-studio-camera` | orizzontale | y=4 | x 12–20 | studio, camera |
| `w-cucina-bagno` | verticale | x=8 | y 8–14 | cucina, bagno |
| `w-bagno-camera` | verticale | x=12 | y 8–14 | bagno, camera |

A vertical wall at position `p` separates cells with `x = p - 1` on the negative side and `x = p` on the positive side. A horizontal wall at position `p` separates `y = p - 1` and `y = p`. `roomA` is the negative-side room and `roomB` is the positive-side room.

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/styles.css`
- Create: `src/main.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: nothing
- Produces: `npm test` runs Vitest; `npm run dev` serves the app; `npm run build` typechecks and builds.

- [ ] **Step 1: Write the scaffold files**

`package.json`:

```json
{
  "name": "casa-versatile",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "preview": "vite preview"
  }
}
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "lib": ["ES2022", "DOM"],
    "skipLibCheck": true
  },
  "include": ["src", "tests", "vite.config.ts"]
}
```

`vite.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
  },
});
```

`index.html`:

```html
<!doctype html>
<html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Casa Versatile</title>
    <link rel="stylesheet" href="/src/styles.css" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`src/styles.css`:

```css
:root {
  color: #1d1a16;
  background: #f4efe6;
  font-family: Georgia, "Times New Roman", serif;
}

* { box-sizing: border-box; }

body { margin: 0; }

#app { min-height: 100vh; }
```

`src/main.ts`:

```ts
const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Elemento #app mancante");
}
app.textContent = "Casa Versatile";
```

`README.md`:

```md
# Casa Versatile

Simulatore nel browser per riconfigurare un appartamento di esempio. Le pareti interne si spostano, si aprono o si ritirano e cambiano funzione. La stessa configurazione si vede sulla pianta e in vista 3D.

## Avvio

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```
```

- [ ] **Step 2: Install dependencies**

Run: `npm install three && npm install -D typescript vite vitest @types/three`

Expected: `package.json` lists `three`, `typescript`, `vite`, `vitest`, and `@types/three`.

- [ ] **Step 3: Verify the scaffold**

Run: `npm test`

Expected: Vitest exits 0 with no test files, or reports that no tests were found. If Vitest fails because no tests exist, continue; Task 2 adds the first test.

Run: `npm run build`

Expected: PASS, and `dist/index.html` exists.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src/styles.css src/main.ts README.md
git commit -m "chore: scaffold Casa Versatile app"
```

---

### Task 2: Sample apartment model

**Files:**
- Create: `src/model/types.ts`
- Create: `src/model/apartment.ts`
- Create: `tests/apartment.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `GRID_WIDTH = 20`, `GRID_HEIGHT = 14`, `CELL_AREA_M2 = 0.25`, `MIN_ROOM_AREA_M2 = 4`
  - `WallState`, `WallFunction`, `Orientation`, `SceneId`, `Wall`, `Room`, `SceneSnapshot`, `ApartmentState`
  - `createSampleApartment(): ApartmentState`
  - `cloneApartment(state: ApartmentState): ApartmentState`

- [ ] **Step 1: Write the failing test**

`tests/apartment.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";

describe("createSampleApartment", () => {
  it("builds the six rooms, eight interior walls, and four scenes", () => {
    const state = createSampleApartment();
    expect(state.rooms.map((room) => room.id)).toEqual([
      "ingresso",
      "soggiorno",
      "studio",
      "camera",
      "cucina",
      "bagno",
    ]);
    expect(state.walls).toHaveLength(8);
    expect(state.cells).toHaveLength(20 * 14);
    expect(state.walls.every((wall) => wall.state === "chiusa" && wall.function === "piena")).toBe(true);
    expect(Object.keys(state.scenes).sort()).toEqual(["giorno", "lavoro", "notte", "ospiti"]);
    expect(state.activeSceneId).toBe("giorno");
    expect(state.cells[0]).toBe("ingresso");
    expect(state.cells[4]).toBe("soggiorno");
    expect(state.cells[12]).toBe("studio");
    expect(state.cells[8 * 20]).toBe("cucina");
    expect(state.cells[8 * 20 + 8]).toBe("bagno");
    expect(state.cells[4 * 20 + 12]).toBe("camera");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/apartment.test.ts`

Expected: FAIL with an error that `../src/model/apartment` cannot be found.

- [ ] **Step 3: Write the model**

`src/model/types.ts`:

```ts
export const GRID_WIDTH = 20;
export const GRID_HEIGHT = 14;
export const CELL_AREA_M2 = 0.25;
export const MIN_ROOM_AREA_M2 = 4;

export type WallState = "chiusa" | "aperta" | "ritirata";
export type WallFunction = "piena" | "luce" | "schermo" | "deposito" | "trasparenza";
export type Orientation = "verticale" | "orizzontale";
export type SceneId = "giorno" | "notte" | "ospiti" | "lavoro";

export interface Room {
  id: string;
  name: string;
}

export interface Wall {
  id: string;
  orientation: Orientation;
  position: number;
  spanStart: number;
  spanEnd: number;
  state: WallState;
  function: WallFunction;
  roomA: string;
  roomB: string;
}

export interface WallSnapshot {
  id: string;
  position: number;
  spanStart: number;
  spanEnd: number;
  state: WallState;
  function: WallFunction;
}

export interface SceneSnapshot {
  walls: WallSnapshot[];
  cells: string[];
}

export interface ApartmentState {
  version: 1;
  rooms: Room[];
  walls: Wall[];
  cells: string[];
  activeSceneId: SceneId;
  scenes: Record<SceneId, SceneSnapshot>;
  message: string;
}
```

`src/model/apartment.ts`:

```ts
import {
  GRID_HEIGHT,
  GRID_WIDTH,
  type ApartmentState,
  type SceneId,
  type SceneSnapshot,
  type Wall,
} from "./types";

const ROOMS = [
  { id: "ingresso", name: "Ingresso" },
  { id: "soggiorno", name: "Soggiorno" },
  { id: "studio", name: "Studio" },
  { id: "camera", name: "Camera" },
  { id: "cucina", name: "Cucina" },
  { id: "bagno", name: "Bagno" },
];

function wall(
  id: string,
  orientation: Wall["orientation"],
  position: number,
  spanStart: number,
  spanEnd: number,
  roomA: string,
  roomB: string,
): Wall {
  return {
    id,
    orientation,
    position,
    spanStart,
    spanEnd,
    state: "chiusa",
    function: "piena",
    roomA,
    roomB,
  };
}

function baseWalls(): Wall[] {
  return [
    wall("w-ingresso-soggiorno", "verticale", 4, 0, 8, "ingresso", "soggiorno"),
    wall("w-ingresso-cucina", "orizzontale", 8, 0, 4, "ingresso", "cucina"),
    wall("w-soggiorno-cucina", "orizzontale", 8, 4, 8, "soggiorno", "cucina"),
    wall("w-soggiorno-studio", "verticale", 12, 0, 4, "soggiorno", "studio"),
    wall("w-soggiorno-camera", "verticale", 12, 4, 8, "soggiorno", "camera"),
    wall("w-studio-camera", "orizzontale", 4, 12, 20, "studio", "camera"),
    wall("w-cucina-bagno", "verticale", 8, 8, 14, "cucina", "bagno"),
    wall("w-bagno-camera", "verticale", 12, 8, 14, "bagno", "camera"),
  ];
}

function fillRect(cells: string[], x0: number, y0: number, x1: number, y1: number, roomId: string): void {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      cells[y * GRID_WIDTH + x] = roomId;
    }
  }
}

function baseCells(): string[] {
  const cells = Array.from({ length: GRID_WIDTH * GRID_HEIGHT }, () => "");
  fillRect(cells, 0, 0, 4, 8, "ingresso");
  fillRect(cells, 4, 0, 12, 8, "soggiorno");
  fillRect(cells, 12, 0, 20, 4, "studio");
  fillRect(cells, 12, 4, 20, 14, "camera");
  fillRect(cells, 0, 8, 8, 14, "cucina");
  fillRect(cells, 8, 8, 12, 14, "bagno");
  return cells;
}

function snapshot(walls: Wall[], cells: string[]): SceneSnapshot {
  return {
    walls: walls.map((item) => ({
      id: item.id,
      position: item.position,
      spanStart: item.spanStart,
      spanEnd: item.spanEnd,
      state: item.state,
      function: item.function,
    })),
    cells: [...cells],
  };
}

function withWalls(walls: Wall[], update: (wall: Wall) => void): Wall[] {
  const next = walls.map((item) => ({ ...item }));
  for (const item of next) update(item);
  return next;
}

function buildScenes(walls: Wall[], cells: string[]): Record<SceneId, SceneSnapshot> {
  const giorno = snapshot(walls, cells);
  const notteWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-camera" || item.id === "w-studio-camera" || item.id === "w-bagno-camera") {
      item.function = "luce";
    }
  });
  const ospitiWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-studio") item.state = "ritirata";
    if (item.id === "w-soggiorno-camera") item.function = "schermo";
  });
  const lavoroWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-studio") item.function = "schermo";
  });
  return {
    giorno,
    notte: snapshot(notteWalls, cells),
    ospiti: snapshot(ospitiWalls, cells),
    lavoro: snapshot(lavoroWalls, cells),
  };
}

export function cloneApartment(state: ApartmentState): ApartmentState {
  return structuredClone(state);
}

export function createSampleApartment(): ApartmentState {
  const walls = baseWalls();
  const cells = baseCells();
  return {
    version: 1,
    rooms: ROOMS.map((room) => ({ ...room })),
    walls,
    cells,
    activeSceneId: "giorno",
    scenes: buildScenes(walls, cells),
    message: "",
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/apartment.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/model/types.ts src/model/apartment.ts tests/apartment.test.ts
git commit -m "feat: add sample apartment model"
```

---

### Task 3: Wall movement rules

**Files:**
- Create: `src/rules/geometry.ts`
- Create: `tests/geometry.test.ts`

**Interfaces:**
- Consumes: `ApartmentState`, `Wall`, `GRID_WIDTH`, `GRID_HEIGHT`, `CELL_AREA_M2`, `MIN_ROOM_AREA_M2`, `createSampleApartment`, `cloneApartment`
- Produces:
  - `roomAreaM2(state: ApartmentState, roomId: string): number`
  - `moveWall(state: ApartmentState, wallId: string, delta: -1 | 1): { ok: true; state: ApartmentState } | { ok: false; state: ApartmentState; reason: string }`

- [ ] **Step 1: Write the failing tests**

`tests/geometry.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import { moveWall, roomAreaM2 } from "../src/rules/geometry";

describe("moveWall", () => {
  it("moves a closed wall by one cell and updates both room areas", () => {
    const start = createSampleApartment();
    const result = moveWall(start, "w-soggiorno-studio", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const wall = result.state.walls.find((item) => item.id === "w-soggiorno-studio");
    expect(wall?.position).toBe(13);
    expect(roomAreaM2(result.state, "soggiorno")).toBe(17);
    expect(roomAreaM2(result.state, "studio")).toBe(7);
    expect(start.walls.find((item) => item.id === "w-soggiorno-studio")?.position).toBe(12);
  });

  it("rejects a move that overlaps another wall", () => {
    const state = createSampleApartment();
    const blocker = state.walls.find((item) => item.id === "w-bagno-camera");
    if (!blocker) throw new Error("missing wall");
    blocker.position = 13;
    blocker.spanStart = 4;
    blocker.spanEnd = 8;
    const rejected = moveWall(state, "w-soggiorno-camera", 1);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) return;
    expect(rejected.reason).toBe("La parete si sovrappone a un'altra parete.");
  });

  it("rejects a move that drops a room below 4 m²", () => {
    const start = createSampleApartment();
    const first = moveWall(start, "w-cucina-bagno", 1);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(roomAreaM2(first.state, "bagno")).toBe(4.5);
    const rejected = moveWall(first.state, "w-cucina-bagno", 1);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) return;
    expect(rejected.reason).toBe("Un ambiente scenderebbe sotto 4 m².");
    expect(roomAreaM2(rejected.state, "bagno")).toBe(4.5);
  });

  it("rejects moving a wall that is not closed", () => {
    const state = createSampleApartment();
    const wall = state.walls.find((item) => item.id === "w-soggiorno-studio");
    if (!wall) throw new Error("missing wall");
    wall.state = "aperta";
    const rejected = moveWall(state, "w-soggiorno-studio", 1);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) return;
    expect(rejected.reason).toBe("Chiudi la parete prima di spostarla.");
  });

  it("rejects a move that leaves the envelope", () => {
    const state = createSampleApartment();
    const wall = state.walls.find((item) => item.id === "w-ingresso-soggiorno");
    if (!wall) throw new Error("missing wall");
    wall.position = 1;
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 12; x += 1) {
        state.cells[y * 20 + x] = x < 1 ? "ingresso" : "soggiorno";
      }
    }
    const rejected = moveWall(state, "w-ingresso-soggiorno", -1);
    expect(rejected.ok).toBe(false);
    if (rejected.ok) return;
    expect(rejected.reason).toBe("La parete non può uscire dall'involucro.");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/geometry.test.ts`

Expected: FAIL because `../src/rules/geometry` cannot be found.

- [ ] **Step 3: Write the movement rules**

`src/rules/geometry.ts`:

```ts
import { cloneApartment } from "../model/apartment";
import {
  CELL_AREA_M2,
  GRID_HEIGHT,
  GRID_WIDTH,
  MIN_ROOM_AREA_M2,
  type ApartmentState,
  type Wall,
} from "../model/types";

export type RuleResult =
  | { ok: true; state: ApartmentState }
  | { ok: false; state: ApartmentState; reason: string };

export function roomAreaM2(state: ApartmentState, roomId: string): number {
  const count = state.cells.filter((cell) => cell === roomId).length;
  return count * CELL_AREA_M2;
}

function cellIndex(x: number, y: number): number {
  return y * GRID_WIDTH + x;
}

function spansOverlap(a: Wall, b: Wall): boolean {
  return a.spanStart < b.spanEnd && b.spanStart < a.spanEnd;
}

function sideCells(wall: Wall, position: number, side: "negative" | "positive"): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];
  for (let span = wall.spanStart; span < wall.spanEnd; span += 1) {
    if (wall.orientation === "verticale") {
      const x = side === "negative" ? position - 1 : position;
      cells.push({ x, y: span });
    } else {
      const y = side === "negative" ? position - 1 : position;
      cells.push({ x: span, y });
    }
  }
  return cells;
}

export function moveWall(state: ApartmentState, wallId: string, delta: -1 | 1): RuleResult {
  const wall = state.walls.find((item) => item.id === wallId);
  if (!wall) {
    return { ok: false, state, reason: "Parete non trovata." };
  }
  if (wall.state !== "chiusa") {
    return { ok: false, state, reason: "Chiudi la parete prima di spostarla." };
  }

  const nextPosition = wall.position + delta;
  const limit = wall.orientation === "verticale" ? GRID_WIDTH : GRID_HEIGHT;
  if (nextPosition <= 0 || nextPosition >= limit) {
    return { ok: false, state, reason: "La parete non può uscire dall'involucro." };
  }

  const overlap = state.walls.some(
    (other) =>
      other.id !== wall.id &&
      other.state !== "ritirata" &&
      other.orientation === wall.orientation &&
      other.position === nextPosition &&
      spansOverlap(other, wall),
  );
  if (overlap) {
    return { ok: false, state, reason: "La parete si sovrappone a un'altra parete." };
  }

  const shrinkingSide = delta === 1 ? "positive" : "negative";
  const growingRoom = delta === 1 ? wall.roomA : wall.roomB;
  const shrinkingRoom = delta === 1 ? wall.roomB : wall.roomA;
  const taken = sideCells(wall, nextPosition, shrinkingSide);
  const ownsStrip = taken.every(({ x, y }) => {
    if (x < 0 || y < 0 || x >= GRID_WIDTH || y >= GRID_HEIGHT) return false;
    return state.cells[cellIndex(x, y)] === shrinkingRoom;
  });
  if (!ownsStrip) {
    return { ok: false, state, reason: "La parete non può uscire dall'involucro." };
  }

  const next = cloneApartment(state);
  const nextWall = next.walls.find((item) => item.id === wallId);
  if (!nextWall) {
    return { ok: false, state, reason: "Parete non trovata." };
  }
  for (const { x, y } of taken) {
    next.cells[cellIndex(x, y)] = growingRoom;
  }
  nextWall.position = nextPosition;

  if (roomAreaM2(next, wall.roomA) < MIN_ROOM_AREA_M2 || roomAreaM2(next, wall.roomB) < MIN_ROOM_AREA_M2) {
    return { ok: false, state, reason: "Un ambiente scenderebbe sotto 4 m²." };
  }

  next.message = "Parete spostata.";
  return { ok: true, state: next };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/geometry.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/rules/geometry.ts tests/geometry.test.ts
git commit -m "feat: validate and apply interior wall moves"
```

---

### Task 4: Wall state and merged room names

**Files:**
- Create: `src/rules/rooms.ts`
- Create: `tests/rooms.test.ts`
- Modify: `src/rules/commands.ts` is created in Task 5. This task only adds room labels.

**Interfaces:**
- Consumes: `ApartmentState`, `createSampleApartment`
- Produces: `visibleSpaces(state: ApartmentState): Array<{ roomIds: string[]; label: string }>`

- [ ] **Step 1: Write the failing test**

`tests/rooms.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import { visibleSpaces } from "../src/rules/rooms";

describe("visibleSpaces", () => {
  it("keeps separate names while walls are closed or open", () => {
    const state = createSampleApartment();
    const studio = state.walls.find((wall) => wall.id === "w-soggiorno-studio");
    if (!studio) throw new Error("missing wall");
    studio.state = "aperta";
    const labels = visibleSpaces(state).map((space) => space.label);
    expect(labels).toContain("Soggiorno");
    expect(labels).toContain("Studio");
    expect(labels).not.toContain("Soggiorno + Studio");
  });

  it("merges names when a wall is retracted and separates them again when closed", () => {
    const state = createSampleApartment();
    const studio = state.walls.find((wall) => wall.id === "w-soggiorno-studio");
    if (!studio) throw new Error("missing wall");
    studio.state = "ritirata";
    expect(visibleSpaces(state).map((space) => space.label)).toContain("Soggiorno + Studio");
    studio.state = "chiusa";
    const labels = visibleSpaces(state).map((space) => space.label);
    expect(labels).toContain("Soggiorno");
    expect(labels).toContain("Studio");
    expect(labels).not.toContain("Soggiorno + Studio");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/rooms.test.ts`

Expected: FAIL because `../src/rules/rooms` cannot be found.

- [ ] **Step 3: Write merged room labels**

`src/rules/rooms.ts`:

```ts
import type { ApartmentState } from "../model/types";

export interface VisibleSpace {
  roomIds: string[];
  label: string;
}

export function visibleSpaces(state: ApartmentState): VisibleSpace[] {
  const parent = new Map(state.rooms.map((room) => [room.id, room.id]));

  const find = (id: string): string => {
    const current = parent.get(id) ?? id;
    if (current === id) return id;
    const root = find(current);
    parent.set(id, root);
    return root;
  };

  const union = (a: string, b: string): void => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent.set(rootB, rootA);
  };

  for (const wall of state.walls) {
    if (wall.state === "ritirata") union(wall.roomA, wall.roomB);
  }

  const groups = new Map<string, string[]>();
  for (const room of state.rooms) {
    const root = find(room.id);
    const list = groups.get(root) ?? [];
    list.push(room.id);
    groups.set(root, list);
  }

  return [...groups.values()].map((roomIds) => ({
    roomIds,
    label: roomIds
      .map((id) => state.rooms.find((room) => room.id === id)?.name ?? id)
      .join(" + "),
  }));
}
```

Room order follows `state.rooms`, so the merged label is `Soggiorno + Studio`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/rooms.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/rules/rooms.ts tests/rooms.test.ts
git commit -m "feat: merge room names when a wall is retracted"
```

---

### Task 5: Wall commands, functions, scenes, save, and reset

**Files:**
- Create: `src/rules/commands.ts`
- Create: `tests/commands.test.ts`

**Interfaces:**
- Consumes: `moveWall`, `RuleResult`, `cloneApartment`, `createSampleApartment`, `WallState`, `WallFunction`, `SceneId`
- Produces:
  - `setWallState(state, wallId, wallState): RuleResult`
  - `setWallFunction(state, wallId, wallFunction): RuleResult`
  - `applyScene(state, sceneId): RuleResult`
  - `saveActiveScene(state): RuleResult`
  - `resetApartment(): ApartmentState`

- [ ] **Step 1: Write the failing tests**

`tests/commands.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import { applyScene, resetApartment, saveActiveScene, setWallFunction, setWallState } from "../src/rules/commands";
import { moveWall } from "../src/rules/geometry";
import { visibleSpaces } from "../src/rules/rooms";

describe("wall commands", () => {
  it("changes function without moving the wall", () => {
    const start = createSampleApartment();
    const result = setWallFunction(start, "w-soggiorno-studio", "schermo");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const wall = result.state.walls.find((item) => item.id === "w-soggiorno-studio");
    expect(wall?.function).toBe("schermo");
    expect(wall?.position).toBe(12);
  });

  it("retracts a wall and restores separate rooms when closed", () => {
    const opened = setWallState(createSampleApartment(), "w-soggiorno-studio", "ritirata");
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(visibleSpaces(opened.state).map((space) => space.label)).toContain("Soggiorno + Studio");
    const closed = setWallState(opened.state, "w-soggiorno-studio", "chiusa");
    expect(closed.ok).toBe(true);
    if (!closed.ok) return;
    expect(visibleSpaces(closed.state).map((space) => space.label)).toContain("Studio");
  });
});

describe("scenes", () => {
  it("applies each initial scene", () => {
    const start = createSampleApartment();
    const notte = applyScene(start, "notte");
    expect(notte.ok).toBe(true);
    if (!notte.ok) return;
    expect(notte.state.walls.find((wall) => wall.id === "w-soggiorno-camera")?.function).toBe("luce");
    expect(notte.state.walls.every((wall) => wall.state === "chiusa")).toBe(true);

    const ospiti = applyScene(start, "ospiti");
    expect(ospiti.ok).toBe(true);
    if (!ospiti.ok) return;
    expect(ospiti.state.walls.find((wall) => wall.id === "w-soggiorno-studio")?.state).toBe("ritirata");
    expect(ospiti.state.walls.find((wall) => wall.id === "w-soggiorno-camera")?.function).toBe("schermo");
    expect(visibleSpaces(ospiti.state).map((space) => space.label)).toContain("Soggiorno + Studio");

    const lavoro = applyScene(start, "lavoro");
    expect(lavoro.ok).toBe(true);
    if (!lavoro.ok) return;
    expect(lavoro.state.walls.find((wall) => wall.id === "w-soggiorno-studio")?.function).toBe("schermo");
    expect(lavoro.state.walls.find((wall) => wall.id === "w-soggiorno-studio")?.state).toBe("chiusa");

    const giorno = applyScene(notte.state, "giorno");
    expect(giorno.ok).toBe(true);
    if (!giorno.ok) return;
    expect(giorno.state.walls.every((wall) => wall.function === "piena" && wall.state === "chiusa")).toBe(true);
  });

  it("saves the active scene and resets the apartment", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const saved = saveActiveScene(moved.state);
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(saved.state.scenes.giorno.walls.find((wall) => wall.id === "w-soggiorno-studio")?.position).toBe(13);

    const reset = resetApartment();
    expect(reset.walls.find((wall) => wall.id === "w-soggiorno-studio")?.position).toBe(12);
    expect(reset.scenes.giorno.walls.find((wall) => wall.id === "w-soggiorno-studio")?.position).toBe(12);
    expect(reset.message).toBe("Appartamento ripristinato.");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/commands.test.ts`

Expected: FAIL because `../src/rules/commands` cannot be found.

- [ ] **Step 3: Write the commands**

`src/rules/commands.ts`:

```ts
import { cloneApartment, createSampleApartment } from "../model/apartment";
import type { ApartmentState, SceneId, SceneSnapshot, WallFunction, WallState } from "../model/types";
import type { RuleResult } from "./geometry";

function snapshotOf(state: ApartmentState): SceneSnapshot {
  return {
    walls: state.walls.map((wall) => ({
      id: wall.id,
      position: wall.position,
      spanStart: wall.spanStart,
      spanEnd: wall.spanEnd,
      state: wall.state,
      function: wall.function,
    })),
    cells: [...state.cells],
  };
}

function findWall(state: ApartmentState, wallId: string) {
  return state.walls.find((wall) => wall.id === wallId);
}

export function setWallState(state: ApartmentState, wallId: string, wallState: WallState): RuleResult {
  if (!findWall(state, wallId)) {
    return { ok: false, state, reason: "Parete non trovata." };
  }
  const next = cloneApartment(state);
  const wall = next.walls.find((item) => item.id === wallId);
  if (!wall) return { ok: false, state, reason: "Parete non trovata." };
  wall.state = wallState;
  next.message = wallState === "ritirata" ? "Parete ritirata." : wallState === "aperta" ? "Parete aperta." : "Parete chiusa.";
  return { ok: true, state: next };
}

export function setWallFunction(state: ApartmentState, wallId: string, wallFunction: WallFunction): RuleResult {
  const current = findWall(state, wallId);
  if (!current) return { ok: false, state, reason: "Parete non trovata." };
  if (current.state === "ritirata") {
    return { ok: false, state, reason: "Riporta la parete in vista prima di cambiarne la funzione." };
  }
  const next = cloneApartment(state);
  const wall = next.walls.find((item) => item.id === wallId);
  if (!wall) return { ok: false, state, reason: "Parete non trovata." };
  wall.function = wallFunction;
  next.message = "Funzione della parete aggiornata.";
  return { ok: true, state: next };
}

export function applyScene(state: ApartmentState, sceneId: SceneId): RuleResult {
  const scene = state.scenes[sceneId];
  if (!scene) return { ok: false, state, reason: "Scena non trovata." };
  const next = cloneApartment(state);
  next.cells = [...scene.cells];
  next.activeSceneId = sceneId;
  for (const saved of scene.walls) {
    const wall = next.walls.find((item) => item.id === saved.id);
    if (!wall) return { ok: false, state, reason: "Scena non valida." };
    wall.position = saved.position;
    wall.spanStart = saved.spanStart;
    wall.spanEnd = saved.spanEnd;
    wall.state = saved.state;
    wall.function = saved.function;
  }
  next.message = "Scena applicata.";
  return { ok: true, state: next };
}

export function saveActiveScene(state: ApartmentState): RuleResult {
  const next = cloneApartment(state);
  next.scenes[next.activeSceneId] = snapshotOf(next);
  next.message = "Scena salvata.";
  return { ok: true, state: next };
}

export function resetApartment(): ApartmentState {
  const next = createSampleApartment();
  next.message = "Appartamento ripristinato.";
  return next;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/commands.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/rules/commands.ts tests/commands.test.ts
git commit -m "feat: add wall, scene, save, and reset commands"
```

---

### Task 6: Local persistence

**Files:**
- Create: `src/persistence/storage.ts`
- Create: `tests/storage.test.ts`

**Interfaces:**
- Consumes: `ApartmentState`, `createSampleApartment`
- Produces:
  - `STORAGE_KEY = "casa-versatile:v1"`
  - `loadApartment(storage: Pick<Storage, "getItem">): ApartmentState`
  - `saveApartment(storage: Pick<Storage, "setItem">, state: ApartmentState): void`

- [ ] **Step 1: Write the failing tests**

`tests/storage.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import { loadApartment, saveApartment, STORAGE_KEY } from "../src/persistence/storage";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(STORAGE_KEY, initial);
  return {
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe("storage", () => {
  it("starts from the sample apartment when nothing is saved", () => {
    const state = loadApartment(memoryStorage());
    expect(state.walls).toHaveLength(8);
    expect(state.message).toBe("");
  });

  it("round-trips a saved apartment", () => {
    const storage = memoryStorage();
    const state = createSampleApartment();
    const wall = state.walls.find((item) => item.id === "w-soggiorno-studio");
    if (!wall) throw new Error("missing wall");
    wall.function = "schermo";
    saveApartment(storage, state);
    const loaded = loadApartment(storage);
    expect(loaded.walls.find((item) => item.id === "w-soggiorno-studio")?.function).toBe("schermo");
  });

  it("restores the sample apartment when saved data is invalid", () => {
    const state = loadApartment(memoryStorage("{not-json"));
    expect(state.walls.find((item) => item.id === "w-soggiorno-studio")?.position).toBe(12);
    expect(state.message).toBe("Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/storage.test.ts`

Expected: FAIL because `../src/persistence/storage` cannot be found.

- [ ] **Step 3: Write persistence**

`src/persistence/storage.ts`:

```ts
import { createSampleApartment } from "../model/apartment";
import type { ApartmentState, SceneId, WallFunction, WallState } from "../model/types";

export const STORAGE_KEY = "casa-versatile:v1";

const SCENE_IDS: SceneId[] = ["giorno", "notte", "ospiti", "lavoro"];
const WALL_STATES: WallState[] = ["chiusa", "aperta", "ritirata"];
const WALL_FUNCTIONS: WallFunction[] = ["piena", "luce", "schermo", "deposito", "trasparenza"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function validState(value: unknown): value is ApartmentState {
  if (!isRecord(value) || value.version !== 1) return false;
  if (!Array.isArray(value.rooms) || !Array.isArray(value.walls) || !Array.isArray(value.cells)) return false;
  if (value.cells.length !== 280) return false;
  if (!SCENE_IDS.includes(value.activeSceneId as SceneId)) return false;
  if (!isRecord(value.scenes)) return false;
  const walls = value.walls;
  if (walls.length !== 8) return false;
  for (const wall of walls) {
    if (!isRecord(wall)) return false;
    if (!WALL_STATES.includes(wall.state as WallState)) return false;
    if (!WALL_FUNCTIONS.includes(wall.function as WallFunction)) return false;
    if (typeof wall.position !== "number" || typeof wall.id !== "string") return false;
  }
  for (const sceneId of SCENE_IDS) {
    const scene = value.scenes[sceneId];
    if (!isRecord(scene) || !Array.isArray(scene.walls) || !Array.isArray(scene.cells)) return false;
    if (scene.cells.length !== 280 || scene.walls.length !== 8) return false;
  }
  return typeof value.message === "string";
}

export function loadApartment(storage: Pick<Storage, "getItem">): ApartmentState {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return createSampleApartment();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!validState(parsed)) {
      const fallback = createSampleApartment();
      fallback.message = "Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.";
      return fallback;
    }
    return parsed;
  } catch {
    const fallback = createSampleApartment();
    fallback.message = "Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.";
    return fallback;
  }
}

export function saveApartment(storage: Pick<Storage, "setItem">, state: ApartmentState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/storage.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/persistence/storage.ts tests/storage.test.ts
git commit -m "feat: persist apartment state in local storage"
```

---

### Task 7: Store

**Files:**
- Create: `src/state/store.ts`

**Interfaces:**
- Consumes: `loadApartment`, `saveApartment`, `moveWall`, `setWallState`, `setWallFunction`, `applyScene`, `saveActiveScene`, `resetApartment`
- Produces:
  - `createStore(storage: Storage): Store`
  - `Store.getState(): ApartmentState`
  - `Store.subscribe(listener: () => void): void`
  - `Store.move(wallId, delta): void`
  - `Store.setState(wallId, wallState): void`
  - `Store.setFunction(wallId, wallFunction): void`
  - `Store.apply(sceneId): void`
  - `Store.saveScene(): void`
  - `Store.reset(): void`

- [ ] **Step 1: Write the store**

This task has no separate unit test file because the commands and storage are already covered. The store only dispatches those functions and persists accepted changes.

`src/state/store.ts`:

```ts
import type { ApartmentState, SceneId, WallFunction, WallState } from "../model/types";
import { loadApartment, saveApartment } from "../persistence/storage";
import { applyScene, resetApartment, saveActiveScene, setWallFunction, setWallState } from "../rules/commands";
import { moveWall, type RuleResult } from "../rules/geometry";

export interface Store {
  getState(): ApartmentState;
  subscribe(listener: () => void): void;
  move(wallId: string, delta: -1 | 1): void;
  setWallState(wallId: string, wallState: WallState): void;
  setWallFunction(wallId: string, wallFunction: WallFunction): void;
  applyScene(sceneId: SceneId): void;
  saveScene(): void;
  reset(): void;
}

export function createStore(storage: Storage): Store {
  let state = loadApartment(storage);
  const listeners = new Set<() => void>();

  const emit = (): void => {
    for (const listener of listeners) listener();
  };

  const commit = (result: RuleResult): void => {
    if (!result.ok) {
      state = { ...state, message: result.reason };
      emit();
      return;
    }
    state = result.state;
    saveApartment(storage, state);
    emit();
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
    },
    move(wallId, delta) {
      commit(moveWall(state, wallId, delta));
    },
    setWallState(wallId, wallState) {
      commit(setWallState(state, wallId, wallState));
    },
    setWallFunction(wallId, wallFunction) {
      commit(setWallFunction(state, wallId, wallFunction));
    },
    applyScene(sceneId) {
      commit(applyScene(state, sceneId));
    },
    saveScene() {
      commit(saveActiveScene(state));
    },
    reset() {
      state = resetApartment();
      saveApartment(storage, state);
      emit();
    },
  };
}
```

Rejected commands update only the message on the current state object copy. Use this rejection branch so the previous apartment data stays intact:

The implementation above spreads `state` and replaces `message`. That keeps walls and cells unchanged. Good.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`

Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add src/state/store.ts
git commit -m "feat: add apartment store"
```

---

### Task 8: Floor plan and controls

**Files:**
- Create: `src/ui/plan.ts`
- Create: `src/ui/controls.ts`
- Modify: `src/styles.css`
- Modify: `src/main.ts`
- Modify: `index.html`

**Interfaces:**
- Consumes: `Store`, `visibleSpaces`, `ApartmentState`, `GRID_WIDTH`, `GRID_HEIGHT`
- Produces:
  - `renderPlan(canvas: HTMLCanvasElement, state: ApartmentState, selectedWallId: string | null): void`
  - `wallAtPoint(state: ApartmentState, cellX: number, cellY: number): string | null`
  - `renderControls(root: HTMLElement, store: Store, selectedWallId: string | null): void`

- [ ] **Step 1: Write the plan renderer and hit test**

`src/ui/plan.ts`:

```ts
import { GRID_HEIGHT, GRID_WIDTH, type ApartmentState } from "../model/types";
import { visibleSpaces } from "../rules/rooms";

const ROOM_COLORS: Record<string, string> = {
  ingresso: "#e7d7c1",
  soggiorno: "#f3e6d4",
  studio: "#e4ddd0",
  camera: "#d9e2ea",
  cucina: "#efe3c8",
  bagno: "#dce8e4",
};

export function wallAtPoint(state: ApartmentState, x: number, y: number): string | null {
  for (const wall of state.walls) {
    if (wall.state === "ritirata") continue;
    if (wall.orientation === "verticale") {
      const onLine = Math.abs(x - wall.position) < 0.35;
      if (onLine && y >= wall.spanStart && y <= wall.spanEnd) return wall.id;
    } else {
      const onLine = Math.abs(y - wall.position) < 0.35;
      if (onLine && x >= wall.spanStart && x <= wall.spanEnd) return wall.id;
    }
  }
  return null;
}

export function renderPlan(
  canvas: HTMLCanvasElement,
  state: ApartmentState,
  selectedWallId: string | null,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const cell = canvas.width / GRID_WIDTH;
  context.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      const roomId = state.cells[y * GRID_WIDTH + x] ?? "";
      context.fillStyle = ROOM_COLORS[roomId] ?? "#ddd";
      context.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  context.strokeStyle = "#3b332b";
  context.lineWidth = 6;
  context.strokeRect(0, 0, canvas.width, canvas.height);

  for (const wall of state.walls) {
    if (wall.state === "ritirata") continue;
    context.beginPath();
    context.strokeStyle = wall.id === selectedWallId ? "#b5522a" : "#3b332b";
    context.lineWidth = wall.id === selectedWallId ? 6 : 4;
    if (wall.state === "aperta") context.setLineDash([8, 6]);
    else context.setLineDash([]);
    if (wall.orientation === "verticale") {
      context.moveTo(wall.position * cell, wall.spanStart * cell);
      context.lineTo(wall.position * cell, wall.spanEnd * cell);
    } else {
      context.moveTo(wall.spanStart * cell, wall.position * cell);
      context.lineTo(wall.spanEnd * cell, wall.position * cell);
    }
    context.stroke();
  }
  context.setLineDash([]);

  context.fillStyle = "#1d1a16";
  context.font = "16px Georgia, serif";
  context.textAlign = "center";
  for (const space of visibleSpaces(state)) {
    const points: Array<{ x: number; y: number }> = [];
    state.cells.forEach((roomId, index) => {
      if (!space.roomIds.includes(roomId)) return;
      points.push({ x: index % GRID_WIDTH, y: Math.floor(index / GRID_WIDTH) });
    });
    if (points.length === 0) continue;
    const cx = points.reduce((sum, point) => sum + point.x + 0.5, 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point.y + 0.5, 0) / points.length;
    context.fillText(space.label, cx * cell, cy * cell);
  }

  const furniture: Record<string, string> = {
    ingresso: "appendiabiti",
    soggiorno: "divano",
    studio: "scrivania",
    camera: "letto",
    cucina: "tavolo",
    bagno: "vasca",
  };
  context.fillStyle = "#6d6258";
  context.font = "12px Georgia, serif";
  for (const room of state.rooms) {
    const points: Array<{ x: number; y: number }> = [];
    state.cells.forEach((roomId, index) => {
      if (roomId !== room.id) return;
      points.push({ x: index % GRID_WIDTH, y: Math.floor(index / GRID_WIDTH) });
    });
    if (points.length === 0) continue;
    const cx = points.reduce((sum, point) => sum + point.x + 0.5, 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point.y + 0.5, 0) / points.length;
    context.fillText(furniture[room.id] ?? "", cx * cell, cy * cell + 16);
  }

  context.strokeStyle = "#6f8798";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, 2 * cell);
  context.lineTo(0, 4 * cell);
  context.moveTo(8 * cell, 0);
  context.lineTo(11 * cell, 0);
  context.moveTo(15 * cell, 0);
  context.lineTo(18 * cell, 0);
  context.moveTo(GRID_WIDTH * cell, 6 * cell);
  context.lineTo(GRID_WIDTH * cell, 10 * cell);
  context.stroke();
}
```

- [ ] **Step 2: Write the controls**

`src/ui/controls.ts`:

```ts
import type { SceneId, WallFunction, WallState } from "../model/types";
import type { Store } from "../state/store";

const SCENES: Array<{ id: SceneId; label: string }> = [
  { id: "giorno", label: "Giorno" },
  { id: "notte", label: "Notte" },
  { id: "ospiti", label: "Ospiti" },
  { id: "lavoro", label: "Lavoro" },
];

const FUNCTIONS: Array<{ id: WallFunction; label: string }> = [
  { id: "piena", label: "Piena" },
  { id: "luce", label: "Luce" },
  { id: "schermo", label: "Schermo" },
  { id: "deposito", label: "Deposito" },
  { id: "trasparenza", label: "Trasparenza" },
];

const STATES: Array<{ id: WallState; label: string }> = [
  { id: "chiusa", label: "Chiudi" },
  { id: "aperta", label: "Apri" },
  { id: "ritirata", label: "Ritira" },
];

export function renderControls(root: HTMLElement, store: Store, selectedWallId: string | null): void {
  const state = store.getState();
  const selected = state.walls.find((wall) => wall.id === selectedWallId) ?? null;
  root.innerHTML = "";

  const scenes = document.createElement("div");
  scenes.className = "scenes";
  for (const scene of SCENES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = scene.label;
    button.className = state.activeSceneId === scene.id ? "active" : "";
    button.addEventListener("click", () => store.applyScene(scene.id));
    scenes.append(button);
  }

  const save = document.createElement("button");
  save.type = "button";
  save.textContent = "Salva scena";
  save.addEventListener("click", () => store.saveScene());
  scenes.append(save);

  const reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = "Ripristina appartamento";
  reset.addEventListener("click", () => store.reset());
  scenes.append(reset);
  root.append(scenes);

  const message = document.createElement("p");
  message.className = "message";
  message.textContent = state.message;
  root.append(message);

  const panel = document.createElement("div");
  panel.className = "wall-panel";
  if (!selected) {
    panel.textContent = "Seleziona una parete interna sulla pianta.";
    root.append(panel);
    return;
  }

  const title = document.createElement("p");
  const nameA = state.rooms.find((room) => room.id === selected.roomA)?.name ?? selected.roomA;
  const nameB = state.rooms.find((room) => room.id === selected.roomB)?.name ?? selected.roomB;
  title.textContent = `Parete selezionata: ${nameA} / ${nameB}`;
  panel.append(title);

  const moves = document.createElement("div");
  for (const delta of [-1, 1] as const) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = delta === -1 ? "Sposta indietro" : "Sposta avanti";
    button.addEventListener("click", () => store.move(selected.id, delta));
    moves.append(button);
  }
  panel.append(moves);

  const states = document.createElement("div");
  for (const item of STATES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.addEventListener("click", () => store.setWallState(selected.id, item.id));
    states.append(button);
  }
  panel.append(states);

  const functions = document.createElement("div");
  for (const item of FUNCTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.disabled = selected.state === "ritirata";
    button.addEventListener("click", () => store.setWallFunction(selected.id, item.id));
    functions.append(button);
  }
  panel.append(functions);
  root.append(panel);
}
```

- [ ] **Step 3: Add layout styles and a temporary plan boot**

Append to `src/styles.css`:

```css
.shell { display: grid; gap: 16px; padding: 16px; }
.stage { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.scenes, .wall-panel, .wall-panel div { display: flex; flex-wrap: wrap; gap: 8px; }
button { font: inherit; padding: 8px 12px; cursor: pointer; }
button.active { background: #1d1a16; color: #f4efe6; }
.message { min-height: 1.4em; }
canvas, .view3d { width: 100%; background: #fff; border: 1px solid #d9d0c3; }
.view3d { min-height: 420px; }
@media (max-width: 800px) {
  .stage { grid-template-columns: 1fr; }
}
```

Replace `src/main.ts`:

```ts
import { createStore } from "./state/store";
import { renderControls } from "./ui/controls";
import { renderPlan, wallAtPoint } from "./ui/plan";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Elemento #app mancante");

app.innerHTML = `
  <div class="shell">
    <header><h1>Casa Versatile</h1><div id="controls"></div></header>
    <div class="stage">
      <canvas id="plan" width="640" height="448"></canvas>
      <div id="view3d" class="view3d"></div>
    </div>
  </div>
`;

const store = createStore(localStorage);
const canvas = document.querySelector<HTMLCanvasElement>("#plan");
const controls = document.querySelector<HTMLDivElement>("#controls");
if (!canvas || !controls) throw new Error("Interfaccia incompleta");

let selectedWallId: string | null = null;

function draw(): void {
  renderPlan(canvas, store.getState(), selectedWallId);
  renderControls(controls, store, selectedWallId);
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 20;
  const y = ((event.clientY - rect.top) / rect.height) * 14;
  selectedWallId = wallAtPoint(store.getState(), x, y);
  draw();
});

store.subscribe(draw);
draw();
```

- [ ] **Step 4: Verify plan interaction manually**

Run: `npm run dev -- --host 127.0.0.1 --port 5173`

Expected: the page shows the sample plan, scene buttons, and the message area. Clicking an interior wall selects it. Move, open, retract, close, and function buttons update the plan and the message. The 3D panel is still empty; Task 9 fills it.

- [ ] **Step 5: Commit**

```bash
git add src/ui/plan.ts src/ui/controls.ts src/styles.css src/main.ts
git commit -m "feat: add floor plan selection and wall controls"
```

---

### Task 9: 3D view

**Files:**
- Create: `src/ui/view3d.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `ApartmentState`, `GRID_WIDTH`, `GRID_HEIGHT`, `SceneId`
- Produces: `mountView3d(container: HTMLElement): { render(state: ApartmentState): void; dispose(): void }`
- On failure, `mountView3d` throws and `main.ts` shows `La vista 3D non è partita. La pianta resta usabile.`

- [ ] **Step 1: Write the 3D view**

`src/ui/view3d.ts`:

```ts
import * as THREE from "three";
import { GRID_HEIGHT, GRID_WIDTH, type ApartmentState, type Wall } from "../model/types";

const CELL = 0.5;
const WALL_HEIGHT = 2.6;

function materialFor(wall: Wall): THREE.Material {
  switch (wall.function) {
    case "piena":
      return new THREE.MeshStandardMaterial({ color: "#d8cfc2" });
    case "luce":
      return new THREE.MeshStandardMaterial({ color: "#f0c27a", emissive: "#c9842a", emissiveIntensity: 0.6 });
    case "schermo":
      return new THREE.MeshStandardMaterial({ color: "#1c2430", emissive: "#243044", emissiveIntensity: 0.4 });
    case "deposito":
      return new THREE.MeshStandardMaterial({ color: "#8d6a45" });
    case "trasparenza":
      return new THREE.MeshStandardMaterial({ color: "#d7eef2", transparent: true, opacity: 0.35 });
    default: {
      const exhaustive: never = wall.function;
      return exhaustive;
    }
  }
}

function wallMesh(wall: Wall): THREE.Mesh {
  const length = (wall.spanEnd - wall.spanStart) * CELL;
  const geometry = new THREE.BoxGeometry(
    wall.orientation === "verticale" ? 0.08 : length,
    WALL_HEIGHT,
    wall.orientation === "verticale" ? length : 0.08,
  );
  const mesh = new THREE.Mesh(geometry, materialFor(wall));
  const mid = (wall.spanStart + wall.spanEnd) / 2;
  if (wall.orientation === "verticale") {
    mesh.position.set(wall.position * CELL, WALL_HEIGHT / 2, mid * CELL);
  } else {
    mesh.position.set(mid * CELL, WALL_HEIGHT / 2, wall.position * CELL);
  }
  if (wall.state === "aperta") mesh.scale.y = 0.35;
  return mesh;
}

export function mountView3d(container: HTMLElement): { render(state: ApartmentState): void; dispose(): void } {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f7f1e8");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(8, 10, 14);
  camera.lookAt(5, 0, 3.5);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  container.append(renderer.domElement);
  const ambient = new THREE.AmbientLight("#ffffff", 0.7);
  const sun = new THREE.DirectionalLight("#ffffff", 0.8);
  sun.position.set(4, 8, 6);
  scene.add(ambient, sun);
  const root = new THREE.Group();
  scene.add(root);

  const resize = (): void => {
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  resize();
  window.addEventListener("resize", resize);

  return {
    render(state) {
      for (const child of [...root.children]) {
        root.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const material = child.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      }
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(GRID_WIDTH * CELL, 0.05, GRID_HEIGHT * CELL),
        new THREE.MeshStandardMaterial({ color: "#efe6d8" }),
      );
      floor.position.set((GRID_WIDTH * CELL) / 2, 0, (GRID_HEIGHT * CELL) / 2);
      root.add(floor);

      const shell = [
        { w: GRID_WIDTH * CELL, d: 0.08, x: (GRID_WIDTH * CELL) / 2, z: 0 },
        { w: GRID_WIDTH * CELL, d: 0.08, x: (GRID_WIDTH * CELL) / 2, z: GRID_HEIGHT * CELL },
        { w: 0.08, d: GRID_HEIGHT * CELL, x: 0, z: (GRID_HEIGHT * CELL) / 2 },
        { w: 0.08, d: GRID_HEIGHT * CELL, x: GRID_WIDTH * CELL, z: (GRID_HEIGHT * CELL) / 2 },
      ];
      for (const piece of shell) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(piece.w, WALL_HEIGHT, piece.d),
          new THREE.MeshStandardMaterial({ color: "#cfc3b4" }),
        );
        mesh.position.set(piece.x, WALL_HEIGHT / 2, piece.z);
        root.add(mesh);
      }

      for (const wall of state.walls) {
        if (wall.state === "ritirata") continue;
        root.add(wallMesh(wall));
        if (wall.function === "luce") {
          const light = new THREE.PointLight("#ffd7a1", wall.function === "luce" && state.activeSceneId === "notte" ? 0.4 : 1.1, 4);
          light.position.copy(wallMesh(wall).position);
          root.add(light);
        }
      }

      for (const room of state.rooms) {
        const points: Array<{ x: number; y: number }> = [];
        state.cells.forEach((roomId, index) => {
          if (roomId !== room.id) return;
          points.push({ x: (index % GRID_WIDTH) + 0.5, y: Math.floor(index / GRID_WIDTH) + 0.5 });
        });
        if (points.length === 0) continue;
        const cx = points.reduce((sum, point) => sum + point.x, 0) / points.length;
        const cy = points.reduce((sum, point) => sum + point.y, 0) / points.length;
        const piece = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.4, 0.6),
          new THREE.MeshStandardMaterial({ color: "#b08968" }),
        );
        piece.position.set(cx * CELL, 0.25, cy * CELL);
        root.add(piece);
      }

      const night = state.activeSceneId === "notte";
      ambient.intensity = night ? 0.25 : 0.7;
      sun.intensity = night ? 0.15 : 0.8;
      scene.background = new THREE.Color(night ? "#1b1a22" : "#f7f1e8");
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
```

- [ ] **Step 2: Mount the view from main**

In `src/main.ts`, import `mountView3d` and after the plan boot add:

```ts
const viewRoot = document.querySelector<HTMLDivElement>("#view3d");
if (!viewRoot) throw new Error("Interfaccia incompleta");

let view: { render(state: ReturnType<typeof store.getState>): void } | null = null;
try {
  view = mountView3d(viewRoot);
} catch {
  viewRoot.textContent = "La vista 3D non è partita. La pianta resta usabile.";
}

function draw(): void {
  renderPlan(canvas, store.getState(), selectedWallId);
  renderControls(controls, store, selectedWallId);
  view?.render(store.getState());
}
```

Remove the earlier `draw` function so only this one remains.

- [ ] **Step 3: Verify the 3D view manually**

Run: `npm run dev -- --host 127.0.0.1 --port 5173`

Expected: the right panel shows the apartment volume. Moving a wall, retracting `w-soggiorno-studio`, applying Notte, and changing a wall to trasparenza all update the 3D view. If WebGL is unavailable, the plan still works and the 3D panel shows the failure message.

- [ ] **Step 4: Commit**

```bash
git add src/ui/view3d.ts src/main.ts
git commit -m "feat: render the apartment in 3D"
```

---

### Task 10: Full verification

**Files:**
- Modify: `README.md` only if a run command changed. No behavior change is planned here.

**Interfaces:**
- Consumes: the finished app
- Produces: passing automated tests and a manual browser check

- [ ] **Step 1: Run the automated suite**

Run: `npm test`

Expected: PASS for `tests/apartment.test.ts`, `tests/geometry.test.ts`, `tests/rooms.test.ts`, `tests/commands.test.ts`, and `tests/storage.test.ts`.

Run: `npm run build`

Expected: PASS

- [ ] **Step 2: Check the browser flows**

With the dev server running, verify:

- the sample apartment opens with six room names;
- selecting a closed wall and moving it updates plan and 3D;
- an invalid move leaves the wall in place and shows the reason;
- opening draws a passage and keeps room names separate;
- retracting `Soggiorno` / `Studio` shows `Soggiorno + Studio` and hides that wall in 3D;
- each function changes the selected wall in both views;
- Giorno, Notte, Ospiti, and Lavoro apply their saved layout;
- Salva scena keeps a moved wall after reapplying that scene;
- reload keeps the last valid configuration;
- Ripristina appartamento returns the initial layout;
- a viewport narrower than 800 px stacks the plan above the 3D view.

- [ ] **Step 3: Commit only if verification required a fix**

If a fix was required, commit it with a message that names the failing behavior. If no file changed, do not create an empty commit.
