import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR } from "../constants";

export const DESKTOP_ITEMS = [
  { name: "README",    ext: ".md",  col: 1, row: 1, action: "open:readme",    icon: "/icons/readme.svg"  },
  { name: "diplomes",   ext: ".exe", col: 2, row: 1, action: "open:diplomes",   icon: "/icons/diploma.svg" },
  { name: "projects",  ext: ".old", col: 3, row: 3, action: "open:projects",  icon: "/icons/old.svg"     },
  { name: "contacter", ext: ".moi", col: 1, row: 4, action: "open:contacter", icon: "/icons/mail.svg"    },
];

// Icon cache
const rawImages    = new Map<string, HTMLImageElement>();
const tintedImages = new Map<string, HTMLCanvasElement>();

function getTintedIcon(src: string, size: number, color: string): HTMLCanvasElement | null {
  if (!rawImages.has(src)) {
    const img = new Image();
    img.src = src;
    rawImages.set(src, img);
  }
  const img = rawImages.get(src)!;
  if (!img.complete || img.naturalWidth === 0) return null;

  const key = `${src}:${Math.round(size)}`;
  if (!tintedImages.has(key)) {
    const s = Math.round(size);
    const off = document.createElement("canvas");
    off.width = s;
    off.height = s;
    const offCtx = off.getContext("2d")!;
    offCtx.drawImage(img, 0, 0, s, s);
    // source-in: fill non-transparent pixels with UI color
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
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
  }
}

function drawDottedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  dashLength = 4,
  gapLength = 4,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([dashLength, gapLength]);
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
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
): void {
  const rowH      = gridH / items.length;
  const iconSize  = Math.round(Math.min(gridW, rowH) * 0.38);
  const fontSize  = Math.round(Math.min(gridW, rowH) * 0.07);

  items.forEach((item, i) => {
    const rowCenterY = gridY + i * rowH + rowH / 2;
    const iconX      = gridX + Math.round(gridW * 0.08);
    const iconY      = Math.round(rowCenterY - iconSize / 2);

    drawIcon(ctx, item.icon, iconX, iconY, iconSize, color);

    if (hovered === item.action || selectedIndex === i) {
      const pad = Math.round(iconSize * 0.12);
      drawDottedRect(ctx, iconX - pad, iconY - pad, iconSize + pad * 2, iconSize + pad * 2, color);
    }

    const textX = iconX + iconSize + Math.round(gridW * 0.06);
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(item.name, textX, rowCenterY - fontSize * 0.6);
    ctx.fillText(item.ext,  textX, rowCenterY + fontSize * 0.6);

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
    const iconX       = Math.round(cellCenterX - iconSize / 2);
    const iconY       = Math.round(cellCenterY - iconSize / 2 - fontSize * 1.5);

    drawIcon(ctx, item.icon, iconX, iconY, iconSize, color);

    if (hovered === item.action || selectedIndex === i) {
      const pad = Math.round(iconSize * 0.12);
      drawDottedRect(ctx, iconX - pad, iconY - pad, iconSize + pad * 2, iconSize + pad * 2, color);
    }

    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    ctx.fillText(item.name, cellCenterX, iconY + iconSize + fontSize * 0.5);
    ctx.fillText(item.ext,  cellCenterX, iconY + iconSize + fontSize * 2);

    hitboxes.push({
      x: iconX - fontSize,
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
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const color = UI_COLOR;
  const pad   = Math.round(contentWidth * 0.04);
  const gridX = contentX + pad;
  const gridY = contentY + pad;
  const gridW = contentWidth  - pad * 2;
  const gridH = contentHeight - pad * 2;

  if (isMobile) {
    drawMobileList(ctx, DESKTOP_ITEMS, gridX, gridY, gridW, gridH, hitboxes, hoveredDesktopItem, selectedDesktopIndex, color);
  } else {
    drawDesktopGrid(ctx, DESKTOP_ITEMS, gridX, gridY, gridW, gridH, hitboxes, hoveredDesktopItem, selectedDesktopIndex, color);
  }
}
