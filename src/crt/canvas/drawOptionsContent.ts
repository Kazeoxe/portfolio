import type { FrameLayout, HitBox, Options } from "../types";
import { UI_COLOR } from "../constants";
import { t, type LangKey } from "../i18n";
import { drawWindowFrame } from "./drawWindowFrame";
import { drawSlider } from "./drawSlider";

const SLIDER_TOTAL_STEPS = 10;
const SLIDER_MAX_VALUE = 100;

type RowLayout = {
  arrowX: number;
  labelX: number;
  rightX: number;
  lineH: number;
  fontSize: number;
  color: string;
};

function drawSelectionArrow(
  ctx: CanvasRenderingContext2D,
  rowIndex: number,
  selectedRow: number,
  x: number,
  y: number,
  fontSize: number,
  color: string,
): void {
  if (rowIndex !== selectedRow) return;
  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(">", x, y);
}

function registerRowHitbox(hitboxes: HitBox[], rowIndex: number, x: number, y: number, w: number, lineH: number): void {
  hitboxes.push({ x, y: y - lineH / 2, w, h: lineH, action: `opt:row:${rowIndex}` });
}

function drawSectionHeader(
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

function drawToggleRow(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: boolean,
  action: string,
  rowIndex: number,
  selectedRow: number,
  y: number,
  rl: RowLayout,
  hitboxes: HitBox[],
): void {
  drawSelectionArrow(ctx, rowIndex, selectedRow, rl.arrowX, y, rl.fontSize, rl.color);
  ctx.font = `${rl.fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = rl.color;
  ctx.fillText(label, rl.labelX, y);
  const toggleStr = value ? "[X]" : "[ ]";
  ctx.textAlign = "right";
  ctx.fillText(toggleStr, rl.rightX, y);
  const toggleW = ctx.measureText(toggleStr).width;
  hitboxes.push({ x: rl.rightX - toggleW, y: y - rl.fontSize * 0.6, w: toggleW, h: rl.fontSize * 1.2, action });
  registerRowHitbox(hitboxes, rowIndex, rl.arrowX, y, rl.rightX - rl.arrowX, rl.lineH);
}

function drawVolumeSection(
  ctx: CanvasRenderingContext2D,
  opts: Options,
  centerX: number,
  cy: number,
  sliderTrackX: number,
  sliderTrackWidth: number,
  sliderHandleSize: number,
  selectedRow: number,
  rl: RowLayout,
  headerFontSize: number,
  hitboxes: HitBox[],
  lang: LangKey,
): number {
  drawSectionHeader(ctx, t("volume", lang), centerX, cy, headerFontSize, rl.color);
  cy += rl.lineH;

  drawSelectionArrow(ctx, 0, selectedRow, rl.arrowX, cy, rl.fontSize, rl.color);
  ctx.font = `${rl.fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = rl.color;
  ctx.fillText(t("master", lang), rl.labelX, cy);
  drawSlider(ctx, sliderTrackX, cy, sliderTrackWidth, sliderHandleSize, opts.masterVolume, SLIDER_MAX_VALUE, rl.color, SLIDER_TOTAL_STEPS);
  registerRowHitbox(hitboxes, 0, rl.arrowX, cy, rl.rightX - rl.arrowX, rl.lineH);
  hitboxes.push({
    x: sliderTrackX,
    y: cy - sliderHandleSize,
    w: sliderTrackWidth,
    h: sliderHandleSize * 2,
    action: "opt:masterVolume",
    sliderMax: SLIDER_MAX_VALUE,
  });

  return cy + rl.lineH + rl.lineH * 0.3;
}

function drawGraphicsSection(
  ctx: CanvasRenderingContext2D,
  opts: Options,
  centerX: number,
  cy: number,
  selectedRow: number,
  rl: RowLayout,
  headerFontSize: number,
  hitboxes: HitBox[],
  lang: LangKey,
): number {
  drawSectionHeader(ctx, t("graphics", lang), centerX, cy, headerFontSize, rl.color);
  cy += rl.lineH;
  drawToggleRow(ctx, t("glow", lang),       opts.glow,       "opt:glow",       1, selectedRow, cy, rl, hitboxes); cy += rl.lineH;
  drawToggleRow(ctx, t("scanlines", lang),  opts.scanlines,  "opt:scanlines",  2, selectedRow, cy, rl, hitboxes); cy += rl.lineH;
  drawToggleRow(ctx, t("fullscreen", lang), opts.fullscreen, "opt:fullscreen", 3, selectedRow, cy, rl, hitboxes); cy += rl.lineH;
  drawToggleRow(ctx, t("crt_effect", lang), opts.crtEffect,  "opt:crtEffect",  4, selectedRow, cy, rl, hitboxes); cy += rl.lineH;
  return cy + rl.lineH * 0.3;
}

function drawControlsSection(
  ctx: CanvasRenderingContext2D,
  isMobile: boolean,
  centerX: number,
  cy: number,
  rl: RowLayout,
  headerFontSize: number,
  lang: LangKey,
): void {
  drawSectionHeader(ctx, t("controls", lang), centerX, cy, headerFontSize, rl.color);
  cy += rl.lineH;

  ctx.font = `${rl.fontSize}px "Press Start 2P", monospace`;
  ctx.fillStyle = rl.color;
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillText(t("select", lang), rl.arrowX, cy);
  ctx.textAlign = "right";
  ctx.fillText(isMobile ? t("finger", lang) : t("arrows_mouse", lang), rl.rightX, cy);
  cy += rl.lineH;

  ctx.textAlign = "left";
  ctx.fillText(t("confirm_back", lang), rl.arrowX, cy);
  ctx.textAlign = "right";
  ctx.fillText(isMobile ? t("finger", lang) : t("enter_escape", lang), rl.rightX, cy);
}

export function drawOptionsContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  selectedRow: number,
  opts: Options,
  mobileFactor = 1,
  isMobile = false,
  lang: LangKey = "fr",
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const color = UI_COLOR;

  const subW = pw * (isMobile ? 0.98 : 0.85);
  const subH = ph * (isMobile ? 0.95 : 0.9);
  const subLayout = drawWindowFrame(
    ctx,
    { x: px + (pw - subW) / 2, y: py + ph * 0.03, width: subW, height: subH, title: "options", closeAction: "close_options", versionText: null, mobileFactor },
    hitboxes,
    color,
  );

  const { contentX, contentY, contentWidth } = subLayout;
  const headerFontSize = Math.round(contentWidth * 0.032 * mobileFactor);
  const itemFontSize   = Math.round(contentWidth * (isMobile ? 0.04 : 0.026));
  const lineH          = itemFontSize * 2.1;
  const centerX        = contentX + contentWidth / 2;
  const arrowX         = contentX + contentWidth * 0.04;
  const rl: RowLayout  = {
    arrowX,
    labelX:  arrowX + itemFontSize * 1.5,
    rightX:  contentX + contentWidth * 0.96,
    lineH,
    fontSize: itemFontSize,
    color,
  };
  const sliderTrackX     = contentX + contentWidth * 0.42;
  const sliderTrackWidth = contentWidth * 0.45;
  const sliderHandleSize = Math.round(itemFontSize * 0.9);

  let cy = contentY + itemFontSize * 2;
  cy = drawVolumeSection(ctx, opts, centerX, cy, sliderTrackX, sliderTrackWidth, sliderHandleSize, selectedRow, rl, headerFontSize, hitboxes, lang);
  if (!isMobile) cy = drawGraphicsSection(ctx, opts, centerX, cy, selectedRow, rl, headerFontSize, hitboxes, lang);
  drawControlsSection(ctx, isMobile, centerX, cy, rl, headerFontSize, lang);
}
