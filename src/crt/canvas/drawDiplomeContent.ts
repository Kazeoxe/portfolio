import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";

const FORMATIONS = [
  { title: "Mastere CTO & Tech Lead", school: "HETIC",                year: "2025" },
  { title: "Bachelor Dev Web",        school: "HETIC",                year: "2023" },
  { title: "DUT Informatique",        school: "Univ. Paris Descartes", year: "2022" },
  { title: "HandiManagement",         school: "Companieros",          year: "2025" },
];

export function drawDiplomeContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  mobileFactor: number,
  isMobile: boolean,
  lang: LangKey = "fr",
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const fw = isMobile ? 0.95 : 0.75;
  const fh = isMobile ? 0.90 : 0.80;
  const subW = pw * fw;
  const subH = ph * fh;
  const subX = px + (pw - subW) / 2;
  const subY = py + ph * 0.03;

  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title: "diplomes.exe", mobileFactor }, hitboxes);

  const { contentX, contentY, contentWidth } = subLayout;
  const color    = UI_COLOR;
  const baseFs   = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE));
  const lineH    = baseFs * 2.2;
  let cy         = contentY + baseFs * 1.5;

  ctx.font = `bold ${baseFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(t("formation", lang), contentX + contentWidth / 2, cy);
  cy += lineH;

  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, cy);
  ctx.lineTo(contentX + contentWidth, cy);
  ctx.stroke();
  cy += lineH * 0.5;

  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  for (const f of FORMATIONS) {
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    ctx.fillText(f.title,  contentX + contentWidth * 0.02, cy);
    ctx.fillText(f.school, contentX + contentWidth * 0.02, cy + baseFs * 1.5);
    ctx.textAlign = "right";
    ctx.fillText(f.year, contentX + contentWidth * 0.98, cy + baseFs * 0.85);
    cy += lineH * 1.8;
  }
}
