import type { FrameLayout, HitBox } from "../types";
import { drawRoundedRect } from "./drawRoundedRect";
import { drawTextOnBorder } from "./drawTextOnBorder";

export type WindowFrameConfig = {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  closeAction: string | null;
  versionText: string | null;
  mobileFactor?: number;
  bgFill?: string; // fond optionnel, remplit exactement l'interieur de la bordure arrondie
};

export function drawWindowFrame(
  ctx: CanvasRenderingContext2D,
  config: WindowFrameConfig,
  hitboxes: HitBox[],
  color: string,
): FrameLayout {
  const { x, y, width, height, title, closeAction, versionText, mobileFactor = 1, bgFill } = config;

  const lineW = Math.max(1.5, Math.round(width * 0.005 * mobileFactor));
  const fontSize = Math.round(width * 0.02 * mobileFactor);
  const margin = Math.ceil(Math.max(lineW / 2, fontSize / 2)) + 2;
  const padX = Math.round(width * 0.008);
  const radius = Math.round(width * 0.018);

  // Border (+ fond optionnel epousant exactement le meme trace arrondi)
  drawRoundedRect(ctx, x + margin, y + margin, width - margin * 2, height - margin * 2, radius);
  if (bgFill) {
    ctx.fillStyle = bgFill;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // title (top-left) — un titre vide n'affiche rien (bordure pleine, pas de trou)
  if (title) {
    const titleX = x + margin + Math.round(width * 0.025);
    drawTextOnBorder(ctx, title, titleX, y + margin, fontSize, padX, color, "left", true);
  }

  // close "x" (top-right)
  if (closeAction !== null) {
    const closeX = x + width - margin - Math.round(width * 0.025);
    const closeFontSize = Math.round(fontSize * 0.9);
    const closeW = drawTextOnBorder(ctx, "x", closeX, y + margin, closeFontSize, padX, color, "right");
    hitboxes.push({
      x: closeX - closeW - padX,
      y: y + margin - closeFontSize * 0.8,
      w: closeW + padX,
      h: closeFontSize * 1.6,
      action: closeAction,
    });
  }

  // version (bottom-right)
  if (versionText !== null) {
    const verFontSize = Math.round(fontSize * 0.75);
    const verX = x + width - margin - Math.round(width * 0.02);
    drawTextOnBorder(ctx, versionText, verX, y + margin + (height - margin * 2), verFontSize, padX, color, "right");
  }

  const contentX = x + margin;
  const contentY = y + margin;
  const contentWidth = width - margin * 2;
  const contentHeight = height - margin * 2;

  return { x, y, width, height, contentX, contentY, contentWidth, contentHeight };
}
