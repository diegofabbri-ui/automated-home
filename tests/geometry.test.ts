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