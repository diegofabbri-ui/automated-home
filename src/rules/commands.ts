import { cloneApartment, createSampleApartment } from "../model/apartment";
import type { ApartmentState, SceneId, SceneSnapshot, Wall, WallFunction, WallState } from "../model/types";
import type { RuleResult } from "./geometry";

function snapshotOf(state: ApartmentState): SceneSnapshot {
  return {
    walls: state.walls.map((wall) => ({
      id: wall.id,
      orientation: wall.orientation,
      position: wall.position,
      spanStart: wall.spanStart,
      spanEnd: wall.spanEnd,
      state: wall.state,
      function: wall.function,
      roomA: wall.roomA,
      roomB: wall.roomB,
    })),
    cells: [...state.cells],
  };
}

function findWall(state: ApartmentState, wallId: string) {
  return state.walls.find((wall) => wall.id === wallId);
}

export function setWallState(state: ApartmentState, wallId: string, wallState: WallState): RuleResult {
  if (!findWall(state, wallId)) {
    return { ok: false, state, reason: "Parete non trovata." };
  }
  const next = cloneApartment(state);
  const wall = next.walls.find((item) => item.id === wallId);
  if (!wall) return { ok: false, state, reason: "Parete non trovata." };
  wall.state = wallState;
  next.message = wallState === "ritirata" ? "Parete ritirata." : wallState === "aperta" ? "Parete aperta." : "Parete chiusa.";
  return { ok: true, state: next };
}

export function setWallFunction(state: ApartmentState, wallId: string, wallFunction: WallFunction): RuleResult {
  const current = findWall(state, wallId);
  if (!current) return { ok: false, state, reason: "Parete non trovata." };
  if (current.state === "ritirata") {
    return { ok: false, state, reason: "Riporta la parete in vista prima di cambiarne la funzione." };
  }
  const next = cloneApartment(state);
  const wall = next.walls.find((item) => item.id === wallId);
  if (!wall) return { ok: false, state, reason: "Parete non trovata." };
  wall.function = wallFunction;
  next.message = "Funzione della parete aggiornata.";
  return { ok: true, state: next };
}

export function applyScene(state: ApartmentState, sceneId: SceneId): RuleResult {
  const scene = state.scenes[sceneId];
  if (!scene) return { ok: false, state, reason: "Scena non trovata." };
  const next = cloneApartment(state);
  next.cells = [...scene.cells];
  next.activeSceneId = sceneId;
  const restored: Wall[] = [];
  for (const saved of scene.walls) {
    const current = next.walls.find((item) => item.id === saved.id);
    const orientation = saved.orientation ?? current?.orientation;
    const roomA = saved.roomA ?? current?.roomA;
    const roomB = saved.roomB ?? current?.roomB;
    if (!orientation || !roomA || !roomB) return { ok: false, state, reason: "Scena non valida." };
    restored.push({
      id: saved.id,
      orientation,
      position: saved.position,
      spanStart: saved.spanStart,
      spanEnd: saved.spanEnd,
      state: saved.state,
      function: saved.function,
      roomA,
      roomB,
    });
  }
  next.walls = restored;
  next.message = "Scena applicata.";
  return { ok: true, state: next };
}

export function saveActiveScene(state: ApartmentState): RuleResult {
  const next = cloneApartment(state);
  next.scenes[next.activeSceneId] = snapshotOf(next);
  next.message = "Scena salvata.";
  return { ok: true, state: next };
}

export function resetApartment(): ApartmentState {
  const next = createSampleApartment();
  next.message = "Appartamento ripristinato.";
  return next;
}