import type { FrameLayout, HitBox } from "../types";
import { UI_BG_FILTER, UI_COLOR } from "../constants";
import { drawWindowFrame } from "./drawWindowFrame";

export type SubWindowConfig = {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  mobileFactor: number;
};

export function openSubWindow(
  ctx: CanvasRenderingContext2D,
  config: SubWindowConfig,
  hitboxes: HitBox[],
): FrameLayout {
  // Le fond est rempli par drawWindowFrame, avec le meme trace arrondi que la bordure
  // -> il epouse precisement la bordure blanche, sans depasser.
  return drawWindowFrame(
    ctx,
    { x: config.x, y: config.y, width: config.w, height: config.h, title: config.title, closeAction: "close:subwindow", versionText: null, mobileFactor: config.mobileFactor, bgFill: UI_BG_FILTER },
    hitboxes,
    UI_COLOR,
  );
}
