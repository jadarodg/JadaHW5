// --- Color math helpers (HSV/HEX) ---
function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }
function round(n){ return Math.round(n); }

function hsvToRgb(h, s, v){
  // h: 0..360, s: 0..1, v: 0..1
  h = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let r1=0, g1=0, b1=0;
  if (h < 60){ r1=c; g1=x; b1=0; }
  else if (h < 120){ r1=x; g1=c; b1=0; }
  else if (h < 180){ r1=0; g1=c; b1=x; }
  else if (h < 240){ r1=0; g1=x; b1=c; }
  else if (h < 300){ r1=x; g1=0; b1=c; }
  else { r1=c; g1=0; b1=x; }

  const r = Math.round((r1 + m) * 255);
  const g = Math.round((g1 + m) * 255);
  const b = Math.round((b1 + m) * 255);
  return { r, g, b };
}

function rgbToHex(r,g,b){
  const to2 = (n) => n.toString(16).padStart(2,'0').toUpperCase();
  return "#" + to2(r) + to2(g) + to2(b);
}

function hexToRgb(hex){
  // Accept #RGB or #RRGGBB
  let h = hex.trim();
  if (!h.startsWith("#")) h = "#" + h;
  h = h.replace(/^#/, "");

  if (h.length === 3){
    const r = parseInt(h[0]+h[0], 16);
    const g = parseInt(h[1]+h[1], 16);
    const b = parseInt(h[2]+h[2], 16);
    return { r, g, b };
  }
  if (h.length === 6){
    const r = parseInt(h.slice(0,2), 16);
    const g = parseInt(h.slice(2,4), 16);
    const b = parseInt(h.slice(4,6), 16);
    return { r, g, b };
  }
  return null;
}

function rgbToHsv(r,g,b){
  // r,g,b: 0..255
  const rr = r/255, gg = g/255, bb = b/255;
  const max = Math.max(rr,gg,bb);
  const min = Math.min(rr,gg,bb);
  const d = max - min;

  let h = 0;
  if (d === 0) h = 0;
  else if (max === rr) h = 60 * (((gg - bb) / d) % 6);
  else if (max === gg) h = 60 * (((bb - rr) / d) + 2);
  else h = 60 * (((rr - gg) / d) + 4);

  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  return { h, s, v };
}

function rgbToHsl(r,g,b){
  const rr=r/255, gg=g/255, bb=b/255;
  const max=Math.max(rr,gg,bb), min=Math.min(rr,gg,bb);
  const d=max-min;

  let h=0, s=0, l=(max+min)/2;
  if (d !== 0){
    s = d / (1 - Math.abs(2*l - 1));
    switch(max){
      case rr: h = 60 * (((gg - bb) / d) % 6); break;
      case gg: h = 60 * (((bb - rr) / d) + 2); break;
      case bb: h = 60 * (((rr - gg) / d) + 4); break;
    }
  }
  if (h < 0) h += 360;

  return { h, s, l };
}

function luminance(r,g,b){
  // WCAG relative luminance
  const srgb = [r,g,b].map(v=>{
    const c=v/255;
    return c <= 0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4);
  });
  return 0.2126*srgb[0] + 0.7152*srgb[1] + 0.0722*srgb[2];
}

function bestTextColor(r,g,b){
  const L = luminance(r,g,b);
  const contrastWithWhite = (1.0 + 0.05) / (L + 0.05);
  const contrastWithBlack = (L + 0.05) / (0.0 + 0.05);
  return contrastWithWhite >= contrastWithBlack ? "#FFFFFF" : "#111827";
}

// --- UI Elements ---
const hueBar = document.getElementById("hueBar");
const hueKnob = document.getElementById("hueKnob");

const svArea = document.getElementById("svArea");
const svPointer = document.getElementById("svPointer");

const hueRange = document.getElementById("hueRange");
const satRange = document.getElementById("satRange");
const valRange = document.getElementById("valRange");

const hVal = document.getElementById("hVal");
const sVal = document.getElementById("sVal");
const vVal = document.getElementById("vVal");

const hsvText = document.getElementById("hsvText");
const hexText = document.getElementById("hexText");
const hexInput = document.getElementById("hexInput");
const rgbText = document.getElementById("rgbText");
const hslText = document.getElementById("hslText");

const swatchTop = document.getElementById("swatchTop");
const toast = document.getElementById("toast");
const copyBtn = document.getElementById("copyBtn");
const applyHexBtn = document.getElementById("applyHexBtn");

const contrastHint = document.getElementById("contrastHint");
const textColorText = document.getElementById("textColorText");
const bgColorText = document.getElementById("bgColorText");

const paletteGrid = document.getElementById("paletteGrid");

// Current HSV state
let H = 330; // degrees
let S = 0.78; // 0..1
let V = 0.98; // 0..1

function positionHueKnob(){
  const rect = hueBar.getBoundingClientRect();
  const x = (H/360) * rect.width;
  hueKnob.style.left = x + "px";
  hueKnob.style.background = "rgba(255,255,255,.18)";
}

function positionSvPointer(){
  const rect = svArea.getBoundingClientRect();
  const x = S * rect.width;
  const y = (1 - V) * rect.height;
  svPointer.style.left = x + "px";
  svPointer.style.top = y + "px";
}

function updateSvBackground(){
  const hueColor = `hsl(${H} 100% 50%)`;
  svArea.style.background = `
    linear-gradient(90deg, #FFFFFF, ${hueColor}),
    linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,1))
  `;
}

function updateUIFromHSV(){
  hueRange.value = Math.round(H);
  satRange.value = Math.round(S * 100);
  valRange.value = Math.round(V * 100);

  hVal.textContent = `${Math.round(H)}°`;
  sVal.textContent = `${Math.round(S*100)}%`;
  vVal.textContent = `${Math.round(V*100)}%`;

  positionHueKnob();
  positionSvPointer();
  updateSvBackground();

  const {r,g,b} = hsvToRgb(H, S, V);
  const hex = rgbToHex(r,g,b);

  swatchTop.style.background = hex;
  hexText.textContent = hex;
  hexInput.value = hex;

  rgbText.textContent = `${r}, ${g}, ${b}`;
  const hsl = rgbToHsl(r,g,b);
  hslText.textContent = `${Math.round(hsl.h)}°, ${Math.round(hsl.s*100)}%, ${Math.round(hsl.l*100)}%`;

  const textColor = bestTextColor(r,g,b);
  textColorText.textContent = textColor;
  bgColorText.textContent = hex;

  hsvText.textContent = `H ${Math.round(H)}° • S ${Math.round(S*100)}% • V ${Math.round(V*100)}%`;
  contrastHint.textContent = `Copy ${hex} — best text on it: ${textColor}.`;

  // Palette
  const palette = [
    { name: "Complement", hsv: { h: (H+180)%360, s: S, v: V } },
    { name: "Tint",       hsv: { h: H, s: S, v: clamp(V+0.15,0,1) } },
    { name: "Shade",      hsv: { h: H, s: S, v: clamp(V-0.15,0,1) } },
    { name: "Pastel",     hsv: { h: H, s: clamp(S-0.25,0,1), v: clamp(V+0.05,0,1) } },
    { name: "Analogous",  hsv: { h: (H+30)%360, s: S, v: V } },
  ];

  paletteGrid.innerHTML = "";
  for (const item of palette){
    const {r,g,b} = hsvToRgb(item.hsv.h, item.hsv.s, item.hsv.v);
    const hexP = rgbToHex(r,g,b);

    const card = document.createElement("div");
    card.className = "miniCard";
    card.style.borderColor = "rgba(255, 79, 181, .18)";

    const sw = document.createElement("div");
    sw.style.height = "26px";
    sw.style.borderRadius = "12px";
    sw.style.border = "1px solid rgba(0,0,0,.06)";
    sw.style.background = hexP;

    const k = document.createElement("div");
    k.className = "k";
    k.textContent = item.name;

    const val = document.createElement("div");
    val.className = "mono";
    val.textContent = hexP;

    const btn = document.createElement("button");
    btn.className = "copyBtn";
    btn.textContent = "Copy";
    btn.addEventListener("click", async () => {
      await copyToClipboard(hexP);
      showToast("Copied palette hex!");
    });

    card.appendChild(sw);
    card.appendChild(k);
    card.appendChild(val);
    card.appendChild(btn);
    paletteGrid.appendChild(card);
  }
}

// --- Drag interaction ---
function getRelativeX(el, clientX){
  const rect = el.getBoundingClientRect();
  return clamp(clientX - rect.left, 0, rect.width) / rect.width;
}
function getRelativeY(el, clientY){
  const rect = el.getBoundingClientRect();
  return clamp(clientY - rect.top, 0, rect.height) / rect.height;
}

function onHuePointer(clientX){
  const t = getRelativeX(hueBar, clientX);
  H = t * 360;
  updateUIFromHSV();
}

function onSvPointer(clientX, clientY){
  const tX = getRelativeX(svArea, clientX);
  const tY = getRelativeY(svArea, clientY);
  S = tX;
  V = 1 - tY;
  updateUIFromHSV();
}

function attachDrag(element, onMove){
  let dragging = false;
  const onDown = (e) => {
    dragging = true;
    element.setPointerCapture?.(e.pointerId);
    onMove(e.clientX, e.clientY);
  };
  const onMoveEvt = (e) => { if (!dragging) return; onMove(e.clientX, e.clientY); };
  const onUp = () => { dragging = false; };
  element.addEventListener("pointerdown", onDown);
  element.addEventListener("pointermove", onMoveEvt);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
}

attachDrag(hueBar, (x, _y) => onHuePointer(x));
attachDrag(svArea, (x, y) => onSvPointer(x, y));

// Range inputs
hueRange.addEventListener("input", () => { H = +hueRange.value; updateUIFromHSV(); });
satRange.addEventListener("input", () => { S = (+satRange.value)/100; updateUIFromHSV(); });
valRange.addEventListener("input", () => { V = (+valRange.value)/100; updateUIFromHSV(); });

// --- Copy & toast ---
async function copyToClipboard(text){
  try{
    await navigator.clipboard.writeText(text);
  }catch(e){
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

function showToast(msg){
  toast.textContent = msg;
  toast.classList.add("show");
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(()=> toast.classList.remove("show"), 1300);
}

copyBtn.addEventListener("click", async () => {
  await copyToClipboard(hexText.textContent.trim());
  showToast("Copied hex!");
});

// --- Apply hex ---
function normalizeHexInput(v){
  let s = (v || "").trim();
  if (!s) return "";
  if (!s.startsWith("#")) s = "#" + s;
  s = s.toUpperCase();
  return s;
}

function applyHex(){
  const raw = normalizeHexInput(hexInput.value);
  const rgb = hexToRgb(raw);
  if (!rgb){
    showToast("Invalid hex. Try #RGB or #RRGGBB");
    return;
  }
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  H = hsv.h;
  S = hsv.s;
  V = hsv.v;
  updateUIFromHSV();
  showToast("Updated from hex!");
}

applyHexBtn.addEventListener("click", applyHex);
hexInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") applyHex();
});

// --- Init ---
updateUIFromHSV();
positionHueKnob();
positionSvPointer();