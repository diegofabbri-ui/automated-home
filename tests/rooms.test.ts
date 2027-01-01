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