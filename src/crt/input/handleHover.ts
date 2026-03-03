import type { HitBox } from "../types";

const MENU_ITEMS = ["start", "options", "quit"];

export function handleHover(
  hb: HitBox,
  selectedMenuIndexRef: React.MutableRefObject<number>,
  selectedOptionsIndexRef: React.MutableRefObject<number>,
): void {
  const menuIdx = MENU_ITEMS.indexOf(hb.action);
  if (menuIdx !== -1) {
    selectedMenuIndexRef.current = menuIdx;
    return;
  }
  if (hb.action.startsWith("opt:row:")) {
    selectedOptionsIndexRef.current = parseInt(hb.action.slice("opt:row:".length));
  }
}
