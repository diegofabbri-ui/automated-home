import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import type { ApartmentState } from "../src/model/types";
import { setWallState } from "../src/rules/commands";
import { moveWall, roomAreaM2 } from "../src/rules/geometry";
import { visibleSpaces } from "../src/rules/rooms";

function cellRoom(state: ApartmentState, x: number, y: number): string {
  return state.cells[y * 20 + x] ?? "";
}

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
    for (let y = 0; y < 4; y += 1) {
      expect(cellRoom(result.state, 12, y)).toBe("soggiorno");
      expect(cellRoom(result.state, 13, y)).toBe("studio");
    }
    for (let y = 0; y < 4; y += 1) {
      expect(cellRoom(result.state, 12, y)).toBe(wall?.roomA);
      expect(cellRoom(result.state, 13, y)).toBe(wall?.roomB);
    }
  });

  it("extends a meeting wall span when the moved wall leaves a gap", () => {
    const start = createSampleApartment();
    const result = moveWall(start, "w-cucina-bagno", 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const cucinaSoggiorno = result.state.walls.find((item) => item.id === "w-soggiorno-cucina");
    const soggiornoBagno = result.state.walls.find((item) => item.id === "w-soggiorno-bagno");
    expect(cucinaSoggiorno?.spanEnd).toBe(9);
    expect(soggiornoBagno?.spanStart).toBe(9);
    expect(cellRoom(result.state, 8, 8)).toBe("cucina");
    expect(cellRoom(result.state, 8, 7)).toBe("soggiorno");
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

  it("moves ingresso/soggiorno left and back to the original spans", () => {
    const start = createSampleApartment();
    const original = wallLayout(start);
    const left = moveWall(start, "w-ingresso-soggiorno", -1);
    expect(left.ok).toBe(true);
    if (!left.ok) return;
    const back = moveWall(left.state, "w-ingresso-soggiorno", 1);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(wallLayout(back.state)).toEqual(original);
  });

  it("moves soggiorno/bagno up and back to the original layout", () => {
    const start = createSampleApartment();
    const up = moveWall(start, "w-soggiorno-bagno", -1);
    expect(up.ok).toBe(true);
    if (!up.ok) return;
    const down = moveWall(up.state, "w-soggiorno-bagno", 1);
    expect(down.ok).toBe(true);
    if (!down.ok) return;
    expect(wallLayout(down.state)).toEqual(wallLayout(start));
    expect(down.state.cells).toEqual(start.cells);
  });

  it("keeps every wall on its own room pair after moving soggiorno/studio forward", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    for (const wall of moved.state.walls) {
      if (wall.state === "ritirata") continue;
      expect(wallCoversOnlyItsRooms(moved.state, wall)).toBe(true);
    }
  });

  it("keeps remaining room edges covered after retracting studio/camera following a studio move", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const retracted = setWallState(moved.state, "w-studio-camera", "ritirata");
    expect(retracted.ok).toBe(true);
    if (!retracted.ok) return;
    expect(uncoveredEdgesExceptPair(retracted.state, "studio", "camera")).toEqual([]);
  });

  it("restores nine walls and separate Soggiorno and Camera labels after retracting the generated segment and moving studio back", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const generated = moved.state.walls.find((wall) => wall.id === "w-soggiorno-camera-h-4-12");
    expect(generated).toBeDefined();
    if (!generated) return;
    const retracted = setWallState(moved.state, generated.id, "ritirata");
    expect(retracted.ok).toBe(true);
    if (!retracted.ok) return;
    const back = moveWall(retracted.state, "w-soggiorno-studio", -1);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.state.walls).toHaveLength(9);
    expect(back.state.walls.some((wall) => wall.id === "w-soggiorno-camera-h-4-12")).toBe(false);
    expect(back.state.walls.find((wall) => wall.id === "w-soggiorno-studio")?.position).toBe(12);
    const labels = visibleSpaces(back.state).map((space) => space.label);
    expect(labels).toContain("Soggiorno");
    expect(labels).toContain("Camera");
    expect(labels).not.toContain("Soggiorno + Camera");
  });

  it("keeps a retracted Soggiorno/Camera wall whose edge still exists after moving studio back", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const retracted = setWallState(moved.state, "w-soggiorno-camera", "ritirata");
    expect(retracted.ok).toBe(true);
    if (!retracted.ok) return;
    const back = moveWall(retracted.state, "w-soggiorno-studio", -1);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    const restored = back.state.walls.find((wall) => wall.id === "w-soggiorno-camera");
    expect(restored?.state).toBe("ritirata");
    expect(back.state.walls).toHaveLength(9);
  });
});

function wallLayout(state: ApartmentState) {
  return state.walls
    .map((wall) => ({
      id: wall.id,
      position: wall.position,
      spanStart: wall.spanStart,
      spanEnd: wall.spanEnd,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function wallCoversOnlyItsRooms(state: ApartmentState, wall: ApartmentState["walls"][number]): boolean {
  for (let span = wall.spanStart; span < wall.spanEnd; span += 1) {
    const negative =
      wall.orientation === "verticale" ? cellRoom(state, wall.position - 1, span) : cellRoom(state, span, wall.position - 1);
    const positive =
      wall.orientation === "verticale" ? cellRoom(state, wall.position, span) : cellRoom(state, span, wall.position);
    if (negative !== wall.roomA || positive !== wall.roomB) return false;
  }
  return wall.spanStart < wall.spanEnd;
}

function uncoveredEdgesExceptPair(state: ApartmentState, roomA: string, roomB: string): string[] {
  const missing: string[] = [];
  const pair = new Set([roomA, roomB]);
  const coveredVertical = (x: number, y: number) =>
    state.walls.some(
      (wall) =>
        wall.state !== "ritirata" &&
        wall.orientation === "verticale" &&
        wall.position === x &&
        y >= wall.spanStart &&
        y < wall.spanEnd,
    );
  const coveredHorizontal = (x: number, y: number) =>
    state.walls.some(
      (wall) =>
        wall.state !== "ritirata" &&
        wall.orientation === "orizzontale" &&
        wall.position === y &&
        x >= wall.spanStart &&
        x < wall.spanEnd,
    );

  for (let y = 0; y < 14; y += 1) {
    for (let x = 0; x < 20; x += 1) {
      if (x + 1 < 20) {
        const west = cellRoom(state, x, y);
        const east = cellRoom(state, x + 1, y);
        if (west && east && west !== east && !(pair.has(west) && pair.has(east)) && !coveredVertical(x + 1, y)) {
          missing.push(`v:${x + 1},${y}:${west}|${east}`);
        }
      }
      if (y + 1 < 14) {
        const north = cellRoom(state, x, y);
        const south = cellRoom(state, x, y + 1);
        if (north && south && north !== south && !(pair.has(north) && pair.has(south)) && !coveredHorizontal(x, y + 1)) {
          missing.push(`h:${x},${y + 1}:${north}|${south}`);
        }
      }
    }
  }
  return missing;
}