import { OS_VERSION, UI_COLOR } from "../constants";

// L'écran de boot masque le chargement réel : la ligne "background.mp4" reflète
// l'état de la vidéo, et le boot ne se termine que quand elle est prête
// (ou après VIDEO_WAIT_MAX pour ne jamais bloquer l'utilisateur).
export type BootState = {
  start: number;          // performance.now() au début du boot (après l'allumage CRT)
  skipRequested: boolean; // une touche/un clic pendant le boot le termine
  finished: boolean;      // positionné ici, lu par CRTWindow pour naviguer vers "main"
  postPlayed: boolean;    // bip POST déjà joué
};

const MEM_TOTAL = 65536;
const MEM_START = 700;
const MEM_END = 1600;
const SCRIPT_END = 3000;
const HOLD_MS = 450;
const VIDEO_WAIT_MAX = 3000;

type BootLine = { at: number; text: string; dynamic?: "memory" | "video" };

// Le BIOS reste en anglais quelle que soit la langue : c'est comme ça sur une vraie machine.
const LINES: BootLine[] = [
  { at: 120,  text: `sam_OS BIOS ${OS_VERSION}` },
  { at: 260,  text: "Copyright (C) 1998-2026, LUNION Industries" },
  { at: 700,  text: " " },
  { at: 700,  text: "CPU : SAM-9000 @ 33 MHz" },
  { at: 700,  text: "", dynamic: "memory" },
  { at: 1800, text: " " },
  { at: 1800, text: "Detecting hardware ..." },
  { at: 2000, text: "  CRT display ............ OK" },
  { at: 2200, text: "  Keyboard ............... OK" },
  { at: 2400, text: "  Sound chip ............. OK" },
  { at: 2600, text: "", dynamic: "video" },
  { at: 3000, text: " " },
  { at: 3000, text: "Booting sam_OS ..." },
];

export function drawBootContent(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: BootState,
  videoReady: boolean,
  isMobile: boolean,
): void {
  const elapsed = state.skipRequested
    ? SCRIPT_END + HOLD_MS + VIDEO_WAIT_MAX
    : performance.now() - state.start;

  if (elapsed >= SCRIPT_END + HOLD_MS && (videoReady || elapsed >= SCRIPT_END + HOLD_MS + VIDEO_WAIT_MAX)) {
    state.finished = true;
  }

  const fs = Math.round(w * (isMobile ? 0.028 : 0.014));
  const lineH = Math.round(fs * 1.9);
  const x = Math.round(w * (isMobile ? 0.06 : 0.08));
  let y = Math.round(h * 0.1);

  ctx.font = `${fs}px "Press Start 2P", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = UI_COLOR;

  for (const line of LINES) {
    if (line.at > elapsed) break;
    let text = line.text;
    if (line.dynamic === "memory") {
      const t = Math.max(0, Math.min(1, (elapsed - MEM_START) / (MEM_END - MEM_START)));
      const kb = Math.round((MEM_TOTAL * t) / 1024) * 1024;
      text = `Memory Test : ${kb} KB${t >= 1 ? " OK" : ""}`;
    } else if (line.dynamic === "video") {
      const blink = Math.floor(elapsed / 300) % 2 === 0;
      text = `  background.mp4 ......... ${videoReady ? "OK" : blink ? "LOADING" : ""}`;
    }
    ctx.fillText(text, x, y);
    y += lineH;
  }

  // curseur bloc clignotant sous la dernière ligne affichée
  if (!state.finished && Math.floor(elapsed / 400) % 2 === 0) {
    ctx.fillRect(x, y + Math.round(lineH * 0.15), fs, fs);
  }

  if (elapsed > 900 && !state.skipRequested) {
    const hintFs = Math.round(fs * 0.8);
    ctx.font = `${hintFs}px "Press Start 2P", monospace`;
    ctx.textAlign = "right";
    ctx.globalAlpha = Math.floor(elapsed / 600) % 2 === 0 ? 0.55 : 0.25;
    ctx.fillText("PRESS ANY KEY TO SKIP", w - x, h - Math.round(h * 0.08));
    ctx.globalAlpha = 1;
  }
}
