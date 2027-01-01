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