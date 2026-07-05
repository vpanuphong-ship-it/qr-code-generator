"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";

type QRType = "url" | "text" | "wifi" | "vcard";
type FramePosition = "top" | "bottom" | "none";
type ErrorLevel = "L" | "M" | "Q" | "H";

interface WifiData {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

interface VCardData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  organization: string;
  title: string;
  url: string;
}

interface ColorPreset {
  name: string;
  fg: string;
  bg: string;
  frame: string;
}

const COLOR_PRESETS: ColorPreset[] = [
  { name: "Classic", fg: "#0f172a", bg: "#ffffff", frame: "#0f172a" },
  { name: "Rose", fg: "#be123c", bg: "#fff1f2", frame: "#e11d48" },
  { name: "Ocean", fg: "#0c4a6e", bg: "#ecfeff", frame: "#0284c7" },
  { name: "Forest", fg: "#065f46", bg: "#ecfdf5", frame: "#059669" },
  { name: "Sunset", fg: "#7c2d12", bg: "#fff7ed", frame: "#ea580c" },
  { name: "Grape", fg: "#4c1d95", bg: "#faf5ff", frame: "#7c3aed" },
  { name: "Midnight", fg: "#f8fafc", bg: "#0f172a", frame: "#8b5cf6" },
  { name: "Neon", fg: "#111827", bg: "#f0fdf4", frame: "#10b981" },
];

function encodeWifi(w: WifiData): string {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
  return `WIFI:T:${w.encryption};S:${esc(w.ssid)};P:${
    w.encryption === "nopass" ? "" : esc(w.password)
  };${w.hidden ? "H:true;" : ""};`;
}

function encodeVCard(v: VCardData): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${v.lastName};${v.firstName};;;`,
    `FN:${[v.firstName, v.lastName].filter(Boolean).join(" ")}`,
  ];
  if (v.organization) lines.push(`ORG:${v.organization}`);
  if (v.title) lines.push(`TITLE:${v.title}`);
  if (v.phone) lines.push(`TEL;TYPE=CELL:${v.phone}`);
  if (v.email) lines.push(`EMAIL:${v.email}`);
  if (v.url) lines.push(`URL:${v.url}`);
  lines.push("END:VCARD");
  return lines.join("\n");
}

const TYPE_META: Record<
  QRType,
  { label: string; icon: string; hint: string }
> = {
  url: { label: "URL", icon: "🔗", hint: "เว็บไซต์หรือลิงก์" },
  text: { label: "Text", icon: "📝", hint: "ข้อความอิสระ" },
  wifi: { label: "WiFi", icon: "📶", hint: "เชื่อมต่อ WiFi อัตโนมัติ" },
  vcard: { label: "vCard", icon: "👤", hint: "นามบัตรดิจิทัล" },
};

export default function QRGenerator() {
  const [type, setType] = useState<QRType>("url");

  const [url, setUrl] = useState("https://claude.com");
  const [text, setText] = useState("Hello, world! ✨");
  const [wifi, setWifi] = useState<WifiData>({
    ssid: "MyNetwork",
    password: "password123",
    encryption: "WPA",
    hidden: false,
  });
  const [vcard, setVcard] = useState<VCardData>({
    firstName: "Alex",
    lastName: "Chen",
    phone: "+66 812 345 678",
    email: "alex@example.com",
    organization: "Acme Co.",
    title: "Product Designer",
    url: "https://example.com",
  });

  const [fgColor, setFgColor] = useState("#4c1d95");
  const [bgColor, setBgColor] = useState("#faf5ff");
  const [frameColor, setFrameColor] = useState("#7c3aed");
  const [frameText, setFrameText] = useState("SCAN ME");
  const [framePosition, setFramePosition] = useState<FramePosition>("bottom");
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>("M");
  const [margin, setMargin] = useState(2);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const payload = useMemo(() => {
    switch (type) {
      case "url":
        return url.trim() || " ";
      case "text":
        return text || " ";
      case "wifi":
        return encodeWifi(wifi);
      case "vcard":
        return encodeVCard(vcard);
    }
  }, [type, url, text, wifi, vcard]);

  const hasFrame = framePosition !== "none" && frameText.trim().length > 0;

  const renderToCanvas = useCallback(
    async (targetCanvas: HTMLCanvasElement, size: number) => {
      const QR_SIZE = size;
      const FRAME_H = hasFrame ? Math.round(size * 0.16) : 0;
      const BORDER = Math.max(6, Math.round(size * 0.02));
      const PAD = Math.max(12, Math.round(size * 0.04));

      const totalW = QR_SIZE + PAD * 2 + BORDER * 2;
      const totalH = QR_SIZE + PAD * 2 + BORDER * 2 + FRAME_H;

      targetCanvas.width = totalW;
      targetCanvas.height = totalH;
      const ctx = targetCanvas.getContext("2d");
      if (!ctx) return;

      // background
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, totalW, totalH);

      // outer border (frame color)
      if (hasFrame) {
        ctx.strokeStyle = frameColor;
        ctx.lineWidth = BORDER;
        const radius = Math.max(10, Math.round(size * 0.04));
        roundRect(
          ctx,
          BORDER / 2,
          BORDER / 2,
          totalW - BORDER,
          totalH - BORDER,
          radius
        );
        ctx.stroke();
      }

      // Render QR to an offscreen canvas at the exact QR_SIZE
      const off = document.createElement("canvas");
      await QRCode.toCanvas(off, payload, {
        errorCorrectionLevel: errorLevel,
        margin,
        width: QR_SIZE,
        color: { dark: fgColor, light: bgColor },
      });

      const qrX = BORDER + PAD;
      const qrY =
        framePosition === "top"
          ? BORDER + PAD + FRAME_H
          : BORDER + PAD;

      ctx.drawImage(off, qrX, qrY, QR_SIZE, QR_SIZE);

      // frame text
      if (hasFrame) {
        const textY =
          framePosition === "top"
            ? BORDER + PAD + FRAME_H / 2
            : BORDER + PAD + QR_SIZE + PAD + FRAME_H / 2 - PAD;

        const fontSize = Math.round(FRAME_H * 0.5);
        ctx.fillStyle = frameColor;
        ctx.font = `bold ${fontSize}px -apple-system, "Segoe UI", Sarabun, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(frameText, totalW / 2, textY);
      }
    },
    [
      payload,
      fgColor,
      bgColor,
      frameColor,
      frameText,
      framePosition,
      hasFrame,
      errorLevel,
      margin,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!canvasRef.current) return;
      try {
        await renderToCanvas(canvasRef.current, 480);
        if (!cancelled && canvasRef.current) {
          setPreviewUrl(canvasRef.current.toDataURL("image/png"));
        }
      } catch {
        // ignore transient render errors (e.g. empty payload)
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [renderToCanvas]);

  const buildSvg = useCallback(async () => {
    const QR_SIZE = 1024;
    const FRAME_H = hasFrame ? Math.round(QR_SIZE * 0.16) : 0;
    const BORDER = Math.max(6, Math.round(QR_SIZE * 0.02));
    const PAD = Math.max(12, Math.round(QR_SIZE * 0.04));

    const totalW = QR_SIZE + PAD * 2 + BORDER * 2;
    const totalH = QR_SIZE + PAD * 2 + BORDER * 2 + FRAME_H;

    // qrcode returns SVG with viewBox = "0 0 (size+2m) (size+2m)"; we
    // pull viewBox + inner content, then embed as a nested <svg>.
    const rawSvg = await QRCode.toString(payload, {
      type: "svg",
      errorCorrectionLevel: errorLevel,
      margin,
      color: { dark: fgColor, light: bgColor },
    });

    const viewBoxMatch = rawSvg.match(/viewBox="([^"]+)"/);
    const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 33 33`;
    const innerMatch = rawSvg.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
    const inner = innerMatch ? innerMatch[1] : "";

    const qrX = BORDER + PAD;
    const qrY =
      framePosition === "top" ? BORDER + PAD + FRAME_H : BORDER + PAD;

    const radius = Math.max(10, Math.round(QR_SIZE * 0.04));
    const fontSize = Math.round(FRAME_H * 0.5);
    const textY =
      framePosition === "top"
        ? BORDER + PAD + FRAME_H / 2
        : BORDER + PAD + QR_SIZE + PAD + FRAME_H / 2 - PAD;

    const border = hasFrame
      ? `<rect x="${BORDER / 2}" y="${BORDER / 2}" width="${
          totalW - BORDER
        }" height="${
          totalH - BORDER
        }" rx="${radius}" ry="${radius}" fill="none" stroke="${frameColor}" stroke-width="${BORDER}"/>`
      : "";

    const label = hasFrame
      ? `<text x="${
          totalW / 2
        }" y="${textY}" text-anchor="middle" dominant-baseline="middle" font-family="-apple-system, Segoe UI, Sarabun, sans-serif" font-weight="700" font-size="${fontSize}" fill="${frameColor}">${escapeXml(
          frameText
        )}</text>`
      : "";

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">
  <rect width="100%" height="100%" fill="${bgColor}"/>
  ${border}
  <svg x="${qrX}" y="${qrY}" width="${QR_SIZE}" height="${QR_SIZE}" viewBox="${viewBox}" shape-rendering="crispEdges">${inner}</svg>
  ${label}
</svg>`;
  }, [
    payload,
    fgColor,
    bgColor,
    frameColor,
    frameText,
    framePosition,
    hasFrame,
    errorLevel,
    margin,
  ]);

  const downloadPng = useCallback(async () => {
    const canvas = document.createElement("canvas");
    await renderToCanvas(canvas, 1024);
    const link = document.createElement("a");
    link.download = `qrcode-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, [renderToCanvas]);

  const downloadSvg = useCallback(async () => {
    const svg = await buildSvg();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `qrcode-${Date.now()}.svg`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }, [buildSvg]);

  const applyPreset = (p: ColorPreset) => {
    setFgColor(p.fg);
    setBgColor(p.bg);
    setFrameColor(p.frame);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:gap-6">
      {/* Left: Controls */}
      <div className="lg:col-span-3 glass rounded-3xl p-4 sm:p-6">
        {/* Type tabs */}
        <div className="mb-5">
          <label className="label">Content type</label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TYPE_META) as QRType[]).map((k) => {
              const meta = TYPE_META[k];
              return (
                <button
                  key={k}
                  onClick={() => setType(k)}
                  className={`type-tab ${type === k ? "active" : ""}`}
                  aria-pressed={type === k}
                >
                  <span aria-hidden>{meta.icon}</span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">{TYPE_META[type].hint}</p>
        </div>

        {/* Type-specific inputs */}
        <div className="mb-6">
          {type === "url" && (
            <div>
              <label className="label" htmlFor="url">
                URL
              </label>
              <input
                id="url"
                className="input-field"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          )}

          {type === "text" && (
            <div>
              <label className="label" htmlFor="text">
                Text
              </label>
              <textarea
                id="text"
                className="input-field min-h-[110px] resize-y"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="พิมพ์ข้อความที่ต้องการ..."
              />
            </div>
          )}

          {type === "wifi" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="label">Network name (SSID)</label>
                <input
                  className="input-field"
                  value={wifi.ssid}
                  onChange={(e) =>
                    setWifi((w) => ({ ...w, ssid: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Password</label>
                <input
                  className="input-field"
                  value={wifi.password}
                  onChange={(e) =>
                    setWifi((w) => ({ ...w, password: e.target.value }))
                  }
                  disabled={wifi.encryption === "nopass"}
                />
              </div>
              <div>
                <label className="label">Encryption</label>
                <select
                  className="input-field"
                  value={wifi.encryption}
                  onChange={(e) =>
                    setWifi((w) => ({
                      ...w,
                      encryption: e.target.value as WifiData["encryption"],
                    }))
                  }
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">No password</option>
                </select>
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-sm text-slate-600 mt-1">
                <input
                  type="checkbox"
                  checked={wifi.hidden}
                  onChange={(e) =>
                    setWifi((w) => ({ ...w, hidden: e.target.checked }))
                  }
                  className="w-4 h-4 accent-violet-600"
                />
                Hidden network
              </label>
            </div>
          )}

          {type === "vcard" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label">First name</label>
                <input
                  className="input-field"
                  value={vcard.firstName}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, firstName: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Last name</label>
                <input
                  className="input-field"
                  value={vcard.lastName}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, lastName: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  className="input-field"
                  value={vcard.phone}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, phone: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Email</label>
                <input
                  className="input-field"
                  type="email"
                  value={vcard.email}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, email: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Organization</label>
                <input
                  className="input-field"
                  value={vcard.organization}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, organization: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label">Title</label>
                <input
                  className="input-field"
                  value={vcard.title}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, title: e.target.value }))
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Website</label>
                <input
                  className="input-field"
                  type="url"
                  value={vcard.url}
                  onChange={(e) =>
                    setVcard((v) => ({ ...v, url: e.target.value }))
                  }
                />
              </div>
            </div>
          )}
        </div>

        {/* Color presets */}
        <div className="mb-6">
          <label className="label">Color themes</label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => applyPreset(p)}
                className="chip flex flex-col items-center gap-1 p-2 rounded-xl bg-white/70 border border-white/80 hover:bg-white"
                title={p.name}
                aria-label={`Apply ${p.name} theme`}
              >
                <span
                  className="w-full h-8 rounded-md border border-white shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${p.bg} 0%, ${p.bg} 40%, ${p.fg} 60%, ${p.frame} 100%)`,
                  }}
                />
                <span className="text-[10px] font-semibold text-slate-600">
                  {p.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <ColorField
            label="Foreground"
            value={fgColor}
            onChange={setFgColor}
          />
          <ColorField
            label="Background"
            value={bgColor}
            onChange={setBgColor}
          />
          <ColorField
            label="Frame"
            value={frameColor}
            onChange={setFrameColor}
          />
        </div>

        {/* Frame text */}
        <div className="mb-6">
          <label className="label">Frame text</label>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
            <input
              className="input-field"
              value={frameText}
              onChange={(e) => setFrameText(e.target.value)}
              placeholder="SCAN ME"
              maxLength={40}
            />
            <div className="flex gap-1 p-1 rounded-xl bg-white/70 border border-white/80">
              {(["top", "bottom", "none"] as FramePosition[]).map((pos) => (
                <button
                  key={pos}
                  onClick={() => setFramePosition(pos)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    framePosition === pos
                      ? "bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Advanced */}
        <details className="rounded-xl bg-white/60 border border-white/70 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700 select-none">
            Advanced options
          </summary>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Error correction</label>
              <select
                className="input-field"
                value={errorLevel}
                onChange={(e) => setErrorLevel(e.target.value as ErrorLevel)}
              >
                <option value="L">Low (7%)</option>
                <option value="M">Medium (15%)</option>
                <option value="Q">Quartile (25%)</option>
                <option value="H">High (30%)</option>
              </select>
            </div>
            <div>
              <label className="label">
                Quiet zone (margin): {margin}
              </label>
              <input
                type="range"
                min={0}
                max={8}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </div>
          </div>
        </details>
      </div>

      {/* Right: Preview */}
      <div className="lg:col-span-2 glass rounded-3xl p-4 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-700">Live preview</h2>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
            live
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[360px] aspect-square rounded-2xl overflow-hidden bg-white/50 shadow-inner p-3 flex items-center justify-center">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="QR code preview"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-slate-400 text-sm">Generating…</div>
            )}
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" aria-hidden />

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            onClick={downloadPng}
            className="btn-gradient rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm"
          >
            <span aria-hidden>⬇</span> PNG
          </button>
          <button
            onClick={downloadSvg}
            className="rounded-xl px-4 py-3 bg-white/80 hover:bg-white border border-slate-200 text-slate-800 font-semibold flex items-center justify-center gap-2 text-sm transition"
          >
            <span aria-hidden>⬇</span> SVG
          </button>
        </div>

        <p className="mt-3 text-[11px] text-slate-500 text-center">
          Tip: use higher error correction if you plan to print or add a logo.
        </p>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2 p-1 rounded-xl border border-slate-200 bg-white">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg border-none cursor-pointer bg-transparent"
          aria-label={`${label} color`}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 text-sm font-mono bg-transparent outline-none px-1"
        />
      </div>
    </div>
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function escapeXml(s: string): string {
  return s.replace(/[<>&"']/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      case "'":
        return "&apos;";
      default:
        return c;
    }
  });
}
