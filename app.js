function copaSvg(fillMode) {
  // fillMode: "full" (1 pt) | "half" (0.5 pt) | "empty" (0 pt)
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
