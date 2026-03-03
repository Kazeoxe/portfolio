/**
 * Draws text that sits on a border line — clears a gap in the line then fills the text.
 * Returns the measured text width so callers can use it for hitbox placement.
 */
export function drawTextOnBorder(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  borderY: number,
  fontSize: number,
  padX: number,
  color: string,
  align: CanvasTextAlign,
  bold = false,
): number {
  ctx.font = `${bold ? "bold " : ""}${fontSize}px "Press Start 2P", monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  const tw = ctx.measureText(text).width;
  const clearX = align === "right" ? x - tw - padX : x - padX;
  ctx.clearRect(clearX, borderY - fontSize * 0.75, tw + padX * 2, fontSize * 1.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, borderY);
  return tw;
}
