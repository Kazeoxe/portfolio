import type { HitBox } from "../types";

export function findHitBox(
  x: number,
  y: number,
  hitboxes: HitBox[],
  skipPrefixes: string[] = [],
): HitBox | null {
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const hb = hitboxes[i];
    if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
      if (skipPrefixes.some((p) => hb.action.startsWith(p))) continue;
      return hb;
    }
  }
  return null;
}
