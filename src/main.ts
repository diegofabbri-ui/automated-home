import { createStore } from "./state/store";
import { renderControls } from "./ui/controls";
import { renderPlan, wallAtPoint } from "./ui/plan";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Elemento #app mancante");

app.innerHTML = `
  <div class="shell">
    <header><h1>Casa Versatile</h1><div id="controls"></div></header>
    <div class="stage">
      <canvas id="plan" width="640" height="448"></canvas>
      <div id="view3d" class="view3d"></div>
    </div>
  </div>
`;

const store = createStore(localStorage);
const planCanvas = document.querySelector<HTMLCanvasElement>("#plan");
if (planCanvas === null) throw new Error("Interfaccia incompleta");
const controlsRoot = document.querySelector<HTMLDivElement>("#controls");
if (controlsRoot === null) throw new Error("Interfaccia incompleta");
const canvas: HTMLCanvasElement = planCanvas;
const controls: HTMLDivElement = controlsRoot;

let selectedWallId: string | null = null;

function draw(): void {
  renderPlan(canvas, store.getState(), selectedWallId);
  renderControls(controls, store, selectedWallId);
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 20;
  const y = ((event.clientY - rect.top) / rect.height) * 14;
  selectedWallId = wallAtPoint(store.getState(), x, y);
  draw();
});

store.subscribe(draw);
draw();