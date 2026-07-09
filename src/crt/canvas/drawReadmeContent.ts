import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";
import { drawWrappedText } from "./drawWrappedText";
//custom font size for this content too much text for ismobile
export function drawReadmeContent(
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

  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title: "README.md", mobileFactor }, hitboxes);

  const { contentX, contentY, contentWidth } = subLayout;
  const color  = UI_COLOR;
  const baseFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE * 0.8 : FONT_SIZE));
  const textX  = contentX + Math.round(contentWidth * 0.03);

  drawWrappedText(ctx, t("readme_text", lang), textX, contentY + baseFs * 2.4, contentWidth - Math.round(contentWidth * 0.06), baseFs * 1.75, baseFs, color);

  const btnText = t("download_cv", lang);
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textBaseline = "top";
  const btnW = ctx.measureText(btnText).width;
  const btnX = subX + (subW - btnW) / 2;
  const btnY = subY + subH - baseFs * 3;
  ctx.fillStyle = color;
  ctx.fillText(btnText, btnX, btnY);
  hitboxes.push({ x: btnX, y: btnY - baseFs * 0.5, w: btnW, h: baseFs * 2, action: "download:cv" });
}
