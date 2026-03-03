export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  fontSize: number,
  color: string,
): number {
  ctx.font = `${fontSize}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = color;

  let currentY = y;

  for (const paragraph of text.split("\n")) {
    if (paragraph === "") {
      currentY += lineHeight;
      continue;
    }
    let line = "";
    for (const word of paragraph.split(" ")) {
      const testLine = line ? line + " " + word : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = word;
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, currentY);
      currentY += lineHeight;
    }
  }

  return currentY;
}
