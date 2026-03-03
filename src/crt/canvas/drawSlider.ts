export function drawSlider(
  ctx: CanvasRenderingContext2D,
  trackX: number,
  centerY: number,
  trackW: number,
  handleSize: number,
  value: number,
  maxValue: number,
  color: string,
  totalSteps = 10,
): void {
  const dashWidth = trackW / (totalSteps + 1);
  const dashHeight = Math.max(1, handleSize * 0.15);
  const dashY = centerY - dashHeight / 2;

  ctx.fillStyle = color;
  for (let i = 0; i <= totalSteps; i++) {
    const dx = trackX + i * (trackW / totalSteps) - dashWidth * 0.3;
    ctx.fillRect(dx, dashY, dashWidth * 0.6, dashHeight);
  }

  ctx.fillStyle = "#fff";
  const handleX = trackX + (value / maxValue) * trackW - handleSize / 2;
  const handleY = centerY - handleSize / 2;
  ctx.fillRect(handleX, handleY, handleSize, handleSize);
}
