import { getAuthenticGlyph, RUNE_HEIGHT, RUNE_STYLE_META } from '../data/runeSvgPaths';

export const MAX_PNG_RUNES = 300;

/**
 * Checks whether a string contains any Hangul (Korean) characters.
 */
export function containsKorean(text = '') {
  return /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text);
}

/**
 * Normalizes German/English text into Witch Rune compatible characters.
 *
 * - Default (preserveGermanSpecial = false):
 *   Applies canon digraph rules: Ä -> AE, Ö -> OE, Ü -> UE, ß -> SS (uppercased)
 * - Direct Glyph Mode (preserveGermanSpecial = true):
 *   Preserves Ä, Ö, Ü, ß directly so MadokaRunes-2.0 dedicated German glyphs render.
 *
 * @param {string} input
 * @param {{ compact?: boolean, preserveGermanSpecial?: boolean }} options
 * @returns {string}
 */
export function normalizeToRuneText(
  input = '',
  { compact = false, preserveGermanSpecial = false } = {}
) {
  if (!input) return '';

  let normalized = input;

  if (preserveGermanSpecial) {
    // Protect Ä, Ö, Ü, ß while stripping other Latin accents (e.g., É -> E)
    normalized = normalized
      .replace(/[Ää]/g, '\uE001')
      .replace(/[Öö]/g, '\uE002')
      .replace(/[Üü]/g, '\uE003')
      .replace(/[ßẞ]/g, '\uE004')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\uE001/g, 'Ä')
      .replace(/\uE002/g, 'Ö')
      .replace(/\uE003/g, 'Ü')
      .replace(/\uE004/g, 'ß');
  } else {
    normalized = normalized
      .replace(/[Ää]/g, 'AE')
      .replace(/[Öö]/g, 'OE')
      .replace(/[Üü]/g, 'UE')
      .replace(/[ßẞ]/g, 'SS')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
  }

  if (compact) {
    return normalized.replace(/[^A-Z0-9ÄÖÜß]/g, '');
  }

  return normalized
    .replace(/[^A-Z0-9ÄÖÜß\s\-.,!?:;'"()]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Splits normalized text into renderable authentic Witch Rune tokens.
 */
export function tokenizeRuneText(
  text = '',
  { compact = false, runeStyle = 'archaic', preserveGermanSpecial = false } = {}
) {
  const normalized = normalizeToRuneText(text, { compact, preserveGermanSpecial });
  const tokens = [];

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    if (char === '\n') {
      if (!compact) {
        tokens.push({ id: `nl-${i}`, type: 'newline', char: '\n' });
      }
      continue;
    }
    if (char === ' ') {
      if (!compact) {
        tokens.push({ id: `sp-${i}`, type: 'space', char: ' ' });
      }
      continue;
    }

    const resolved = getAuthenticGlyph(char, runeStyle);
    if (resolved) {
      tokens.push({
        id: `rn-${i}-${char}`,
        type: 'rune',
        char,
        glyph: resolved.glyph,
        fallbackUsed: resolved.fallbackUsed,
      });
    } else if (!compact) {
      tokens.push({
        id: `pt-${i}`,
        type: 'punct',
        char,
      });
    }
  }

  return { normalized, tokens };
}

/**
 * Counts how many valid Witch Rune glyphs exist in the text.
 */
export function countRunes(text = '', { preserveGermanSpecial = false } = {}) {
  const normalized = normalizeToRuneText(text, { compact: true, preserveGermanSpecial });
  return normalized.length;
}

/**
 * Renders the authentic Witch Runes directly onto an HTML5 Canvas using Path2D
 * (filling exact Bézier contours extracted from the canonical TTF fonts)
 * and downloads a crisp 2x high-DPI PNG image.
 */
export function exportRunesToPng({
  text,
  decodedLatin = '',
  koreanMeaning = '',
  runeStyle = 'archaic',
  handwrittenInk = false,
  compactMode = false,
  preserveGermanSpecial = false,
  bgTheme = 'barrier',
}) {
  const { tokens } = tokenizeRuneText(text, {
    compact: compactMode,
    runeStyle,
    preserveGermanSpecial,
  });

  const renderable = tokens.filter((t) => t.type !== 'punct' || !compactMode);
  if (renderable.length === 0) {
    throw new Error('내보낼 마녀문자가 없습니다.');
  }
  const runeGlyphCount = renderable.filter((t) => t.type === 'rune').length;
  if (runeGlyphCount > MAX_PNG_RUNES) {
    throw new Error(`PNG 이미지는 최대 ${MAX_PNG_RUNES}글자까지 저장할 수 있습니다.`);
  }

  const isBarrier = bgTheme === 'barrier';
  const styleMeta = RUNE_STYLE_META[runeStyle] || RUNE_STYLE_META.archaic;

  // Layout parameters (logical CSS pixels, scaled by DPR = 2)
  const glyphH = compactMode ? 52 : 56;
  const scale = glyphH / RUNE_HEIGHT;
  const gapX = compactMode ? 2 : 7;
  const spaceW = compactMode ? 0 : 24;
  const lineGap = 20;
  const maxPerLine = compactMode ? 18 : 16;
  const padX = isBarrier ? 76 : 44;
  const padTop = isBarrier ? 74 : 36;
  const hasFooter = isBarrier && (decodedLatin || koreanMeaning);
  const footerHeight = hasFooter ? 96 : 0;
  const padBottom = isBarrier ? 56 : 36;

  // Group tokens into visual lines
  const lines = [];
  let currentLine = [];
  let countInLine = 0;

  for (const token of renderable) {
    if (token.type === 'newline') {
      lines.push(currentLine);
      currentLine = [];
      countInLine = 0;
      continue;
    }
    if (
      countInLine >= maxPerLine &&
      (token.type === 'space' || compactMode || countInLine >= maxPerLine + 2)
    ) {
      lines.push(currentLine);
      currentLine = [];
      countInLine = 0;
      if (token.type === 'space') continue;
    }
    currentLine.push(token);
    countInLine += 1;
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  const getTokenWidth = (tok) => {
    if (tok.type === 'space') return spaceW;
    if (tok.type === 'rune' && tok.glyph) {
      return Math.max(Math.round(tok.glyph.width * scale), 18);
    }
    return 18;
  };

  const measureLine = (line) =>
    line.reduce((acc, tok, idx) => acc + getTokenWidth(tok) + (idx > 0 ? gapX : 0), 0);

  const maxLineWidth = Math.max(...lines.map(measureLine), 320);
  const canvasW = Math.max(maxLineWidth + padX * 2, isBarrier ? 700 : 320);
  const runesBlockH = lines.length * glyphH + Math.max(0, lines.length - 1) * lineGap;
  const canvasH = padTop + runesBlockH + footerHeight + padBottom;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(canvasW * dpr);
  canvas.height = Math.ceil(canvasH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // 1. Background
  if (isBarrier) {
    ctx.fillStyle = '#0D0A12';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Radial Soul Gem magenta glow
    const rad = ctx.createRadialGradient(
      canvasW * 0.5,
      padTop + runesBlockH * 0.5,
      20,
      canvasW * 0.5,
      padTop + runesBlockH * 0.5,
      Math.max(canvasW, canvasH) * 0.62
    );
    rad.addColorStop(0, 'rgba(225, 29, 72, 0.16)');
    rad.addColorStop(0.55, 'rgba(65, 22, 92, 0.08)');
    rad.addColorStop(1, 'rgba(13, 10, 18, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Geometric barrier crosshatch
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.05)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = -canvasH; x < canvasW + canvasH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + canvasH, canvasH);
      ctx.stroke();
    }
    ctx.restore();

    // Ornate Antique Gold double frame
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, canvasW - 36, canvasH - 36);

    ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(25, 25, canvasW - 50, canvasH - 50);

    // Corner diamonds
    const corners = [
      [18, 18],
      [canvasW - 18, 18],
      [18, canvasH - 18],
      [canvasW - 18, canvasH - 18],
    ];
    ctx.fillStyle = '#D4AF37';
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx, cy + 6);
      ctx.lineTo(cx - 6, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Top baroque badge with active authentic script name
    ctx.fillStyle = 'rgba(212, 175, 55, 0.78)';
    ctx.font = '600 10px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `✦  WITCH LABYRINTH TRANSCRIPTION · ${styleMeta.id.toUpperCase()}  ✦`,
      canvasW / 2,
      46
    );
  }

  // 2. Draw authentic filled Bézier runes
  const fillColor = '#F3ECE1';

  lines.forEach((line, lineIdx) => {
    const lineW = measureLine(line);
    let cursorX = (canvasW - lineW) / 2;
    const baseY = padTop + lineIdx * (glyphH + lineGap);

    line.forEach((token) => {
      const tokW = getTokenWidth(token);

      if (token.type === 'space') {
        cursorX += tokW + gapX;
        return;
      }

      if (token.type === 'punct' || !token.glyph) {
        ctx.save();
        ctx.fillStyle = '#D4AF37';
        ctx.font = '600 24px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(token.char, cursorX + tokW / 2, baseY + glyphH * 0.55);
        ctx.restore();
        cursorX += tokW + gapX;
        return;
      }

      const glyph = token.glyph;
      const path2d = new Path2D(glyph.d);

      ctx.save();
      ctx.translate(cursorX + tokW / 2, baseY + glyphH / 2);

      if (handwrittenInk) {
        const angleRad = ((glyph.tilt || 0) * Math.PI) / 180;
        ctx.transform(1, 0, -0.16, 1, 0, glyph.dy || 0);
        ctx.rotate(angleRad);
      }

      ctx.scale(scale, scale);
      ctx.translate(-glyph.width / 2, -glyph.height / 2);

      // Optional Handwritten magenta offset ink echo
      if (handwrittenInk) {
        ctx.save();
        ctx.translate(2.1, 1.8);
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.58)';
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.stroke(path2d);
        ctx.restore();
      }

      if (isBarrier) {
        ctx.shadowColor = 'rgba(225, 29, 72, 0.36)';
        ctx.shadowBlur = 10;
      }

      ctx.fillStyle = fillColor;
      ctx.fill(path2d);

      ctx.restore();
      cursorX += tokW + gapX;
    });
  });

  // 3. Footer caption (barrier theme only)
  if (hasFooter) {
    const dividerY = padTop + runesBlockH + 26;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, dividerY);
    ctx.lineTo(canvasW - padX, dividerY);
    ctx.stroke();

    ctx.textAlign = 'center';
    if (decodedLatin) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      const displayLatin =
        decodedLatin.length > 74 ? `${decodedLatin.slice(0, 72)}…` : decodedLatin;
      ctx.fillText(displayLatin, canvasW / 2, dividerY + 30);
    }
    if (koreanMeaning) {
      ctx.fillStyle = 'rgba(243, 236, 225, 0.78)';
      ctx.font = '400 13px "Noto Sans KR", sans-serif';
      const displayKo =
        koreanMeaning.length > 64 ? `${koreanMeaning.slice(0, 62)}…` : koreanMeaning;
      ctx.fillText(displayKo, canvasW / 2, dividerY + 56);
    }
  }

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const slug = normalizeToRuneText(text, { compact: true }).slice(0, 20) || 'runes';
  link.download = `madoka-${runeStyle}-${slug.toLowerCase()}-${bgTheme}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
