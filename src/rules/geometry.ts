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

function meetsMovedWallAtCorner(wall: Wall, other: Wall, oldPosition: number): boolean {
  if (other.orientation === wall.orientation || other.state === "ritirata") return false;
  if (wall.orientation === "verticale") {
    if (other.position !== wall.spanStart && other.position !== wall.spanEnd) return false;
    return (
      (other.spanStart <= oldPosition && oldPosition < other.spanEnd) ||
      other.spanEnd === oldPosition ||
      other.spanStart === oldPosition
    );
  }
  if (other.position !== wall.spanStart && other.position !== wall.spanEnd) return false;
  return (
    (other.spanStart <= oldPosition && oldPosition < other.spanEnd) ||
    other.spanEnd === oldPosition ||
    other.spanStart === oldPosition
  );
}

function adjustMeetingWallSpans(state: ApartmentState, wall: Wall, oldPosition: number, delta: -1 | 1): boolean {
  let changed = false;
  for (const other of state.walls) {
    if (other.id === wall.id || !meetsMovedWallAtCorner(wall, other, oldPosition)) continue;
    if (wall.orientation === "verticale") {
      if (delta === 1) {
        if (other.spanEnd === oldPosition) {
          other.spanEnd += 1;
          changed = true;
        } else if (other.spanStart === oldPosition && other.position === wall.spanStart) {
          other.spanStart += 1;
          changed = true;
        } else if (other.spanStart === oldPosition) {
          const y = other.position;
          const north = roomAt(state, oldPosition, y - 1);
          const south = roomAt(state, oldPosition, y);
          if (north && south && north !== south) continue;
          other.spanStart += 1;
          changed = true;
        }
      } else if (other.spanEnd === oldPosition) {
        other.spanEnd -= 1;
        changed = true;
      } else if (other.spanStart === oldPosition) {
        other.spanStart -= 1;
        changed = true;
      }
    } else if (delta === 1) {
      if (other.spanEnd === oldPosition) {
        other.spanEnd += 1;
        changed = true;
      } else if (other.spanStart === oldPosition && other.position === wall.spanStart) {
        other.spanStart += 1;
        changed = true;
      } else if (other.spanStart === oldPosition) {
        const x = other.position;
        const west = roomAt(state, x - 1, oldPosition);
        const east = roomAt(state, x, oldPosition);
        if (west && east && west !== east) continue;
        other.spanStart += 1;
        changed = true;
      }
    } else if (other.spanEnd === oldPosition) {
      other.spanEnd -= 1;
      changed = true;
    } else if (other.spanStart === oldPosition) {
      other.spanStart -= 1;
      changed = true;
    }
  }
  return changed;
}

function layoutConsistent(state: ApartmentState): boolean {
  if (state.walls.some((wall) => wall.state !== "ritirata" && !wallSpanValid(wall))) return false;
  if (wallsOverlapAtSameLine(state.walls)) return false;
  return uncoveredInteriorEdges(state).length === 0;
}

function syncNeighborSpans(state: ApartmentState, wall: Wall, oldPosition: number, delta: -1 | 1): boolean {
  for (let attempt = 0; attempt < state.walls.length + 2; attempt += 1) {
    const changed = adjustMeetingWallSpans(state, wall, oldPosition, delta);
    if (!changed) break;
  }
  return layoutConsistent(state);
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

  if (!syncNeighborSpans(next, nextWall, oldPosition, delta)) {
    return { ok: false, state, reason: "La parete non può uscire dall'involucro." };
  }

  if (!wallSeparatesRooms(next, nextWall, nextPosition)) {
    return { ok: false, state, reason: "La parete non può uscire dall'involucro." };
  }

  next.message = "Parete spostata.";
  return { ok: true, state: next };
}