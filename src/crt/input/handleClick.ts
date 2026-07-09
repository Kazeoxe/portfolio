import type { HitBox, Options, WindowName } from "../types";

export function handleClick(
  hb: HitBox,
  optionsRef: React.MutableRefObject<Options>,
  navigate: (to: WindowName) => void,
  cycleLang: () => void,
): void {
  // Navigation — main menu
  if (hb.action === "start")   navigate("portfolio");
  if (hb.action === "options") navigate("options");
  if (hb.action === "close_options") navigate("main");
  if (hb.action === "lang") cycleLang();

  // Navigation — portfolio outer close (all portfolio-group windows → main)
  if (hb.action === "close_portfolio") navigate("main");

  // Navigation — desktop executables
  if (hb.action === "open:readme")     navigate("readme");
  if (hb.action === "open:diplomes")   navigate("diplomes");
  if (hb.action === "open:experience") navigate("experience");
  if (hb.action === "open:projects")   navigate("projects");
  if (hb.action === "open:contacter")  navigate("contacter");

  // Navigation — sub-window close → back to portfolio
  if (hb.action === "close:subwindow") navigate("portfolio");

  // Volume slider
  const o = optionsRef.current;
  // (slider values applied in CRTWindow.tsx via applySliderValue — no action needed here)

  // Toggles
  if (hb.action === "opt:glow")      o.glow      = !o.glow;
  if (hb.action === "opt:scanlines") o.scanlines = !o.scanlines;
  if (hb.action === "opt:crtEffect") o.crtEffect = !o.crtEffect;
  if (hb.action === "opt:fullscreen") {
    if (!o.fullscreen) {
      document.documentElement.requestFullscreen().then(() => {
        o.fullscreen = true;
      }).catch(() => {
        o.fullscreen = false;
      });
    } else {
      document.exitFullscreen().catch(() => {});
      o.fullscreen = false;
    }
  }

  // CV download
  if (hb.action === "download:cv") {
    const link = document.createElement("a");
    link.href = "/CV.pdf";
    link.download = "CV_Samuel_LUNION.pdf";
    link.click();
  }

  // external link — old portfolio
  if (hb.action === "link:portfolio") {
    window.open("https://old-porfolio-lunion-sam.vercel.app", "_blank");
  }
}
