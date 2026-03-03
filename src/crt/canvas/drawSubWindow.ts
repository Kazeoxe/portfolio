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
  ctx.fillStyle = UI_BG_FILTER;
  ctx.fillRect(config.x, config.y, config.w, config.h);
  return drawWindowFrame(
    ctx,
    { x: config.x, y: config.y, width: config.w, height: config.h, title: config.title, closeAction: "close:subwindow", versionText: null, mobileFactor: config.mobileFactor },
    hitboxes,
    UI_COLOR,
  );
}
