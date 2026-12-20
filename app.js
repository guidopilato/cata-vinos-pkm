const STORAGE_KEY = "cata_pkm_registros_v2";
const USER_KEY = "cata_pkm_usuario_v1";

const CEPAS_AR = [
  "Malbec", "Cabernet Sauvignon", "Cabernet Franc", "Bonarda", "Syrah",
  "Pinot Noir", "Torrontés", "Chardonnay", "Sauvignon Blanc", "Semillón",
  "Pedro Giménez", "Criolla"
];

const ENOF_SELECTS = {
  tinto: [
    ["limpidez", "Limpidez", ["Limpio", "Brillante", "Turbio"]],
    ["color_tinto", "Tonalidad", ["Violáceo", "Rubí", "Granate / Rubí oscuro", "Teja / Caoba"]],
    ["evolucion", "Evolución", ["Joven", "Evolucionado"]],
    ["lagrimas", "Lágrimas", ["Escasas", "Medias", "Abundantes"]],
    ["aromas_tinto", "Aromas", ["Fruta roja", "Fruta negra", "Floral", "Herbáceo / Especiado", "Crianza / Terciarios"]],
    ["taninos", "Taninos / Calidad", ["Bajos / Sedosos", "Medios / Maduros", "Altos / Firmes", "Verde / Agresivo"]],
    ["guarda", "Guarda", ["Joven", "Media", "Larga"]]
  ],
  blanco: [
    ["limpidez", "Limpidez", ["Limpio", "Brillante", "Turbio"]],
    ["color_blanco", "Tonalidad", ["Verdoso", "Limón / Pajizo", "Dorado", "Ámbar"]],
    ["evolucion", "Evolución", ["Joven", "Evolucionado"]],
    ["lagrimas", "Lágrimas", ["Escasas", "Medias", "Abundantes"]],
    ["aromas_blanco", "Aromas", ["Cítrico", "Fruta blanca", "Tropical", "Floral / Herbáceo", "Lías / Crianza"]],
    ["acidez", "Acidez / Cuerpo", ["Fresco / Ligero", "Equilibrado / Medio", "Untuoso / Estructurado"]],
    ["guarda", "Guarda", ["Joven", "Media", "Larga"]]
  ],
  espumoso: [
    ["metodo", "Método", ["Tradicional / Champenoise", "Charmat", "Ancestral / Pet Nat"]],
    ["dosaje", "Dosaje", ["Nature", "Extra Brut", "Brut", "Demi Sec"]],
    ["perlage", "Perlage / Corona", ["Burbuja fina y persistente", "Media / Regular", "Gruesa / Irregular"]],
    ["aromas_esp", "Aromas", ["Frutal", "Levadura / Brioche", "Frutos secos / Tostados"]]
  ],
  rosado: [
    ["color_rosado", "Tonalidad", ["Piel de cebolla", "Salmón", "Frambuesa"]],
    ["acidez", "Acidez", ["Baja", "Media", "Alta"]],
    ["aromas_rosado", "Aromas", ["Frutilla / Cereza", "Cítrico", "Floral"]]
  ],
  naranjo: [
    ["maceracion", "Maceración con pieles", ["Corta", "Media", "Larga / Ánfora"]],
    ["textura_tanica", "Textura tánica", ["Suave", "Media", "Astringente / Firme"]],
    ["aromas_naranjo", "Aromas", ["Cáscara naranja", "Té / Especias", "Frutos secos"]]
  ],
  fortificado: [
    ["estilo_fort", "Estilo", ["Jerez", "Oporto", "Vermut", "Mistela"]],
    ["dulzor", "Dulzor", ["Seco", "Semiseco", "Dulce"]],
    ["crianza_oxid", "Crianza", ["Oxidativa / Solera", "Biológica", "Reserva"]]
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
const dlg = document.getElementById("dlg-detalle");
const dlgContenido = document.getElementById("dlg-contenido");

let cepasSeleccionadas = new Set();
let fotoComprimida = "";
let tabActual = "posters";

userInput.value = localStorage.getItem(USER_KEY) || "Guido";
userInput.addEventListener("change", () => localStorage.setItem(USER_KEY, userInput.value.trim() || "Guido"));

function leer() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
function guardar(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

function copasTexto(val) {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isNaN(n)) return "";
  const enteras = Math.floor(n);
  const media = n % 1 >= 0.5 ? "½" : "";
  return `${"🍷".repeat(enteras)}${media} (${n}/5)`;
}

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
  const defs = ENOF_SELECTS[estilo] || [];
  enofBox.innerHTML = defs.map(([k, label, opts]) => `
    <label>${label}
      <select name="enof_${k}">
        <option value="">— Sin seleccionar —</option>
        ${opts.map((o) => `<option value="${o}">${o}</option>`).join("")}
      </select>
    </label>`).join("");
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
  (ENOF_SELECTS[estilo] || []).forEach(([k]) => {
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
    enologo: (fd.get("enologo") || "").trim(),
    origen: (fd.get("origen") || "").trim(),
    anada: fd.get("anada") ? Number(fd.get("anada")) : null,
    lugar: (fd.get("lugar") || "").trim(),
    recomendado_por: (fd.get("recomendado_por") || "").trim(),
    visto_en: (fd.get("visto_en") || "").trim(),
    tags_rapidas: String(fd.get("tags_rapidas") || "").split(",").map((s) => s.trim()).filter(Boolean),
    calificacion_copas: fd.get("calificacion_copas") ? Number(fd.get("calificacion_copas")) : null,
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

window.cambiarEstado = function (id, nuevoEstado) {
  const usuario = (userInput.value || "Guido").trim();
  const items = leer().map((r) => {
    if (r.id !== id) return r;
    return {
      ...r,
      estado: nuevoEstado,
      cava_dueno: nuevoEstado === "cava" ? (r.cava_dueno || usuario) : r.cava_dueno
    };
  });
  guardar(items);
  render();
};

window.toggleFav = function (id) {
  guardar(leer().map((r) => r.id === id ? { ...r, favorito: !r.favorito } : r));
  render();
};

window.borrar = function (id) {
  guardar(leer().filter((r) => r.id !== id));
  render();
};

window.verDetalle = function (id) {
  const r = leer().find((x) => x.id === id);
  if (!r) return;
  const enofEntries = Object.entries(r.ficha_enof || {});
  dlgContenido.innerHTML = `
    <h2 style="margin:0 0 8px">${r.etiqueta || "Sin etiqueta"}</h2>
    ${r.foto_data ? `<img src="${r.foto_data}" style="max-height:220px;border-radius:8px;display:block;margin-bottom:10px" />` : ""}
    <div class="kv">
      <strong>Estado:</strong><span>${r.estado}</span>
      <strong>Estilo:</strong><span>${r.tipo_vino}${r.es_blend ? " (blend)" : ""}</span>
      <strong>Bodega:</strong><span>${r.bodega || "—"}</span>
      <strong>Enólogo/a:</strong><span>${r.enologo || "—"}</span>
      <strong>Origen:</strong><span>${r.origen || "—"}</span>
      <strong>Añada:</strong><span>${r.anada || "—"}</span>
      <strong>Cepas:</strong><span>${[...(r.cepas || []), r.cepas_extra].filter(Boolean).join(", ") || "—"}</span>
      <strong>Lugar:</strong><span>${r.lugar || "—"}</span>
      <strong>Calificación:</strong><span>${copasTexto(r.calificacion_copas) || "—"}</span>
      <strong>Maridaje:</strong><span>${r.maridaje_con || "—"}${r.maridaje_puntaje ? ` (${r.maridaje_puntaje}/10)` : ""}</span>
      <strong>Cava de:</strong><span>${r.cava_dueno || "—"}</span>
      <strong>Nota:</strong><span>${r.nota_flash || "—"}</span>
    </div>
    <strong>Ficha ENOF:</strong>
    <ul>${enofEntries.length ? enofEntries.map(([k, v]) => `<li>${k}: ${v}</li>`).join("") : "<li>Sin datos ENOF</li>"}</ul>
  `;
  dlg.showModal();
};

document.getElementById("dlg-cerrar").addEventListener("click", () => dlg.close());

function etiquetaEstado(r) {
  if (r.estado === "wishlist") return "Pendiente";
  if (r.estado === "cava") return `Cava (${r.cava_dueno || "user"})`;
  return "Catado";
}

function cardPoster(r) {
  const img = r.foto_data
    ? `<img src="${r.foto_data}" alt="${r.etiqueta}" />`
    : `<div class="poster-placeholder">${r.etiqueta || "Sin etiqueta"}<br>${r.bodega || ""}</div>`;
  return `
    <article class="poster-card">
      ${img}
      <div class="poster-body">
        <strong>${r.etiqueta || "Sin etiqueta"}</strong>
        <span class="badge">${etiquetaEstado(r)} · ${r.tipo_vino}</span>
        ${r.calificacion_copas ? `<span class="copas">${copasTexto(r.calificacion_copas)}</span>` : ""}
        <div class="actions">
          <button type="button" class="sec" onclick="verDetalle('${r.id}')">Ver</button>
          <button type="button" onclick="toggleFav('${r.id}')">${r.favorito ? "★" : "☆"}</button>
          <select aria-label="Estado" onchange="cambiarEstado('${r.id}', this.value)">
            <option value="wishlist" ${r.estado === "wishlist" ? "selected" : ""}>Pendiente</option>
            <option value="cava" ${r.estado === "cava" ? "selected" : ""}>Cava</option>
            <option value="catado" ${r.estado === "catado" ? "selected" : ""}>Catado</option>
          </select>
          <button type="button" class="danger" onclick="borrar('${r.id}')">Borrar</button>
        </div>
      </div>
    </article>`;
}

function render() {
  const items = leer();
  let filtrados = items;
  if (tabActual === "favoritos") filtrados = items.filter((r) => r.favorito);
  if (tabActual === "cava") filtrados = items.filter((r) => r.estado === "cava");
  if (tabActual === "wishlist") filtrados = items.filter((r) => r.estado === "wishlist");

  if (tabActual === "diary") {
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
                  <small>${r.tipo_vino} · ${etiquetaEstado(r)} · ${r.origen || r.lugar || ""}</small>
                </div>
              </div>
              <div style="text-align:right">
                <div class="copas">${copasTexto(r.calificacion_copas)}</div>
                <button type="button" class="sec" style="padding:4px 7px;font-size:0.75rem" onclick="verDetalle('${r.id}')">Ver</button>
              </div>
            </div>`;
        }).join("")}
      </div>`).join("") || "<p>Sin registros.</p>";
    return;
  }

  secVista.innerHTML = `<div class="poster-grid">${filtrados.map(cardPoster).join("") || "<p>Sin registros en esta sección.</p>"}</div>`;
}

document.querySelectorAll(".tab[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    tabActual = btn.dataset.tab;
    document.querySelectorAll(".tab[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });
});

document.getElementById("input-import-json").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const entrantes = JSON.parse(await file.text());
    if (!Array.isArray(entrantes)) throw new Error("El JSON debe ser un array");
    const mapa = new Map(leer().map((r) => [r.id, r]));
    entrantes.forEach((r) => { if (r && r.id) mapa.set(r.id, r); });
    guardar([...mapa.values()]);
    render();
    alert(`Importados/actualizados ${entrantes.length} registros.`);
  } catch (err) {
    alert(`Error al importar: ${err.message}`);
  }
  e.target.value = "";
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
    `enologo: "${(r.enologo || "").replace(/"/g, '\\"')}"`,
    `origen: "${(r.origen || "").replace(/"/g, '\\"')}"`,
    `calificacion_copas: ${r.calificacion_copas ?? "null"}`,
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
