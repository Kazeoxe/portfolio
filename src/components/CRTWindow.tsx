import { useEffect, useRef, useState } from "react";
import type { HitBox, Options, WindowName } from "../crt/types";
import { OVERSCAN_VIDEO, OVERSCAN_OS, BARREL_STRENGTH, CONTACT_TO } from "../crt/constants";
import { LANGUAGES, type LangKey } from "../crt/i18n";
import type { ContactForm } from "../crt/canvas/drawContacterContent";
import { DESKTOP_ITEMS } from "../crt/canvas/drawPortfolioContent";
import { renderOsFrame } from "../crt/canvas/renderOsFrame";
import { setupBarrelPipeline } from "../crt/webgl/setupBarrelPipeline";
import { renderVideoFrame } from "../crt/webgl/renderVideoFrame";
import { barrelSourceCoords } from "../crt/input/barrelSourceCoords";
import { findHitBox } from "../crt/input/findHitBox";
import { handleClick } from "../crt/input/handleClick";
import { handleHover } from "../crt/input/handleHover";
import { navigateGrid } from "../crt/input/navigateGrid";

const QUIT_SQUISH_MS  = 350;
const QUIT_COLLAPSE_MS = 180;

export default function CRTWindow() {
  const videoCanvasRef = useRef<HTMLCanvasElement>(null);
  const osCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  const currentWindowRef = useRef<WindowName>("main");
  const [, setCurrentWindow] = useState<WindowName>("main");

  const langRef = useRef<LangKey>("fr");
  const cycleLang = () => {
    const keys = LANGUAGES.map(l => l.key);
    const idx = keys.indexOf(langRef.current);
    langRef.current = keys[(idx + 1) % keys.length];
  };

  const hitboxesRef = useRef<HitBox[]>([]);
  const selectedMenuIndexRef = useRef<number>(0);
  const selectedOptionsIndexRef = useRef<number>(-1);
  const optionsRef = useRef<Options>({
    masterVolume: 0,
    fullscreen: false,
    crtEffect: true,
    glow: true,
    scanlines: true,
  });
  const draggingSliderRef = useRef<HitBox | null>(null);
  const contactFormRef = useRef<ContactForm>({ object: "", message: "", activeField: null });
  const hoveredDesktopItemRef = useRef<string | null>(null);
  const isMobileRef = useRef(false);
  const selectedDesktopIndexRef = useRef(0);
  const flashRef    = useRef<HTMLDivElement>(null);
  // null = normal  |  >0 = animating (performance.now() start)  |  -1 = done
  const quitAnimRef = useRef<number | null>(null);

  useEffect(() => {
    const videoCanvas = videoCanvasRef.current;
    const osCanvas = osCanvasRef.current;
    const video = videoRef.current;
    if (!videoCanvas || !osCanvas) return;

    let animId: number;

    const setup = () => {
      cancelAnimationFrame(animId);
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

        // Video — always render
        renderVideoFrame(videoCanvas.width, videoCanvas.height, video, offscreenVideo);
        glVideo.bindTexture(glVideo.TEXTURE_2D, texVideo);
        glVideo.texImage2D(glVideo.TEXTURE_2D, 0, glVideo.RGBA, glVideo.RGBA, glVideo.UNSIGNED_BYTE, offscreenVideo);
        if (strengthLocVideo) glVideo.uniform1f(strengthLocVideo, strength);
        glVideo.drawArrays(glVideo.TRIANGLES, 0, 6);

        // OS — render and draw only when not quitting; hide instantly on quit
        if (!isQuitAnim && !isQuitDone) {
          const hitboxes: HitBox[] = [];
          renderOsFrame(osCanvas.width, osCanvas.height, isMobile, currentWindowRef.current, langRef.current, hitboxes, selectedMenuIndexRef.current, selectedOptionsIndexRef.current, optionsRef.current, offscreenOS, contactFormRef.current, frameCount, hoveredDesktopItemRef.current, selectedDesktopIndexRef.current);
          hitboxesRef.current = hitboxes;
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

    let loopStarted = false;
    const startLoop = () => {
      if (loopStarted) return;
      loopStarted = true;
      setReady(true);
      video?.play().catch(() => {});
      setup();
    };
    if (video && video.readyState >= 1) startLoop();
    else if (video) {
      video.addEventListener("canplay", startLoop, { once: true });
      video.addEventListener("loadedmetadata", startLoop, { once: true });
      setTimeout(startLoop, 1000);
    } else startLoop();

    //  ISSUE :mobile autoplay policy: retry play() on first user gesture (https://developer.chrome.com/blog/autoplay-2?hl=fr)
    const onFirstTouch = () => { video?.play().catch(() => {}); };
    window.addEventListener("touchstart", onFirstTouch, { once: true, passive: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (quitAnimRef.current !== null) return; // block all input during/after quit

      const form = contactFormRef.current;

      if (form.activeField) {
        const field = form.activeField;
        const order: Array<"object" | "message"> = ["object", "message"];
        if (e.key === "Backspace") {
          form[field] = form[field].slice(0, -1);
          e.preventDefault();
        } else if (e.key === "Tab") {
          form.activeField = order[(order.indexOf(field) + 1) % order.length];
          e.preventDefault();
        } else if (e.key === "Enter" && field !== "message") {
          form.activeField = order[(order.indexOf(field) + 1) % order.length];
        } else if (e.key === "Enter" && field === "message") {
          form.message += "\n";
        } else if (e.key === "Escape") {
          form.activeField = null;
          e.preventDefault();
        } else if (e.key.length === 1) {
          const maxLen = field === "object" ? 80 : 500;
          if (form[field].length < maxLen) form[field] += e.key;
        }
        return;
      }

      const win = currentWindowRef.current;

      const isUp    = e.key === "z" || e.key === "Z";
      const isDown  = e.key === "s" || e.key === "S";
      const isLeft  = e.key === "q" || e.key === "Q";
      const isRight = e.key === "d" || e.key === "D";

      if (isUp || isDown || isLeft || isRight) {
        e.preventDefault();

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
          if (action === "start")   navigate("portfolio");
          if (action === "options") navigate("options");
          if (action === "quit")    quitAnimRef.current = performance.now();
        }

        if (win === "options") {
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
          const items: WindowName[] = ["readme", "diplomes", "projects", "contacter"];
          navigate(items[selectedDesktopIndexRef.current]);
        }
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (win === "options")  navigate("main");
        if (win === "portfolio") navigate("main");
        if (win === "readme" || win === "diplomes" || win === "projects" || win === "contacter") {
          navigate("portfolio");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(setup, 150); };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", onFirstTouch);
      clearTimeout(resizeTimer);
      cancelAnimationFrame(animId);
    };
  }, []);

  const navigate = (to: WindowName) => {
    currentWindowRef.current = to;
    setCurrentWindow(to);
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
    const { x, y } = getCoords(e);
    const hb = findHitBox(x, y, hitboxesRef.current, ["opt:row:"]);
    if (hb?.sliderMax !== undefined) { draggingSliderRef.current = hb; applySliderValue(hb, x); }
  };

  const onMouseUp = () => { draggingSliderRef.current = null; };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (quitAnimRef.current !== null) return;
    const { x, y } = getCoords(e);
    const hb = findHitBox(x, y, hitboxesRef.current, ["opt:row:"]);
    if (!hb || hb.sliderMax !== undefined) return;

    if (hb.action === "quit") { quitAnimRef.current = performance.now(); return; }

    // contact subwindow actions
    if (hb.action === "contact:focus:object")  contactFormRef.current.activeField = "object";
    if (hb.action === "contact:focus:message") contactFormRef.current.activeField = "message";
    if (hb.action === "contact:send") {
      const form = contactFormRef.current;
      if (form.message) {
        const mailto = `mailto:${CONTACT_TO}?subject=${encodeURIComponent(form.object)}&body=${encodeURIComponent(form.message)}`;
        window.open(mailto);
      }
    }

    handleClick(hb, optionsRef, navigate, cycleLang);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (quitAnimRef.current !== null) return;
    const { x, y } = getCoords(e);
    if (draggingSliderRef.current) { applySliderValue(draggingSliderRef.current, x); return; }
    const hb = findHitBox(x, y, hitboxesRef.current);
    if (hb) {
      handleHover(hb, selectedMenuIndexRef, selectedOptionsIndexRef);
      hoveredDesktopItemRef.current = hb.action.startsWith("open:") ? hb.action : null;
    } else {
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
    </div>
  );
}
