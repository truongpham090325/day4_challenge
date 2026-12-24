import React from 'react';
import { CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';

export default function BobaJoyAdCanvas({
  brief,
  visualState,
  defects = [],
  showBoxes = true,
  isScanning = false,
  isCorrecting = false,
}) {
  const {
    typo = false,
    missingCta = false,
    wrongColor = false,
    distortedLogo = false,
    distortedProduct = false,
    badLayout = false,
    blurText = false,
  } = visualState || {};

  const displayBrand = typo
    ? brief.brand === 'BobaJoy'
      ? 'BobaJyo'
      : `${brief.brand.slice(0, -1)}x`
    : brief.brand;

  const bgGradient = wrongColor
    ? 'linear-gradient(145deg, #0ea5e9 0%, #6366f1 55%, #ec4899 100%)'
    : `linear-gradient(155deg, ${brief.colors.secondary} 0%, #F3E5D0 58%, #E6CFAF 100%)`;

  const headlineColor = wrongColor ? '#fef08a' : brief.colors.primary;
  const subTextColor = wrongColor ? '#f8fafc' : '#5C3A21';

  return (
    <div
      className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-lg border border-slate-200 select-none transition-all duration-500"
      style={{ background: bgGradient }}
    >
      {/* Decorative soft glow circles */}
      <div
        className="absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-25 pointer-events-none"
        style={{ background: wrongColor ? '#38bdf8' : brief.colors.accent }}
      />
      <div
        className="absolute -bottom-14 -left-14 w-52 h-52 rounded-full opacity-20 pointer-events-none"
        style={{ background: wrongColor ? '#f472b6' : brief.colors.primary }}
      />

      {/* Brand Logo Badge (Top Right) */}
      <div
        className={`absolute top-[6%] right-[6%] w-16 h-16 rounded-full flex flex-col items-center justify-center shadow-md border-2 transition-all duration-500 ${
          distortedLogo ? 'scale-x-125 skew-x-12 rotate-12 opacity-85 border-dashed' : ''
        }`}
        style={{
          backgroundColor: wrongColor ? '#1e1b4b' : brief.colors.primary,
          borderColor: wrongColor ? '#f472b6' : brief.colors.accent,
        }}
      >
        <span className="text-[10px] font-extrabold tracking-wider uppercase text-amber-200">
          {distortedLogo ? 'B0b@' : 'BOBA'}
        </span>
        <span className="text-[9px] font-bold text-white -mt-0.5">
          {distortedLogo ? 'J0y!' : 'JOY'}
        </span>
      </div>

      {/* Headline Block (Top Left OR Bad Layout overlapping cup) */}
      <div
        className={`absolute transition-all duration-500 z-10 ${
          badLayout
            ? 'top-[43%] left-[10%] right-[10%] text-center bg-black/25 backdrop-blur-[1px] rounded-lg px-2 py-1'
            : 'top-[7%] left-[8%] right-[28%]'
        } ${blurText ? 'blur-[2.2px] opacity-60' : ''}`}
      >
        <div
          className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight drop-shadow-xs"
          style={{ color: badLayout ? '#FFFFFF' : headlineColor }}
        >
          {displayBrand}
        </div>
        <div
          className="text-xs sm:text-sm font-semibold mt-0.5 leading-snug"
          style={{ color: badLayout ? '#FDE68A' : subTextColor }}
        >
          {brief.product}
        </div>
      </div>

      {/* Center Product Illustration: Brown Sugar Pearl Milk Tea Cup (SVG) */}
      <div className="absolute inset-0 flex items-center justify-center pt-10 pb-6 pointer-events-none">
        <svg
          viewBox="0 0 260 280"
          className={`w-[58%] h-[58%] drop-shadow-xl transition-all duration-500 ${
            distortedProduct ? 'skew-y-6 scale-x-90' : ''
          }`}
        >
          {/* Straw 1 */}
          <rect
            x="136"
            y="14"
            width="16"
            height="120"
            rx="5"
            transform={distortedProduct ? 'rotate(18 144 74)' : 'rotate(8 144 74)'}
            fill="#1F130B"
          />
          {/* Distorted Extra Straw 2 */}
          {distortedProduct && (
            <rect
              x="96"
              y="18"
              width="15"
              height="108"
              rx="4"
              transform="rotate(-20 103 72)"
              fill="#4A2511"
            />
          )}

          {/* Dome Lid */}
          <path
            d="M66 92 C66 44, 194 44, 194 92 Z"
            fill="rgba(255,255,255,0.68)"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="3"
          />
          <rect x="60" y="88" width="140" height="12" rx="6" fill="#FFFFFF" opacity="0.92" />

          {/* Cup Body */}
          <defs>
            <linearGradient id="milkTeaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF7EB" />
              <stop offset="45%" stopColor="#DFB484" />
              <stop offset="82%" stopColor="#9C5E2E" />
              <stop offset="100%" stopColor="#3B2314" />
            </linearGradient>
          </defs>
          <path
            d={
              distortedProduct
                ? 'M68 100 L88 248 C90 256, 178 262, 182 246 L198 100 Z'
                : 'M68 100 L84 246 C86 256, 174 256, 176 246 L192 100 Z'
            }
            fill="url(#milkTeaGrad)"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="3"
          />

          {/* Brown Sugar Tiger Stripes */}
          <path
            d="M78 135 Q102 152 92 185 T116 225"
            fill="none"
            stroke="#592E14"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M174 128 Q148 158 164 192 T146 232"
            fill="none"
            stroke="#592E14"
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.68"
          />
          <path
            d="M118 118 Q132 145 122 175"
            fill="none"
            stroke="#7B431D"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Chewy Brown Sugar Pearls at Bottom */}
          {[
            [96, 236], [112, 240], [128, 242], [144, 241], [160, 237],
            [104, 224], [120, 227], [136, 228], [152, 225], [166, 221],
            [114, 213], [131, 215], [148, 213],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="7.5" fill="#231208" />
              <circle cx={cx - 2} cy={cy - 2} r="2" fill="#8C5A34" opacity="0.8" />
            </g>
          ))}

          {/* Floating Misaligned Pearls Outside Cup when Distorted */}
          {distortedProduct && (
            <>
              <circle cx="52" cy="186" r="8" fill="#231208" />
              <circle cx="212" cy="168" r="7.5" fill="#231208" />
              <circle cx="204" cy="212" r="8.5" fill="#231208" />
            </>
          )}

          {/* Cup Highlight */}
          <path
            d="M84 114 L94 218"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      </div>

      {/* Bottom Campaign Message (Left) */}
      <div className="absolute bottom-[7%] left-[7%] max-w-[48%] z-10">
        <p
          className="text-[11px] sm:text-xs font-semibold leading-snug"
          style={{ color: wrongColor ? '#FFFFFF' : brief.colors.primary }}
        >
          {brief.message}
        </p>
      </div>

      {/* CTA Button (Bottom Right) */}
      {!missingCta && (
        <div
          className="absolute bottom-[6.5%] right-[7%] z-10 px-4 py-2 rounded-full shadow-md font-bold text-xs sm:text-sm tracking-wide transition-all duration-500"
          style={{
            backgroundColor: wrongColor ? '#facc15' : brief.colors.accent,
            color: wrongColor ? '#1e1b4b' : '#FAF3E8',
          }}
        >
          {brief.cta} →
        </div>
      )}

      {/* AI Vision Scanline Effect */}
      {isScanning && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-blue-500/10">
          <div className="w-full h-16 bg-gradient-to-b from-transparent via-blue-500/40 to-transparent animate-scan" />
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            AI đang soi ảnh thực tế (OCR + CV + VLM)...
          </div>
        </div>
      )}

      {/* Self-Correction Pulse Effect */}
      {isCorrecting && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-amber-500/15 backdrop-blur-[1px] flex items-center justify-center">
          <div className="bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-pulse">
            <Sparkles className="w-4 h-4" />
            Đang sửa đúng vùng lỗi & giữ nguyên phần đạt chuẩn...
          </div>
        </div>
      )}

      {/* Defect Bounding Boxes Overlay */}
      {showBoxes &&
        !isScanning &&
        !isCorrecting &&
        defects.map((d) => (
          <div
            key={d.id}
            style={{
              top: d.bbox.top,
              left: d.bbox.left,
              width: d.bbox.width,
              height: d.bbox.height,
            }}
            className={`absolute z-20 rounded-lg border-2 pointer-events-none transition-all duration-300 ${
              d.resolved
                ? 'border-emerald-500 bg-emerald-500/10'
                : d.severity === 'CRITICAL'
                ? 'border-red-600 bg-red-500/15 border-dashed'
                : 'border-amber-500 bg-amber-500/15 border-dashed'
            }`}
          >
            <div
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-white -mt-5 ml-0.5 shadow-sm ${
                d.resolved
                  ? 'bg-emerald-600'
                  : d.severity === 'CRITICAL'
                  ? 'bg-red-600'
                  : 'bg-amber-600'
              }`}
            >
              {d.resolved ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              {d.id}: {d.resolved ? 'Đã sửa' : d.severity}
            </div>
          </div>
        ))}
    </div>
  );
}
