import React from 'react';
import { Globe2, Sparkles, Feather, Columns2, Cpu, Languages } from 'lucide-react';
import { RUNE_STYLE_META } from '../data/runeSvgPaths';

const STYLE_ORDER = ['archaic', 'modern', 'musical', 'latin'];

/**
 * Option D (Hybrid) Control Bar:
 *  - Authentic Witch Rune Script Selector: Archaic / Modern / Musical / Latin
 *  - Translation Language Mode: German (Canon) / English
 *  - Canon Mode (Strip spaces & punctuation)
 *  - German Special Chars Mode: AE/OE/UE/SS Digraphs vs Direct Ä/Ö/Ü/ß Glyphs
 *  - Hybrid Engine: Extracted Lossless SVG vs Native WOFF2/TTF Webfont + Handwritten Ink overlay
 */
export default function FontStyleToggle({
  targetLang,
  onTargetLangChange,
  compactMode,
  onCompactModeChange,
  runeStyle,
  onRuneStyleChange,
  handwrittenInk,
  onHandwrittenInkChange,
  renderEngine,
  onRenderEngineChange,
  preserveGermanSpecial,
  onPreserveGermanSpecialChange,
}) {
  const activeStyleMeta = RUNE_STYLE_META[runeStyle] || RUNE_STYLE_META.archaic;

  return (
    <section
      aria-label="원작 마녀문자 서체 및 번역 옵션"
      className="labyrinth-frame space-y-3.5 rounded-xl px-4 py-4 sm:px-5"
    >
      {/* Row 1: Authentic 4-Variant Witch Rune Script Selector */}
      <div className="flex flex-col gap-2 border-b border-[#2F2342]/80 pb-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#D4AF37]">
            <Sparkles className="h-3.5 w-3.5 text-[#E11D48]" />
            원작 마녀문자 서체 (4대 공식 체계)
          </span>
          <span className="text-[11px] text-[#F3ECE1]/55">{activeStyleMeta.description}</span>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#2F2342] bg-[#0D0A12] p-1 sm:grid-cols-4">
          {STYLE_ORDER.map((id) => {
            const meta = RUNE_STYLE_META[id];
            const isActive = runeStyle === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onRuneStyleChange(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#E11D48] text-white shadow-magenta'
                    : 'text-[#F3ECE1]/65 hover:bg-[#191226] hover:text-[#F3ECE1]'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Translation Mode, Canon Compact Mode, German Diacritics & Hybrid Engine */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. 번역 언어 모드 */}
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-[#D4AF37]/90">
            <Globe2 className="h-3.5 w-3.5 text-[#E11D48]" />
            번역 언어 모드
          </span>
          <div className="grid grid-cols-2 rounded-lg border border-[#2F2342] bg-[#0D0A12] p-1">
            <button
              type="button"
              onClick={() => onTargetLangChange('de')}
              className={`rounded-md px-2 py-1.5 text-xs font-medium transition-all ${
                targetLang === 'de'
                  ? 'bg-[#E11D48] text-white shadow-magenta'
                  : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
              }`}
            >
              독일어 (원작)
            </button>
            <button
              type="button"
              onClick={() => onTargetLangChange('en')}
              className={`rounded-md px-2 py-1.5 text-xs font-medium transition-all ${
                targetLang === 'en'
                  ? 'bg-[#E11D48] text-white shadow-magenta'
                  : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
              }`}
            >
              영어 (EN)
            </button>
          </div>
        </div>

        {/* 2. 원작 고증 모드 (공백·구두점 제거) */}
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-[#D4AF37]/90">
            <Columns2 className="h-3.5 w-3.5 text-[#E11D48]" />
            원작 결계 모드
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={compactMode}
            onClick={() => onCompactModeChange(!compactMode)}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-all ${
              compactMode
                ? 'border-[#D4AF37]/70 bg-[#D4AF37]/12 text-[#F2D675]'
                : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/70 hover:border-[#D4AF37]/35'
            }`}
          >
            <span className="font-medium">공백·구두점 제거</span>
            <span
              className={`relative ml-2 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                compactMode ? 'bg-[#E11D48]' : 'bg-[#2F2342]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#F3ECE1] transition-transform ${
                  compactMode ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {/* 3. 독일어 특수문자 표기 */}
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-[#D4AF37]/90">
            <Languages className="h-3.5 w-3.5 text-[#E11D48]" />
            독일어 특수문자 (ÄÖÜß)
          </span>
          <div className="grid grid-cols-2 rounded-lg border border-[#2F2342] bg-[#0D0A12] p-1">
            <button
              type="button"
              onClick={() => onPreserveGermanSpecialChange(false)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                !preserveGermanSpecial
                  ? 'border border-[#D4AF37]/50 bg-[#231934] text-[#F2D675]'
                  : 'text-[#F3ECE1]/60 hover:text-[#F3ECE1]'
              }`}
            >
              AE/OE/UE/SS
            </button>
            <button
              type="button"
              onClick={() => onPreserveGermanSpecialChange(true)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                preserveGermanSpecial
                  ? 'border border-[#D4AF37]/50 bg-[#231934] text-[#F2D675]'
                  : 'text-[#F3ECE1]/60 hover:text-[#F3ECE1]'
              }`}
            >
              전용 글리프 (Äß)
            </button>
          </div>
        </div>

        {/* 4. 하이브리드 렌더링 엔진 & 필기 잉크 */}
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-[#D4AF37]/90">
            <Cpu className="h-3.5 w-3.5 text-[#E11D48]" />
            하이브리드 렌더 · 잉크
          </span>
          <div className="flex items-center gap-1.5">
            <div className="grid flex-1 grid-cols-2 rounded-lg border border-[#2F2342] bg-[#0D0A12] p-1">
              <button
                type="button"
                onClick={() => onRenderEngineChange('svg')}
                title="MadokaRunes-2.0.ttf에서 opentype.js로 무손실 추출한 SVG 베지어 벡터"
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                  renderEngine === 'svg'
                    ? 'border border-[#D4AF37]/50 bg-[#231934] text-[#F2D675]'
                    : 'text-[#F3ECE1]/60 hover:text-[#F3ECE1]'
                }`}
              >
                SVG 벡터
              </button>
              <button
                type="button"
                onClick={() => onRenderEngineChange('webfont')}
                title="@font-face WOFF2/TTF 네이티브 웹폰트 직접 렌더링"
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-all ${
                  renderEngine === 'webfont'
                    ? 'border border-[#D4AF37]/50 bg-[#231934] text-[#F2D675]'
                    : 'text-[#F3ECE1]/60 hover:text-[#F3ECE1]'
                }`}
              >
                웹폰트
              </button>
            </div>

            <button
              type="button"
              onClick={() => onHandwrittenInkChange(!handwrittenInk)}
              title="원작 글리프 형태를 유지하며 거친 결계 필기 잉크 효과 적용"
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-all ${
                handwrittenInk
                  ? 'border-[#E11D48]/70 bg-[#2A1527] text-[#FB7185] shadow-magenta'
                  : 'border-[#2F2342] bg-[#0D0A12] text-[#F3ECE1]/65 hover:border-[#E11D48]/40 hover:text-[#F3ECE1]'
              }`}
            >
              <Feather className="h-3 w-3" />
              잉크
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
