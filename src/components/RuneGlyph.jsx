import React from 'react';
import { getAuthenticGlyph, RUNE_STYLE_META } from '../data/runeSvgPaths';

/**
 * Hybrid Authentic Witch Rune Glyph Renderer (Option D)
 *
 * - Default ('svg'): Renders mathematically lossless Bézier SVG outline paths extracted
 *   from MadokaRunes-2.0.ttf, MadokaMusical.ttf, and MajoPMMM6.ttf.
 * - Optional ('webfont'): Renders directly via @font-face WOFF2/TTF webfont with exact
 *   uppercase (Archaic) / lowercase (Modern) / Musical / Latin font family mapping.
 * - Supports optional Handwritten Rough-Ink visual overlay (handwrittenInk) without
 *   altering the canonical Witch Rune character shapes.
 */
export default function RuneGlyph({
  char,
  runeStyle = 'archaic', // 'archaic' | 'modern' | 'musical' | 'latin'
  renderEngine = 'svg', // 'svg' | 'webfont'
  handwrittenInk = false,
  height = 48,
  showHint = true,
  fillColor = '#F3ECE1',
  className = '',
}) {
  const displayChar = char === 'ß' || char === 'ẞ' ? 'ß' : (char || '').toUpperCase();
  const resolved = getAuthenticGlyph(displayChar, runeStyle);

  if (!resolved) {
    return (
      <span
        className={`inline-flex items-center justify-center font-display text-[#D4AF37]/80 ${className}`}
        style={{ minWidth: Math.round(height * 0.35), height, fontSize: Math.round(height * 0.45) }}
      >
        {char}
      </span>
    );
  }

  const { glyph, fallbackUsed, resolvedStyle } = resolved;
  const aspectWidth = Math.max(Math.round((glyph.width / glyph.height) * height), 14);
  const styleMeta = RUNE_STYLE_META[resolvedStyle] || RUNE_STYLE_META.archaic;

  const inkTransform = handwrittenInk
    ? {
        transform: `skewX(-9deg) rotate(${glyph.tilt || 0}deg) translateY(${
          glyph.dy || 0
        }px)`,
      }
    : undefined;

  // Prepare exact character case for @font-face Webfont mode
  const webfontChar =
    resolvedStyle === 'modern'
      ? displayChar === 'ß'
        ? 'ß'
        : displayChar.toLowerCase()
      : displayChar === 'ß'
        ? 'ẞ'
        : displayChar.toUpperCase();

  return (
    <span
      className={`group relative inline-flex items-center justify-center select-none ${
        showHint ? 'rune-glyph-wrap cursor-help' : ''
      } ${className}`}
      style={{ width: aspectWidth, height }}
      aria-label={`Witch rune ${displayChar} (${styleMeta.shortLabel})`}
    >
      {renderEngine === 'webfont' ? (
        <span
          className="inline-flex items-center justify-center leading-none"
          style={{
            fontFamily: styleMeta.fontFamily,
            fontSize: `${Math.round(height * 0.78)}px`,
            color: fillColor,
            textShadow: handwrittenInk
              ? '1.5px 1.2px 0 rgba(225, 29, 72, 0.55), 0 0 8px rgba(225, 29, 72, 0.3)'
              : '0 0 8px rgba(212, 175, 55, 0.16)',
            ...inkTransform,
          }}
          aria-hidden="true"
        >
          {webfontChar}
        </span>
      ) : (
        <svg
          viewBox={`0 0 ${glyph.width} ${glyph.height}`}
          width={aspectWidth}
          height={height}
          className="overflow-visible"
          style={inkTransform}
          aria-hidden="true"
        >
          {/* Optional Handwritten Rough-Ink magenta under-echo */}
          {handwrittenInk && (
            <path
              d={glyph.d}
              fill="none"
              stroke="#E11D48"
              strokeOpacity="0.58"
              strokeWidth="2.4"
              strokeLinejoin="round"
              transform="translate(2.1, 1.8)"
            />
          )}

          {/* Authentic lossless Witch Rune Bézier outline */}
          <path
            d={glyph.d}
            fill={fillColor}
            stroke={handwrittenInk ? fillColor : 'none'}
            strokeWidth={handwrittenInk ? '0.8' : '0'}
          />
        </svg>
      )}

      {/* Hover Decode Hint Tooltip */}
      {showHint && (
        <span
          role="tooltip"
          className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 scale-90 whitespace-nowrap rounded border border-[#D4AF37]/60 bg-[#140E1F]/95 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-[#F2D675] opacity-0 shadow-lg transition-all duration-150 group-hover:scale-100 group-hover:opacity-100"
        >
          {displayChar}
          {fallbackUsed && (
            <span className="ml-1 font-sans text-[10px] font-normal text-[#FB7185]">
              (고대체)
            </span>
          )}
          <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-[#D4AF37]/60 bg-[#140E1F]" />
        </span>
      )}
    </span>
  );
}
