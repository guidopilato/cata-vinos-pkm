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
const camTitulo = document.getElementById("cam-titulo");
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

function copaSvg(fillMode) {
  const clipId = `clip-${crypto.randomUUID().slice(0, 8)}`;
  const clipRect = fillMode === "full"
    ? `<rect x="0" y="0" width="24" height="24" />`
    : fillMode === "half"
      ? `<rect x="0" y="0" width="12" height="24" />`
      : `<rect x="0" y="0" width="0" height="0" />`;
  const pathD = "M7 3h10l-1 6.5c-.4 2.7-2.1 4.4-3 4.8V20h3v2H8v-2h3v-5.7c-.9-.4-2.6-2.1-3-4.8L7 3z";
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <defs><clipPath id="${clipId}">${clipRect}</clipPath></defs>
      <path d="${pathD}" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.45" />
      <path d="${pathD}" fill="currentColor" clip-path="url(#${clipId})" />
    </svg>`;
}

function copasTexto(val) {
  if (val === null || val === undefined || val === "") return "";
  const n = Number(val);
  if (Number.isNaN(n)) return "";
  const copas = [];
  for (let i = 1; i <= 5; i++) {
    if (n >= i) copas.push(copaSvg("full"));
    else if (n >= i - 0.5) copas.push(copaSvg("half"));
    else copas.push(copaSvg("empty"));
  }
  return `<span class="copas-wrap" title="${n} de 5 copas">${copas.join("")}<span class="copas-num">${n}/5</span></span>`;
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
    if (camTitulo) {
      camTitulo.textContent = camDestino === "dorso" ? "Cámara — Dorso" : "Cámara — Frente";
    }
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
const btnCerrar
