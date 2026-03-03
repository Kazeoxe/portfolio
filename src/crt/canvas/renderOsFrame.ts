import type { HitBox, Options, WindowName } from "../types";
import { type LangKey } from "../i18n";
import { UI_COLOR } from "../constants";
import { drawWindowFrame } from "./drawWindowFrame";
import { drawMainContent } from "./drawMainContent";
import { drawOptionsContent } from "./drawOptionsContent";
import { drawPortfolioContent } from "./drawPortfolioContent";
import { drawReadmeContent } from "./drawReadmeContent";
import { drawDiplomeContent } from "./drawDiplomeContent";
import { drawProjectsContent } from "./drawProjectsContent";
import { drawContacterContent, type ContactForm } from "./drawContacterContent";

function computeFrameRect(w: number, h: number, isMobile: boolean): { x: number; y: number; w: number; h: number } {
  if (isMobile) return { x: 0, y: 0, w, h };
  if (w / h > 4 / 3) {
    const fw = h * (4 / 3);
    return { x: (w - fw) / 2, y: 0, w: fw, h };
  }
  const fh = w * (3 / 4);
  return { x: 0, y: (h - fh) / 2, w, h: fh };
}

function applyGlow(ctx: CanvasRenderingContext2D, color: string, enabled: boolean): void {
  ctx.shadowBlur = enabled ? 10 : 0;
  ctx.shadowColor = enabled ? color : "transparent";
}

function applyScanlines(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
}

export function renderOsFrame(
  w: number,
  h: number,
  isMobile: boolean,
  currentWindow: WindowName,
  lang: LangKey,
  hitboxes: HitBox[],
  selectedMenuIndex: number,
  selectedOptionsIndex: number,
  opts: Options,
  offscreenCanvas?: HTMLCanvasElement,
  contactForm?: ContactForm,
  frameCount?: number,
  hoveredDesktopItem?: string | null,
  selectedDesktopIndex?: number,
): HTMLCanvasElement {
  const c = offscreenCanvas || document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.clearRect(0, 0, w, h);
  hitboxes.length = 0;

  const mobileFactor = isMobile ? 1.9 : 1.0;
  applyGlow(ctx, UI_COLOR, opts.glow);

  const frame = computeFrameRect(w, h, isMobile);
  const isPortfolioGroup = currentWindow !== "main" && currentWindow !== "options";
  const osLayout = drawWindowFrame(
    ctx,
    {
      x: frame.x, y: frame.y,
      width: frame.w, height: frame.h,
      title: isPortfolioGroup ? "portfolio" : "sam_OS",
      closeAction: isPortfolioGroup ? "close_portfolio" : null,
      versionText: "v0.12c",
      mobileFactor,
    },
    hitboxes,
    UI_COLOR,
  );

  if (currentWindow === "main") {
    drawMainContent(ctx, osLayout, hitboxes, selectedMenuIndex, lang, mobileFactor);
  } else if (currentWindow === "options") {
    drawOptionsContent(ctx, osLayout, hitboxes, selectedOptionsIndex, opts, mobileFactor, isMobile, lang);
  } else if (isPortfolioGroup) {
    drawPortfolioContent(ctx, osLayout, currentWindow === "portfolio" ? hitboxes : [], isMobile, hoveredDesktopItem ?? null, selectedDesktopIndex ?? -1);
    if (currentWindow === "readme") {
      drawReadmeContent(ctx, osLayout, hitboxes, mobileFactor, isMobile, lang);
    } else if (currentWindow === "diplomes") {
      drawDiplomeContent(ctx, osLayout, hitboxes, mobileFactor, isMobile, lang);
    } else if (currentWindow === "projects") {
      drawProjectsContent(ctx, osLayout, hitboxes, mobileFactor, isMobile, lang);
    } else if (currentWindow === "contacter") {
      const form: ContactForm = contactForm ?? { object: "", message: "", activeField: null };
      drawContacterContent(ctx, osLayout, hitboxes, mobileFactor, isMobile, form, frameCount ?? 0, lang);
    }
  }

  if (opts.scanlines) applyScanlines(ctx, w, h);

  return c;
}
