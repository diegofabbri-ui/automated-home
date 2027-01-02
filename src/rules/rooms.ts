import type { ApartmentState } from "../model/types";

export interface VisibleSpace {
  roomIds: string[];
  label: string;
}

export function visibleSpaces(state: ApartmentState): VisibleSpace[] {
  const parent = new Map(state.rooms.map((room) => [room.id, room.id]));

  const find = (id: string): string => {
    const current = parent.get(id) ?? id;
    if (current === id) return id;
    const root = find(current);
    parent.set(id, root);
    return root;
  };

  const union = (a: string, b: string): void => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent.set(rootB, rootA);
  };

  const wallsByPair = new Map<string, typeof state.walls>();
  for (const wall of state.walls) {
    const key = wall.roomA < wall.roomB ? `${wall.roomA}|${wall.roomB}` : `${wall.roomB}|${wall.roomA}`;
    const list = wallsByPair.get(key) ?? [];
    list.push(wall);
    wallsByPair.set(key, list);
  }

  for (const walls of wallsByPair.values()) {
    const first = walls[0];
    if (first && walls.every((wall) => wall.state === "ritirata")) {
      union(first.roomA, first.roomB);
    }
  }

  const groups = new Map<string, string[]>();
  for (const room of state.rooms) {
    const root = find(room.id);
    const list = groups.get(root) ?? [];
    list.push(room.id);
    groups.set(root, list);
  }

  return [...groups.values()].map((roomIds) => ({
    roomIds,
    label: roomIds
      .map((id) => state.rooms.find((room) => room.id === id)?.name ?? id)
      .join(" + "),
  }));
}