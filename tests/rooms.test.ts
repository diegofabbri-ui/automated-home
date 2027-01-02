import { describe, expect, it } from "vitest";
import { createSampleApartment } from "../src/model/apartment";
import { setWallState } from "../src/rules/commands";
import { moveWall } from "../src/rules/geometry";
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

  it("keeps Soggiorno and Camera separate when only one split segment is retracted", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const generated = moved.state.walls.find(
      (wall) => wall.roomA === "soggiorno" && wall.roomB === "camera" && wall.id !== "w-soggiorno-camera",
    );
    expect(generated).toBeDefined();
    if (!generated) return;

    const retractedGenerated = setWallState(moved.state, generated.id, "ritirata");
    expect(retractedGenerated.ok).toBe(true);
    if (!retractedGenerated.ok) return;
    const afterGenerated = visibleSpaces(retractedGenerated.state).map((space) => space.label);
    expect(afterGenerated).toContain("Soggiorno");
    expect(afterGenerated).toContain("Camera");
    expect(afterGenerated).not.toContain("Soggiorno + Camera");

    const retractedOriginal = setWallState(moved.state, "w-soggiorno-camera", "ritirata");
    expect(retractedOriginal.ok).toBe(true);
    if (!retractedOriginal.ok) return;
    const afterOriginal = visibleSpaces(retractedOriginal.state).map((space) => space.label);
    expect(afterOriginal).toContain("Soggiorno");
    expect(afterOriginal).toContain("Camera");
    expect(afterOriginal).not.toContain("Soggiorno + Camera");
  });

  it("merges Soggiorno and Camera only when every wall between them is retracted", () => {
    const moved = moveWall(createSampleApartment(), "w-soggiorno-studio", 1);
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    const generated = moved.state.walls.find(
      (wall) => wall.roomA === "soggiorno" && wall.roomB === "camera" && wall.id !== "w-soggiorno-camera",
    );
    expect(generated).toBeDefined();
    if (!generated) return;
    const first = setWallState(moved.state, generated.id, "ritirata");
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = setWallState(first.state, "w-soggiorno-camera", "ritirata");
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(visibleSpaces(second.state).map((space) => space.label)).toContain("Soggiorno + Camera");
  });
});