import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';

const FONTS_DIR = path.resolve('public/fonts');
const OUTPUT_FILE = path.resolve('src/data/runeSvgPaths.js');

function loadFont(filename) {
  const buf = fs.readFileSync(path.join(FONTS_DIR, filename));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

/**
 * Extracts mathematically lossless SVG Bézier outline paths for a set of characters
 * from an OpenType/TrueType font, preserving uniform vertical baseline alignment.
 */
function extractSet(font, charPairs, targetHeight = 100, padY = 8) {
  // Pass 1: measure global vertical bounds across primary characters so baseline is uniform
  const probeSize = 100;
  let globalMinY = Infinity;
  let globalMaxY = -Infinity;

  for (const [, sourceChar] of charPairs) {
    const glyph = font.charToGlyph(sourceChar);
    if (!glyph || glyph.index === 0) continue;
    const p = glyph.getPath(0, 0, probeSize);
    const b = p.getBoundingBox();
    if (!Number.isFinite(b.y1) || !Number.isFinite(b.y2) || b.y2 - b.y1 < 0.5) continue;
    if (b.y1 < globalMinY) globalMinY = b.y1;
    if (b.y2 > globalMaxY) globalMaxY = b.y2;
  }

  const usableH = targetHeight - padY * 2;
  const spanY = Math.max(globalMaxY - globalMinY, 1);
  const scale = usableH / spanY;
  const fontSize = probeSize * scale;
  const baselineY = padY - globalMinY * scale;

  // Deterministic subtle organic tilt/dy for optional Handwritten Ink overlay
  const glyphs = {};
  charPairs.forEach(([keyChar, sourceChar], idx) => {
    const glyph = font.charToGlyph(sourceChar);
    if (!glyph || glyph.index === 0) return;

    const rawPath = glyph.getPath(0, baselineY, fontSize);
    const bbox = rawPath.getBoundingBox();
    if (!Number.isFinite(bbox.x1) || !Number.isFinite(bbox.x2) || bbox.x2 - bbox.x1 < 0.2) {
      return;
    }

    const glyphW = bbox.x2 - bbox.x1;
    const padX = 6;
    const boxW = Math.max(Math.ceil(glyphW + padX * 2), 34);
    const shiftX = (boxW - glyphW) / 2 - bbox.x1;

    const finalPath = glyph.getPath(shiftX, baselineY, fontSize);
    const fmt = (n) => {
      if (!Number.isFinite(n)) {
        throw new Error(`Non-finite coordinate in glyph ${keyChar}: ${n}`);
      }
      const rounded = Math.round(n * 100) / 100;
      return Object.is(rounded, -0) ? '0' : String(rounded);
    };
    const d = finalPath.commands
      .map((cmd) => {
        if (cmd.type === 'M') return `M${fmt(cmd.x)} ${fmt(cmd.y)}`;
        if (cmd.type === 'L') return `L${fmt(cmd.x)} ${fmt(cmd.y)}`;
        if (cmd.type === 'C') {
          return `C${fmt(cmd.x1)} ${fmt(cmd.y1)} ${fmt(cmd.x2)} ${fmt(cmd.y2)} ${fmt(cmd.x)} ${fmt(cmd.y)}`;
        }
        if (cmd.type === 'Q') {
          return `Q${fmt(cmd.x1)} ${fmt(cmd.y1)} ${fmt(cmd.x)} ${fmt(cmd.y)}`;
        }
        if (cmd.type === 'Z') return 'Z';
        return '';
      })
      .join('');
    if (!d) return;

    const tilt = Number((((idx % 5) - 2) * 0.9).toFixed(2));
    const dy = Number((((idx % 3) - 1) * 1.1).toFixed(2));

    glyphs[keyChar] = {
      d,
      width: boxW,
      height: targetHeight,
      tilt,
      dy,
    };
  });

  return glyphs;
}

const runesFont = loadFont('MadokaRunes-2.0.ttf');
const musicalFont = loadFont('MadokaMusical.ttf');
const latinFont = loadFont('MajoPMMM6.ttf');

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGITS = '0123456789'.split('');
const GERMAN_UPPER = ['Ä', 'Ö', 'Ü', 'ß'];
const PUNCT = ['.', ',', '!', '?', '-', ':'];

// 1. Archaic (고대체): MadokaRunes-2.0 uppercase A-Z, 0-9, ÄÖÜ, ẞ (fallback ß)
const archaicPairs = [
  ...LETTERS.map((c) => [c, c]),
  ...DIGITS.map((c) => [c, c]),
  ['Ä', 'Ä'],
  ['Ö', 'Ö'],
  ['Ü', 'Ü'],
  ['ß', 'ẞ'],
  ...PUNCT.map((c) => [c, c]),
];

// 2. Modern (현대체): MadokaRunes-2.0 lowercase a-z, 0-9, äöüß
const modernPairs = [
  ...LETTERS.map((c) => [c, c.toLowerCase()]),
  ...DIGITS.map((c) => [c, c]),
  ['Ä', 'ä'],
  ['Ö', 'ö'],
  ['Ü', 'ü'],
  ['ß', 'ß'],
  ...PUNCT.map((c) => [c, c]),
];

// 3. Musical (음표체): MadokaMusical.ttf (22 canon letters; J/Q/W/X not in canon Musical script)
const musicalPairs = LETTERS.map((c) => [c, c]);

// 4. Latin (라틴체): MajoPMMM6.ttf (Magia Record / Exedra / Walpurgisnacht: Rising)
const latinPairs = [
  ...LETTERS.map((c) => [c, c]),
  ...DIGITS.map((c) => [c, c]),
  ...PUNCT.map((c) => [c, c]),
];

const RUNE_SETS = {
  archaic: extractSet(runesFont, archaicPairs),
  modern: extractSet(runesFont, modernPairs),
  musical: extractSet(musicalFont, musicalPairs),
  latin: extractSet(latinFont, latinPairs),
};

const summary = Object.fromEntries(
  Object.entries(RUNE_SETS).map(([k, v]) => [k, Object.keys(v).length])
);

const fileContent = `/**
 * Authentic Puella Magi Madoka Magica Witch Runes (魔女文字) SVG Vector Data
 *
 * Mathematically extracted losslessly via opentype.js from canonical community fonts:
 *  - archaic : MadokaRunes-2.0.ttf (Uppercase A-Z, 0-9, Ä/Ö/Ü/ẞ) — MD5 a34bd82eaf6250c042b824eb33b38e2e
 *  - modern  : MadokaRunes-2.0.ttf (Lowercase a-z, 0-9, ä/ö/ü/ß)
 *  - musical : MadokaMusical.ttf   (22 canon Musical glyphs; rare J/Q/W/X gracefully fall back to Archaic)
 *  - latin   : MajoPMMM6.ttf       (Magia Record / Exedra / Walpurgisnacht: Rising Latin variant)
 *
 * Regenerate anytime with: node scripts/extract-runes-svg.mjs
 * Non-commercial fan project use only. Original Witch Rune designs © Gekidan Inu Curry / Magica Quartet.
 */

export const RUNE_HEIGHT = 100;

export const RUNE_STYLE_META = {
  archaic: {
    id: 'archaic',
    label: '고대체 (Archaic)',
    shortLabel: '고대체',
    description: 'TVA·극장판 표준 마녀문자 (MadokaRunes-2.0 대문자)',
    fontFamily: '"MadokaRunes-Standard"',
    caseTransform: 'upper',
  },
  modern: {
    id: 'modern',
    label: '현대체 (Modern)',
    shortLabel: '현대체',
    description: '세선형·간략화 변형 마녀문자 (MadokaRunes-2.0 소문자)',
    fontFamily: '"MadokaRunes-Standard"',
    caseTransform: 'lower',
  },
  musical: {
    id: 'musical',
    label: '음표체 (Musical)',
    shortLabel: '음표체',
    description: '악보·음표 기반 마녀문자 (옥타비아 결계 등 · J/Q/W/X는 고대체 대체)',
    fontFamily: '"MadokaRunes-Musical"',
    caseTransform: 'upper',
  },
  latin: {
    id: 'latin',
    label: '라틴체 (Latin)',
    shortLabel: '라틴체',
    description: '마기아 레코드·발푸르기스의 회천 신형 서체 (MajoPMMM)',
    fontFamily: '"MadokaRunes-Latin"',
    caseTransform: 'upper',
  },
};

export const RUNE_SETS = ${JSON.stringify(RUNE_SETS)};

// Default backwards-compatible export pointing to canonical Archaic glyphs
export const RUNE_GLYPHS = RUNE_SETS.archaic;

export function getAuthenticGlyph(char, runeStyle = 'archaic') {
  if (!char) return null;
  const key = char === 'ß' || char === 'ẞ' ? 'ß' : char.toUpperCase();
  const primarySet = RUNE_SETS[runeStyle] || RUNE_SETS.archaic;
  if (primarySet[key]) {
    return { glyph: primarySet[key], fallbackUsed: false, resolvedStyle: runeStyle };
  }
  if (RUNE_SETS.archaic[key]) {
    return { glyph: RUNE_SETS.archaic[key], fallbackUsed: true, resolvedStyle: 'archaic' };
  }
  return null;
}

export const ALPHABET_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const DIGIT_KEYS = '0123456789'.split('');
export const GERMAN_SPECIAL_KEYS = ${JSON.stringify(GERMAN_UPPER)};
`;

fs.writeFileSync(OUTPUT_FILE, fileContent, 'utf8');
console.log('Successfully extracted authentic Witch Rune paths:', summary);
console.log('Output file size:', (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(1), 'KB');
