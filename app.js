const STORAGE_KEY = "cata_pkm_registros_v1";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const form = document.getElementById("form-cata");
const lista = document.getElementById("lista");
const count = document.getElementById("count");
const bloqueWishlist = document.getElementById("bloque-wishlist");
const bloqueCatado = document.getElementById("bloque-catado");

function leerRegistros() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function guardarRegistros(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function syncEstadoUI() {
  const esCatado = form.estado.value === "catado";
  bloqueCatado.style.display = esCatado ? "grid" : "none";
  bloqueWishlist.style.display = esCatado ? "none" : "grid";
}

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

function render() {
  const items = leerRegistros();
  count.textContent = items.length;
  lista.innerHTML = items
    .map((r) => `<li><strong>[${r.estado}]</strong> ${r.etiqueta || "Sin etiqueta"} (${r.tipo_vino}) — ${r.lugar || "sin lugar"}</li>`)
    .join("");
}

form.estado.addEventListener("change", syncEstadoUI);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const registro = {
    id: crypto.randomUUID(),
    fecha_registro: new Date().toISOString(),
    estado: fd.get("estado"),
    tipo_vino: fd.get("tipo_vino"),
    etiqueta: (fd.get("etiqueta") || "").trim(),
    bodega: (fd.get("bodega") || "").trim(),
    lugar: (fd.get("lugar") || "").trim(),
    recomendado_por: (fd.get("recomendado_por") || "").trim(),
    visto_en: (fd.get("visto_en") || "").trim(),
    tags_rapidas: String(fd.get("tags_rapidas") || "")
      .split(",").map((s) => s.trim()).filter(Boolean),
    maridaje_con: (fd.get("maridaje_con") || "").trim(),
    maridaje_puntaje: fd.get("maridaje_puntaje") ? Number(fd.get("maridaje_puntaje")) : null,
    nota_flash: (fd.get("nota_flash") || "").trim(),
    origen_datos: "manual"
  };

  const items = leerRegistros();
  items.unshift(registro);
  guardarRegistros(items);
  form.reset();
  syncEstadoUI();
  render();
});

document.getElementById("btn-export-json").addEventListener("click", () => {
  descargar("catas-export.json", JSON.stringify(leerRegistros(), null, 2), "application/json");
});

document.getElementById("btn-export-md").addEventListener("click", () => {
  const items = leerRegistros();
  const md = items.map((r) => [
    "---",
    `id: "${r.id}"`,
    `fecha: "${r.fecha_registro}"`,
    `estado: "${r.estado}"`,
    `tipo_vino: "${r.tipo_vino}"`,
    `etiqueta: "${r.etiqueta.replace(/"/g, '\\"')}"`,
    `bodega: "${r.bodega.replace(/"/g, '\\"')}"`,
    `lugar: "${r.lugar.replace(/"/g, '\\"')}"`,
    `maridaje_puntaje: ${r.maridaje_puntaje ?? "null"}`,
    "---",
    "",
    r.nota_flash || "",
    ""
  ].join("\n")).join("\n");
  descargar("catas-memoria.md", md, "text/markdown");
});

syncEstadoUI();
render();
