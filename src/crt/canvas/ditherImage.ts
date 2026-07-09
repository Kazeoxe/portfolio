// Filtre "vieux moniteur" applique aux captures d'ecran, EN LIVE et MIS EN CACHE :
// - les PNG bruts ne sont jamais modifies (deposes tels quels dans /public)
// - le rendu (contraste + nettete + tramage Floyd-Steinberg + niveaux de gris) est calcule
//   une seule fois par image puis garde en cache memoire -> affichage instantane ensuite.
// Regler l'apparence = changer DITHER_PARAMS (un chiffre), tout se recalcule au besoin.

export type DitherParams = {
  targetW: number;  // largeur de traitement (compromis lisibilite / cout)
  levels: number;   // nombre de niveaux de gris
  sharpen: number;  // renforcement de nettete (0 = aucun)
};

// Reglage valide avec Samuel : 460px, 20 niveaux, Floyd-Steinberg, sharpen 0.5.
export const DITHER_PARAMS: DitherParams = { targetW: 460, levels: 20, sharpen: 0.5 };

const rawImages = new Map<string, HTMLImageElement>();
const cache = new Map<string, HTMLCanvasElement>();

/** Precharge + decode les images (a appeler tot pour eviter tout flash a l'ouverture). */
export function preloadDitherImages(srcs: string[]): Promise<void> {
  return Promise.all(
    Array.from(new Set(srcs)).map(src => {
      let img = rawImages.get(src);
      if (!img) { img = new Image(); img.src = src; rawImages.set(src, img); }
      return img.decode().catch(() => {});
    }),
  ).then(() => {});
}

/**
 * Rend une capture en version "ecran retro". Retourne un canvas cache, ou null si l'image
 * n'est pas encore decodee (le caller reessaie au frame suivant).
 */
export function getDithered(src: string, params: DitherParams = DITHER_PARAMS): HTMLCanvasElement | null {
  if (!rawImages.has(src)) {
    const img = new Image();
    img.src = src;
    rawImages.set(src, img);
  }
  const img = rawImages.get(src)!;
  if (!img.complete || img.naturalWidth === 0) return null;

  const key = `${src}:${params.targetW}:${params.levels}:${params.sharpen}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const w = params.targetW;
  const h = Math.max(1, Math.round(img.naturalHeight * (params.targetW / img.naturalWidth)));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const src8 = ctx.getImageData(0, 0, w, h).data;

  // 1) luminance
  let lum = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    lum[p] = (0.2126 * src8[i] + 0.7152 * src8[i + 1] + 0.0722 * src8[i + 2]) / 255;
  }

  // 2) nettete (unsharp, noyau croix)
  if (params.sharpen > 0) {
    const s = new Float32Array(w * h);
    const a = params.sharpen;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x, c0 = lum[p];
      const l = x > 0 ? lum[p - 1] : c0;
      const r = x < w - 1 ? lum[p + 1] : c0;
      const u = y > 0 ? lum[p - w] : c0;
      const dn = y < h - 1 ? lum[p + w] : c0;
      s[p] = c0 + a * (4 * c0 - l - r - u - dn);
    }
    lum = s;
  }

  // 3) etirement de contraste par percentiles (clip 2% / 98%)
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(sorted.length * 0.02)];
  const hi = sorted[Math.floor(sorted.length * 0.98)];
  const range = Math.max(0.001, hi - lo);
  const buf = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) buf[p] = Math.max(0, Math.min(1, (lum[p] - lo) / range));

  // 4) tramage Floyd-Steinberg + quantification en niveaux de gris
  const L = params.levels;
  const out = ctx.createImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x;
    const oldv = buf[p];
    const q = Math.round(oldv * L) / L;
    const err = oldv - q;
    if (x + 1 < w) buf[p + 1] += err * 7 / 16;
    if (y + 1 < h) {
      if (x > 0) buf[p + w - 1] += err * 3 / 16;
      buf[p + w] += err * 5 / 16;
      if (x + 1 < w) buf[p + w + 1] += err * 1 / 16;
    }
    const g = Math.round(16 + 229 * q); // 16..245 : jamais noir pur (phosphore)
    const i = p * 4;
    o[i] = g; o[i + 1] = g; o[i + 2] = g; o[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);

  cache.set(key, c);
  return c;
}
