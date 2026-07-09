import { useEffect, useRef, useState } from "react";
import type { HitBox, Options, WindowName } from "../crt/types";
import { OVERSCAN_VIDEO, OVERSCAN_OS, BARREL_STRENGTH, CONTACT_TO, DEFAULT_VOLUME } from "../crt/constants";
import { LANGUAGES, type LangKey } from "../crt/i18n";
import type { ContactForm, ContactField } from "../crt/canvas/drawContacterContent";
import { isEmailValid, MAX_MESSAGE } from "../crt/canvas/drawContacterContent";
import { DESKTOP_ITEMS, preloadIcons } from "../crt/canvas/drawPortfolioContent";
import { renderOsFrame } from "../crt/canvas/renderOsFrame";
import { setupBarrelPipeline, type BarrelPipeline } from "../crt/webgl/setupBarrelPipeline";
import { renderVideoFrame } from "../crt/webgl/renderVideoFrame";
import { barrelSourceCoords } from "../crt/input/barrelSourceCoords";
import { findHitBox } from "../crt/input/findHitBox";
import { handleClick } from "../crt/input/handleClick";
import { handleHover } from "../crt/input/handleHover";
import { navigateGrid } from "../crt/input/navigateGrid";
import type { BootState } from "../crt/canvas/drawBootContent";
import { audio } from "../crt/audio/audioEngine";
import { loadPersisted, savePersisted } from "../crt/storage";
import { PROJECTS_SORTED } from "../crt/data/projects";
import { EXPERIENCES, ALL_EXPERIENCE_IMAGES } from "../crt/data/experiences";
import { preloadDitherImages } from "../crt/canvas/ditherImage";
import { drawScreensaver, makeScreensaverState } from "../crt/canvas/drawScreensaver";

const EXP_REVEAL_MS = 650; // duree de la revelation par balayage d'une capture

const QUIT_SQUISH_MS  = 350;
const QUIT_COLLAPSE_MS = 180;
const POWER_ON_MS = 450;
const POST_BEEP_AT = 120;
const SCREENSAVER_MS = 30_000; // 30 s d'inactivite -> ecran de veille horloge

export default function CRTWindow() {
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const osCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [persisted] = useState(loadPersisted);

  const currentWindowRef = useRef<WindowName>("boot");
  const [, setCurrentWindow] = useState<WindowName>("boot");

  const langRef = useRef<LangKey>(persisted?.lang ?? "fr");
  const cycleLang = () => {
    const keys = LANGUAGES.map(l => l.key);
    const idx = keys.indexOf(langRef.current);
    langRef.current = keys[(idx + 1) % keys.length];
  };

  const hitboxesRef = useRef<HitBox[]>([]);
  const selectedMenuIndexRef = useRef<number>(0);
  const selectedOptionsIndexRef = useRef<number>(-1);
  const optionsRef = useRef<Options>({
    masterVolume: persisted?.options?.masterVolume ?? DEFAULT_VOLUME,
    fullscreen: false,
    crtEffect: persisted?.options?.crtEffect ?? true,
    glow: persisted?.options?.glow ?? true,
    scanlines: persisted?.options?.scanlines ?? true,
  });
  const draggingSliderRef = useRef<HitBox | null>(null);
  const contactFormRef = useRef<ContactForm>({ from: "", object: "", message: "", activeField: null, caret: 0, error: null, sentAt: null, copied: false });
  const fromInputRef = useRef<HTMLInputElement>(null);
  const objectInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const hoveredDesktopItemRef = useRef<string | null>(null);
  const isMobileRef = useRef(false);
  const selectedDesktopIndexRef = useRef(0);
  const selectedProjectIndexRef = useRef(0);
  const openProjectIdRef = useRef<string | null>(null);
  const selectedExperienceIndexRef = useRef(0);
  const openExperienceIdRef = useRef<string | null>(null);
  const experienceImageIndexRef = useRef(0);
  const experienceRevealStartRef = useRef(0);
  const flashRef    = useRef<HTMLDivElement>(null);
  // null = normal  |  >0 = animating (performance.now() start)  |  -1 = done
  const quitAnimRef = useRef<number | null>(null);
  // null = terminé  |  >0 = allumage CRT en cours (performance.now() start)
  const powerOnRef = useRef<number | null>(null);
  const bootRef = useRef<BootState>({ start: 0, skipRequested: false, finished: false, postPlayed: false });
  const lastHoverActionRef = useRef<string | null>(null);
  const lastSavedRef = useRef<string>("");
  const pipelinesRef = useRef<BarrelPipeline[]>([]);
  const lastActivityRef = useRef<number>(performance.now());
  const screensaverRef = useRef(makeScreensaverState());
  const screensaverActiveRef = useRef(false);

  useEffect(() => {
    const videoCanvas = videoCanvasRef.current;
    const osCanvas = osCanvasRef.current;
    const video = videoRef.current;
    if (!videoCanvas || !osCanvas) return;

    // Precharge + decode les icones du bureau pendant le boot (~3.5s d'ecran BIOS),
    // pour qu'aucun carre blanc n'apparaisse a l'ouverture du portfolio.
    preloadIcons();
    // Precharge + decode les captures d'experiences (le filtre "ecran retro" est ensuite cache).
    preloadDitherImages(ALL_EXPERIENCE_IMAGES);

    let animId: number;

    const setup = () => {
      cancelAnimationFrame(animId);
      // Libere les pipelines WebGL du setup precedent avant d'en recreer (evite la fuite au resize)
      for (const p of pipelinesRef.current) p.dispose();
      pipelinesRef.current = [];
      const dpr = window.devicePixelRatio || 1;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vh > vw + (25 * vw / 100);
      isMobileRef.current = isMobile;

      videoCanvas.width = Math.round(vw * OVERSCAN_VIDEO * dpr);
      videoCanvas.height = Math.round(vh * OVERSCAN_VIDEO * dpr);
      videoCanvas.style.width = Math.round(vw * OVERSCAN_VIDEO) + "px";
      videoCanvas.style.height = Math.round(vh * OVERSCAN_VIDEO) + "px";

      const baseW = isMobile ? vw : (vw / vh > 4 / 3 ? vh * (4 / 3) : vw);
      const baseH = isMobile ? vh : baseW * (3 / 4);
      osCanvas.width = Math.round(baseW * OVERSCAN_OS * dpr);
      osCanvas.height = Math.round(baseH * OVERSCAN_OS * dpr);
      osCanvas.style.width = Math.round(baseW * OVERSCAN_OS) + "px";
      osCanvas.style.height = Math.round(baseH * OVERSCAN_OS) + "px";

      const offscreenVideo = document.createElement("canvas");
      offscreenVideo.width = videoCanvas.width;
      offscreenVideo.height = videoCanvas.height;
      const offscreenOS = document.createElement("canvas");
      offscreenOS.width = osCanvas.width;
      offscreenOS.height = osCanvas.height;

      const pipeVideo = setupBarrelPipeline(videoCanvas, BARREL_STRENGTH, false);
      const pipeOS = setupBarrelPipeline(osCanvas, BARREL_STRENGTH, true);
      if (!pipeVideo || !pipeOS) return;
      pipelinesRef.current = [pipeVideo, pipeOS];
      const { gl: glVideo, tex: texVideo, strengthLoc: strengthLocVideo } = pipeVideo;
      const { gl: glOS, tex: texOS, strengthLoc: strengthLocOS } = pipeOS;

      let frameCount = 0;
      const render = () => {
        frameCount++;
        const crtOn   = optionsRef.current.crtEffect;
        const strength = crtOn ? BARREL_STRENGTH : 0;

        const quitStart  = quitAnimRef.current;
        const isQuitAnim = quitStart !== null && quitStart !== -1;
        const isQuitDone = quitStart === -1;

        // Canvas size sync — skip during quit to avoid interfering with animation
        if (!isQuitAnim && !isQuitDone) {
          const vScale = crtOn ? OVERSCAN_VIDEO : 1.0;
          const vdW = Math.round(vw * vScale) + "px";
          if (videoCanvas.style.width !== vdW) {
            videoCanvas.style.width  = vdW;
            videoCanvas.style.height = Math.round(vh * vScale) + "px";
          }
          const oScale = crtOn ? OVERSCAN_OS : 1.0;
          const osW = Math.round(baseW * oScale) + "px";
          if (osCanvas.style.width !== osW) {
            osCanvas.style.width  = osW;
            osCanvas.style.height = Math.round(baseH * oScale) + "px";
          }
        }

        // Power-on animation — l'écran s'allume comme un tube cathodique
        const poStart = powerOnRef.current;
        if (poStart !== null) {
          const pt = performance.now() - poStart;
          const flash = flashRef.current;
          if (pt < POWER_ON_MS) {
            const t = pt / POWER_ON_MS;
            const ease = 1 - Math.pow(1 - t, 3);
            const sy = Math.max(0.015, ease).toFixed(4);
            const bright = (1 + Math.max(0, 1 - t * 1.6) * 2.5).toFixed(2);
            videoCanvas.style.transform = `translate(-50%, -50%) scaleY(${sy})`;
            osCanvas.style.transform    = `translate(-50%, -50%) scaleY(${sy})`;
            videoCanvas.style.filter = `brightness(${bright})`;
            osCanvas.style.filter    = `brightness(${bright})`;
            if (flash) flash.style.opacity = `${Math.max(0, 0.7 - t * 1.4).toFixed(3)}`;
          } else {
            videoCanvas.style.transform = "translate(-50%, -50%)";
            osCanvas.style.transform    = "translate(-50%, -50%)";
            videoCanvas.style.filter = "";
            osCanvas.style.filter    = "";
            if (flash) flash.style.opacity = "0";
            powerOnRef.current = null;
          }
        }

        // Audio : volume synchronisé sur le slider, ambiance lancée après le boot
        audio.setVolume(optionsRef.current.masterVolume);
        if (audio.ready && currentWindowRef.current !== "boot" && quitAnimRef.current === null) {
          audio.startAmbient();
        }
        const boot = bootRef.current;
        if (currentWindowRef.current === "boot" && !boot.postPlayed && performance.now() - boot.start > POST_BEEP_AT) {
          boot.postPlayed = true;
          audio.post();
        }

        // Persistance des réglages (comparaison légère, toutes les 30 frames)
        if (frameCount % 30 === 0) {
          const o = optionsRef.current;
          const state = {
            options: { masterVolume: o.masterVolume, crtEffect: o.crtEffect, glow: o.glow, scanlines: o.scanlines },
            lang: langRef.current,
          };
          const snapshot = JSON.stringify(state);
          if (snapshot !== lastSavedRef.current) {
            lastSavedRef.current = snapshot;
            savePersisted(state);
          }
        }

        // Pendant le boot l'écran reste noir : le fond n'apparaît qu'avec sam_OS
        if (!isQuitAnim && !isQuitDone) {
          const wantOpacity = currentWindowRef.current === "boot" ? "0" : "1";
          if (videoCanvas.style.opacity !== wantOpacity) videoCanvas.style.opacity = wantOpacity;
        }

        // Ecran de veille : apres 30 s d'inactivite (hors boot), l'ecran s'eteint sur une horloge.
        // On la dessine sur la couche VIDEO (plein ecran) pour tout couvrir, pas seulement la
        // zone OS 4:3 ; la couche OS passe alors transparente.
        const idle = !isQuitAnim && !isQuitDone
          && currentWindowRef.current !== "boot"
          && (performance.now() - lastActivityRef.current) > SCREENSAVER_MS;
        screensaverActiveRef.current = idle;

        // video always render; retry play() if paused (mobile autoplay rejection)
        if (video && video.paused) video.play().catch(() => {});
        if (idle) {
          const vctx = offscreenVideo.getContext("2d");
          if (vctx) drawScreensaver(vctx, offscreenVideo.width, offscreenVideo.height, screensaverRef.current, optionsRef.current.glow, optionsRef.current.scanlines);
        } else {
          screensaverRef.current.initialized = false; // re-centre l'horloge a la prochaine veille
          renderVideoFrame(videoCanvas.width, videoCanvas.height, video, offscreenVideo);
        }
        glVideo.bindTexture(glVideo.TEXTURE_2D, texVideo);
        glVideo.texImage2D(glVideo.TEXTURE_2D, 0, glVideo.RGBA, glVideo.RGBA, glVideo.UNSIGNED_BYTE, offscreenVideo);
        if (strengthLocVideo) glVideo.uniform1f(strengthLocVideo, strength);
        glVideo.drawArrays(glVideo.TRIANGLES, 0, 6);

        // OS — render and draw only when not quitting; hide instantly on quit
        if (!isQuitAnim && !isQuitDone) {
          if (idle) {
            // veille active : couche OS transparente (tout est dessine sur la couche video)
            const octx = offscreenOS.getContext("2d");
            if (octx) octx.clearRect(0, 0, offscreenOS.width, offscreenOS.height);
            hitboxesRef.current = [];
          } else {
            const hitboxes: HitBox[] = [];
            // Sync du champ contact focus : la source de verite est l'input DOM natif
            const af = contactFormRef.current.activeField;
            if (af) {
              const el = af === "from" ? fromInputRef.current : af === "object" ? objectInputRef.current : messageInputRef.current;
              if (el) {
                contactFormRef.current[af] = el.value;
                contactFormRef.current.caret = el.selectionStart ?? el.value.length;
              }
            }
            const expReveal = Math.max(0, Math.min(1, (performance.now() - experienceRevealStartRef.current) / EXP_REVEAL_MS));
            renderOsFrame(osCanvas.width, osCanvas.height, isMobile, currentWindowRef.current, langRef.current, hitboxes, selectedMenuIndexRef.current, selectedOptionsIndexRef.current, optionsRef.current, offscreenOS, contactFormRef.current, frameCount, hoveredDesktopItemRef.current, selectedDesktopIndexRef.current, bootRef.current, !!video && video.readyState >= 2, selectedProjectIndexRef.current, openProjectIdRef.current, selectedExperienceIndexRef.current, openExperienceIdRef.current, experienceImageIndexRef.current, expReveal);
            hitboxesRef.current = hitboxes;
            if (currentWindowRef.current === "boot" && bootRef.current.finished) navigate("main");
          }
          glOS.bindTexture(glOS.TEXTURE_2D, texOS);
          glOS.texImage2D(glOS.TEXTURE_2D, 0, glOS.RGBA, glOS.RGBA, glOS.UNSIGNED_BYTE, offscreenOS);
          glOS.clear(glOS.COLOR_BUFFER_BIT);
          if (strengthLocOS) glOS.uniform1f(strengthLocOS, strength);
          glOS.drawArrays(glOS.TRIANGLES, 0, 6);
        } else if (osCanvas.style.opacity !== "0") {
          osCanvas.style.transition = "none";
          osCanvas.style.opacity    = "0";
        }

        // Quit animation 
        if (isQuitAnim) {
          const elapsed = performance.now() - quitStart;
          const flash   = flashRef.current;
          if (elapsed < QUIT_SQUISH_MS) {
            // vertical squish
            const t  = elapsed / QUIT_SQUISH_MS;
            const sy = Math.max(0.015, 1 - t * t * 0.985);
            videoCanvas.style.transform = `translate(-50%, -50%) scaleY(${sy.toFixed(4)})`;
            videoCanvas.style.filter    = "";
            if (flash) flash.style.opacity = "0";
          } else if (elapsed < QUIT_SQUISH_MS + QUIT_COLLAPSE_MS) {
            //horizontal collapse + white spark
            const t  = (elapsed - QUIT_SQUISH_MS) / QUIT_COLLAPSE_MS;
            const sx = Math.max(0, 1 - t);
            videoCanvas.style.transform = `translate(-50%, -50%) scaleY(0.015) scaleX(${sx.toFixed(4)})`;
            const brightness = 1 + Math.max(0, 1 - t * 2.5) * 10;
            videoCanvas.style.filter    = `brightness(${brightness.toFixed(2)})`;
            if (flash) flash.style.opacity = `${Math.max(0, 1 - t * 2).toFixed(3)}`;
          } else {
            // screen is black, redirect
            videoCanvas.style.transition = "none";
            videoCanvas.style.opacity    = "0";
            videoCanvas.style.filter     = "";
            videoCanvas.style.transform  = "translate(-50%, -50%)";
            if (flash) flash.style.opacity = "0";
            quitAnimRef.current = -1;
            window.location.href = "https://www.google.com";
          }
        }

        animId = requestAnimationFrame(render);
      };
      render();
    };

    // Démarrage immédiat : la séquence de boot masque le chargement de la vidéo,
    // qui s'affichera dès qu'elle est prête (renderVideoFrame gère le fond noir).
    setReady(true);
    video?.play().catch(() => {});
    const now = performance.now();
    powerOnRef.current = now;
    bootRef.current = { start: now + POWER_ON_MS, skipRequested: false, finished: false, postPlayed: false };
    setup();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (quitAnimRef.current !== null) return; // block all input during/after quit

      // Ecran de veille actif : cette touche ne fait que reveiller, sans declencher d'action
      if (screensaverActiveRef.current) { e.preventDefault(); return; }

      if (currentWindowRef.current === "boot") {
        bootRef.current.skipRequested = true;
        return;
      }

      // Un champ contact est focus (input/textarea DOM natif) : on laisse entierement
      // le navigateur gerer la frappe (mobile, collage, accents, curseur, selection).
      // La saisie est captee via onChange ; les touches speciales via handleFieldKey.
      if (contactFormRef.current.activeField) return;

      const win = currentWindowRef.current;

      // ZQSD (AZERTY) + WASD (QWERTY) + fleches directionnelles : navigation universelle
      const isUp    = e.key === "z" || e.key === "Z" || e.key === "w" || e.key === "W" || e.key === "ArrowUp";
      const isDown  = e.key === "s" || e.key === "S" || e.key === "ArrowDown";
      const isLeft  = e.key === "q" || e.key === "Q" || e.key === "a" || e.key === "A" || e.key === "ArrowLeft";
      const isRight = e.key === "d" || e.key === "D" || e.key === "ArrowRight";

      if (isUp || isDown || isLeft || isRight) {
        e.preventDefault();
        if (win === "main" || win === "options" || win === "portfolio") audio.nav();

        if (win === "projects" && openProjectIdRef.current === null && (isUp || isDown)) {
          audio.nav();
          const n = PROJECTS_SORTED.length;
          const dir = isDown ? 1 : -1;
          selectedProjectIndexRef.current = (selectedProjectIndexRef.current + dir + n) % n;
        }

        if (win === "experience") {
          if (openExperienceIdRef.current === null && (isUp || isDown)) {
            audio.nav();
            const n = EXPERIENCES.length;
            const dir = isDown ? 1 : -1;
            selectedExperienceIndexRef.current = (selectedExperienceIndexRef.current + dir + n) % n;
          } else if (openExperienceIdRef.current !== null && (isLeft || isRight)) {
            // fiche ouverte : les fleches changent de capture
            const exp = EXPERIENCES.find(x => x.id === openExperienceIdRef.current);
            const n = exp?.images.length ?? 0;
            if (n > 1) {
              audio.nav();
              const dir = isRight ? 1 : -1;
              experienceImageIndexRef.current = (experienceImageIndexRef.current + dir + n) % n;
              experienceRevealStartRef.current = performance.now();
            }
          }
        }

        if (win === "main" && (isUp || isDown)) {
          const dir = isDown ? 1 : -1;
          selectedMenuIndexRef.current = (selectedMenuIndexRef.current + dir + 3) % 3;
        }

        if (win === "options") {
          if (isUp || isDown) {
            const dir = isDown ? 1 : -1;
            const maxIdx = isMobileRef.current ? 0 : 4;
            selectedOptionsIndexRef.current = Math.max(0, Math.min(maxIdx, selectedOptionsIndexRef.current + dir));
          }
          if (isLeft || isRight) {
            const dir = isRight ? 1 : -1;
            if (selectedOptionsIndexRef.current === 0) {
              const o = optionsRef.current;
              o.masterVolume = Math.max(0, Math.min(100, o.masterVolume + dir * 10));
            }
          }
        }

        if (win === "portfolio") {
          const dirRow: -1 | 0 | 1 = isDown ? 1 : isUp ? -1 : 0;
          const dirCol: -1 | 0 | 1 = isRight ? 1 : isLeft ? -1 : 0;
          selectedDesktopIndexRef.current = navigateGrid(DESKTOP_ITEMS, selectedDesktopIndexRef.current, dirRow, dirCol);
        }
      }

      if (e.key === "Enter") {
        e.preventDefault();

        if (win === "main") {
          const actions = ["start", "options", "quit"] as const;
          const action = actions[selectedMenuIndexRef.current];
          if (action === "start")   { audio.confirm(); navigate("portfolio"); }
          if (action === "options") { audio.confirm(); navigate("options"); }
          if (action === "quit")    { audio.powerDown(); audio.stopAmbient(); quitAnimRef.current = performance.now(); }
        }

        if (win === "options") {
          audio.confirm();
          const row = selectedOptionsIndexRef.current;
          const o = optionsRef.current;
          if (row === 1) o.glow      = !o.glow;
          if (row === 2) o.scanlines = !o.scanlines;
          if (row === 3) {
            if (!o.fullscreen) {
              document.documentElement.requestFullscreen().then(() => { o.fullscreen = true; }).catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
              o.fullscreen = false;
            }
          }
          if (row === 4) o.crtEffect = !o.crtEffect;
        }

        if (win === "portfolio") {
          const items: WindowName[] = ["readme", "diplomes", "experience", "projects", "contacter"];
          audio.confirm();
          selectedProjectIndexRef.current = 0;
          openProjectIdRef.current = null;
          selectedExperienceIndexRef.current = 0;
          openExperienceIdRef.current = null;
          experienceImageIndexRef.current = 0;
          navigate(items[selectedDesktopIndexRef.current]);
        }

        if (win === "projects" && openProjectIdRef.current === null) {
          audio.confirm();
          openProjectIdRef.current = PROJECTS_SORTED[selectedProjectIndexRef.current]?.id ?? null;
        }

        if (win === "experience" && openExperienceIdRef.current === null) {
          audio.confirm();
          openExperienceIdRef.current = EXPERIENCES[selectedExperienceIndexRef.current]?.id ?? null;
          experienceImageIndexRef.current = 0;
          experienceRevealStartRef.current = performance.now();
        }
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (win === "options" || win === "portfolio") {
          audio.back();
          navigate("main");
        } else if (win === "projects" && openProjectIdRef.current !== null) {
          // fiche ouverte -> retour a la liste
          audio.back();
          openProjectIdRef.current = null;
        } else if (win === "experience" && openExperienceIdRef.current !== null) {
          audio.back();
          openExperienceIdRef.current = null;
        } else if (win === "readme" || win === "diplomes" || win === "projects" || win === "experience" || win === "contacter") {
          audio.back();
          navigate("portfolio");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // L'AudioContext ne peut être créé qu'après un geste utilisateur (autoplay policy)
    const initAudio = () => audio.init();
    window.addEventListener("pointerdown", initAudio);
    window.addEventListener("keydown", initAudio);

    // Toute activite reinitialise le compteur d'inactivite (sortie de veille au frame suivant)
    const markActivity = () => { lastActivityRef.current = performance.now(); };
    window.addEventListener("pointermove", markActivity, { passive: true });
    window.addEventListener("pointerdown", markActivity, { passive: true });
    window.addEventListener("keydown", markActivity);
    window.addEventListener("wheel", markActivity, { passive: true });
    window.addEventListener("touchstart", markActivity, { passive: true });

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(setup, 150); };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", initAudio);
      window.removeEventListener("keydown", initAudio);
      window.removeEventListener("pointermove", markActivity);
      window.removeEventListener("pointerdown", markActivity);
      window.removeEventListener("keydown", markActivity);
      window.removeEventListener("wheel", markActivity);
      window.removeEventListener("touchstart", markActivity);
      clearTimeout(resizeTimer);
      cancelAnimationFrame(animId);
      for (const p of pipelinesRef.current) p.dispose();
      pipelinesRef.current = [];
    };
  }, []);

  const navigate = (to: WindowName) => {
    currentWindowRef.current = to;
    setCurrentWindow(to);
  };

  // ── Formulaire de contact (inputs DOM natifs pilotant le rendu canvas) ──────────
  const elForField = (field: ContactField): HTMLInputElement | HTMLTextAreaElement | null =>
    field === "from" ? fromInputRef.current : field === "object" ? objectInputRef.current : messageInputRef.current;

  const focusContactField = (field: ContactField) => {
    const el = elForField(field);
    if (!el) return;
    el.focus();
    const len = el.value.length;
    try { el.setSelectionRange(len, len); } catch { /* type email n'autorise pas selectionRange sur certains navigateurs */ }
    const f = contactFormRef.current;
    f.activeField = field;
    f.caret = len;
  };

  const blurContact = () => {
    contactFormRef.current.activeField = null;
    fromInputRef.current?.blur();
    objectInputRef.current?.blur();
    messageInputRef.current?.blur();
  };

  const resetContact = () => {
    const f = contactFormRef.current;
    f.from = ""; f.object = ""; f.message = ""; f.caret = 0;
    f.error = null; f.sentAt = null; f.copied = false; f.activeField = null;
    if (fromInputRef.current) fromInputRef.current.value = "";
    if (objectInputRef.current) objectInputRef.current.value = "";
    if (messageInputRef.current) messageInputRef.current.value = "";
  };

  const sendContact = () => {
    const f = contactFormRef.current;
    if (!isEmailValid(f.from))  { f.error = "err_email";   focusContactField("from");    return; }
    if (!f.message.trim())      { f.error = "err_message"; focusContactField("message"); return; }
    f.error = null;
    const subject = f.object.trim() || "Contact via sam_OS";
    const body = `De: ${f.from.trim()}\n\n${f.message}`;
    // Anchor cliqué plutôt que location.href : ouvre le client mail sans naviguer/bloquer la page
    const a = document.createElement("a");
    a.href = `mailto:${CONTACT_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    f.sentAt = performance.now();
    blurContact();
  };

  const copyContactAddr = () => {
    navigator.clipboard?.writeText(CONTACT_TO).then(() => { contactFormRef.current.copied = true; }).catch(() => {});
  };

  const handleFieldChange = (field: ContactField, el: HTMLInputElement | HTMLTextAreaElement) => {
    const f = contactFormRef.current;
    f[field] = el.value;
    f.caret = el.selectionStart ?? el.value.length;
    f.error = null;
    audio.type();
  };

  const handleFieldKey = (e: React.KeyboardEvent, field: ContactField) => {
    const order: ContactField[] = ["from", "object", "message"];
    if (e.key === "Escape") {
      e.preventDefault();
      blurContact();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const dir = e.shiftKey ? -1 : 1;
      focusContactField(order[(order.indexOf(field) + dir + order.length) % order.length]);
    } else if (e.key === "Enter" && field !== "message") {
      e.preventDefault();
      focusContactField(order[order.indexOf(field) + 1]);
    }
  };

  const handleFieldBlur = () => {
    // ne vide activeField que si le focus a quitte tous nos champs (pas un passage inter-champ)
    setTimeout(() => {
      const a = document.activeElement;
      if (a !== fromInputRef.current && a !== objectInputRef.current && a !== messageInputRef.current) {
        contactFormRef.current.activeField = null;
      }
    }, 0);
  };

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = osCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if (!optionsRef.current.crtEffect) {
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top)  * (canvas.height / rect.height),
      };
    }
    return barrelSourceCoords(e.clientX, e.clientY, rect, canvas.width, canvas.height);
  };

  const applySliderValue = (hb: HitBox, x: number) => {
    if (hb.sliderMax === undefined) return;
    const val = Math.round(Math.max(0, Math.min(1, (x - hb.x) / hb.w)) * hb.sliderMax);
    if (hb.action === "opt:masterVolume") optionsRef.current.masterVolume = val;
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (quitAnimRef.current !== null) return;
    if (screensaverActiveRef.current) return; // reveil : ne pas demarrer de drag
    if (currentWindowRef.current === "boot") { bootRef.current.skipRequested = true; return; }
    const { x, y } = getCoords(e);
    const hb = findHitBox(x, y, hitboxesRef.current, ["opt:row:"]);
    if (hb?.sliderMax !== undefined) { draggingSliderRef.current = hb; applySliderValue(hb, x); }
  };

  const onMouseUp = () => { draggingSliderRef.current = null; };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (quitAnimRef.current !== null) return;
    if (screensaverActiveRef.current) return; // le clic de reveil ne declenche aucune action
    if (currentWindowRef.current === "boot") { bootRef.current.skipRequested = true; return; }
    const { x, y } = getCoords(e);
    const hb = findHitBox(x, y, hitboxesRef.current, ["opt:row:"]);
    if (!hb || hb.sliderMax !== undefined) return;

    if (hb.action === "quit") { audio.powerDown(); audio.stopAmbient(); quitAnimRef.current = performance.now(); return; }

    audio.confirm();

    // projects window actions
    if (hb.action.startsWith("project:open:")) {
      openProjectIdRef.current = hb.action.slice("project:open:".length);
      return;
    }
    if (hb.action === "project:back") {
      audio.back();
      openProjectIdRef.current = null;
      return;
    }
    if (hb.action.startsWith("project:link:")) {
      const url = decodeURIComponent(hb.action.split(":").slice(3).join(":"));
      window.open(url, "_blank", "noopener");
      return;
    }

    // experience window actions
    if (hb.action.startsWith("exp:open:")) {
      openExperienceIdRef.current = hb.action.slice("exp:open:".length);
      experienceImageIndexRef.current = 0;
      experienceRevealStartRef.current = performance.now();
      return;
    }
    if (hb.action === "exp:back") {
      audio.back();
      openExperienceIdRef.current = null;
      return;
    }
    if (hb.action === "exp:img:prev" || hb.action === "exp:img:next") {
      const exp = EXPERIENCES.find(x => x.id === openExperienceIdRef.current);
      const n = exp?.images.length ?? 0;
      if (n > 1) {
        const dir = hb.action === "exp:img:next" ? 1 : -1;
        experienceImageIndexRef.current = (experienceImageIndexRef.current + dir + n) % n;
        experienceRevealStartRef.current = performance.now();
      }
      return;
    }

    // contact subwindow actions
    if (hb.action.startsWith("contact:focus:")) {
      focusContactField(hb.action.slice("contact:focus:".length) as ContactField);
      return;
    }
    if (hb.action === "contact:send")  { sendContact();     return; }
    if (hb.action === "contact:copy")  { copyContactAddr(); return; }
    if (hb.action === "contact:reset") { resetContact();    return; }

    // fermeture d'une sous-fenetre / du portfolio : on relache le clavier mobile eventuel
    // et on reinitialise l'etat de la fenetre projets (a la reouverture on retombe sur la liste,
    // pas sur la derniere fiche ouverte).
    if (hb.action === "close:subwindow" || hb.action === "close_portfolio") {
      blurContact();
      openProjectIdRef.current = null;
      selectedProjectIndexRef.current = 0;
      openExperienceIdRef.current = null;
      selectedExperienceIndexRef.current = 0;
      experienceImageIndexRef.current = 0;
    }

    handleClick(hb, optionsRef, navigate, cycleLang);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (quitAnimRef.current !== null) return;
    if (screensaverActiveRef.current) return; // le mouvement de reveil ne declenche pas de survol
    const { x, y } = getCoords(e);
    if (draggingSliderRef.current) { applySliderValue(draggingSliderRef.current, x); return; }
    const hb = findHitBox(x, y, hitboxesRef.current);
    if (hb) {
      if (lastHoverActionRef.current !== hb.action) {
        lastHoverActionRef.current = hb.action;
        audio.nav();
      }
      handleHover(hb, selectedMenuIndexRef, selectedOptionsIndexRef);
      // Le survol d'une icone du bureau DEPLACE la selection unique (pas un 2e surlignage).
      // Ainsi on n'a jamais deux icones actives, et le clavier reprend depuis la souris.
      const isDesktopIcon = hb.action.startsWith("open:");
      hoveredDesktopItemRef.current = isDesktopIcon ? hb.action : null;
      if (isDesktopIcon) {
        const idx = DESKTOP_ITEMS.findIndex(it => it.action === hb.action);
        if (idx >= 0) selectedDesktopIndexRef.current = idx;
      }
      if (hb.action.startsWith("project:open:")) {
        const id = hb.action.slice("project:open:".length);
        const idx = PROJECTS_SORTED.findIndex(p => p.id === id);
        if (idx >= 0) selectedProjectIndexRef.current = idx;
      }
    } else {
      lastHoverActionRef.current = null;
      hoveredDesktopItemRef.current = null;
    }
  };

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000", position: "relative", overflow: "hidden" }}>
      <video ref={videoRef} src="/background.mp4" loop muted playsInline autoPlay preload="auto" style={{ position: "absolute", width: "1px", height: "1px", opacity: 0, pointerEvents: "none" }} />
      <canvas ref={videoCanvasRef} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", opacity: ready ? 1 : 0, transition: "opacity 0.3s ease" }} />
      <canvas ref={osCanvasRef} onMouseDown={onMouseDown} onMouseUp={onMouseUp} onMouseLeave={onMouseUp} onClick={onClick} onMouseMove={onMouseMove}
        style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", opacity: ready ? 1 : 0, transition: "opacity 0.3s ease", cursor: "pointer" }} />
      <div ref={flashRef} style={{ position: "absolute", top: "50%", left: 0, width: "100%", height: "300px", transform: "translateY(-50%)", background: "radial-gradient(ellipse 70% 100% at center, rgba(255,255,255,0.95) 0%, rgba(180,220,255,0.6) 35%, transparent 75%)", opacity: 0, pointerEvents: "none" }} />

      {/*
        Champs de saisie natifs, invisibles mais focusables. Ils captent le clavier
        (y compris mobile), le collage, les accents, le curseur et la selection ; leur
        valeur pilote le rendu du formulaire sur le canvas. On les focus par programme
        depuis le clic canvas (geste utilisateur -> ouvre le clavier mobile).
        pointerEvents:none pour que le canvas recoive les clics ; fontSize>=16 anti-zoom iOS.
      */}
      <input
        ref={fromInputRef} type="email" inputMode="email" maxLength={120} tabIndex={-1}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
        onChange={e => handleFieldChange("from", e.target)}
        onKeyDown={e => handleFieldKey(e, "from")} onBlur={handleFieldBlur}
        style={{ ...HIDDEN_FIELD_STYLE, top: "40%" }}
      />
      <input
        ref={objectInputRef} type="text" maxLength={120} tabIndex={-1}
        autoComplete="off" autoCorrect="off" autoCapitalize="sentences" spellCheck={false}
        onChange={e => handleFieldChange("object", e.target)}
        onKeyDown={e => handleFieldKey(e, "object")} onBlur={handleFieldBlur}
        style={{ ...HIDDEN_FIELD_STYLE, top: "47%" }}
      />
      <textarea
        ref={messageInputRef} maxLength={MAX_MESSAGE} tabIndex={-1}
        autoComplete="off" autoCorrect="off" autoCapitalize="sentences" spellCheck={false}
        onChange={e => handleFieldChange("message", e.target)}
        onKeyDown={e => handleFieldKey(e, "message")} onBlur={handleFieldBlur}
        style={{ ...HIDDEN_FIELD_STYLE, top: "58%", height: "20%", resize: "none" }}
      />
    </div>
  );
}

const HIDDEN_FIELD_STYLE: React.CSSProperties = {
  position: "absolute",
  left: "20%",
  width: "60%",
  height: "1.6rem",
  opacity: 0,
  pointerEvents: "none",
  background: "transparent",
  color: "transparent",
  caretColor: "transparent",
  border: 0,
  outline: 0,
  padding: 0,
  margin: 0,
  fontSize: 16,
  zIndex: 5,
};
