import * as THREE from "three";
import { GRID_HEIGHT, GRID_WIDTH, type ApartmentState, type Wall } from "../model/types";

const CELL = 0.5;
const WALL_HEIGHT = 2.6;

function materialFor(wall: Wall): THREE.Material {
  switch (wall.function) {
    case "piena":
      return new THREE.MeshStandardMaterial({ color: "#d8cfc2" });
    case "luce":
      return new THREE.MeshStandardMaterial({ color: "#f0c27a", emissive: "#c9842a", emissiveIntensity: 0.6 });
    case "schermo":
      return new THREE.MeshStandardMaterial({ color: "#1c2430", emissive: "#243044", emissiveIntensity: 0.4 });
    case "deposito":
      return new THREE.MeshStandardMaterial({ color: "#8d6a45" });
    case "trasparenza":
      return new THREE.MeshStandardMaterial({ color: "#d7eef2", transparent: true, opacity: 0.35 });
    default: {
      const exhaustive: never = wall.function;
      return exhaustive;
    }
  }
}

function wallMesh(wall: Wall): THREE.Mesh {
  const length = (wall.spanEnd - wall.spanStart) * CELL;
  const geometry = new THREE.BoxGeometry(
    wall.orientation === "verticale" ? 0.08 : length,
    WALL_HEIGHT,
    wall.orientation === "verticale" ? length : 0.08,
  );
  const mesh = new THREE.Mesh(geometry, materialFor(wall));
  const mid = (wall.spanStart + wall.spanEnd) / 2;
  if (wall.orientation === "verticale") {
    mesh.position.set(wall.position * CELL, WALL_HEIGHT / 2, mid * CELL);
  } else {
    mesh.position.set(mid * CELL, WALL_HEIGHT / 2, wall.position * CELL);
  }
  if (wall.state === "aperta") mesh.scale.y = 0.35;
  return mesh;
}

export function mountView3d(container: HTMLElement): { render(state: ApartmentState): void; dispose(): void } {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f7f1e8");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(8, 10, 14);
  camera.lookAt(5, 0, 3.5);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  container.append(renderer.domElement);
  const ambient = new THREE.AmbientLight("#ffffff", 0.7);
  const sun = new THREE.DirectionalLight("#ffffff", 0.8);
  sun.position.set(4, 8, 6);
  scene.add(ambient, sun);
  const root = new THREE.Group();
  scene.add(root);

  const resize = (): void => {
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  };
  resize();
  window.addEventListener("resize", resize);

  return {
    render(state) {
      for (const child of [...root.children]) {
        root.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const material = child.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      }
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(GRID_WIDTH * CELL, 0.05, GRID_HEIGHT * CELL),
        new THREE.MeshStandardMaterial({ color: "#efe6d8" }),
      );
      floor.position.set((GRID_WIDTH * CELL) / 2, 0, (GRID_HEIGHT * CELL) / 2);
      root.add(floor);

      const shell = [
        { w: GRID_WIDTH * CELL, d: 0.08, x: (GRID_WIDTH * CELL) / 2, z: 0 },
        { w: GRID_WIDTH * CELL, d: 0.08, x: (GRID_WIDTH * CELL) / 2, z: GRID_HEIGHT * CELL },
        { w: 0.08, d: GRID_HEIGHT * CELL, x: 0, z: (GRID_HEIGHT * CELL) / 2 },
        { w: 0.08, d: GRID_HEIGHT * CELL, x: GRID_WIDTH * CELL, z: (GRID_HEIGHT * CELL) / 2 },
      ];
      for (const piece of shell) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(piece.w, WALL_HEIGHT, piece.d),
          new THREE.MeshStandardMaterial({ color: "#cfc3b4" }),
        );
        mesh.position.set(piece.x, WALL_HEIGHT / 2, piece.z);
        root.add(mesh);
      }

      for (const wall of state.walls) {
        if (wall.state === "ritirata") continue;
        root.add(wallMesh(wall));
        if (wall.function === "luce") {
          const light = new THREE.PointLight("#ffd7a1", wall.function === "luce" && state.activeSceneId === "notte" ? 0.4 : 1.1, 4);
          light.position.copy(wallMesh(wall).position);
          root.add(light);
        }
      }

      for (const room of state.rooms) {
        const points: Array<{ x: number; y: number }> = [];
        state.cells.forEach((roomId, index) => {
          if (roomId !== room.id) return;
          points.push({ x: (index % GRID_WIDTH) + 0.5, y: Math.floor(index / GRID_WIDTH) + 0.5 });
        });
        if (points.length === 0) continue;
        const cx = points.reduce((sum, point) => sum + point.x, 0) / points.length;
        const cy = points.reduce((sum, point) => sum + point.y, 0) / points.length;
        const piece = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.4, 0.6),
          new THREE.MeshStandardMaterial({ color: "#b08968" }),
        );
        piece.position.set(cx * CELL, 0.25, cy * CELL);
        root.add(piece);
      }

      const night = state.activeSceneId === "notte";
      ambient.intensity = night ? 0.25 : 0.7;
      sun.intensity = night ? 0.15 : 0.8;
      scene.background = new THREE.Color(night ? "#1b1a22" : "#f7f1e8");
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}