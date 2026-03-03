import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, CONTACT_TO, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";
import { drawWrappedText } from "./drawWrappedText";

export type ContactForm = {
  object: string;
  message: string;
  activeField: "object" | "message" | null;
};

function drawToField(
  ctx: CanvasRenderingContext2D,
  labelX: number,
  valueX: number,
  fieldWidth: number,
  cy: number,
  baseFs: number,
  color: string,
  lang: LangKey,
): void {
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.fillText(t("to", lang), labelX, cy);
  ctx.globalAlpha = 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(valueX, cy - baseFs, fieldWidth, baseFs * 2);
  ctx.clip();
  ctx.fillText(CONTACT_TO, valueX, cy);
  ctx.restore();
  ctx.globalAlpha = 1.0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(valueX, cy + baseFs * 0.7);
  ctx.lineTo(valueX + fieldWidth, cy + baseFs * 0.7);
  ctx.stroke();
}

function drawObjectField(
  ctx: CanvasRenderingContext2D,
  form: ContactForm,
  cursor: string,
  labelX: number,
  valueX: number,
  fieldWidth: number,
  cy: number,
  baseFs: number,
  color: string,
  hitboxes: HitBox[],
  lang: LangKey,
): void {
  ctx.fillStyle = color;
  ctx.fillText(t("object", lang), labelX, cy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(valueX, cy - baseFs, fieldWidth, baseFs * 2);
  ctx.clip();
  ctx.fillText(form.object + (form.activeField === "object" ? cursor : ""), valueX, cy);
  ctx.restore();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(valueX, cy + baseFs * 0.7);
  ctx.lineTo(valueX + fieldWidth, cy + baseFs * 0.7);
  ctx.stroke();
  hitboxes.push({ x: valueX, y: cy - baseFs, w: fieldWidth, h: baseFs * 2, action: "contact:focus:object" });
}

function drawMessageField(
  ctx: CanvasRenderingContext2D,
  form: ContactForm,
  cursor: string,
  labelX: number,
  width: number,
  height: number,
  cy: number,
  baseFs: number,
  color: string,
  hitboxes: HitBox[],
  lang: LangKey,
): number {
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.fillText(t("message", lang), labelX, cy);
  cy += baseFs * 1.5;

  const msgBoxX = labelX;
  const msgBoxY = cy;
  const msgBoxW = width * 0.92;
  const msgBoxH = height * 0.38;
  const msgFs   = Math.round(baseFs * 0.85);

  ctx.strokeStyle = color;
  ctx.strokeRect(msgBoxX, msgBoxY, msgBoxW, msgBoxH);
  ctx.save();
  ctx.beginPath();
  ctx.rect(msgBoxX, msgBoxY, msgBoxW, msgBoxH);
  ctx.clip();
  drawWrappedText(ctx, form.message + (form.activeField === "message" ? cursor : ""), msgBoxX + msgFs * 0.5, msgBoxY + msgFs * 0.5, msgBoxW - msgFs, msgFs * 1.8, msgFs, color);
  ctx.restore();
  hitboxes.push({ x: msgBoxX, y: msgBoxY, w: msgBoxW, h: msgBoxH, action: "contact:focus:message" });

  return msgBoxY + msgBoxH;
}

function drawSendButton(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseFs: number,
  color: string,
  hitboxes: HitBox[],
  lang: LangKey,
): void {
  const btnText = t("send", lang);
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(btnText, cx, cy);
  const btnW = ctx.measureText(btnText).width;
  hitboxes.push({ x: cx - btnW / 2, y: cy - baseFs, w: btnW, h: baseFs * 2, action: "contact:send" });
}

function drawContactForm(
  ctx: CanvasRenderingContext2D,
  subLayout: FrameLayout,
  form: ContactForm,
  hitboxes: HitBox[],
  frameCount: number,
  lang: LangKey,
  baseFs: number,
): void {
  const color = UI_COLOR;
  const { x, y, width, height } = subLayout;
  const fieldLineH = baseFs * 2.5;
  const labelX     = x + width * 0.04;
  const valueX     = x + width * 0.28;
  const fieldW     = width * 0.67;
  const cursor     = Math.floor(frameCount / 30) % 2 === 0 ? "_" : "";

  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textBaseline = "middle";

  let cy = y + height * 0.08;
  drawToField(ctx, labelX, valueX, fieldW, cy, baseFs, color, lang);
  cy += fieldLineH;

  drawObjectField(ctx, form, cursor, labelX, valueX, fieldW, cy, baseFs, color, hitboxes, lang);
  cy += fieldLineH;

  const msgBottom = drawMessageField(ctx, form, cursor, labelX, width, height, cy, baseFs, color, hitboxes, lang);
  cy = msgBottom + fieldLineH * 0.5;

  drawSendButton(ctx, x + width / 2, cy, baseFs, color, hitboxes, lang);
}

export function drawContacterContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  mobileFactor: number,
  isMobile: boolean,
  form: ContactForm,
  frameCount: number,
  lang: LangKey = "fr",
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const fw = isMobile ? 0.98 : 0.75;
  const fh = isMobile ? 0.95 : 0.80;
  const subW = pw * fw;
  const subH = ph * fh;
  const subX = px + (pw - subW) / 2;
  const subY = py + ph * 0.02;

  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title: "contacter.moi", mobileFactor }, hitboxes);

  const baseFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE));
  drawContactForm(ctx, subLayout, form, hitboxes, frameCount, lang, baseFs);
}
