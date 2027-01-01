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