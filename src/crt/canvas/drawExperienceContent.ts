import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";
import { drawWrappedText } from "./drawWrappedText";
import { getDithered } from "./ditherImage";
import { EXPERIENCES, experienceDesc, type Experience } from "../data/experiences";

function drawList(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  hitboxes: HitBox[],
  baseFs: number,
  selectedIndex: number,
  color: string,
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const padX = Math.round(contentWidth * 0.05);
  const x = contentX + padX;
  const rowH = Math.round(baseFs * 3.1);
  let y = contentY + Math.round(contentHeight * 0.05);

  const yearFs = Math.round(baseFs * 0.8);
  const yearX = contentX + contentWidth - padX;

  EXPERIENCES.forEach((e, i) => {
    const isSel = i === selectedIndex;
    if (isSel) {
      ctx.fillStyle = color; ctx.globalAlpha = 0.12;
      ctx.fillRect(contentX + padX * 0.4, y, contentWidth - padX * 0.8, rowH);
      ctx.globalAlpha = 1;
    }

    ctx.font = `${yearFs}px "Press Start 2P", monospace`;
    const yearW = ctx.measureText(e.period).width;
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillStyle = color; ctx.globalAlpha = 0.6;
    ctx.fillText(e.period, yearX, y + rowH * 0.5);
    ctx.globalAlpha = 1;

    const nameMaxX = yearX - yearW - baseFs;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, nameMaxX - x, rowH); ctx.clip();
    ctx.textAlign = "left";
    ctx.font = `${baseFs}px "Press Start 2P", monospace`;
    ctx.fillStyle = color;
    ctx.fillText(`> ${e.company}`, x, y + rowH * 0.36);
    ctx.font = `${Math.round(baseFs * 0.72)}px "Press Start 2P", monospace`;
    ctx.globalAlpha = 0.6;
    ctx.fillText(e.role, x + baseFs, y + rowH * 0.72);
    ctx.globalAlpha = 1;
    ctx.restore();

    hitboxes.push({ x: contentX, y, w: contentWidth, h: rowH, action: `exp:open:${e.id}` });
    y += rowH;
  });
}

function drawStackBadges(
  ctx: CanvasRenderingContext2D, stack: string[], x: number, y: number, maxW: number, baseFs: number, color: string,
): number {
  const badgeFs = Math.round(baseFs * 0.7);
  ctx.font = `${badgeFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const padB = Math.round(badgeFs * 0.6);
  const badgeH = Math.round(badgeFs * 2);
  const gap = Math.round(badgeFs * 0.7);
  let bx = x, by = y;
  for (const tech of stack) {
    const w = ctx.measureText(tech).width + padB * 2;
    if (bx + w > x + maxW) { bx = x; by += badgeH + gap; }
    ctx.strokeStyle = color; ctx.globalAlpha = 0.8; ctx.strokeRect(bx, by, w, badgeH);
    ctx.fillStyle = color; ctx.fillText(tech, bx + padB, by + badgeH / 2); ctx.globalAlpha = 1;
    bx += w + gap;
  }
  return by + badgeH;
}

/** Slot visuel : capture "ecran retro" avec revelation par balayage, ou mention si pas d'image. */
function drawVisualSlot(
  ctx: CanvasRenderingContext2D,
  exp: Experience,
  slotX: number, slotY: number, slotW: number, slotH: number,
  imageIndex: number, reveal: number,
  baseFs: number, color: string, lang: LangKey, hitboxes: HitBox[],
): void {
  // cadre
  ctx.strokeStyle = color; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
  ctx.strokeRect(slotX, slotY, slotW, slotH);
  ctx.globalAlpha = 1;

  ctx.textAlign = "center"; ctx.textBaseline = "middle";

  if (exp.images.length === 0) {
    const noteFs = Math.round(baseFs * 0.78);
    ctx.font = `${noteFs}px "Press Start 2P", monospace`;
    ctx.fillStyle = color; ctx.globalAlpha = 0.55;
    const note = exp.confidential ? t("exp_confidential", lang) : t("exp_soon", lang);
    ctx.fillText(note, slotX + slotW / 2, slotY + slotH / 2);
    ctx.globalAlpha = 1;
    return;
  }

  const src = exp.images[Math.max(0, Math.min(exp.images.length - 1, imageIndex))];
  const dithered = getDithered(src);
  const innerPad = Math.round(baseFs * 0.4);
  const areaX = slotX + innerPad, areaY = slotY + innerPad;
  const areaW = slotW - innerPad * 2, areaH = slotH - innerPad * 2 - (exp.images.length > 1 ? baseFs * 1.6 : 0);

  if (dithered) {
    // "contain" en preservant le ratio
    const r = Math.min(areaW / dithered.width, areaH / dithered.height);
    const dw = Math.round(dithered.width * r), dh = Math.round(dithered.height * r);
    const dx = Math.round(areaX + (areaW - dw) / 2), dy = Math.round(areaY + (areaH - dh) / 2);
    const revH = Math.round(dh * Math.max(0, Math.min(1, reveal)));
    if (revH > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(dx, dy, dw, revH); ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(dithered, dx, dy, dw, dh);
      ctx.restore();
    }
    // ligne de balayage lumineuse pendant la revelation
    if (reveal < 1) {
      const ly = dy + revH;
      ctx.strokeStyle = color; ctx.globalAlpha = 0.9; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dx, ly); ctx.lineTo(dx + dw, ly); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.font = `${Math.round(baseFs * 0.7)}px "Press Start 2P", monospace`;
    ctx.fillStyle = color; ctx.globalAlpha = 0.4;
    ctx.fillText("...", slotX + slotW / 2, slotY + slotH / 2); ctx.globalAlpha = 1;
  }

  // navigation < n/N > si plusieurs captures
  if (exp.images.length > 1) {
    const navY = slotY + slotH - baseFs * 1.0;
    const navFs = Math.round(baseFs * 0.9);
    ctx.font = `${navFs}px "Press Start 2P", monospace`;
    ctx.textBaseline = "middle";
    const label = `${imageIndex + 1}/${exp.images.length}`;
    ctx.textAlign = "center"; ctx.fillStyle = color;
    ctx.fillText(label, slotX + slotW / 2, navY);
    // fleche <
    ctx.textAlign = "left";
    ctx.fillText("<", slotX + slotW * 0.5 - baseFs * 3, navY);
    hitboxes.push({ x: slotX + slotW * 0.5 - baseFs * 3.6, y: navY - baseFs, w: baseFs * 2, h: baseFs * 2, action: "exp:img:prev" });
    // fleche >
    ctx.textAlign = "right";
    ctx.fillText(">", slotX + slotW * 0.5 + baseFs * 3, navY);
    hitboxes.push({ x: slotX + slotW * 0.5 + baseFs * 1.6, y: navY - baseFs, w: baseFs * 2, h: baseFs * 2, action: "exp:img:next" });
  }
}

function drawDetail(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  hitboxes: HitBox[],
  baseFs: number,
  exp: Experience,
  lang: LangKey,
  imageIndex: number,
  reveal: number,
  color: string,
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const padX = Math.round(contentWidth * 0.05);
  const x = contentX + padX;
  const maxW = contentWidth - padX * 2;
  let y = contentY + Math.round(contentHeight * 0.04);

  // titre : entreprise + role a gauche, periode + type a droite
  ctx.font = `bold ${Math.round(baseFs * 1.05)}px "Press Start 2P", monospace`;
  ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = color;
  ctx.fillText(exp.company, x, y);
  ctx.font = `${Math.round(baseFs * 0.75)}px "Press Start 2P", monospace`;
  ctx.textAlign = "right"; ctx.globalAlpha = 0.6;
  ctx.fillText(`${exp.period} - ${exp.type}`, contentX + contentWidth - padX, y + baseFs * 0.2);
  ctx.globalAlpha = 1;
  y += baseFs * 1.5;
  ctx.font = `${Math.round(baseFs * 0.78)}px "Press Start 2P", monospace`;
  ctx.textAlign = "left"; ctx.globalAlpha = 0.7; ctx.fillStyle = color;
  ctx.fillText(exp.role, x, y);
  ctx.globalAlpha = 1;
  y += baseFs * 1.6;

  // separateur
  ctx.strokeStyle = color; ctx.globalAlpha = 0.4; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + maxW, y); ctx.stroke(); ctx.globalAlpha = 1;
  y += baseFs * 1.2;

  // mission
  const descFs = Math.round(baseFs * 0.82);
  y = drawWrappedText(ctx, experienceDesc(exp, lang), x, y, maxW, descFs * 1.85, descFs, color);
  y += baseFs * 0.8;

  // badges stack
  if (exp.stack.length) y = drawStackBadges(ctx, exp.stack, x, y, maxW, baseFs, color) + baseFs * 1.0;

  // slot visuel : occupe l'espace restant jusqu'au bouton retour
  const backBandH = baseFs * 2.2;
  const slotY = y;
  const slotH = (contentY + contentHeight) - slotY - backBandH;
  if (slotH > baseFs * 3) {
    drawVisualSlot(ctx, exp, x, slotY, maxW, slotH, imageIndex, reveal, baseFs, color, lang, hitboxes);
  }

  // bouton retour
  ctx.font = `${Math.round(baseFs * 0.8)}px "Press Start 2P", monospace`;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const backLabel = t("back_list", lang);
  const backY = contentY + contentHeight - baseFs * 1.0;
  ctx.fillStyle = color; ctx.globalAlpha = 0.7; ctx.fillText(backLabel, x, backY); ctx.globalAlpha = 1;
  const backW = ctx.measureText(backLabel).width;
  hitboxes.push({ x, y: backY - baseFs, w: backW, h: baseFs * 2, action: "exp:back" });
}

export function drawExperienceContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  mobileFactor: number,
  isMobile: boolean,
  lang: LangKey,
  selectedIndex: number,
  openExperienceId: string | null,
  imageIndex: number,
  reveal: number,
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const fw = isMobile ? 0.96 : 0.74;
  const fh = isMobile ? 0.94 : 0.86;
  const subW = pw * fw, subH = ph * fh;
  const subX = px + (pw - subW) / 2, subY = py + ph * 0.02;

  const open = openExperienceId ? EXPERIENCES.find(e => e.id === openExperienceId) ?? null : null;
  const title = open ? "" : "experience.job";
  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title, mobileFactor }, hitboxes);

  const baseFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE));
  if (open) drawDetail(ctx, subLayout, hitboxes, baseFs, open, lang, imageIndex, reveal, UI_COLOR);
  else drawList(ctx, subLayout, hitboxes, baseFs, selectedIndex, UI_COLOR);
}
