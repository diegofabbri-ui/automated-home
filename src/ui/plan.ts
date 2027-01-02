import { GRID_HEIGHT, GRID_WIDTH, type ApartmentState } from "../model/types";
import { visibleSpaces } from "../rules/rooms";

const ROOM_COLORS: Record<string, string> = {
  ingresso: "#e7d7c1",
  soggiorno: "#f3e6d4",
  studio: "#e4ddd0",
  camera: "#d9e2ea",
  cucina: "#efe3c8",
  bagno: "#dce8e4",
};

export function wallAtPoint(state: ApartmentState, x: number, y: number): string | null {
  for (const wall of state.walls) {
    if (wall.state === "ritirata") continue;
    if (wall.orientation === "verticale") {
      const onLine = Math.abs(x - wall.position) < 0.35;
      if (onLine && y >= wall.spanStart && y <= wall.spanEnd) return wall.id;
    } else {
      const onLine = Math.abs(y - wall.position) < 0.35;
      if (onLine && x >= wall.spanStart && x <= wall.spanEnd) return wall.id;
    }
  }
  return null;
}

export function renderPlan(
  canvas: HTMLCanvasElement,
  state: ApartmentState,
  selectedWallId: string | null,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const cell = canvas.width / GRID_WIDTH;
  context.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      const roomId = state.cells[y * GRID_WIDTH + x] ?? "";
      context.fillStyle = ROOM_COLORS[roomId] ?? "#ddd";
      context.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  context.strokeStyle = "#3b332b";
  context.lineWidth = 6;
  context.strokeRect(0, 0, canvas.width, canvas.height);

  for (const wall of state.walls) {
    if (wall.state === "ritirata") continue;
    context.beginPath();
    context.strokeStyle = wall.id === selectedWallId ? "#b5522a" : "#3b332b";
    context.lineWidth = wall.id === selectedWallId ? 6 : 4;
    if (wall.state === "aperta") context.setLineDash([8, 6]);
    else context.setLineDash([]);
    if (wall.orientation === "verticale") {
      context.moveTo(wall.position * cell, wall.spanStart * cell);
      context.lineTo(wall.position * cell, wall.spanEnd * cell);
    } else {
      context.moveTo(wall.spanStart * cell, wall.position * cell);
      context.lineTo(wall.spanEnd * cell, wall.position * cell);
    }
    context.stroke();
  }
  context.setLineDash([]);

  context.fillStyle = "#1d1a16";
  context.font = "16px Georgia, serif";
  context.textAlign = "center";
  for (const space of visibleSpaces(state)) {
    const points: Array<{ x: number; y: number }> = [];
    state.cells.forEach((roomId, index) => {
      if (!space.roomIds.includes(roomId)) return;
      points.push({ x: index % GRID_WIDTH, y: Math.floor(index / GRID_WIDTH) });
    });
    if (points.length === 0) continue;
    const cx = points.reduce((sum, point) => sum + point.x + 0.5, 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point.y + 0.5, 0) / points.length;
    context.fillText(space.label, cx * cell, cy * cell);
  }

  const furniture: Record<string, string> = {
    ingresso: "appendiabiti",
    soggiorno: "divano",
    studio: "scrivania",
    camera: "letto",
    cucina: "tavolo",
    bagno: "vasca",
  };
  context.fillStyle = "#6d6258";
  context.font = "12px Georgia, serif";
  for (const room of state.rooms) {
    const points: Array<{ x: number; y: number }> = [];
    state.cells.forEach((roomId, index) => {
      if (roomId !== room.id) return;
      points.push({ x: index % GRID_WIDTH, y: Math.floor(index / GRID_WIDTH) });
    });
    if (points.length === 0) continue;
    const cx = points.reduce((sum, point) => sum + point.x + 0.5, 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point.y + 0.5, 0) / points.length;
    context.fillText(furniture[room.id] ?? "", cx * cell, cy * cell + 16);
  }

  context.strokeStyle = "#6f8798";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, 2 * cell);
  context.lineTo(0, 4 * cell);
  context.moveTo(8 * cell, 0);
  context.lineTo(11 * cell, 0);
  context.moveTo(15 * cell, 0);
  context.lineTo(18 * cell, 0);
  context.moveTo(GRID_WIDTH * cell, 6 * cell);
  context.lineTo(GRID_WIDTH * cell, 10 * cell);
  context.stroke();
}