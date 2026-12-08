import React, { useState } from 'react';
import { Delete, Eraser, Eye, EyeOff, Hash, Keyboard, Space, Wand2 } from 'lucide-react';
import {
  ALPHABET_KEYS,
  DIGIT_KEYS,
  GERMAN_SPECIAL_KEYS,
  RUNE_STYLE_META,
} from '../data/runeSvgPaths';
import RuneGlyph from './RuneGlyph';

/**
 * 26-letter (+ optional 0-9 Runic Numerals & Ä/Ö/Ü/ß) Authentic Witch Rune Virtual Keyboard
 */
export default function RuneKeyboard({
  runeStyle = 'archaic',
  renderEngine = 'svg',
  handwrittenInk = false,
  onKeyPress,
  onSpace,
  onBackspace,
  onClear,
  onDecode,
  hasReverseInput = false,
}) {
  const [showLabels, setShowLabels] = useState(true);
  const [showExtras, setShowExtras] = useState(false);
  const styleMeta = RUNE_STYLE_META[runeStyle] || RUNE_STYLE_META.archaic;

  return (
    <section
      aria-label="마녀문자 가상 키보드"
      className="labyrinth-frame rounded-2xl p-4 sm:p-5"
    >
      {/* Keyboard Header */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#2F2342]/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#E11D48]/15 text-[#F2D675]">
            <Keyboard className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold tracking-wide text-[#F3ECE1]">
              마녀문자 가상 키보드 · {styleMeta.label}
            </h2>
            <p className="text-[11px] text-[#F3ECE1]/55">
              실제 작중 문양을 클릭하면 상단 역번역 입력창에 마녀문자와 알파벳이 누적됩니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowExtras((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
              showExtras
                ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F2D675]'
                : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/65 hover:border-[#D4AF37]/35 hover:text-white'
            }`}
          >
            <Hash className="h-3 w-3" />
            숫자 (0–9) · ÄÖÜß
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#2F2342] bg-[#0D0A12] px-2.5 py-1.5 text-[11px] font-medium text-[#F3ECE1]/70 transition hover:border-[#D4AF37]/40 hover:text-[#F2D675]"
            title="키보드 알파벳 힌트 표시 전환"
          >
            {showLabels ? <Eye className="h-3 w-3 text-[#D4AF37]" /> : <EyeOff className="h-3 w-3" />}
            {showLabels ? '알파벳 힌트 켜짐' : '알파벳 힌트 숨김'}
          </button>
        </div>
      </div>

      {/* 26 Alphabet Authentic Rune Keys */}
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
        {ALPHABET_KEYS.map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => onKeyPress(letter)}
            title={`마녀문자 ${letter} 입력`}
            className="group relative flex flex-col items-center justify-center rounded-xl border border-[#2F2342] bg-[#120D1B] px-1.5 py-2 transition-all hover:-translate-y-0.5 hover:border-[#E11D48]/70 hover:bg-[#1E142C] hover:shadow-magenta active:translate-y-0"
          >
            <RuneGlyph
              char={letter}
              runeStyle={runeStyle}
              renderEngine={renderEngine}
              handwrittenInk={handwrittenInk}
              height={34}
              showHint={false}
            />
            {showLabels ? (
              <span className="mt-1 font-mono text-[10px] font-semibold tracking-wider text-[#D4AF37]/80 group-hover:text-[#F2D675]">
                {letter}
              </span>
            ) : (
              <span className="pointer-events-none absolute -top-7 left-1/2 z-20 -translate-x-1/2 rounded border border-[#D4AF37]/60 bg-[#0D0A12] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F2D675] opacity-0 transition group-hover:opacity-100">
                {letter}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Optional 0-9 Runic Numerals & German Umlaut/Eszett Row */}
      {showExtras && (
        <div className="mt-2.5 grid grid-cols-5 gap-1.5 border-t border-[#2F2342]/60 pt-2.5 sm:grid-cols-7 lg:grid-cols-[repeat(14,minmax(0,1fr))]">
          {[...DIGIT_KEYS, ...GERMAN_SPECIAL_KEYS].map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => onKeyPress(sym)}
              title={`마녀문자 ${sym} 입력`}
              className="group flex flex-col items-center justify-center rounded-xl border border-[#2F2342] bg-[#100B18] px-1 py-2 transition-all hover:-translate-y-0.5 hover:border-[#D4AF37]/70 hover:bg-[#1B1428]"
            >
              <RuneGlyph
                char={sym}
                runeStyle={runeStyle}
                renderEngine={renderEngine}
                handwrittenInk={handwrittenInk}
                height={30}
                showHint={false}
              />
              {showLabels && (
                <span className="mt-1 font-mono text-[10px] font-semibold text-[#D4AF37]/75 group-hover:text-[#F2D675]">
                  {sym}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Keyboard Action Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2F2342]/70 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSpace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2342] bg-[#0D0A12] px-4 py-1.5 text-xs font-medium text-[#F3ECE1]/80 transition hover:border-[#D4AF37]/50 hover:text-white"
          >
            <Space className="h-3.5 w-3.5 text-[#D4AF37]" />
            띄어쓰기
          </button>
          <button
            type="button"
            onClick={onBackspace}
            disabled={!hasReverseInput}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-1.5 text-xs font-medium text-[#F3ECE1]/80 transition hover:border-[#D4AF37]/50 hover:text-white disabled:opacity-35"
          >
            <Delete className="h-3.5 w-3.5" />
            지우기
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={!hasReverseInput}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-1.5 text-xs font-medium text-[#F3ECE1]/70 transition hover:border-[#E11D48]/50 hover:text-white disabled:opacity-35"
          >
            <Eraser className="h-3.5 w-3.5" />
            전체 지우기
          </button>
        </div>

        <button
          type="button"
          onClick={onDecode}
          disabled={!hasReverseInput}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-1.5 text-xs font-semibold text-white shadow-magenta transition hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Wand2 className="h-3.5 w-3.5" />
          입력된 문양 해독 및 번역
        </button>
      </div>
    </section>
  );
}
