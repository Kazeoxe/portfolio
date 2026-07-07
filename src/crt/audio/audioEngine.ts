// Moteur audio de sam_OS.
// Tous les SFX sont synthétisés en WebAudio (aucun asset) ; l'ambiance vient de /loop.mp3.
// L'AudioContext ne peut être créé qu'après un geste utilisateur (autoplay policy) :
// init() doit être appelé depuis un handler pointerdown/keydown.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientEl: HTMLAudioElement | null = null;
  private ambientGain: GainNode | null = null;
  private volume = -1; // 0..1, -1 = pas encore synchronisé

  get ready(): boolean {
    return this.ctx !== null;
  }

  /** À appeler sur un geste utilisateur. Idempotent, relance le contexte s'il est suspendu. */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    if (!window.AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = Math.max(0, this.volume);
    this.master.connect(this.ctx.destination);
  }

  /** Volume global 0..100, no-op si inchangé — peut être appelé à chaque frame. */
  setVolume(v: number): void {
    const vol = Math.max(0, Math.min(1, v / 100));
    if (vol === this.volume) return;
    this.volume = vol;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
    }
  }

  /** Boucle d'ambiance — loop.mp3 n'est téléchargé qu'au premier appel. Idempotent. */
  startAmbient(): void {
    if (!this.ctx || !this.master || this.ambientEl) return;
    const el = new Audio("/loop.mp3");
    el.loop = true;
    this.ambientEl = el;
    const src = this.ctx.createMediaElementSource(el);
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.35; // l'ambiance reste sous les SFX
    src.connect(this.ambientGain);
    this.ambientGain.connect(this.master);
    el.play().catch(() => {});
  }

  /** Fondu de sortie de l'ambiance (extinction de la machine). */
  stopAmbient(): void {
    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
    const el = this.ambientEl;
    if (el) setTimeout(() => el.pause(), 600);
  }

  private blip(
    freq: number,
    duration: number,
    opts?: { type?: OscillatorType; vol?: number; slideTo?: number; delay?: number },
  ): void {
    if (!this.ctx || !this.master || this.volume <= 0) return;
    const { type = "square", vol = 0.3, slideTo, delay = 0 } = opts ?? {};
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + duration);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** Déplacement dans un menu / survol. */
  nav(): void {
    this.blip(950, 0.035);
  }

  /** Validation — double note montante. */
  confirm(): void {
    this.blip(660, 0.05);
    this.blip(990, 0.06, { delay: 0.055 });
  }

  /** Retour / fermeture — double note descendante. */
  back(): void {
    this.blip(520, 0.05);
    this.blip(390, 0.06, { delay: 0.055 });
  }

  /** Frappe clavier dans un champ. */
  type(): void {
    this.blip(1400, 0.015, { vol: 0.1 });
  }

  /** Bip POST du boot. */
  post(): void {
    this.blip(880, 0.12);
  }

  /** Extinction CRT — chute de fréquence. */
  powerDown(): void {
    this.blip(320, 0.45, { type: "sawtooth", vol: 0.35, slideTo: 28 });
  }
}

export const audio = new AudioEngine();
