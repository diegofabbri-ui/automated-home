import type { ApartmentState, SceneId, WallFunction, WallState } from "../model/types";
import { loadApartment, saveApartment } from "../persistence/storage";
import { applyScene, resetApartment, saveActiveScene, setWallFunction, setWallState } from "../rules/commands";
import { moveWall, type RuleResult } from "../rules/geometry";

export interface Store {
  getState(): ApartmentState;
  subscribe(listener: () => void): void;
  move(wallId: string, delta: -1 | 1): void;
  setWallState(wallId: string, wallState: WallState): void;
  setWallFunction(wallId: string, wallFunction: WallFunction): void;
  applyScene(sceneId: SceneId): void;
  saveScene(): void;
  reset(): void;
}

export function createStore(storage: Storage): Store {
  let state = loadApartment(storage);
  const listeners = new Set<() => void>();

  const emit = (): void => {
    for (const listener of listeners) listener();
  };

  const commit = (result: RuleResult): void => {
    if (!result.ok) {
      state = { ...state, message: result.reason };
      emit();
      return;
    }
    state = result.state;
    saveApartment(storage, state);
    emit();
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
    },
    move(wallId, delta) {
      commit(moveWall(state, wallId, delta));
    },
    setWallState(wallId, wallState) {
      commit(setWallState(state, wallId, wallState));
    },
    setWallFunction(wallId, wallFunction) {
      commit(setWallFunction(state, wallId, wallFunction));
    },
    applyScene(sceneId) {
      commit(applyScene(state, sceneId));
    },
    saveScene() {
      commit(saveActiveScene(state));
    },
    reset() {
      state = resetApartment();
      saveApartment(storage, state);
      emit();
    },
  };
}