const STORAGE_KEY = "cata_pkm_registros_v2";
const USER_KEY = "cata_pkm_usuario_v1";

const CEPAS_AR = [
  "Malbec", "Cabernet Sauvignon", "Cabernet Franc", "Bonarda", "Syrah",
  "Pinot Noir", "Torrontés", "Chardonnay", "Sauvignon Blanc", "Semillón",
  "Pedro Giménez", "Criolla"
];

const ENOF_POR_ESTILO = {
  tinto: [
    ["limpidez", "Limpidez (Limpio/Brillante/Turbio)"],
    ["color_tinto", "Tonalidad (Violáceo/Rubí/Granate/Teja)"],
    ["lagrimas", "Lágrimas (Escasas/Medias/Abundantes)"],
    ["aromas_tinto", "Aromas (Fruta roja/negra, floral, especias, crianza)"],
    ["taninos", "Taninos y calidad (Bajos/Medios/Altos, sedoso/firme)"],
    ["guarda", "Guarda (Joven/Media/Larga)"]
  ],
  blanco: [
    ["limpidez", "Limpidez (Limpio/Brillante/Turbio)"],
    ["color_blanco", "Tonalidad (Verdoso/Limón/Dorado/Ámbar)"],
    ["lagrimas", "Lágrimas (Escasas/Medias/Abundantes)"],
    ["aromas_blanco", "Aromas (Cítrico, fruta blanca, tropical, lías)"],
    ["acidez", "Acidez y cuerpo (Fresco/Untuoso/Estructurado)"],
    ["guarda", "Guarda (Joven/Media/Larga)"]
  ],
  espumoso: [
    ["metodo", "Método (Tradicional/Charmat/Ancestral)"],
    ["dosaje", "Dosaje (Nature/Extra Brut/Brut/Demi Sec)"],
    ["perlage", "Perlage (Espuma, corona, burbuja, rosario)"],
    ["aromas_esp", "Aromas (Levadura, brioche, frutos secos)"]
  ],
  rosado: [
    ["color_rosado", "Tonalidad (Piel de cebolla/Salmón/Frambuesa)"],
    ["acidez", "Acidez y frescura"],
    ["aromas_rosado", "Aromas (Frutilla, pomelo, flores)"]
  ],
  naranjo: [
    ["maceracion", "Maceración con pieles (días / ánfora)"],
    ["textura_tanica", "Textura / astringencia en boca"],
    ["aromas_naranjo", "Aromas (Cáscara naranja, té, frutos secos)"]
  ],
  fortificado: [
    ["estilo_fort", "Estilo (Jerez/Oporto/Vermut/Mistela)"],
    ["dulzor", "Dulzor y alcohol percibido"],
    ["crianza_oxid", "Crianza (Solera / oxidativa)"]
  ]
};

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const form = document.getElementById("form-cata");
const userInput = document.getElementById("usuario-cava");
const chipsBox = document.getElementById("cepas-chips");
const enofBox = document.getElementById("enof-campos");
const fotoInput = document.getElementById("input-foto");
const secVista = document.getElementById("sec-vista");
const favGrid = document.getElementById("fav-grid");

let cepasSeleccionadas = new Set();
let fotoComprimida = "";
let tabActual = "posters";

userInput.value = localStorage.getItem(USER_KEY) || "Guido";
userInput.addEventListener("change", () => localStorage.setItem(USER_KEY, userInput.value.trim() || "Guido"));

function leer() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
function guardar(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

function comprimirImagen(file, maxW = 800, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

fotoInput.addEventListener("change", async () => {
  const f = fotoInput.files?.[0];
  fotoComprimida = f ? await comprimirImagen(f) : "";
});

function renderChips() {
  chipsBox.innerHTML = CEPAS_AR.map((c) =>
    `<button type="button" class="chip ${cepasSeleccionadas.has(c) ? "on" : ""}" data-cepa="${c}">${c}</button>`
  ).join("");
  chipsBox.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = btn.dataset.cepa;
      cepasSeleccionadas.has(c) ? cepasSeleccionadas.delete(c) : cepasSeleccionadas.add(c);
      renderChips();
    });
  });
}

function renderEnof() {
  const estilo = form.tipo_vino.value;
  const campos = ENOF_POR_ESTILO[estilo] || [];
  enofBox.innerHTML = campos.map(([k, label]) =>
    `<label>${label}<input name="enof_${k}" /></label>`
  ).join("");
}

function syncBloques() {
  const est = form.estado.value;
  document.getElementById("bloque-wishlist").style.display = est === "wishlist" ? "grid" : "none";
  document.getElementById("bloque-cava").style.display = est === "cava" ? "grid" : "none";
  document.getElementById("bloque-catado").style.display = est === "catado" ? "grid" : "none";
}

form.estado.addEventListener("change", syncBloques);
form.tipo_vino.addEventListener("change", renderEnof);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const usuario = (userInput.value || "Guido").trim();
  const estilo = fd.get("tipo_vino");
  const ficha_enof = {};
  (ENOF_POR_ESTILO[estilo] || []).forEach(([k]) => {
    const val = (fd.get(`enof_${k}`) || "").trim();
    if (val) ficha_enof[k] = val;
  });

  const estado = fd.get("estado");
  const registro = {
    id: crypto.randomUUID(),
    fecha_registro: new Date().toISOString(),
    estado,
    cava_dueno: estado === "cava" ? usuario : null,
    cantidad_cava: estado === "cava" ? Number(fd.get("cantidad_cava") || 1) : 0,
    temp_cava: fd.get("temp_cava") ? Number(fd.get("temp_cava")) : null,
    favorito: fd.get("favorito") === "on",
    tipo_vino: estilo,
    es_blend: fd.get("es_blend") === "on",
    cepas: [...cepasSeleccionadas],
    cepas_extra: (fd.get("cepas_extra") || "").trim(),
    etiqueta: (fd.get("etiqueta") || "").trim(),
    bodega: (fd.get("bodega") || "").trim(),
    anada: fd.get("anada") ? Number(fd.get("anada")) : null,
    lugar: (fd.get("lugar") || "").trim(),
    recomendado_por: (fd.get("recomendado_por") || "").trim(),
    visto_en: (fd.get("visto_en") || "").trim(),
    tags_rapidas: String(fd.get("tags_rapidas") || "").split(",").map((s) => s.trim()).filter(Boolean),
    maridaje_con: (fd.get("maridaje_con") || "").trim(),
    maridaje_puntaje: fd.get("maridaje_puntaje") ? Number(fd.get("maridaje_puntaje")) : null,
    nota_flash: (fd.get("nota_flash") || "").trim(),
    ficha_enof,
    foto_data: fotoComprimida || null,
    origen_datos: "manual"
  };

  const items = leer();
  items.unshift(registro);
  guardar(items);
  form.reset();
  cepasSeleccionadas.clear();
  fotoComprimida = "";
  renderChips();
  syncBloques();
  renderEnof();
  render();
});

function promoverACatado(id) {
  const items = leer().map((r) => r.id === id ? { ...r, estado: "catado", cantidad_cava: 0 } : r);
  guardar(items);
  render();
}

function toggleFav(id) {
  const items = leer().map((r) => r.id === id ? { ...r, favorito: !r.favorito } : r);
  guardar(items);
  render();
}

function borrar(id) {
  guardar(leer().filter((r) => r.id !== id));
  render();
}

function cardPoster(r) {
  const img = r.foto_data
    ? `<img src="${r.foto_data}" alt="${r.etiqueta}" />`
    : `<div class="poster-placeholder">${r.etiqueta || "Sin etiqueta"}<br>${r.bodega || ""}</div>`;
  const estadoLabel = r.estado === "cava" ? `Cava (${r.cava_dueno || "user"})` : r.estado;
  return `
    <article class="poster-card">
      ${img}
      <div class="poster-body">
        <strong>${r.etiqueta || "Sin etiqueta"}</strong>
        <span class="badge">${estadoLabel} · ${r.tipo_vino}${r.es_blend ? " blend" : ""}</span>
        <span>${r.maridaje_puntaje ? `★ ${r.maridaje_puntaje}/10` : (r.lugar || "")}</span>
        <div class="actions">
          <button type="button" onclick="toggleFav('${r.id}')">${r.favorito ? "★" : "☆"}</button>
          ${r.estado !== "catado" ? `<button type="button" onclick="promoverACatado('${r.id}')">A catado</button>` : ""}
          <button type="button" class="danger" onclick="borrar('${r.id}')">Borrar</button>
        </div>
      </div>
    </article>`;
}

function render() {
  const items = leer();
  const favs = items.filter((r) => r.favorito);
  favGrid.innerHTML = favs.length ? favs.map(cardPoster).join("") : "<small>Marcá vinos con ★ para verlos acá.</small>";

  if (tabActual === "posters") {
    secVista.innerHTML = `<div class="poster-grid">${items.map(cardPoster).join("") || "<p>Sin registros.</p>"}</div>`;
  } else if (tabActual === "cava" || tabActual === "wishlist") {
    const filtrados = items.filter((r) => r.estado === tabActual);
    secVista.innerHTML = `<div class="poster-grid">${filtrados.map(cardPoster).join("") || "<p>Nada en esta lista.</p>"}</div>`;
  } else {
    const porMes = {};
    items.forEach((r) => {
      const mes = (r.fecha_registro || "").slice(0, 7) || "Sin fecha";
      (porMes[mes] = porMes[mes] || []).push(r);
    });
    secVista.innerHTML = Object.entries(porMes).map(([mes, arr]) => `
      <div class="diary-group">
        <h3>${mes}</h3>
        ${arr.map((r) => {
          const d = new Date(r.fecha_registro).getDate() || "-";
          const thumb = r.foto_data ? `<img class="diary-thumb" src="${r.foto_data}" />` : `<div class="diary-thumb"></div>`;
          return `
            <div class="diary-row">
              <strong>${d}</strong>
              <div style="display:flex;gap:10px;align-items:center">
                ${thumb}
                <div>
                  <div><strong>${r.etiqueta || "Sin etiqueta"}</strong> ${r.favorito ? "★" : ""}</div>
                  <small>${r.tipo_vino} · ${r.estado} · ${r.maridaje_con || r.lugar || ""}</small>
                </div>
              </div>
              <div>${r.maridaje_puntaje ? `${r.maridaje_puntaje}/10` : ""}</div>
            </div>`;
        }).join("")}
      </div>`).join("");
  }
}

document.querySelectorAll(".tab[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    tabActual = btn.dataset.tab;
    document.querySelectorAll(".tab[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });
});

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
}

document.getElementById("btn-export-json").addEventListener("click", () => {
  descargar("catas-export.json", JSON.stringify(leer(), null, 2), "application/json");
});

document.getElementById("btn-export-md").addEventListener("click", () => {
  const md = leer().map((r) => [
    "---",
    `id: "${r.id}"`,
    `estado: "${r.estado}"`,
    `cava_dueno: "${r.cava_dueno || ""}"`,
    `favorito: ${r.favorito}`,
    `tipo_vino: "${r.tipo_vino}"`,
    `es_blend: ${r.es_blend}`,
    `cepas: [${r.cepas.map((c) => `"${c}"`).join(", ")}]`,
    `etiqueta: "${r.etiqueta.replace(/"/g, '\\"')}"`,
    `maridaje_puntaje: ${r.maridaje_puntaje ?? "null"}`,
    "---",
    r.nota_flash || ""
  ].join("\n")).join("\n\n");
  descargar("catas-memoria.md", md, "text/markdown");
});

renderChips();
syncBloques();
renderEnof();
render();
