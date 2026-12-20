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
const fotoFrenteInput = document.getElementById("input-foto-frente");
const fotoDorsoInput = document.getElementById("input-foto-dorso");
const estadoFotoFrente = document.getElementById("estado-foto-frente");
const estadoFotoDorso = document.getElementById("estado-foto-dorso");
const camPanel = document.getElementById("cam-panel");
const camVideo = document.getElementById("cam-video");
const secVista = document.getElementById("sec-vista");
const dlg = document.getElementById("dlg-detalle");
const dlgContenido = document.getElementById("dlg-contenido");
const dlgPos = document.getElementById("dlg-pos");
const dlgEditar = document.getElementById("dlg-editar");
const editBanner = document.getElementById("edit-banner");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelarEdicion = document.getElementById("btn-cancelar-edicion");

let cepasSeleccionadas = new Set();
let fotoFrenteData = "";
let fotoDorsoData = "";
let camDestino = "frente";
let camStream = null;
let editandoId = null;
let listaNavegacionIds = [];
let detalleIdx = -1;
let tabActual = "posters";
let vistaPorDia = { cava: true, wishlist: true };

userInput.value = localStorage.getItem(USER_KEY) || "Guido";
userInput.addEventListener("change", () => localStorage.setItem(USER_KEY, userInput.value.trim() || "Guido"));

function hoyISO() { return new Date().toISOString().slice(0, 10); }
function fechaDeRegistro(r) { return r.fecha_evento || (r.fecha_registro || "").slice(0, 10) || hoyISO(); }

function leer() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
function guardar(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

function obtenerFotoFrente(r) { return r.foto_frente_data || r.foto_data || ""; }
function obtenerFotoDorso(r) { return r.foto_dorso_data || ""; }

function copasTexto(val) {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isNaN(n)) return "";
  const enteras = Math.floor(n);
  const media = n % 1 >= 0.5 ? "½" : "";
  return `${"🍷".repeat(enteras)}${media} (${n}/5)`;
}

function comprimirDataUrl(dataUrl, maxW = 800, quality = 0.72) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.src = dataUrl;
  });
}

function comprimirImagen(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(comprimirDataUrl(reader.result));
    reader.readAsDataURL(file);
  });
}

function actualizarLabelsFotos() {
  estadoFotoFrente.textContent = fotoFrenteData ? "Frente cargada" : "";
  estadoFotoDorso.textContent = fotoDorsoData ? "Dorso cargado" : "";
}

fotoFrenteInput.addEventListener("change", async () => {
  const f = fotoFrenteInput.files?.[0];
  if (!f) return;
  fotoFrenteData = await comprimirImagen(f);
  actualizarLabelsFotos();
});

fotoDorsoInput.addEventListener("change", async () => {
  const f = fotoDorsoInput.files?.[0];
  if (!f) return;
  fotoDorsoData = await comprimirImagen(f);
  actualizarLabelsFotos();
});

function cerrarCamara() {
  if (camStream) {
    camStream.getTracks().forEach((t) => t.stop());
    camStream = null;
  }
  camPanel.style.display = "none";
}

document.querySelectorAll("button[data-cam]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    camDestino = btn.dataset.cam;
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Este navegador no soporta cámara en vivo; usá el selector de archivo.");
      return;
    }
    try {
      cerrarCamara();
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
      camVideo.srcObject = camStream;
      camPanel.style.display = "grid";
    } catch {
      alert("No se pudo abrir la cámara. Revisá permisos o elegí desde galería.");
    }
  });
});

document.getElementById("btn-capturar").addEventListener("click", async () => {
  const canvas = document.createElement("canvas");
  canvas.width = camVideo.videoWidth || 800;
  canvas.height = camVideo.videoHeight || 600;
  canvas.getContext("2d").drawImage(camVideo, 0, 0, canvas.width, canvas.height);
  const comprimida = await comprimirDataUrl(canvas.toDataURL("image/jpeg", 0.85));
  if (camDestino === "dorso") fotoDorsoData = comprimida;
  else fotoFrenteData = comprimida;
  actualizarLabelsFotos();
  cerrarCamara();
});
document.getElementById("btn-cerrar-cam").addEventListener("click", cerrarCamara);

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

function renderEnof(valores = {}) {
  const estilo = form.tipo_vino.value;
  const defs = ENOF_SELECTS[estilo] || [];
  enofBox.innerHTML = defs.map(([k, label, opts]) => `
    <label>${label}
      <select name="enof_${k}">
        <option value="">— Sin seleccionar —</option>
        ${opts.map((o) => `<option value="${o}" ${valores[k] === o ? "selected" : ""}>${o}</option>`).join("")}
      </select>
    </label>`).join("");
}

function syncBloques() {
  const est = form.estado.value;
  document.getElementById("bloque-wishlist").style.display = est === "wishlist" ? "grid" : "none";
  document.getElementById("bloque-cava").style.display = est === "cava" ? "grid" : "none";
  document.getElementById("bloque-catado").style.display = est === "catado" ? "grid" : "none";
}

function limpiarEdicion() {
  cerrarCamara();
  editandoId = null;
  fotoFrenteData = "";
  fotoDorsoData = "";
  cepasSeleccionadas.clear();
  form.reset();
  form.fecha_evento.value = hoyISO();
  editBanner.style.display = "none";
  btnGuardar.textContent = "Guardar registro";
  btnCancelarEdicion.style.display = "none";
  actualizarLabelsFotos();
  renderChips();
  syncBloques();
  renderEnof();
}

btnCancelarEdicion.addEventListener("click", limpiarEdicion);
form.estado.addEventListener("change", syncBloques);
form.tipo_vino.addEventListener("change", () => renderEnof());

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

  const items = leer();
  const previo = editandoId ? items.find((x) => x.id === editandoId) : null;
  const estado = fd.get("estado");
  const frenteFinal = fotoFrenteData || (previo ? obtenerFotoFrente(previo) : null) || null;
  const dorsoFinal = fotoDorsoData || (previo ? obtenerFotoDorso(previo) : null) || null;
  const fechaEvento = fd.get("fecha_evento") || hoyISO();

  const registro = {
    id: editandoId || crypto.randomUUID(),
    fecha_registro: previo?.fecha_registro || new Date().toISOString(),
    fecha_evento: fechaEvento,
    estado,
    cava_dueno: estado === "cava" ? (previo?.cava_dueno || usuario) : null,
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
    compartido_con: (fd.get("compartido_con") || "").trim(),
    maridaje_con: (fd.get("maridaje_con") || "").trim(),
    maridaje_puntaje: fd.get("maridaje_puntaje") ? Number(fd.get("maridaje_puntaje")) : null,
    nota_flash: (fd.get("nota_flash") || "").trim(),
    ficha_enof,
    foto_data: frenteFinal,
    foto_frente_data: frenteFinal,
    foto_dorso_data: dorsoFinal,
    origen_datos: previo?.origen_datos || "manual"
  };

  const actualizados = editandoId
    ? items.map((r) => (r.id === editandoId ? registro : r))
    : [registro, ...items];

  guardar(actualizados);
  limpiarEdicion();
  render();
});

window.editarRegistro = function (id) {
  const r = leer().find((x) => x.id === id);
  if (!r) return;
  if (dlg.open) dlg.close();

  editandoId = r.id;
  form.estado.value = r.estado || "wishlist";
  form.fecha_evento.value = fechaDeRegistro(r);
  form.tipo_vino.value = r.tipo_vino || "tinto";
  form.etiqueta.value = r.etiqueta || "";
  form.bodega.value = r.bodega || "";
  form.enologo.value = r.enologo || "";
  form.origen.value = r.origen || "";
  form.anada.value = r.anada || "";
  form.lugar.value = r.lugar || "";
  form.es_blend.checked = Boolean(r.es_blend);
  form.cepas_extra.value = r.cepas_extra || "";
  form.recomendado_por.value = r.recomendado_por || "";
  form.visto_en.value = r.visto_en || "";
  form.tags_rapidas.value = (r.tags_rapidas || []).join(", ");
  form.cantidad_cava.value = r.cantidad_cava || 1;
  form.temp_cava.value = r.temp_cava ?? "";
  form.calificacion_copas.value = r.calificacion_copas ?? "";
  form.compartido_con.value = r.compartido_con || "";
  form.maridaje_con.value = r.maridaje_con || "";
  form.maridaje_puntaje.value = r.maridaje_puntaje ?? "";
  form.nota_flash.value = r.nota_flash || "";
  form.favorito.checked = Boolean(r.favorito);

  cepasSeleccionadas = new Set(r.cepas || []);
  fotoFrenteData = obtenerFotoFrente(r);
  fotoDorsoData = obtenerFotoDorso(r);
  actualizarLabelsFotos();
  renderChips();
  syncBloques();
  renderEnof(r.ficha_enof || {});

  editBanner.style.display = "block";
  editBanner.textContent = `Editando: ${r.etiqueta || "Sin etiqueta"}`;
  btnGuardar.textContent = "Guardar cambios";
  btnCancelarEdicion.style.display = "inline-block";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
};

window.cambiarEstado = function (id, nuevoEstado) {
  const usuario = (userInput.value || "Guido").trim();
  const items = leer().map((r) => (r.id === id
    ? { ...r, estado: nuevoEstado, cava_dueno: nuevoEstado === "cava" ? (r.cava_dueno || usuario) : null }
    : r));
  guardar(items);
  render();
};

window.toggleFav = function (id) {
  guardar(leer().map((r) => (r.id === id ? { ...r, favorito: !r.favorito } : r)));
  render();
};

window.borrar = function (id) {
  guardar(leer().filter((r) => r.id !== id));
  if (editandoId === id) limpiarEdicion();
  render();
};

function renderDetalleActual() {
  const itemsMap = new Map(leer().map((x) => [x.id, x]));
  const id = listaNavegacionIds[detalleIdx];
  const r = itemsMap.get(id);
  if (!r) return;
  const frente = obtenerFotoFrente(r);
  const dorso = obtenerFotoDorso(r);
  const enofEntries = Object.entries(r.ficha_enof || {});
  dlgPos.textContent = `${detalleIdx + 1} / ${listaNavegacionIds.length}`;
  dlgContenido.innerHTML = `
    <h2 style="margin:0 0 8px">${r.etiqueta || "Sin etiqueta"}</h2>
    <div class="fotos-dlg">
      ${frente ? `<img src="${frente}" alt="Frente" />` : ""}
      ${dorso ? `<img src="${dorso}" alt="Dorso" />` : ""}
    </div>
    <div class="kv">
      <strong>Fecha:</strong><span>${fechaDeRegistro(r)}</span>
      <strong>Estado:</strong><span>${r.estado}</span>
      <strong>Estilo:</strong><span>${r.tipo_vino}${r.es_blend ? " (blend)" : ""}</span>
      <strong>Bodega:</strong><span>${r.bodega || "—"}</span>
      <strong>Enólogo/a:</strong><span>${r.enologo || "—"}</span>
      <strong>Origen:</strong><span>${r.origen || "—"}</span>
      <strong>Añada:</strong><span>${r.anada || "—"}</span>
      <strong>Cepas:</strong><span>${[...(r.cepas || []), r.cepas_extra].filter(Boolean).join(", ") || "—"}</span>
      <strong>Lugar:</strong><span>${r.lugar || "—"}</span>
      <strong>Compartido con:</strong><span>${r.compartido_con || "—"}</span>
      <strong>Calificación:</strong><span>${copasTexto(r.calificacion_copas) || "—"}</span>
      <strong>Maridaje:</strong><span>${r.maridaje_con || "—"}${r.maridaje_puntaje ? ` (${r.maridaje_puntaje}/10)` : ""}</span>
      <strong>Cava de:</strong><span>${r.cava_dueno || "—"}</span>
      <strong>Nota:</strong><span>${r.nota_flash || "—"}</span>
    </div>
    <strong>Ficha ENOF:</strong>
    <ul>${enofEntries.length ? enofEntries.map(([k, v]) => `<li>${k}: ${v}</li>`).join("") : "<li>Sin datos ENOF</li>"}</ul>
  `;
}

window.verDetalle = function (id) {
  if (!listaNavegacionIds.includes(id)) listaNavegacionIds = leer().map((x) => x.id);
  detalleIdx = Math.max(0, listaNavegacionIds.indexOf(id));
  renderDetalleActual();
  if (!dlg.open) dlg.showModal();
};

function moverDetalle(delta) {
  if (!listaNavegacionIds.length) return;
  detalleIdx = (detalleIdx + delta + listaNavegacionIds.length) % listaNavegacionIds.length;
  renderDetalleActual();
}

document.getElementById("dlg-prev").addEventListener("click", () => moverDetalle(-1));
document.getElementById("dlg-next").addEventListener("click", () => moverDetalle(1));
dlgEditar.addEventListener("click", () => {
  const id = listaNavegacionIds[detalleIdx];
  if (id) window.editarRegistro(id);
});
document.getElementById("dlg-cerrar").addEventListener("click", () => dlg.close());

let touchStartX = 0;
dlg.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
dlg.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 60) moverDetalle(dx < 0 ? 1 : -1);
}, { passive: true });

function etiquetaEstado(r) {
  if (r.estado === "wishlist") return "Pendiente";
  if (r.estado === "cava") return `Cava (${r.cava_dueno || "user"})`;
  return "Catado";
}

function cardPoster(r) {
  const frente = obtenerFotoFrente(r);
  const img = frente
    ? `<img src="${frente}" alt="${r.etiqueta}" onclick="verDetalle('${r.id}')" />`
    : `<div class="poster-placeholder" onclick="verDetalle('${r.id}')">${r.etiqueta || "Sin etiqueta"}<br>${r.bodega || ""}</div>`;
  return `
    <article class="poster-card">
      ${img}
      <div class="poster-body">
        <strong>${r.etiqueta || "Sin etiqueta"}</strong>
        <span class="badge">${etiquetaEstado(r)} · ${r.tipo_vino}</span>
        ${r.calificacion_copas ? `<span class="copas">${copasTexto(r.calificacion_copas)}</span>` : ""}
        <div class="actions">
          <button type="button" class="sec" onclick="verDetalle('${r.id}')">Ver</button>
          <button type="button" class="sec" onclick="editarRegistro('${r.id}')">Editar</button>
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

function renderPorDia(items, titulo) {
  const porDia = {};
  items.forEach((r) => {
    const dia = fechaDeRegistro(r);
    (porDia[dia] = porDia[dia] || []).push(r);
  });
  const grupos = Object.entries(porDia).sort((a, b) => b[0].localeCompare(a[0]));
  if (!grupos.length) return `<p>Sin registros en ${titulo}.</p>`;
  return grupos.map(([dia, arr]) => `
    <div class="diary-group">
      <h3>${dia}</h3>
      ${arr.map((r) => {
        const d = dia.slice(8, 10) || "-";
        const frente = obtenerFotoFrente(r);
        const thumb = frente
          ? `<img class="diary-thumb" src="${frente}" onclick="verDetalle('${r.id}')" />`
          : `<div class="diary-thumb" onclick="verDetalle('${r.id}')"></div>`;
        return `
          <div class="diary-row">
            <strong>${d}</strong>
            <div style="display:flex;gap:10px;align-items:center">
              ${thumb}
              <div>
                <div><strong>${r.etiqueta || "Sin etiqueta"}</strong> ${r.favorito ? "★" : ""}</div>
                <small>${r.tipo_vino} · ${etiquetaEstado(r)} · ${r.origen || r.lugar || ""}${r.compartido_con ? ` · con ${r.compartido_con}` : ""}</small>
              </div>
            </div>
            <div style="text-align:right">
              <div class="copas">${copasTexto(r.calificacion_copas)}</div>
              <div class="actions" style="justify-content:flex-end">
                <button type="button" class="sec" onclick="verDetalle('${r.id}')">Ver</button>
                <button type="button" class="sec" onclick="editarRegistro('${r.id}')">Editar</button>
              </div>
            </div>
          </div>`;
      }).join("")}
    </div>`).join("");
}

window.toggleVistaDia = function (seccion) {
  vistaPorDia[seccion] = !vistaPorDia[seccion];
  render();
};

function render() {
  const items = leer();
  let visibles = items;

  if (tabActual === "diary") {
    visibles = items.filter((r) => r.estado === "catado");
    listaNavegacionIds = visibles.map((r) => r.id);
    secVista.innerHTML = renderPorDia(visibles, "Diario (descorchados)");
    return;
  }

  if (tabActual === "cava" || tabActual === "wishlist") {
    visibles = items.filter((r) => r.estado === tabActual);
    listaNavegacionIds = visibles.map((r) => r.id);
    const label = tabActual === "cava" ? "Mi cava" : "Pendientes";
    const esDia = vistaPorDia[tabActual];
    secVista.innerHTML = `
      <div class="subbar">
        <strong>${label} (${visibles.length})</strong>
        <button type="button" class="sec" onclick="toggleVistaDia('${tabActual}')">
          ${esDia ? "Ver como grilla" : "Ver por día"}
        </button>
      </div>
      ${esDia ? renderPorDia(visibles, label) : `<div class="poster-grid">${visibles.map(cardPoster).join("") || `<p>Nada en ${label}.</p>`}</div>`}
    `;
    return;
  }

  visibles = tabActual === "favoritos" ? items.filter((r) => r.favorito) : items;
  listaNavegacionIds = visibles.map((r) => r.id);
  secVista.innerHTML = `<div class="poster-grid">${visibles.map(cardPoster).join("") || "<p>Sin registros en esta sección.</p>"}</div>`;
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
    `fecha_evento: "${fechaDeRegistro(r)}"`,
    `estado: "${r.estado}"`,
    `cava_dueno: "${r.cava_dueno || ""}"`,
    `favorito: ${r.favorito}`,
    `tipo_vino: "${r.tipo_vino}"`,
    `enologo: "${(r.enologo || "").replace(/"/g, '\\"')}"`,
    `origen: "${(r.origen || "").replace(/"/g, '\\"')}"`,
    `compartido_con: "${(r.compartido_con || "").replace(/"/g, '\\"')}"`,
    `calificacion_copas: ${r.calificacion_copas ?? "null"}`,
    `maridaje_puntaje: ${r.maridaje_puntaje ?? "null"}`,
    `tiene_foto_dorso: ${Boolean(obtenerFotoDorso(r))}`,
    "---",
    r.nota_flash || ""
  ].join("\n")).join("\n\n");
  descargar("catas-memoria.md", md, "text/markdown");
});

form.fecha_evento.value = hoyISO();
renderChips();
syncBloques();
renderEnof();
render();
