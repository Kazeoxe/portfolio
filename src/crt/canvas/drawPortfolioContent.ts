import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR } from "../constants";

export const DESKTOP_ITEMS = [
  { name: "README",     ext: ".md",  col: 1, row: 1, action: "open:readme",     icon: "/icons/readme.svg"     },
  { name: "diplomes",   ext: ".exe", col: 2, row: 1, action: "open:diplomes",   icon: "/icons/diploma.svg"    },
  { name: "experience", ext: ".job", col: 4, row: 2, action: "open:experience", icon: "/icons/experience.svg" },
  { name: "projects",   ext: ".old", col: 3, row: 3, action: "open:projects",   icon: "/icons/old.svg"        },
  { name: "contacter",  ext: ".moi", col: 1, row: 4, action: "open:contacter",  icon: "/icons/mail.svg"       },
];

// Icon cache
const rawImages    = new Map<string, HTMLImageElement>();
const tintedImages = new Map<string, HTMLCanvasElement>();

/**
 * Precharge et decode toutes les icones du bureau.
 * Appele au montage (pendant le boot) pour qu'aucune icone ne soit non-decodee
 * quand l'utilisateur atteint le bureau — evite le flash de carre blanc.
 */
export function preloadIcons(): Promise<void> {
  const srcs = Array.from(new Set(DESKTOP_ITEMS.map(i => i.icon)));
  return Promise.all(
    srcs.map(src => {
      let img = rawImages.get(src);
      if (!img) {
        img = new Image();
        img.src = src;
        rawImages.set(src, img);
      }
      // decode() garantit que l'image est prete a etre dessinee (pas juste telechargee)
      return img.decode().catch(() => {});
    }),
  ).then(() => {});
}

function getTintedIcon(src: string, size: number, color: string): HTMLCanvasElement | null {
  if (!rawImages.has(src)) {
    const img = new Image();
    img.src = src;
    rawImages.set(src, img);
  }
  const img = rawImages.get(src)!;
  if (!img.complete || img.naturalWidth === 0) return null;

  // La cle inclut la couleur : une meme icone peut etre teintee en clair (normal) ou sombre (selection).
  const key = `${src}:${Math.round(size)}:${color}`;
  if (!tintedImages.has(key)) {
    const s = Math.round(size);
    const off = document.createElement("canvas");
    off.width = s;
    off.height = s;
    const offCtx = off.getContext("2d")!;
    offCtx.drawImage(img, 0, 0, s, s);
    // source-in: remplit les pixels non-transparents avec la couleur
    offCtx.globalCompositeOperation = "source-in";
    offCtx.fillStyle = color;
    offCtx.fillRect(0, 0, s, s);
    tintedImages.set(key, off);
  }
  return tintedImages.get(key)!;
}

function drawIcon(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const tinted = getTintedIcon(src, size, color);
  if (tinted) {
    ctx.drawImage(tinted, x, y, size, size);
  }
  // Pas de fallback dessine : une icone non-decodee laisse un vide transparent,
  // jamais un carre plein. En pratique preloadIcons() garantit qu'elles sont pretes.
}

/**
 * Selection facon phosphore CRT : au lieu d'un aplat blanc net, un halo radial doux
 * (bords fondus, faible opacite) derriere l'item — comme un pixel qui s'excite sur le tube.
 * L'icone est ensuite dessinee legerement agrandie et avec un glow renforce : elle "s'allume".
 */
function drawSelectionGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0,    `rgba(255,255,255,${(0.34 * alpha).toFixed(3)})`);
  g.addColorStop(0.4,  `rgba(255,255,255,${(0.14 * alpha).toFixed(3)})`);
  g.addColorStop(1,    "rgba(255,255,255,0)");
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
}

type Item = typeof DESKTOP_ITEMS[number];

function drawMobileList(
  ctx: CanvasRenderingContext2D,
  items: Item[],
  gridX: number,
  gridY: number,
  gridW: number,
  gridH: number,
  hitboxes: HitBox[],
  hovered: string | null,
  selectedIndex: number,
  color: string,
  pulse: number,
): void {
  const rowH      = gridH / items.length;
  const iconSize  = Math.round(Math.min(gridW, rowH) * 0.38);
  const fontSize  = Math.round(Math.min(gridW, rowH) * 0.07);

  items.forEach((item, i) => {
    const rowCenterY = gridY + i * rowH + rowH / 2;
    const iconX      = gridX + Math.round(gridW * 0.08);
    const iconY      = Math.round(rowCenterY - iconSize / 2);
    const isSel      = hovered === item.action || selectedIndex === i;
    const textX      = iconX + iconSize + Math.round(gridW * 0.06);

    // halo phosphore centre sur l'icone
    if (isSel) {
      drawSelectionGlow(ctx, iconX + iconSize / 2, rowCenterY, iconSize * 1.5, pulse);
    }

    // ombre sombre = lisibilite du blanc sur le fond clair (video). Selection = agrandissement.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = Math.max(3, Math.round(iconSize * 0.28));
    const grow = isSel ? Math.round(iconSize * 0.2) : 0;
    drawIcon(ctx, item.icon, iconX - Math.round(grow / 2), iconY - Math.round(grow / 2), iconSize + grow, color);

    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(item.name, textX, rowCenterY - fontSize * 0.6);
    ctx.fillText(item.ext,  textX, rowCenterY + fontSize * 0.6);
    ctx.restore();

    hitboxes.push({ x: iconX, y: rowCenterY - rowH / 2, w: gridW * 0.8, h: rowH, action: item.action });
  });
}

function drawDesktopGrid(
  ctx: CanvasRenderingContext2D,
  items: Item[],
  gridX: number,
  gridY: number,
  gridW: number,
  gridH: number,
  hitboxes: HitBox[],
  hovered: string | null,
  selectedIndex: number,
  color: string,
  pulse: number,
): void {
  const COLS  = 4;
  const ROWS  = 4;
  const cellW = gridW / COLS;
  const cellH = gridH / ROWS;
  const iconSize = Math.round(Math.min(cellW, cellH) * 0.45);
  const fontSize = Math.round(Math.min(cellW, cellH) * 0.08);

  items.forEach((item, i) => {
    const cellCenterX = gridX + (item.col - 1) * cellW + cellW / 2;
    const cellCenterY = gridY + (item.row - 1) * cellH + cellH / 2;
    const iconY       = Math.round(cellCenterY - iconSize / 2 - fontSize * 1.5);
    const isSel       = hovered === item.action || selectedIndex === i;

    ctx.font = `${fontSize}px "Press Start 2P", monospace`;

    // halo phosphore centre entre l'icone et le label
    if (isSel) {
      const glowR = iconSize * 1.15 + fontSize;
      drawSelectionGlow(ctx, cellCenterX, iconY + iconSize * 0.55 + fontSize, glowR, pulse);
    }

    // ombre sombre = lisibilite du blanc sur le fond clair (video). Selection = agrandissement.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = Math.max(3, Math.round(iconSize * 0.28));
    const grow = isSel ? Math.round(iconSize * 0.2) : 0;
    drawIcon(ctx, item.icon, Math.round(cellCenterX - (iconSize + grow) / 2), iconY - Math.round(grow / 2), iconSize + grow, color);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    ctx.fillText(item.name, cellCenterX, iconY + iconSize + fontSize * 0.5);
    ctx.fillText(item.ext,  cellCenterX, iconY + iconSize + fontSize * 2);
    ctx.restore();

    // hitbox stable (l'agrandissement visuel de l'icone ne change pas la zone cliquable)
    hitboxes.push({
      x: Math.round(cellCenterX - iconSize / 2) - fontSize,
      y: iconY,
      w: iconSize + fontSize * 2,
      h: iconSize + fontSize * 4,
      action: item.action,
    });
  });
}

export function drawPortfolioContent(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  hitboxes: HitBox[],
  isMobile = false,
  hoveredDesktopItem: string | null = null,
  selectedDesktopIndex = -1,
  frameCount = 0,
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const color = UI_COLOR;
  const pad   = Math.round(contentWidth * 0.04);
  const gridX = contentX + pad;
  const gridY = contentY + pad;
  const gridW = contentWidth  - pad * 2;
  const gridH = contentHeight - pad * 2;

  // respiration tres douce du halo (lente, faible amplitude) — vivant sans clignoter
  const pulse = 0.78 + 0.14 * Math.sin(frameCount * 0.07);

  if (isMobile) {
    drawMobileList(ctx, DESKTOP_ITEMS, gridX, gridY, gridW, gridH, hitboxes, hoveredDesktopItem, selectedDesktopIndex, color, pulse);
  } else {
    drawDesktopGrid(ctx, DESKTOP_ITEMS, gridX, gridY, gridW, gridH, hitboxes, hoveredDesktopItem, selectedDesktopIndex, color, pulse);
  }
}
