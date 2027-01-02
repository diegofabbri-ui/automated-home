import {
  GRID_HEIGHT,
  GRID_WIDTH,
  type ApartmentState,
  type SceneId,
  type SceneSnapshot,
  type Wall,
} from "./types";

const ROOMS = [
  { id: "ingresso", name: "Ingresso" },
  { id: "soggiorno", name: "Soggiorno" },
  { id: "studio", name: "Studio" },
  { id: "camera", name: "Camera" },
  { id: "cucina", name: "Cucina" },
  { id: "bagno", name: "Bagno" },
];

function wall(
  id: string,
  orientation: Wall["orientation"],
  position: number,
  spanStart: number,
  spanEnd: number,
  roomA: string,
  roomB: string,
): Wall {
  return {
    id,
    orientation,
    position,
    spanStart,
    spanEnd,
    state: "chiusa",
    function: "piena",
    roomA,
    roomB,
  };
}

function baseWalls(): Wall[] {
  return [
    wall("w-ingresso-soggiorno", "verticale", 4, 0, 8, "ingresso", "soggiorno"),
    wall("w-ingresso-cucina", "orizzontale", 8, 0, 4, "ingresso", "cucina"),
    wall("w-soggiorno-cucina", "orizzontale", 8, 4, 8, "soggiorno", "cucina"),
    wall("w-soggiorno-bagno", "orizzontale", 8, 8, 12, "soggiorno", "bagno"),
    wall("w-soggiorno-studio", "verticale", 12, 0, 4, "soggiorno", "studio"),
    wall("w-soggiorno-camera", "verticale", 12, 4, 8, "soggiorno", "camera"),
    wall("w-studio-camera", "orizzontale", 4, 12, 20, "studio", "camera"),
    wall("w-cucina-bagno", "verticale", 8, 8, 14, "cucina", "bagno"),
    wall("w-bagno-camera", "verticale", 12, 8, 14, "bagno", "camera"),
  ];
}

function fillRect(cells: string[], x0: number, y0: number, x1: number, y1: number, roomId: string): void {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      cells[y * GRID_WIDTH + x] = roomId;
    }
  }
}

function baseCells(): string[] {
  const cells = Array.from({ length: GRID_WIDTH * GRID_HEIGHT }, () => "");
  fillRect(cells, 0, 0, 4, 8, "ingresso");
  fillRect(cells, 4, 0, 12, 8, "soggiorno");
  fillRect(cells, 12, 0, 20, 4, "studio");
  fillRect(cells, 12, 4, 20, 14, "camera");
  fillRect(cells, 0, 8, 8, 14, "cucina");
  fillRect(cells, 8, 8, 12, 14, "bagno");
  return cells;
}

function snapshot(walls: Wall[], cells: string[]): SceneSnapshot {
  return {
    walls: walls.map((item) => ({
      id: item.id,
      orientation: item.orientation,
      position: item.position,
      spanStart: item.spanStart,
      spanEnd: item.spanEnd,
      state: item.state,
      function: item.function,
      roomA: item.roomA,
      roomB: item.roomB,
    })),
    cells: [...cells],
  };
}

function withWalls(walls: Wall[], update: (wall: Wall) => void): Wall[] {
  const next = walls.map((item) => ({ ...item }));
  for (const item of next) update(item);
  return next;
}

function buildScenes(walls: Wall[], cells: string[]): Record<SceneId, SceneSnapshot> {
  const giorno = snapshot(walls, cells);
  const notteWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-camera" || item.id === "w-studio-camera" || item.id === "w-bagno-camera") {
      item.function = "luce";
    }
  });
  const ospitiWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-studio") item.state = "ritirata";
    if (item.id === "w-soggiorno-camera") item.function = "schermo";
  });
  const lavoroWalls = withWalls(walls, (item) => {
    if (item.id === "w-soggiorno-studio") item.function = "schermo";
  });
  return {
    giorno,
    notte: snapshot(notteWalls, cells),
    ospiti: snapshot(ospitiWalls, cells),
    lavoro: snapshot(lavoroWalls, cells),
  };
}

export function cloneApartment(state: ApartmentState): ApartmentState {
  return structuredClone(state);
}

export function createSampleApartment(): ApartmentState {
  const walls = baseWalls();
  const cells = baseCells();
  return {
    version: 1,
    rooms: ROOMS.map((room) => ({ ...room })),
    walls,
    cells,
    activeSceneId: "giorno",
    scenes: buildScenes(walls, cells),
    message: "",
  };
}