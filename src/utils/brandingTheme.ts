export interface BrandColorPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  hex: string;
  swatchClass: string;
}

export interface NavbarColorPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  hex: string;
  swatchClass: string;
}

export const DEFAULT_BRAND_ACCENT_HEX = "#0f766e";

export const BRAND_COLOR_PRESETS: BrandColorPreset[] = [
  {
    id: "teal",
    labelEn: "Octesy Teal",
    labelBn: "অক্টেসি টিল",
    hex: "",
    swatchClass: "bg-[#0f766e]",
  },
  {
    id: "emerald",
    labelEn: "Emerald",
    labelBn: "এমেরাল্ড",
    hex: "#047857",
    swatchClass: "bg-[#047857]",
  },
  {
    id: "cobalt",
    labelEn: "Cobalt Blue",
    labelBn: "কোবাল্ট নীল",
    hex: "#1d4ed8",
    swatchClass: "bg-[#1d4ed8]",
  },
  {
    id: "indigo",
    labelEn: "Royal Indigo",
    labelBn: "রয়াল ইন্ডিগো",
    hex: "#4338ca",
    swatchClass: "bg-[#4338ca]",
  },
  {
    id: "violet",
    labelEn: "Violet",
    labelBn: "ভায়োলেট",
    hex: "#6d28d9",
    swatchClass: "bg-[#6d28d9]",
  },
  {
    id: "rose",
    labelEn: "Crimson",
    labelBn: "ক্রিমসন",
    hex: "#be123c",
    swatchClass: "bg-[#be123c]",
  },
  {
    id: "amber",
    labelEn: "Amber Gold",
    labelBn: "অ্যাম্বার গোল্ড",
    hex: "#b45309",
    swatchClass: "bg-[#b45309]",
  },
  {
    id: "slate",
    labelEn: "Graphite",
    labelBn: "গ্রাফাইট",
    hex: "#334155",
    swatchClass: "bg-[#334155]",
  },
];

export const NAVBAR_COLOR_PRESETS: NavbarColorPreset[] = [
  {
    id: "default",
    labelEn: "Default",
    labelBn: "ডিফল্ট",
    hex: "",
    swatchClass:
      "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-600",
  },
  {
    id: "obsidian",
    labelEn: "Obsidian",
    labelBn: "অবসিডিয়ান",
    hex: "#09090b",
    swatchClass: "bg-[#09090b]",
  },
  {
    id: "navy",
    labelEn: "Midnight",
    labelBn: "মিডনাইট",
    hex: "#0f172a",
    swatchClass: "bg-[#0f172a]",
  },
  {
    id: "deep-teal",
    labelEn: "Deep Teal",
    labelBn: "ডিপ টিল",
    hex: "#042f2e",
    swatchClass: "bg-[#042f2e]",
  },
  {
    id: "mist",
    labelEn: "Soft Mist",
    labelBn: "সফট মিস্ট",
    hex: "#f1f5f9",
    swatchClass: "bg-[#f1f5f9]",
  },
];

const TEAL_SCALE_KEYS = [
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "950",
] as const;

function parseHexRgb(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  bWeight: number,
): [number, number, number] {
  const w = Math.max(0, Math.min(1, bWeight));
  return [
    a[0] * (1 - w) + b[0] * w,
    a[1] * (1 - w) + b[1] * w,
    a[2] * (1 - w) + b[2] * w,
  ];
}

function buildAccentPalette(
  baseHex: string,
): Record<(typeof TEAL_SCALE_KEYS)[number], string> | null {
  const base = parseHexRgb(baseHex);
  if (!base) return null;
  const white: [number, number, number] = [255, 255, 255];
  const ink: [number, number, number] = [9, 12, 16];

  const t50 = mixRgb(base, white, 0.92);
  const t100 = mixRgb(base, white, 0.84);
  const t200 = mixRgb(base, white, 0.68);
  const t300 = mixRgb(base, white, 0.5);
  const t400 = mixRgb(base, white, 0.34);
  const t500 = mixRgb(base, white, 0.2);
  const t600 = mixRgb(base, white, 0.1);
  const t700 = base;
  const t800 = mixRgb(base, ink, 0.22);
  const t900 = mixRgb(base, ink, 0.42);
  const t950 = mixRgb(base, ink, 0.66);

  return {
    "50": rgbToHex(...t50),
    "100": rgbToHex(...t100),
    "200": rgbToHex(...t200),
    "300": rgbToHex(...t300),
    "400": rgbToHex(...t400),
    "500": rgbToHex(...t500),
    "600": rgbToHex(...t600),
    "700": rgbToHex(...t700),
    "800": rgbToHex(...t800),
    "900": rgbToHex(...t900),
    "950": rgbToHex(...t950),
  };
}

function isLightColor(rgb: [number, number, number]): boolean {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.42;
}

export function applyWorkspaceBrandingColors(
  accentColor?: string,
  navbarColor?: string,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const palette = accentColor ? buildAccentPalette(accentColor) : null;
  if (palette) {
    for (const stop of TEAL_SCALE_KEYS) {
      root.style.setProperty(`--color-teal-${stop}`, palette[stop]);
    }
  } else {
    for (const stop of TEAL_SCALE_KEYS) {
      root.style.removeProperty(`--color-teal-${stop}`);
    }
  }

  const navRgb = navbarColor ? parseHexRgb(navbarColor) : null;
  if (navRgb && navbarColor) {
    const light = isLightColor(navRgb);
    root.dataset.customNavbar = "true";
    root.style.setProperty("--counted-navbar-bg", navbarColor);
    root.style.setProperty(
      "--counted-navbar-fg",
      light ? "#09090b" : "#ffffff",
    );
    root.style.setProperty(
      "--counted-navbar-muted",
      light ? "#52525b" : "#d4d4d8",
    );
    root.style.setProperty(
      "--counted-navbar-border",
      light ? "rgba(24, 24, 27, 0.12)" : "rgba(255, 255, 255, 0.14)",
    );
  } else {
    delete root.dataset.customNavbar;
    root.style.removeProperty("--counted-navbar-bg");
    root.style.removeProperty("--counted-navbar-fg");
    root.style.removeProperty("--counted-navbar-muted");
    root.style.removeProperty("--counted-navbar-border");
  }
}

export async function processLogoUploadFile(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();
  const isPng = file.type === "image/png" || lowerName.endsWith(".png");
  const isJpg =
    file.type === "image/jpeg" ||
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg");

  if (!isPng && !isJpg) {
    throw new Error("INVALID_FORMAT");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("FILE_TOO_LARGE");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("READ_FAILED"));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("IMAGE_DECODE_FAILED"));
      image.src = rawDataUrl;
    });

    const maxW = 320;
    const maxH = 120;
    const scale = Math.min(
      1,
      maxW / (img.width || maxW),
      maxH / (img.height || maxH),
    );
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawDataUrl;

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return isPng
      ? canvas.toDataURL("image/png")
      : canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    if (rawDataUrl.length <= 350_000) return rawDataUrl;
    throw new Error("IMAGE_DECODE_FAILED");
  }
}
