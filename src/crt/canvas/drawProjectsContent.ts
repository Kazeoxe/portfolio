import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";

export function drawProjectsContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  mobileFactor: number,
  isMobile: boolean,
  lang: LangKey = "fr",
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const fw = isMobile ? 0.95 : 0.50;
  const fh = isMobile ? 0.90 : 0.40;
  const subW = pw * fw;
  const subH = ph * fh;
  const subX = px + (pw - subW) / 2;
  const subY = py + ph * 0.03;

  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title: "projects.old", mobileFactor }, hitboxes);

  const { contentX, contentY, contentWidth, contentHeight } = subLayout;
  const color  = UI_COLOR;
  const linkFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE));
  const linkText = t("portfolio_link", lang);
  const linkX    = contentX + contentWidth / 2;
  const linkY    = contentY + contentHeight / 2;

  ctx.font = `${linkFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(linkText, linkX, linkY);

  const linkW = ctx.measureText(linkText).width;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, Math.round(linkFs * 0.05));
  ctx.beginPath();
  ctx.moveTo(linkX - linkW / 2, linkY + linkFs * 0.65);
  ctx.lineTo(linkX + linkW / 2, linkY + linkFs * 0.65);
  ctx.stroke();

  hitboxes.push({ x: linkX - linkW / 2, y: linkY - linkFs, w: linkW, h: linkFs * 2, action: "link:portfolio" });
}
