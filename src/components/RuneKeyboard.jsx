import React, { useState } from 'react';
import {
  Delete,
  Eraser,
  Eye,
  EyeOff,
  Hash,
  Keyboard,
  LayoutGrid,
  Space,
  Wand2,
} from 'lucide-react';
import {
  ALPHABET_KEYS,
  DIGIT_KEYS,
  GERMAN_SPECIAL_KEYS,
  RUNE_STYLE_META,
} from '../data/runeSvgPaths';
import RuneGlyph from './RuneGlyph';

const QWERTY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

/**
 * 26-letter (+ optional 0-9 Runic Numerals & Ä/Ö/Ü/ß) Authentic Witch Rune Virtual Keyboard
 * Supports real-time physical keyboard synchronization, visual active-key press feedback,
 * and A-Z / QWERTY layout switching.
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
  activeKey = null,
  isDecodeMode = false,
  keyboardSyncEnabled = true,
  onToggleKeyboardSync,
}) {
  const [showLabels, setShowLabels] = useState(true);
  const [showExtras, setShowExtras] = useState(false);
  const [layoutMode, setLayoutMode] = useState('qwerty'); // 'qwerty' | 'alpha'
  const styleMeta = RUNE_STYLE_META[runeStyle] || RUNE_STYLE_META.archaic;

  const isSyncLive = isDecodeMode && keyboardSyncEnabled;

  const renderRuneKeyButton = (letter, compactWidth = false) => {
    const isPressed = activeKey === letter;
    return (
      <button
        key={letter}
        type="button"
        data-rune-key={letter}
        data-pressed={isPressed ? 'true' : 'false'}
        onClick={() => onKeyPress(letter)}
        title={`마녀문자 ${letter} 입력 (키보드 ${letter})`}
        className={`group relative flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 transition-all duration-100 ${
          compactWidth ? 'min-w-[44px] flex-1 sm:min-w-[54px] sm:max-w-[74px]' : ''
        } ${
          isPressed
            ? 'scale-95 border-[#E11D48] bg-[#2D142C] ring-2 ring-[#D4AF37]/60 shadow-magenta'
            : 'border-[#2F2342] bg-[#120D1B] hover:-translate-y-0.5 hover:border-[#E11D48]/70 hover:bg-[#1E142C] hover:shadow-magenta active:scale-95'
        }`}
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
          <span
            className={`mt-1 font-mono text-[10px] font-semibold tracking-wider ${
              isPressed
                ? 'text-white'
                : 'text-[#D4AF37]/80 group-hover:text-[#F2D675]'
            }`}
          >
            {letter}
          </span>
        ) : (
          <span className="pointer-events-none absolute -top-7 left-1/2 z-20 -translate-x-1/2 rounded border border-[#D4AF37]/60 bg-[#0D0A12] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F2D675] opacity-0 transition group-hover:opacity-100">
            {letter}
          </span>
        )}
      </button>
    );
  };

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
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-bold tracking-wide text-[#F3ECE1]">
                마녀문자 가상 키보드 · {styleMeta.label}
              </h2>
              {isSyncLive && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  키보드 실시간 입력 활성
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#F3ECE1]/55">
              {isSyncLive
                ? '물리 키보드(A–Z, 0–9)를 누르면 한글 IME 상태에서도 마녀문자가 즉시 연동 입력됩니다.'
                : '문양을 클릭하거나 역번역 모드로 전환하면 물리 키보드와 실시간 연동됩니다.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleKeyboardSync && (
            <button
              type="button"
              role="switch"
              aria-checked={keyboardSyncEnabled}
              onClick={onToggleKeyboardSync}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                keyboardSyncEnabled
                  ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400'
                  : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/60 hover:border-[#D4AF37]/35 hover:text-white'
              }`}
              title="역번역 모드에서 물리 키보드 입력 자동 감지 ON/OFF"
            >
              <Keyboard className="h-3 w-3" />
              키보드 연동 {keyboardSyncEnabled ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setLayoutMode((prev) => (prev === 'qwerty' ? 'alpha' : 'qwerty'))}
            className="inline-flex items-center gap-1 rounded-lg border border-[#2F2342] bg-[#0D0A12] px-2.5 py-1.5 text-[11px] font-medium text-[#F3ECE1]/75 transition hover:border-[#D4AF37]/45 hover:text-[#F2D675]"
            title="QWERTY 물리 자판 배열 / A–Z 알파벳순 배열 전환"
          >
            <LayoutGrid className="h-3 w-3 text-[#D4AF37]" />
            {layoutMode === 'qwerty' ? 'QWERTY 배열' : 'A–Z 배열'}
          </button>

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
            {showLabels ? '힌트 켜짐' : '힌트 숨김'}
          </button>
        </div>
      </div>

      {/* 26 Alphabet Authentic Rune Keys: QWERTY (3 rows) or Alphabetical (2 rows) */}
      {layoutMode === 'qwerty' ? (
        <div className="space-y-1.5">
          {QWERTY_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              {row.map((letter) => renderRuneKeyButton(letter, true))}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
          {ALPHABET_KEYS.map((letter) => renderRuneKeyButton(letter, false))}
        </div>
      )}

      {/* Optional 0-9 Runic Numerals & German Umlaut/Eszett Row */}
      {showExtras && (
        <div className="mt-2.5 grid grid-cols-5 gap-1.5 border-t border-[#2F2342]/60 pt-2.5 sm:grid-cols-7 lg:grid-cols-[repeat(14,minmax(0,1fr))]">
          {[...DIGIT_KEYS, ...GERMAN_SPECIAL_KEYS].map((sym) => {
            const isPressed = activeKey === sym;
            return (
              <button
                key={sym}
                type="button"
                data-rune-key={sym}
                data-pressed={isPressed ? 'true' : 'false'}
                onClick={() => onKeyPress(sym)}
                title={`마녀문자 ${sym} 입력`}
                className={`group flex flex-col items-center justify-center rounded-xl border px-1 py-2 transition-all duration-100 ${
                  isPressed
                    ? 'scale-95 border-[#E11D48] bg-[#2D142C] ring-2 ring-[#D4AF37]/60 shadow-magenta'
                    : 'border-[#2F2342] bg-[#100B18] hover:-translate-y-0.5 hover:border-[#D4AF37]/70 hover:bg-[#1B1428]'
                }`}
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
                  <span
                    className={`mt-1 font-mono text-[10px] font-semibold ${
                      isPressed
                        ? 'text-white'
                        : 'text-[#D4AF37]/75 group-hover:text-[#F2D675]'
                    }`}
                  >
                    {sym}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Keyboard Action Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2F2342]/70 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSpace}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-1.5 text-xs font-medium transition ${
              activeKey === 'SPACE'
                ? 'scale-95 border-[#E11D48] bg-[#2D142C] text-white shadow-magenta'
                : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/80 hover:border-[#D4AF37]/50 hover:text-white'
            }`}
          >
            <Space className="h-3.5 w-3.5 text-[#D4AF37]" />
            띄어쓰기
            <kbd className="ml-0.5 hidden rounded border border-[#2F2342] bg-[#161120] px-1 py-0.5 font-mono text-[9px] text-[#D4AF37]/75 sm:inline">
              Space
            </kbd>
          </button>

          <button
            type="button"
            onClick={onBackspace}
            disabled={!hasReverseInput}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-35 ${
              activeKey === 'BACKSPACE'
                ? 'scale-95 border-[#E11D48] bg-[#2D142C] text-white shadow-magenta'
                : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/80 hover:border-[#D4AF37]/50 hover:text-white'
            }`}
          >
            <Delete className="h-3.5 w-3.5" />
            지우기
            <kbd className="ml-0.5 hidden rounded border border-[#2F2342] bg-[#161120] px-1 py-0.5 font-mono text-[9px] text-[#D4AF37]/75 sm:inline">
              ⌫
            </kbd>
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!hasReverseInput}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-35 ${
              activeKey === 'ESCAPE'
                ? 'scale-95 border-[#E11D48] bg-[#2D142C] text-white shadow-magenta'
                : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/70 hover:border-[#E11D48]/50 hover:text-white'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" />
            전체 지우기
            <kbd className="ml-0.5 hidden rounded border border-[#2F2342] bg-[#161120] px-1 py-0.5 font-mono text-[9px] text-[#D4AF37]/75 sm:inline">
              Esc
            </kbd>
          </button>
        </div>

        <button
          type="button"
          onClick={onDecode}
          disabled={!hasReverseInput}
          className={`inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-1.5 text-xs font-semibold text-white shadow-magenta transition hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-40 ${
            activeKey === 'ENTER' ? 'scale-95 ring-2 ring-[#F2D675]' : ''
          }`}
        >
          <Wand2 className="h-3.5 w-3.5" />
          입력된 문양 해독 및 번역
          <kbd className="ml-0.5 hidden rounded border border-white/25 bg-black/25 px-1 py-0.5 font-mono text-[9px] text-white/85 sm:inline">
            Enter
          </kbd>
        </button>
      </div>
    </section>
  );
}
