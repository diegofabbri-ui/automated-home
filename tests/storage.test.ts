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