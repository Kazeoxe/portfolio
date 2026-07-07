import type { Options } from "./types";
import type { LangKey } from "./i18n";

const KEY = "samos.settings.v1";

export type PersistedState = {
  options?: Partial<Pick<Options, "masterVolume" | "crtEffect" | "glow" | "scanlines">>;
  lang?: LangKey;
};

export function loadPersisted(): PersistedState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

export function savePersisted(state: PersistedState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // stockage indisponible (navigation privée) — les réglages ne survivront pas à la session
  }
}
