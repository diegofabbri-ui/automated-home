export const GRID_WIDTH = 20;
export const GRID_HEIGHT = 14;
export const CELL_AREA_M2 = 0.25;
export const MIN_ROOM_AREA_M2 = 4;

export type WallState = "chiusa" | "aperta" | "ritirata";
export type WallFunction = "piena" | "luce" | "schermo" | "deposito" | "trasparenza";
export type Orientation = "verticale" | "orizzontale";
export type SceneId = "giorno" | "notte" | "ospiti" | "lavoro";

export interface Room {
  id: string;
  name: string;
}

export interface Wall {
  id: string;
  orientation: Orientation;
  position: number;
  spanStart: number;
  spanEnd: number;
  state: WallState;
  function: WallFunction;
  roomA: string;
  roomB: string;
}

export interface WallSnapshot {
  id: string;
  orientation: Orientation;
  position: number;
  spanStart: number;
  spanEnd: number;
  state: WallState;
  function: WallFunction;
  roomA: string;
  roomB: string;
}

export interface SceneSnapshot {
  walls: WallSnapshot[];
  cells: string[];
}

export interface ApartmentState {
  version: 1;
  rooms: Room[];
  walls: Wall[];
  cells: string[];
  activeSceneId: SceneId;
  scenes: Record<SceneId, SceneSnapshot>;
  message: string;
}