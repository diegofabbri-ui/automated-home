const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Elemento #app mancante");
}
app.textContent = "Casa Versatile";