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