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

  for (const wall of state.walls) {
    if (wall.state === "ritirata") union(wall.roomA, wall.roomB);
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