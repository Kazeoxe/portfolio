export type WindowName = "boot" | "main" | "portfolio" | "options" | "readme" | "diplomes" | "projects" | "contacter" | "experience";

export type HitBox = {
  x: number;
  y: number;
  w: number;
  h: number;
  action: string;
  sliderMax?: number;
};

export type Options = {
  masterVolume: number;
  fullscreen: boolean;
  crtEffect: boolean;
  glow: boolean;
  scanlines: boolean;
};

export type FrameLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  contentX: number;
  contentY: number;
  contentWidth: number;
  contentHeight: number;
};
