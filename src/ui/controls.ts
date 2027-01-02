import type { SceneId, WallFunction, WallState } from "../model/types";
import type { Store } from "../state/store";

const SCENES: Array<{ id: SceneId; label: string }> = [
  { id: "giorno", label: "Giorno" },
  { id: "notte", label: "Notte" },
  { id: "ospiti", label: "Ospiti" },
  { id: "lavoro", label: "Lavoro" },
];

const FUNCTIONS: Array<{ id: WallFunction; label: string }> = [
  { id: "piena", label: "Piena" },
  { id: "luce", label: "Luce" },
  { id: "schermo", label: "Schermo" },
  { id: "deposito", label: "Deposito" },
  { id: "trasparenza", label: "Trasparenza" },
];

const STATES: Array<{ id: WallState; label: string }> = [
  { id: "chiusa", label: "Chiudi" },
  { id: "aperta", label: "Apri" },
  { id: "ritirata", label: "Ritira" },
];

export function renderControls(root: HTMLElement, store: Store, selectedWallId: string | null): void {
  const state = store.getState();
  const selected = state.walls.find((wall) => wall.id === selectedWallId) ?? null;
  root.innerHTML = "";

  const scenes = document.createElement("div");
  scenes.className = "scenes";
  for (const scene of SCENES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = scene.label;
    button.className = state.activeSceneId === scene.id ? "active" : "";
    button.addEventListener("click", () => store.applyScene(scene.id));
    scenes.append(button);
  }

  const save = document.createElement("button");
  save.type = "button";
  save.textContent = "Salva scena";
  save.addEventListener("click", () => store.saveScene());
  scenes.append(save);

  const reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = "Ripristina appartamento";
  reset.addEventListener("click", () => store.reset());
  scenes.append(reset);
  root.append(scenes);

  const message = document.createElement("p");
  message.className = "message";
  message.textContent = state.message;
  root.append(message);

  const panel = document.createElement("div");
  panel.className = "wall-panel";
  if (!selected) {
    panel.textContent = "Seleziona una parete interna sulla pianta.";
    root.append(panel);
    return;
  }

  const title = document.createElement("p");
  const nameA = state.rooms.find((room) => room.id === selected.roomA)?.name ?? selected.roomA;
  const nameB = state.rooms.find((room) => room.id === selected.roomB)?.name ?? selected.roomB;
  title.textContent = `Parete selezionata: ${nameA} / ${nameB}`;
  panel.append(title);

  const moves = document.createElement("div");
  for (const delta of [-1, 1] as const) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = delta === -1 ? "Sposta indietro" : "Sposta avanti";
    button.addEventListener("click", () => store.move(selected.id, delta));
    moves.append(button);
  }
  panel.append(moves);

  const states = document.createElement("div");
  for (const item of STATES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.addEventListener("click", () => store.setWallState(selected.id, item.id));
    states.append(button);
  }
  panel.append(states);

  const functions = document.createElement("div");
  for (const item of FUNCTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.disabled = selected.state === "ritirata";
    button.addEventListener("click", () => store.setWallFunction(selected.id, item.id));
    functions.append(button);
  }
  panel.append(functions);
  root.append(panel);
}