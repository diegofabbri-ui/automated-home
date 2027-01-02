import { createSampleApartment } from "../model/apartment";
import type { ApartmentState, SceneId, WallFunction, WallState } from "../model/types";

export const STORAGE_KEY = "casa-versatile:v1";

const SCENE_IDS: SceneId[] = ["giorno", "notte", "ospiti", "lavoro"];
const WALL_STATES: WallState[] = ["chiusa", "aperta", "ritirata"];
const WALL_FUNCTIONS: WallFunction[] = ["piena", "luce", "schermo", "deposito", "trasparenza"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function validState(value: unknown): value is ApartmentState {
  if (!isRecord(value) || value.version !== 1) return false;
  if (!Array.isArray(value.rooms) || !Array.isArray(value.walls) || !Array.isArray(value.cells)) return false;
  if (value.cells.length !== 280) return false;
  if (!SCENE_IDS.includes(value.activeSceneId as SceneId)) return false;
  if (!isRecord(value.scenes)) return false;
  const walls = value.walls;
  if (walls.length === 0) return false;
  for (const wall of walls) {
    if (!isRecord(wall)) return false;
    if (!WALL_STATES.includes(wall.state as WallState)) return false;
    if (!WALL_FUNCTIONS.includes(wall.function as WallFunction)) return false;
    if (typeof wall.position !== "number" || typeof wall.id !== "string") return false;
  }
  for (const sceneId of SCENE_IDS) {
    const scene = value.scenes[sceneId];
    if (!isRecord(scene) || !Array.isArray(scene.walls) || !Array.isArray(scene.cells)) return false;
    if (scene.cells.length !== 280 || scene.walls.length === 0) return false;
  }
  return typeof value.message === "string";
}

export function loadApartment(storage: Pick<Storage, "getItem">): ApartmentState {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return createSampleApartment();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!validState(parsed)) {
      const fallback = createSampleApartment();
      fallback.message = "Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.";
      return fallback;
    }
    return parsed;
  } catch {
    const fallback = createSampleApartment();
    fallback.message = "Configurazione salvata non leggibile. Ripristinato l'appartamento di esempio.";
    return fallback;
  }
}

export function saveApartment(storage: Pick<Storage, "setItem">, state: ApartmentState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}