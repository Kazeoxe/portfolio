export function renderVideoFrame(
  w: number,
  h: number,
  video: HTMLVideoElement | null,
  offscreenCanvas?: HTMLCanvasElement,
): HTMLCanvasElement {
  const c = offscreenCanvas || document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  if (video && video.readyState >= 2) {
    const videoRatio = video.videoWidth / video.videoHeight;
    const canvasRatio = w / h;
    let drawW: number, drawH: number, drawX: number, drawY: number;
    if (canvasRatio > videoRatio) {
      drawW = w;
      drawH = w / videoRatio;
      drawX = 0;
      drawY = (h - drawH) / 2;
    } else {
      drawH = h;
      drawW = h * videoRatio;
      drawX = (w - drawW) / 2;
      drawY = 0;
    }
    ctx.drawImage(video, drawX, drawY, drawW, drawH);
  }
  return c;
}
