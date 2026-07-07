import { UI_COLOR } from "../constants";

export type ScreensaverState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  initialized: boolean;
};

export function makeScreensaverState(): ScreensaverState {
  return { x: 0, y: 0, vx: 0, vy: 0, initialized: false };
}

/**
 * Ecran de veille : l'ecran "s'eteint" (fond noir) et une horloge rebondit facon DVD.
 * L'etat (position/vitesse) est porte par le caller ; on le met a jour ici a chaque frame.
 * N'importe quelle activite (souris/clavier/tactile) fait sortir de la veille cote CRTWindow.
 */
export function drawScreensaver(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ScreensaverState,
  glow: boolean,
  scanlines: boolean,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const label = "sam_OS";

  const fontSize = Math.round(w * 0.055);
  const labelFs = Math.round(fontSize * 0.3);
  const gap = Math.round(labelFs * 1.2);

  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  const timeW = ctx.measureText(timeStr).width;
  ctx.font = `${labelFs}px "Press Start 2P", monospace`;
  const labelW = ctx.measureText(label).width;

  const blockW = Math.max(timeW, labelW);
  const blockH = fontSize + gap + labelFs;

  // Zone de rebond encadree : la couche video deborde l'ecran (overscan + courbure CRT),
  // donc l'horloge rebondit dans la partie reellement visible, pas jusqu'aux bords coupes.
  const insetX = w * 0.11;
  const insetY = h * 0.11;
  const minX = insetX, maxX = Math.max(insetX, w - insetX - blockW);
  const minY = insetY, maxY = Math.max(insetY, h - insetY - blockH);

  // init au 1er frame de veille : centre + direction aleatoire
  if (!state.initialized) {
    state.x = (w - blockW) / 2;
    state.y = (h - blockH) / 2;
    const speed = Math.max(1.4, w * 0.0022);
    state.vx = speed * (Math.random() < 0.5 ? -1 : 1);
    state.vy = speed * 0.78 * (Math.random() < 0.5 ? -1 : 1);
    state.initialized = true;
  }

  // deplacement + rebond
  state.x += state.vx;
  state.y += state.vy;
  if (state.x <= minX) { state.x = minX; state.vx = Math.abs(state.vx); }
  if (state.x >= maxX) { state.x = maxX; state.vx = -Math.abs(state.vx); }
  if (state.y <= minY) { state.y = minY; state.vy = Math.abs(state.vy); }
  if (state.y >= maxY) { state.y = maxY; state.vy = -Math.abs(state.vy); }

  const cx = state.x + blockW / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = UI_COLOR;
  if (glow) { ctx.shadowColor = UI_COLOR; ctx.shadowBlur = fontSize * 0.25; }

  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  ctx.fillText(timeStr, cx, state.y);

  ctx.shadowBlur = 0;
  ctx.font = `${labelFs}px "Press Start 2P", monospace`;
  ctx.globalAlpha = 0.55;
  ctx.fillText(label, cx, state.y + fontSize + gap);
  ctx.globalAlpha = 1;

  if (scanlines) {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let yy = 0; yy < h; yy += 3) ctx.fillRect(0, yy, w, 1);
  }
}
