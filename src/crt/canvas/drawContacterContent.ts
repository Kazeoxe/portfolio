import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, CONTACT_TO, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";

export type ContactField = "from" | "object" | "message";

export type ContactForm = {
  from: string;
  object: string;
  message: string;
  activeField: ContactField | null;
  caret: number;         // selectionStart du champ actif (pour dessiner le curseur au bon endroit)
  error: string | null;  // cle i18n de l'erreur de validation, ou null
  sentAt: number | null; // performance.now() a l'envoi -> ecran de confirmation
  copied: boolean;       // adresse copiee dans le presse-papier
};

export const MAX_MESSAGE = 1000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isEmailValid(v: string): boolean {
  return EMAIL_RE.test(v.trim());
}
export function isFormSendable(form: ContactForm): boolean {
  return isEmailValid(form.from) && form.message.trim().length > 0;
}

/**
 * Decoupe un texte en lignes selon maxWidth : d'abord par mots (sur les espaces),
 * puis caractere par caractere pour les mots trop longs (URL, email sans espace).
 * Utilise pour dessiner le message ET, sur le prefixe avant le curseur, pour situer
 * ce dernier (ligne + colonne) sans mapping d'index complexe.
 */
function wrapToLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    if (para === "") { out.push(""); continue; }
    let line = "";
    for (const word of para.split(" ")) {
      const candidate = line ? line + " " + word : word;
      if (ctx.measureText(candidate).width <= maxWidth) { line = candidate; continue; }
      if (line) { out.push(line); line = ""; }
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
      } else {
        let cur = "";
        for (const ch of word) {
          if (cur && ctx.measureText(cur + ch).width > maxWidth) { out.push(cur); cur = ch; }
          else cur += ch;
        }
        line = cur;
      }
    }
    out.push(line);
  }
  return out.length ? out : [""];
}

function drawHeader(
  ctx: CanvasRenderingContext2D, x: number, y: number, baseFs: number, color: string, lang: LangKey, maxRight: number,
): void {
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(t("to", lang), x, y);
  const labelW = ctx.measureText(t("to", lang) + " ").width;
  // l'adresse retrecit si besoin pour tenir dans la largeur (mobile)
  const availW = maxRight - (x + labelW);
  let fs = baseFs;
  while (fs > baseFs * 0.5) {
    ctx.font = `${fs}px "Press Start 2P", monospace`;
    if (ctx.measureText(CONTACT_TO).width <= availW) break;
    fs -= 1;
  }
  ctx.globalAlpha = 0.55;
  ctx.fillText(CONTACT_TO, x + labelW, y);
  ctx.globalAlpha = 1;
}

/** Champ mono-ligne (from / object) avec label, curseur au bon endroit, scroll horizontal, placeholder. */
function drawInlineField(
  ctx: CanvasRenderingContext2D,
  field: ContactField,
  label: string,
  placeholder: string,
  value: string,
  x: number,
  valueX: number,
  fieldW: number,
  y: number,
  baseFs: number,
  color: string,
  isActive: boolean,
  caret: number,
  cursorOn: boolean,
  hitboxes: HitBox[],
): void {
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // label (+ prompt sur le champ actif)
  ctx.fillStyle = color;
  ctx.globalAlpha = isActive ? 1 : 0.85;
  if (isActive) ctx.fillText(">", x - baseFs * 1.1, y);
  ctx.fillText(label, x, y);
  ctx.globalAlpha = 1;

  // valeur (clippee, scroll horizontal si le curseur sort a droite)
  const beforeW = ctx.measureText(value.slice(0, caret)).width;
  const offset = isActive ? Math.max(0, beforeW - fieldW * 0.92) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(valueX, y - baseFs, fieldW, baseFs * 1.6);
  ctx.clip();
  if (value) {
    ctx.fillStyle = color;
    ctx.fillText(value, valueX - offset, y);
  } else if (!isActive) {
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = color;
    ctx.fillText(placeholder, valueX, y);
    ctx.globalAlpha = 1;
  }
  if (isActive && cursorOn) {
    const cx = valueX + beforeW - offset;
    ctx.fillStyle = color;
    ctx.fillRect(cx, y - baseFs * 0.85, Math.max(2, baseFs * 0.08), baseFs);
  }
  ctx.restore();

  // soulignement (plus vif si actif)
  ctx.strokeStyle = color;
  ctx.globalAlpha = isActive ? 1 : 0.4;
  ctx.lineWidth = isActive ? 2 : 1;
  ctx.beginPath();
  ctx.moveTo(valueX, y + baseFs * 0.5);
  ctx.lineTo(valueX + fieldW, y + baseFs * 0.5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  hitboxes.push({ x, y: y - baseFs * 1.2, w: valueX + fieldW - x, h: baseFs * 2.2, action: `contact:focus:${field}` });
}

/** Zone message : boite defilante, wrapping + coupure au caractere, curseur, placeholder, compteur. */
function drawMessageArea(
  ctx: CanvasRenderingContext2D,
  form: ContactForm,
  x: number,
  labelY: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  baseFs: number,
  color: string,
  cursorOn: boolean,
  hitboxes: HitBox[],
  lang: LangKey,
): void {
  const isActive = form.activeField === "message";
  const msgFs = Math.round(baseFs * 0.9);
  const lineH = Math.round(msgFs * 1.6);
  const pad = Math.round(msgFs * 0.6);

  // label
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.globalAlpha = isActive ? 1 : 0.85;
  if (isActive) ctx.fillText(">", x - baseFs * 1.1, labelY);
  ctx.fillText(t("message", lang), x, labelY);
  ctx.globalAlpha = 1;

  // cadre (plus vif si actif)
  ctx.strokeStyle = color;
  ctx.globalAlpha = isActive ? 1 : 0.45;
  ctx.lineWidth = isActive ? 2 : 1;
  ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.globalAlpha = 1;

  ctx.font = `${msgFs}px "Press Start 2P", monospace`;
  ctx.textBaseline = "top";
  const innerW = boxW - pad * 2;
  const visibleLines = Math.max(1, Math.floor((boxH - pad * 2) / lineH));

  if (!form.message && !isActive) {
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = color;
    ctx.fillText(t("ph_message", lang), boxX + pad, boxY + pad);
    ctx.globalAlpha = 1;
  } else {
    const lines = wrapToLines(ctx, form.message, innerW);
    // position du curseur via le prefixe (meme wrapping)
    let caretLine = 0, caretX = 0;
    if (isActive) {
      const pre = wrapToLines(ctx, form.message.slice(0, form.caret), innerW);
      caretLine = pre.length - 1;
      caretX = ctx.measureText(pre[pre.length - 1] ?? "").width;
    }
    const maxScroll = Math.max(0, lines.length - visibleLines);
    const scroll = isActive ? Math.min(maxScroll, Math.max(0, caretLine - visibleLines + 1)) : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();
    ctx.fillStyle = color;
    for (let i = 0; i < visibleLines; i++) {
      const li = scroll + i;
      if (li >= lines.length) break;
      ctx.fillText(lines[li], boxX + pad, boxY + pad + i * lineH);
    }
    if (isActive && cursorOn) {
      const cy = boxY + pad + (caretLine - scroll) * lineH;
      ctx.fillRect(boxX + pad + caretX, cy, Math.max(2, msgFs * 0.08), msgFs);
    }
    ctx.restore();

    // indicateur de debordement
    if (lines.length > visibleLines && scroll < maxScroll) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText("v", boxX + boxW / 2, boxY + boxH - msgFs * 1.4);
      ctx.globalAlpha = 1;
      ctx.textAlign = "left";
    }
  }

  hitboxes.push({ x: boxX, y: boxY, w: boxW, h: boxH, action: "contact:focus:message" });

  // compteur de caracteres — dans le coin bas-droit de la boite, sur fond sombre pour rester lisible
  const counter = `${form.message.length}/${MAX_MESSAGE}`;
  const cFs = Math.round(baseFs * 0.68);
  ctx.font = `${cFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  const cW = ctx.measureText(counter).width;
  const cx = boxX + boxW - pad * 0.8;
  const cy = boxY + boxH - pad * 0.6;
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(cx - cW - 4, cy - cFs - 2, cW + 8, cFs + 6);
  ctx.globalAlpha = form.message.length > MAX_MESSAGE * 0.9 ? 1 : 0.5;
  ctx.fillStyle = color;
  ctx.fillText(counter, cx, cy);
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawConfirmation(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  form: ContactForm,
  baseFs: number,
  color: string,
  frameCount: number,
  hitboxes: HitBox[],
  lang: LangKey,
): void {
  const { x, y, width, height } = layout;
  const cx = x + width / 2;
  let cy = y + height * 0.28;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;

  // gros check
  ctx.font = `bold ${Math.round(baseFs * 2.2)}px "Press Start 2P", monospace`;
  ctx.fillText("✓", cx, cy);
  cy += baseFs * 3;

  const dots = ".".repeat(Math.floor(frameCount / 20) % 4);
  ctx.font = `bold ${baseFs}px "Press Start 2P", monospace`;
  ctx.fillText(t("sent_title", lang) + dots, cx, cy);
  cy += baseFs * 2.4;

  ctx.font = `${Math.round(baseFs * 0.8)}px "Press Start 2P", monospace`;
  ctx.globalAlpha = 0.7;
  ctx.fillText(t("sent_desc", lang), cx, cy);
  cy += baseFs * 2.2;
  ctx.fillText(t("sent_fallback", lang), cx, cy);
  ctx.globalAlpha = 1;
  cy += baseFs * 2.2;

  // bouton copier / etat copie
  const copyLabel = form.copied ? t("copied", lang) : t("copy_addr", lang);
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.fillText(copyLabel, cx, cy);
  if (!form.copied) {
    const w = ctx.measureText(copyLabel).width;
    hitboxes.push({ x: cx - w / 2, y: cy - baseFs, w, h: baseFs * 2, action: "contact:copy" });
  }
  cy += baseFs * 2.6;

  // nouveau message
  ctx.globalAlpha = 0.7;
  ctx.font = `${Math.round(baseFs * 0.85)}px "Press Start 2P", monospace`;
  const newLabel = t("new_msg", lang);
  ctx.fillText(newLabel, cx, cy);
  ctx.globalAlpha = 1;
  const nw = ctx.measureText(newLabel).width;
  hitboxes.push({ x: cx - nw / 2, y: cy - baseFs, w: nw, h: baseFs * 2, action: "contact:reset" });

  ctx.textAlign = "left";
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
  const fw = isMobile ? 0.98 : 0.78;
  const fh = isMobile ? 0.95 : 0.86;
  const subW = pw * fw;
  const subH = ph * fh;
  const subX = px + (pw - subW) / 2;
  const subY = py + ph * 0.02;

  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title: "contacter.moi", mobileFactor }, hitboxes);
  // Police reduite sur mobile : le formulaire a plusieurs champs, il faut de la place.
  const baseFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE * 0.72 : FONT_SIZE));
  const color = UI_COLOR;

  if (form.sentAt !== null) {
    drawConfirmation(ctx, subLayout, form, baseFs, color, frameCount, hitboxes, lang);
    return;
  }

  const { x: lx, y: ly, width: lw, height: lh } = subLayout;
  const pad = Math.round(lw * 0.06);
  const x = lx + pad + baseFs * 1.1; // marge pour le prompt ">"
  const rightEdge = lx + lw - pad;
  // colonne des valeurs calculee sur le label le plus large -> jamais de chevauchement
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  const labelColW = Math.max(ctx.measureText(t("from", lang)).width, ctx.measureText(t("object", lang)).width);
  const valueX = x + labelColW + baseFs * 0.8;
  const fieldW = rightEdge - valueX;
  const cursorOn = Math.floor(frameCount / 30) % 2 === 0;

  let y = ly + Math.round(lh * 0.11);
  drawHeader(ctx, x, y, baseFs, color, lang, rightEdge);
  y += baseFs * 2.6;

  drawInlineField(ctx, "from", t("from", lang), t("ph_your_email", lang), form.from,
    x, valueX, fieldW, y, baseFs, color, form.activeField === "from", form.caret, cursorOn, hitboxes);
  y += baseFs * 2.9;

  drawInlineField(ctx, "object", t("object", lang), t("ph_subject", lang), form.object,
    x, valueX, fieldW, y, baseFs, color, form.activeField === "object", form.caret, cursorOn, hitboxes);
  y += baseFs * 3.1;

  // zone message : occupe l'espace restant jusqu'a la barre de boutons
  const buttonBandH = baseFs * 4.2;
  const boxX = x - baseFs * 0.2;
  const boxY = y + baseFs * 0.8;
  const boxW = lw - (boxX - lx) - pad;
  const boxH = (ly + lh) - boxY - buttonBandH;
  drawMessageArea(ctx, form, x, y, boxX, boxY, boxW, boxH, baseFs, color, cursorOn, hitboxes, lang);

  // barre du bas : erreur / hint (gauche) + bouton envoyer (droite)
  const sendable = isFormSendable(form);
  const bandY = ly + lh - baseFs * 1.8;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `${Math.round(baseFs * 0.72)}px "Press Start 2P", monospace`;
  if (form.error) {
    ctx.fillStyle = color;
    ctx.fillText(t(form.error, lang), boxX, bandY);
  } else if (!isMobile) {
    // le hint est masque sur mobile (pas la place a cote du bouton)
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = color;
    ctx.fillText(t("hint_enter", lang), boxX, bandY);
    ctx.globalAlpha = 1;
  }

  const sendLabel = t("send", lang);
  ctx.font = `${baseFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "right";
  ctx.globalAlpha = sendable ? 1 : 0.35;
  ctx.fillStyle = color;
  const sendX = boxX + boxW;
  ctx.fillText(sendLabel, sendX, bandY);
  ctx.globalAlpha = 1;
  const sendW = ctx.measureText(sendLabel).width;
  hitboxes.push({ x: sendX - sendW, y: bandY - baseFs * 1.1, w: sendW, h: baseFs * 2, action: "contact:send" });
  ctx.textAlign = "left";
}
