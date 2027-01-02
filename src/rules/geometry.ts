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

function roomAt(state: ApartmentState, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= GRID_WIDTH || y >= GRID_HEIGHT) return "";
  return state.cells[cellIndex(x, y)] ?? "";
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

function verticalEdgeCovered(walls: Wall[], x: number, y: number): boolean {
  for (const wall of walls) {
    if (wall.state === "ritirata") continue;
    if (wall.orientation !== "verticale" || wall.position !== x) continue;
    if (y >= wall.spanStart && y < wall.spanEnd) return true;
  }
  return false;
}

function horizontalEdgeCovered(walls: Wall[], x: number, y: number): boolean {
  for (const wall of walls) {
    if (wall.state === "ritirata") continue;
    if (wall.orientation !== "orizzontale" || wall.position !== y) continue;
    if (x >= wall.spanStart && x < wall.spanEnd) return true;
  }
  return false;
}

function wallSpanValid(wall: Wall): boolean {
  const limit = wall.orientation === "verticale" ? GRID_HEIGHT : GRID_WIDTH;
  return wall.spanStart >= 0 && wall.spanEnd <= limit && wall.spanStart < wall.spanEnd;
}

function wallsOverlapAtSameLine(walls: Wall[]): boolean {
  for (let i = 0; i < walls.length; i += 1) {
    for (let j = i + 1; j < walls.length; j += 1) {
      const a = walls[i];
      const b = walls[j];
      if (a.state === "ritirata" || b.state === "ritirata") continue;
      if (a.orientation !== b.orientation || a.position !== b.position) continue;
      if (spansOverlap(a, b)) return true;
    }
  }
  return false;
}

function uncoveredInteriorEdges(state: ApartmentState): Array<{ kind: "vertical" | "horizontal"; x: number; y: number }> {
  const missing: Array<{ kind: "vertical" | "horizontal"; x: number; y: number }> = [];
  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      if (x + 1 < GRID_WIDTH) {
        const west = roomAt(state, x, y);
        const east = roomAt(state, x + 1, y);
        if (west && east && west !== east && !verticalEdgeCovered(state.walls, x + 1, y)) {
          missing.push({ kind: "vertical", x: x + 1, y });
        }
      }
      if (y + 1 < GRID_HEIGHT) {
        const north = roomAt(state, x, y);
        const south = roomAt(state, x, y + 1);
        if (north && south && north !== south && !horizontalEdgeCovered(state.walls, x, y + 1)) {
          missing.push({ kind: "horizontal", x, y: y + 1 });
        }
      }
    }
  }
  return missing;
}

function layoutConsistent(state: ApartmentState): boolean {
  if (state.walls.some((wall) => wall.state !== "ritirata" && !wallSpanValid(wall))) return false;
  if (wallsOverlapAtSameLine(state.walls)) return false;
  if (state.walls.some((wall) => wall.state !== "ritirata" && !wallSeparatesRooms(state, wall, wall.position))) {
    return false;
  }
  return uncoveredInteriorEdges(state).every((edge) => edgeAllowedByRetraction(state, edge));
}

function wallSeparatesRooms(state: ApartmentState, wall: Wall, position: number): boolean {
  for (const { x, y } of sideCells(wall, position, "negative")) {
    const opposite = wall.orientation === "verticale" ? { x: x + 1, y } : { x, y: y + 1 };
    if (opposite.x >= GRID_WIDTH || opposite.y >= GRID_HEIGHT) return false;
    const neg = state.cells[cellIndex(x, y)];
    const pos = state.cells[cellIndex(opposite.x, opposite.y)];
    if (neg !== wall.roomA || pos !== wall.roomB) return false;
  }
  return true;
}

function edgeRooms(
  state: ApartmentState,
  orientation: Wall["orientation"],
  position: number,
  span: number,
): { neg: string; pos: string } {
  if (orientation === "verticale") {
    return { neg: roomAt(state, position - 1, span), pos: roomAt(state, position, span) };
  }
  return { neg: roomAt(state, span, position - 1), pos: roomAt(state, span, position) };
}

function pairRuns(
  state: ApartmentState,
  orientation: Wall["orientation"],
  position: number,
  roomA: string,
  roomB: string,
): Array<{ start: number; end: number }> {
  const limit = orientation === "verticale" ? GRID_HEIGHT : GRID_WIDTH;
  const runs: Array<{ start: number; end: number }> = [];
  let start = -1;
  for (let span = 0; span <= limit; span += 1) {
    const rooms = span < limit ? edgeRooms(state, orientation, position, span) : { neg: "", pos: "" };
    const match = rooms.neg === roomA && rooms.pos === roomB;
    if (match && start < 0) start = span;
    if (!match && start >= 0) {
      runs.push({ start, end: span });
      start = -1;
    }
  }
  return runs;
}

function pickRun(
  runs: Array<{ start: number; end: number }>,
  spanStart: number,
  spanEnd: number,
): { start: number; end: number } | undefined {
  return runs.find((run) => run.start < spanEnd && spanStart < run.end) ?? runs[0];
}

function wallCoversPairRun(
  wall: Wall,
  runs: Array<{ start: number; end: number }>,
): boolean {
  return runs.some((run) => run.start < wall.spanEnd && wall.spanStart < run.end);
}

function cloneWall(wall: Wall, spanStart: number, spanEnd: number, id: string): Wall {
  return { ...wall, id, spanStart, spanEnd };
}

function pairRetracted(state: ApartmentState, roomA: string, roomB: string): boolean {
  return state.walls.some(
    (wall) =>
      wall.state === "ritirata" &&
      ((wall.roomA === roomA && wall.roomB === roomB) || (wall.roomA === roomB && wall.roomB === roomA)),
  );
}

function edgeAllowedByRetraction(
  state: ApartmentState,
  edge: { kind: "vertical" | "horizontal"; x: number; y: number },
): boolean {
  if (edge.kind === "vertical") {
    return pairRetracted(state, roomAt(state, edge.x - 1, edge.y), roomAt(state, edge.x, edge.y));
  }
  return pairRetracted(state, roomAt(state, edge.x, edge.y - 1), roomAt(state, edge.x, edge.y));
}

function mergeCompatibleWalls(walls: Wall[]): Wall[] {
  const sorted = [...walls].sort((a, b) => {
    if (a.orientation !== b.orientation) return a.orientation.localeCompare(b.orientation);
    if (a.position !== b.position) return a.position - b.position;
    return a.spanStart - b.spanStart;
  });
  const merged: Wall[] = [];
  for (const wall of sorted) {
    const previous = merged[merged.length - 1];
    if (
      previous &&
      previous.orientation === wall.orientation &&
      previous.position === wall.position &&
      previous.spanEnd >= wall.spanStart &&
      previous.roomA === wall.roomA &&
      previous.roomB === wall.roomB &&
      previous.state === wall.state &&
      previous.function === wall.function
    ) {
      previous.spanEnd = Math.max(previous.spanEnd, wall.spanEnd);
      continue;
    }
    merged.push({ ...wall });
  }
  return merged;
}

function coverUncoveredEdges(state: ApartmentState): void {
  const missing = uncoveredInteriorEdges(state).filter((edge) => !edgeAllowedByRetraction(state, edge));
  const groups = new Map<string, Array<{ span: number; roomA: string; roomB: string }>>();
  for (const edge of missing) {
    const orientation = edge.kind === "vertical" ? "verticale" : "orizzontale";
    const position = edge.kind === "vertical" ? edge.x : edge.y;
    const span = edge.kind === "vertical" ? edge.y : edge.x;
    const rooms =
      edge.kind === "vertical"
        ? { roomA: roomAt(state, edge.x - 1, edge.y), roomB: roomAt(state, edge.x, edge.y) }
        : { roomA: roomAt(state, edge.x, edge.y - 1), roomB: roomAt(state, edge.x, edge.y) };
    const key = `${orientation}:${position}:${rooms.roomA}:${rooms.roomB}`;
    const list = groups.get(key) ?? [];
    list.push({ span, ...rooms });
    groups.set(key, list);
  }

  for (const [key, edges] of groups) {
    const [orientation, positionText, roomA, roomB] = key.split(":");
    if (orientation !== "verticale" && orientation !== "orizzontale") continue;
    const position = Number(positionText);
    const spans = [...new Set(edges.map((edge) => edge.span))].sort((a, b) => a - b);
    let runStart = spans[0];
    let previous = spans[0];
    const runs: Array<{ start: number; end: number }> = [];
    for (let i = 1; i <= spans.length; i += 1) {
      const span = spans[i];
      if (span === previous + 1) {
        previous = span;
        continue;
      }
      if (runStart !== undefined && previous !== undefined) runs.push({ start: runStart, end: previous + 1 });
      runStart = span;
      previous = span;
    }
    for (const run of runs) {
      const neighbor = state.walls.find(
        (wall) =>
          wall.state !== "ritirata" &&
          wall.orientation === orientation &&
          wall.position === position &&
          wall.roomA === roomA &&
          wall.roomB === roomB &&
          (wall.spanEnd === run.start || wall.spanStart === run.end),
      );
      if (neighbor) {
        neighbor.spanStart = Math.min(neighbor.spanStart, run.start);
        neighbor.spanEnd = Math.max(neighbor.spanEnd, run.end);
        continue;
      }
      state.walls.push({
        id: `w-${roomA}-${roomB}-${orientation === "verticale" ? "v" : "h"}-${position}-${run.start}`,
        orientation,
        position,
        spanStart: run.start,
        spanEnd: run.end,
        state: "chiusa",
        function: "piena",
        roomA,
        roomB,
      });
    }
  }
}

function normalizeWallTopology(state: ApartmentState): boolean {
  const nextWalls: Wall[] = [];
  for (const wall of state.walls) {
    const runs = pairRuns(state, wall.orientation, wall.position, wall.roomA, wall.roomB);
    if (runs.length === 0) continue;
    if (wall.state === "ritirata" && !wallCoversPairRun(wall, runs)) continue;
    const chosen = pickRun(runs, wall.spanStart, wall.spanEnd);
    if (!chosen) continue;
    nextWalls.push(cloneWall(wall, chosen.start, chosen.end, wall.id));
    for (const run of runs) {
      if (run.start === chosen.start && run.end === chosen.end) continue;
      nextWalls.push(
        cloneWall(wall, run.start, run.end, `${wall.id}-${run.start}-${run.end}`),
      );
    }
  }
  state.walls = mergeCompatibleWalls(nextWalls);
  coverUncoveredEdges(state);
  state.walls = mergeCompatibleWalls(state.walls);
  return layoutConsistent(state);
}

export function moveWall(state: ApartmentState, wallId: string, delta: -1 | 1): RuleResult {
  const wall = state.walls.find((item) => item.id === wallId);
  if (!wall) {
    return { ok: false, state, reason: "Parete non trovata." };
  }
  if (wall.state !== "chiusa") {
    return { ok: false, state, reason: "Chiudi la parete prima di spostarla." };
  }

  const oldPosition = wall.position;
  const nextPosition = oldPosition + delta;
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
  const taken = sideCells(wall, oldPosition, shrinkingSide);
  const ownsStrip = taken.every(({ x, y }) => {
    if (x < 0 || y < 0 || x >= GRID_WIDTH || y >= GRID_HEIGHT) return false;
    return state.cells[cellIndex(x, y)] === shrinkingRoom;
  });
  if (!ownsStrip) {
    return { ok: false, state, reason: "La parete non può attraversare quella fascia." };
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

  if (!normalizeWallTopology(next)) {
    return { ok: false, state, reason: "Lo spostamento lascerebbe una disposizione non valida." };
  }
  const movedWall = next.walls.find((item) => item.id === wallId);
  if (!movedWall || !wallSeparatesRooms(next, movedWall, nextPosition)) {
    return { ok: false, state, reason: "Lo spostamento lascerebbe una disposizione non valida." };
  }

  next.message = "Parete spostata.";
  return { ok: true, state: next };
}