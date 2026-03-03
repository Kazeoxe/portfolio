import { BARREL_STRENGTH, BARREL_ASYMMETRY } from "../constants";

export function barrelSourceCoords(
  clientX: number,
  clientY: number,
  canvasRect: DOMRect,
  canvasW: number,
  canvasH: number,
): { x: number; y: number } {
  const clickX = (clientX - canvasRect.left) * (canvasW / canvasRect.width);
  const clickY = (clientY - canvasRect.top) * (canvasH / canvasRect.height);
  const u = clickX / canvasW;
  const v = clickY / canvasH;
  const ccx = u - 0.5;
  const ccy = v - 0.5;
  const dist = ccx * ccx * BARREL_STRENGTH + ccy * ccy * (BARREL_STRENGTH * BARREL_ASYMMETRY);
  return {
    x: (u + ccx * (1.0 + dist) * dist) * canvasW,
    y: (v + ccy * (1.0 + dist) * dist) * canvasH,
  };
}
