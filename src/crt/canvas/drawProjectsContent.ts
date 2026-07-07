import type { FrameLayout, HitBox } from "../types";
import { UI_COLOR, FONT_SIZE, FONT_SIZE_MOBILE } from "../constants";
import { t, type LangKey } from "../i18n";
import { openSubWindow } from "./drawSubWindow";
import { drawWrappedText } from "./drawWrappedText";
import { PROJECTS_SORTED, projectDesc, type Project } from "../data/projects";

// La fenetre projets a deux vues :
//   - liste : les projets sous forme de "fichiers" (selectionnables)
//   - fiche : un projet ouvert (desc, stack, liens)
// `openProjectId` null => liste ; sinon => fiche du projet correspondant.

function drawProjectList(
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
  const rowH = Math.round(baseFs * 2.6);
  let y = contentY + Math.round(contentHeight * 0.06);

  ctx.textBaseline = "middle";

  const yearFs = Math.round(baseFs * 0.8);
  const yearX = contentX + contentWidth - padX;

  PROJECTS_SORTED.forEach((p, i) => {
    const isSel = i === selectedIndex;
    const rowY = y + rowH / 2;

    if (isSel) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.12;
      ctx.fillRect(contentX + padX * 0.4, y, contentWidth - padX * 0.8, rowH);
      ctx.globalAlpha = 1;
    }

    // annee (a droite) — mesuree d'abord pour reserver sa place
    ctx.font = `${yearFs}px "Press Start 2P", monospace`;
    const yearW = ctx.measureText(p.year).width;
    ctx.textAlign = "right";
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.6;
    ctx.fillText(p.year, yearX, rowY);
    ctx.globalAlpha = 1;

    // nom (a gauche) — clippe pour ne jamais chevaucher l'annee
    const nameMaxX = yearX - yearW - baseFs;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, nameMaxX - x, rowH);
    ctx.clip();
    ctx.font = `${baseFs}px "Press Start 2P", monospace`;
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.fillText(`${p.featured ? "* " : "> "}${p.name}${p.ext}`, x, rowY);
    ctx.restore();

    hitboxes.push({ x: contentX, y, w: contentWidth, h: rowH, action: `project:open:${p.id}` });
    y += rowH;
  });
}

function drawProjectDetail(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayout,
  hitboxes: HitBox[],
  baseFs: number,
  project: Project,
  lang: LangKey,
  color: string,
): void {
  const { contentX, contentY, contentWidth, contentHeight } = layout;
  const padX = Math.round(contentWidth * 0.05);
  const x = contentX + padX;
  const maxW = contentWidth - padX * 2;
  let y = contentY + Math.round(contentHeight * 0.05);

  // titre
  ctx.font = `bold ${Math.round(baseFs * 1.1)}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = color;
  ctx.fillText(`${project.name}${project.ext}`, x, y);
  ctx.font = `${Math.round(baseFs * 0.8)}px "Press Start 2P", monospace`;
  ctx.textAlign = "right";
  ctx.globalAlpha = 0.6;
  ctx.fillText(project.year, contentX + contentWidth - padX, y + baseFs * 0.2);
  ctx.globalAlpha = 1;
  y += Math.round(baseFs * 2);

  // separateur
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(contentX + contentWidth - padX, y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  y += Math.round(baseFs * 1.4);

  // description
  const descFs = Math.round(baseFs * 0.9);
  y = drawWrappedText(ctx, projectDesc(project, lang), x, y, maxW, descFs * 1.9, descFs, color);
  y += Math.round(baseFs * 1.2);

  // stack (badges)
  if (project.stack.length) {
    const badgeFs = Math.round(baseFs * 0.72);
    ctx.font = `${badgeFs}px "Press Start 2P", monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const padB = Math.round(badgeFs * 0.6);
    const badgeH = Math.round(badgeFs * 2);
    const gap = Math.round(badgeFs * 0.7);
    let bx = x;
    let by = y;
    for (const tech of project.stack) {
      const w = ctx.measureText(tech).width + padB * 2;
      if (bx + w > x + maxW) { bx = x; by += badgeH + gap; }
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.8;
      ctx.strokeRect(bx, by, w, badgeH);
      ctx.fillStyle = color;
      ctx.fillText(tech, bx + padB, by + badgeH / 2);
      ctx.globalAlpha = 1;
      bx += w + gap;
    }
    y = by + badgeH + Math.round(baseFs * 1.4);
  }

  // liens (boutons)
  const linkFs = Math.round(baseFs * 0.85);
  ctx.font = `${linkFs}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let lx = x;
  const btnH = Math.round(linkFs * 2.4);
  for (const link of project.links) {
    const label = `[ ${link.label} ]`;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = color;
    ctx.fillText(label, lx, y + btnH / 2);
    hitboxes.push({ x: lx - linkFs * 0.3, y, w: w + linkFs * 0.6, h: btnH, action: `project:link:${project.id}:${encodeURIComponent(link.url)}` });
    lx += w + linkFs * 2;
  }

  // bouton retour a la liste
  ctx.font = `${Math.round(baseFs * 0.8)}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const backLabel = t("back_list", lang);
  const backY = contentY + contentHeight - Math.round(baseFs * 1.6);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.fillText(backLabel, x, backY);
  ctx.globalAlpha = 1;
  const backW = ctx.measureText(backLabel).width;
  hitboxes.push({ x, y: backY - baseFs, w: backW, h: baseFs * 2, action: "project:back" });
}

export function drawProjectsContent(
  ctx: CanvasRenderingContext2D,
  parentLayout: FrameLayout,
  hitboxes: HitBox[],
  mobileFactor: number,
  isMobile: boolean,
  lang: LangKey = "fr",
  selectedIndex = 0,
  openProjectId: string | null = null,
): void {
  const { contentX: px, contentY: py, contentWidth: pw, contentHeight: ph } = parentLayout;
  const fw = isMobile ? 0.96 : 0.72;
  const fh = isMobile ? 0.92 : 0.82;
  const subW = pw * fw;
  const subH = ph * fh;
  const subX = px + (pw - subW) / 2;
  const subY = py + ph * 0.03;

  const open = openProjectId ? PROJECTS_SORTED.find(p => p.id === openProjectId) ?? null : null;
  // En vue fiche, le nom du projet est deja rappele dans le contenu : on laisse la barre vide
  // pour eviter le doublon. La liste garde son titre "projects.old".
  const title = open ? "" : "projects.old";
  const subLayout = openSubWindow(ctx, { x: subX, y: subY, w: subW, h: subH, title, mobileFactor }, hitboxes);

  const baseFs = Math.round(pw * (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE));

  if (open) {
    drawProjectDetail(ctx, subLayout, hitboxes, baseFs, open, lang, UI_COLOR);
  } else {
    drawProjectList(ctx, subLayout, hitboxes, baseFs, selectedIndex, UI_COLOR);
  }
}
