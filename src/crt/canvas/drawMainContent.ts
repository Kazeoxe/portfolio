import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR } from "../constants";
import { t, LANGUAGES, type LangKey } from "../i18n";

function drawTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  fontSize: number,
  color: string,
): void {
  ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, centerX, y);
}

function drawMenuList(
  ctx: CanvasRenderingContext2D,
  items: { label: string; action: string }[],
  x: number,
  startY: number,
  lineH: number,
  selectedIndex: number,
  fontSize: number,
  hitboxes: HitBox[],
  color: string,
): void {
  const arrowW = fontSize * 0.7;
  const selectedOffset = fontSize * 0.4;
  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  items.forEach((item, i) => {
    const itemY = startY + i * lineH;
    const isSelected = i === selectedIndex;
    const textX = x + arrowW + (isSelected ? selectedOffset : 0);
    if (isSelected) ctx.fillText(">", x, itemY);
    ctx.fillText(item.label, textX, itemY);
    hitboxes.push({
      x,
      y: itemY - fontSize * 0.6,
      w: arrowW + ctx.measureText(item.label).width,
      h: fontSize * 1.2,
      action: item.action,
    });
  });
}

function drawLangButton(
  ctx: CanvasRenderingContext2D,
  lang: LangKey,
  x: number,
  y: number,
  fontSize: number,
  hitboxes: HitBox[],
  color: string,
): void {
  const label = LANGUAGES.find(l => l.key === lang)?.label ?? lang;
  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
  hitboxes.push({
    x,
    y: y - fontSize,
    w: ctx.measureText(label).width,
    h: fontSize * 1.2,
    action: "lang",
  });
}

export function drawMainContent(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  hitboxes: HitBox[],
  selectedMenuIndex: number,
  lang: LangKey,
  mobileFactor = 1,
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const color = UI_COLOR;
  const titleSize = Math.round(contentWidth * 0.06 * mobileFactor);
  const menuFontSize = Math.round(contentWidth * 0.018 * mobileFactor);
  const langFontSize = Math.round(contentWidth * 0.014 * mobileFactor);

  drawTitle(ctx, t("title", lang), contentX + contentWidth / 2, contentY + contentHeight * 0.3, titleSize, color);

  drawMenuList(
    ctx,
    [
      { label: t("start", lang),   action: "start"   },
      { label: t("options", lang), action: "options" },
      { label: t("quit", lang),    action: "quit"    },
    ],
    contentX + contentWidth * 0.15,
    contentY + contentHeight * 0.52,
    menuFontSize * 2.2,
    selectedMenuIndex,
    menuFontSize,
    hitboxes,
    color,
  );

  drawLangButton(
    ctx,
    lang,
    contentX + Math.round(contentWidth * 0.04),
    contentY + contentHeight - Math.round(contentHeight * 0.03),
    langFontSize,
    hitboxes,
    color,
  );
}
