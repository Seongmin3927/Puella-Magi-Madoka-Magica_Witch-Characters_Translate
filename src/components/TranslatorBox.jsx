import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Eraser,
  Eye,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Wand2,
  AlertTriangle,
  Delete,
  KeyRound,
} from 'lucide-react';
import RuneGlyph from './RuneGlyph';
import { RUNE_STYLE_META } from '../data/runeSvgPaths';
import {
  containsKorean,
  countRunes,
  exportRunesToPng,
  groupRunesByMeaning,
  normalizeToRuneText,
} from '../utils/runeMapper';
import { MAX_FORWARD_LENGTH, MAX_REVERSE_LENGTH } from '../utils/geminiTranslator';

/**
 * Bidirectional Translator Box (Option D Hybrid Authentic Witch Runes)
 */
export default function TranslatorBox({
  direction,
  onDirectionChange,
  targetLang,
  compactMode,
  runeStyle,
  renderEngine,
  handwrittenInk,
  preserveGermanSpecial,
  // Forward state
  forwardInput,
  onForwardInputChange,
  forwardResult,
  isForwardLoading,
  onRunForwardTranslate,
  onClearForward,
  // Reverse state
  reverseInput,
  onReverseInputChange,
  reverseResult,
  isReverseLoading,
  onRunReverseDecode,
  onReverseBackspace,
  onClearReverse,
  // Modals & AI Provider
  aiProvider = 'omniroute',
  aiModelLabel = 'auto',
  onOpenLoreModal,
  onOpenApiModal,
}) {
  const [copiedField, setCopiedField] = useState(null);
  const [pngBgTheme, setPngBgTheme] = useState('barrier'); // 'barrier' | 'transparent'
  const [exportMessage, setExportMessage] = useState('');

  const isForward = direction === 'encode';
  const inputHasKorean = containsKorean(forwardInput);
  const styleMeta = RUNE_STYLE_META[runeStyle] || RUNE_STYLE_META.archaic;

  // Source text for runes: prefer original German (with Ä/Ö/Ü/ß) when direct German glyph mode is active
  const rawForwardRuneSource =
    preserveGermanSpecial && forwardResult.translatedOriginal
      ? forwardResult.translatedOriginal
      : forwardResult.runeAlphabet || '';

  const {
    normalized: displayLatin,
    clauses: forwardClauses,
    totalRunes: forwardRuneCount,
  } = groupRunesByMeaning(rawForwardRuneSource, {
    compact: compactMode,
    runeStyle,
    preserveGermanSpecial,
  });

  const {
    normalized: reverseNormalized,
    clauses: reverseClauses,
    totalRunes: reverseRuneCount,
  } = groupRunesByMeaning(reverseInput, {
    compact: false,
    runeStyle,
    preserveGermanSpecial: true,
  });

  const handleCopy = async (text, fieldId) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleExportPng = () => {
    const sourceText = isForward ? rawForwardRuneSource : reverseInput;
    if (!sourceText || countRunes(sourceText, { preserveGermanSpecial }) === 0) return;

    try {
      exportRunesToPng({
        text: sourceText,
        decodedLatin: isForward ? displayLatin : reverseNormalized,
        koreanMeaning: isForward
          ? forwardResult.koreanMeaning || (inputHasKorean ? forwardInput : '')
          : reverseResult.koreanTranslation || '',
        runeStyle,
        handwrittenInk,
        compactMode: isForward ? compactMode : false,
        preserveGermanSpecial: isForward ? preserveGermanSpecial : true,
        bgTheme: pngBgTheme,
      });
      setExportMessage(
        pngBgTheme === 'transparent'
          ? '투명 배경 PNG를 저장했습니다.'
          : '결계 테마 PNG를 저장했습니다.'
      );
      setTimeout(() => setExportMessage(''), 2600);
    } catch (err) {
      setExportMessage(err.message || 'PNG 저장 중 오류가 발생했습니다.');
      setTimeout(() => setExportMessage(''), 3000);
    }
  };

  const handleForwardKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunForwardTranslate();
    }
  };

  return (
    <section className="labyrinth-frame overflow-hidden rounded-2xl">
      {/* Direction Switch Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/25 bg-[#130D1D]/95 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-1.5 rounded-xl border border-[#2F2342] bg-[#0D0A12] p-1">
          <button
            type="button"
            onClick={() => onDirectionChange('encode')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
              isForward
                ? 'bg-[#E11D48] text-white shadow-magenta'
                : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            한/영/독 → 마녀문자
          </button>

          <button
            type="button"
            onClick={() => onDirectionChange(isForward ? 'decode' : 'encode')}
            title="번역 방향 전환"
            className="rounded-md p-1.5 text-[#D4AF37]/75 transition hover:bg-[#1C1528] hover:text-[#F2D675]"
            aria-label="번역 방향 전환"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDirectionChange('decode')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
              !isForward
                ? 'bg-[#E11D48] text-white shadow-magenta'
                : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            마녀문자 → 한/영 역번역
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenLoreModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-2 text-xs font-semibold text-[#F2D675] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/20"
        >
          <BookOpen className="h-3.5 w-3.5" />
          마녀 도감 프리셋 (8종)
        </button>
      </div>

      {/* MODE A: FORWARD TRANSLATION */}
      {isForward ? (
        <div className="grid grid-cols-1 divide-y divide-[#2F2342]/80 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Pane: Input */}
          <div className="flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <label
                  htmlFor="forward-text-input"
                  className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
                >
                  원문 입력 (한국어 · 영어 · 독일어)
                </label>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    inputHasKorean
                      ? 'border border-[#E11D48]/50 bg-[#E11D48]/15 text-[#FB7185]'
                      : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {inputHasKorean
                    ? aiProvider === 'server'
                      ? `무료 번역 서버 → ${targetLang === 'de' ? '독일어' : '영어'}`
                      : aiProvider === 'omniroute'
                        ? `OmniRoute (${aiModelLabel}) → ${targetLang === 'de' ? '독일어' : '영어'}`
                        : `Gemini AI → ${targetLang === 'de' ? '독일어' : '영어'}`
                    : '오프라인 즉시 치환'}
                </span>
              </div>

              <textarea
                id="forward-text-input"
                rows={5}
                maxLength={MAX_FORWARD_LENGTH}
                value={forwardInput}
                onChange={(e) => onForwardInputChange(e.target.value.slice(0, MAX_FORWARD_LENGTH))}
                onKeyDown={handleForwardKeyDown}
                placeholder="예: 구제의 마녀 / DIE ERMÄßIGUNGSHEXE / PROLOG IM HIMMEL"
                className="w-full resize-none rounded-xl border border-[#2F2342] bg-[#0D0A12] p-3.5 font-sans text-sm leading-relaxed text-[#F3ECE1] placeholder-[#F3ECE1]/30 transition focus:border-[#D4AF37]/65 focus:outline-none"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#F3ECE1]/50">
                <span>
                  {preserveGermanSpecial
                    ? '독일어 전용 글리프(Ä·Ö·Ü·ß) 직접 출력 활성'
                    : '독일어 특수문자 자동 치환: Ä→AE · Ö→OE · Ü→UE · ß→SS'}
                </span>
                <span className="font-mono text-[#D4AF37]/75">
                  {forwardInput.length}/{MAX_FORWARD_LENGTH} · Ctrl+Enter
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-[#F3ECE1]/45">
                ※ 개인정보·비밀번호 등 민감한 정보는 입력하지 마세요 (한국어 번역 시 외부 AI API로 전송됩니다).
              </p>
            </div>

            {/* Action Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isForwardLoading || !forwardInput.trim()}
                onClick={onRunForwardTranslate}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white shadow-magenta transition hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isForwardLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    결계 문자 번역 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {inputHasKorean
                      ? `${targetLang === 'de' ? '독일어' : '영어'} 번역 및 마녀문자 변환`
                      : '마녀문자 변환'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClearForward}
                disabled={!forwardInput}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2F2342] bg-[#0D0A12] px-3.5 py-2.5 text-xs font-medium text-[#F3ECE1]/70 transition hover:border-[#D4AF37]/45 hover:text-white disabled:opacity-35"
              >
                <Eraser className="h-3.5 w-3.5" />
                지우기
              </button>
            </div>

            {/* Status / API Error Notice */}
            {forwardResult.error && (
              <div className="mt-3.5 rounded-xl border border-[#E11D48]/50 bg-[#E11D48]/10 p-3 text-xs leading-relaxed text-[#FDA4AF]">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
                  <div className="flex-1">
                    <p>{forwardResult.error}</p>
                    {forwardResult.requiresApiKey && (
                      <button
                        type="button"
                        onClick={onOpenApiModal}
                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/50 bg-[#0D0A12] px-2.5 py-1 text-[11px] font-semibold text-[#F2D675] hover:border-[#D4AF37]"
                      >
                        <KeyRound className="h-3 w-3" />
                        AI 번역 연결 설정 열기
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!forwardResult.error && forwardResult.notice && (
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#D4AF37]/85">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
                {forwardResult.notice}
              </p>
            )}
          </div>

          {/* Right Pane: Witch Rune Stage & Decoded Latin */}
          <div className="flex flex-col justify-between p-5 lg:col-span-7">
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  원작 마녀문자 출력 · {styleMeta.label}
                  {handwrittenInk ? ' + 잉크' : ''} ({renderEngine === 'svg' ? 'SVG' : 'WOFF2'})
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#F3ECE1]/55">
                  <Eye className="h-3 w-3 text-[#D4AF37]" />
                  문양 위에 마우스를 올리면 알파벳 힌트 표시
                </span>
              </div>

              {/* Barrier Rune Canvas (grouped by semantic clauses & intact words) */}
              <div className="barrier-stage relative flex min-h-[205px] flex-col items-center justify-center gap-y-3.5 rounded-xl border border-[#D4AF37]/30 px-5 py-7">
                {forwardRuneCount > 0 ? (
                  forwardClauses.map((clause) => (
                    <div
                      key={clause.id}
                      className={`flex max-w-full flex-wrap items-center justify-center ${
                        compactMode ? 'gap-x-0.5 gap-y-2.5' : 'gap-x-5 gap-y-3'
                      }`}
                    >
                      {clause.words.map((word) => {
                        const isMegaWord = word.tokens.length > 14;
                        return (
                          <span
                            key={word.id}
                            className={`inline-flex items-center justify-center ${
                              isMegaWord ? 'flex-wrap gap-y-2' : 'flex-nowrap'
                            } ${compactMode ? 'gap-x-0.5' : 'gap-x-1'}`}
                          >
                            {word.tokens.map((tok) => (
                              <RuneGlyph
                                key={tok.id}
                                char={tok.char}
                                runeStyle={runeStyle}
                                renderEngine={renderEngine}
                                handwrittenInk={handwrittenInk}
                                height={compactMode ? 46 : isMegaWord ? 46 : 52}
                                showHint={true}
                              />
                            ))}
                          </span>
                        );
                      })}
                    </div>
                  ))
                ) : (
                  <div className="text-center">
                    <p className="font-display text-sm tracking-widest text-[#D4AF37]/60">
                      ✦ LABYRINTH AWAITING INSCRIPTION ✦
                    </p>
                    <p className="mt-1.5 text-xs text-[#F3ECE1]/40">
                      왼쪽에 문구를 입력하거나 상단의 마녀 도감 프리셋을 선택해 보세요.
                    </p>
                  </div>
                )}
              </div>

              {/* Decoded Alphabet & Meaning Breakdown */}
              <div className="mt-4 space-y-2.5 rounded-xl border border-[#2F2342] bg-[#0F0B17] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]/80">
                      해독된 알파벳 원문 {compactMode ? '(원작 고증 일렬 표기)' : '(정규화 표기)'}
                    </span>
                    <p className="mt-1 break-all font-mono text-sm font-semibold tracking-wider text-[#F2D675]">
                      {displayLatin || '—'}
                    </p>
                  </div>
                  {displayLatin && (
                    <button
                      type="button"
                      onClick={() => handleCopy(displayLatin, 'latin')}
                      className="shrink-0 rounded-lg border border-[#2F2342] bg-[#161120] p-2 text-[#F3ECE1]/70 transition hover:border-[#D4AF37]/50 hover:text-[#F2D675]"
                      title="알파벳 원문 복사"
                    >
                      {copiedField === 'latin' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {(forwardResult.translatedOriginal &&
                  forwardResult.translatedOriginal.toUpperCase() !== displayLatin) ||
                forwardResult.koreanMeaning ? (
                  <div className="grid grid-cols-1 gap-2 border-t border-[#2F2342]/70 pt-2.5 sm:grid-cols-2">
                    {forwardResult.translatedOriginal && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#F3ECE1]/45">
                          원어 표기 (독일어/영어)
                        </span>
                        <p className="mt-0.5 text-xs text-[#F3ECE1]/85">
                          {forwardResult.translatedOriginal}
                        </p>
                      </div>
                    )}
                    {forwardResult.koreanMeaning && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#F3ECE1]/45">
                          한국어 뜻
                        </span>
                        <p className="mt-0.5 text-xs text-[#F3ECE1]/90">
                          {forwardResult.koreanMeaning}
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}

                {forwardResult.note && (
                  <p className="border-t border-[#2F2342]/60 pt-2 text-[11px] text-[#F3ECE1]/55">
                    ※ {forwardResult.note}
                  </p>
                )}
              </div>
            </div>

            {/* PNG Export Toolbar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#2F2342]/70 pt-3.5">
              <div className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-[#D4AF37]/80" />
                <span className="text-xs text-[#F3ECE1]/65">이미지 배경:</span>
                <div className="inline-flex rounded-lg border border-[#2F2342] bg-[#0D0A12] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPngBgTheme('barrier')}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      pngBgTheme === 'barrier'
                        ? 'bg-[#251A36] text-[#F2D675]'
                        : 'text-[#F3ECE1]/55 hover:text-[#F3ECE1]'
                    }`}
                  >
                    결계 테마
                  </button>
                  <button
                    type="button"
                    onClick={() => setPngBgTheme('transparent')}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      pngBgTheme === 'transparent'
                        ? 'bg-[#251A36] text-[#F2D675]'
                        : 'text-[#F3ECE1]/55 hover:text-[#F3ECE1]'
                    }`}
                  >
                    투명 배경
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {exportMessage && (
                  <span className="text-[11px] text-emerald-300">{exportMessage}</span>
                )}
                <button
                  type="button"
                  disabled={forwardRuneCount === 0}
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/55 bg-[#D4AF37]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F2D675] transition hover:bg-[#D4AF37]/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  PNG 이미지 저장
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* MODE B: REVERSE DECODING */
        <div className="grid grid-cols-1 divide-y divide-[#2F2342]/80 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Pane: Accumulated Runes Input */}
          <div className="flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  입력된 마녀문자 열 ({styleMeta.shortLabel})
                </span>
                <span className="font-mono text-[11px] text-[#F3ECE1]/50">
                  {countRunes(reverseInput, { preserveGermanSpecial: true })}/{MAX_REVERSE_LENGTH} 글자
                </span>
              </div>

              <div className="barrier-stage flex min-h-[152px] flex-col items-center justify-center gap-y-2.5 rounded-xl border border-[#D4AF37]/30 px-4 py-5">
                {reverseRuneCount > 0 ? (
                  reverseClauses.map((clause) => (
                    <div
                      key={clause.id}
                      className="flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2.5"
                    >
                      {clause.words.map((word) => (
                        <span
                          key={word.id}
                          className={`inline-flex items-center justify-center gap-x-1 ${
                            word.tokens.length > 14 ? 'flex-wrap gap-y-1.5' : 'flex-nowrap'
                          }`}
                        >
                          {word.tokens.map((tok) => (
                            <RuneGlyph
                              key={tok.id}
                              char={tok.char}
                              runeStyle={runeStyle}
                              renderEngine={renderEngine}
                              handwrittenInk={handwrittenInk}
                              height={42}
                              showHint={true}
                            />
                          ))}
                        </span>
                      ))}
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-[#F3ECE1]/40">
                    아래의 마녀문자 가상 키보드에서 원작 문양을 클릭하면 여기에 누적됩니다.
                  </p>
                )}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="reverse-latin-input"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]/80"
                >
                  누적 알파벳 문자열 (직접 편집 가능)
                </label>
                <input
                  id="reverse-latin-input"
                  type="text"
                  maxLength={MAX_REVERSE_LENGTH}
                  value={reverseInput}
                  onChange={(e) =>
                    onReverseInputChange(
                      normalizeToRuneText(e.target.value.slice(0, MAX_REVERSE_LENGTH), {
                        compact: false,
                        preserveGermanSpecial: true,
                      })
                    )
                  }
                  placeholder="예: DIEERMAESSIGUNGSHEXE"
                  className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-2 font-mono text-sm tracking-widest text-[#F2D675] placeholder-[#F3ECE1]/25 focus:border-[#D4AF37]/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isReverseLoading || !reverseInput.trim()}
                onClick={onRunReverseDecode}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white shadow-magenta transition hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isReverseLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    띄어쓰기 복원 및 해독 중...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    해독 및 번역
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReverseBackspace}
                disabled={!reverseInput}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2F2342] bg-[#0D0A12] px-3 py-2.5 text-xs text-[#F3ECE1]/75 transition hover:border-[#D4AF37]/45 hover:text-white disabled:opacity-35"
                title="마지막 문자 지우기"
              >
                <Delete className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onClearReverse}
                disabled={!reverseInput}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2F2342] bg-[#0D0A12] px-3 py-2.5 text-xs text-[#F3ECE1]/75 transition hover:border-[#E11D48]/50 hover:text-white disabled:opacity-35"
              >
                <Eraser className="h-3.5 w-3.5" />
                초기화
              </button>
            </div>
          </div>

          {/* Right Pane: Decoded Output */}
          <div className="flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                  해독 및 역번역 결과
                </span>
                {reverseResult.detectedLanguage && (
                  <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#F2D675]">
                    {reverseResult.detectedLanguage}
                  </span>
                )}
              </div>

              {reverseResult.error ? (
                <div className="rounded-xl border border-[#E11D48]/50 bg-[#E11D48]/10 p-4 text-xs text-[#FDA4AF]">
                  <p>{reverseResult.error}</p>
                </div>
              ) : reverseResult.restoredText ? (
                <div className="space-y-3 rounded-xl border border-[#2F2342] bg-[#0F0B17] p-4">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#D4AF37]/80">
                      복원된 원문 (띄어쓰기 · 움라우트 복원)
                    </span>
                    <p className="mt-1 font-serif text-base font-bold text-[#F2D675]">
                      {reverseResult.restoredText}
                    </p>
                  </div>

                  {reverseResult.koreanTranslation && (
                    <div className="border-t border-[#2F2342]/70 pt-3">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-[#FB7185]">
                        한국어 번역
                      </span>
                      <p className="mt-1 text-base font-semibold text-[#F3ECE1]">
                        {reverseResult.koreanTranslation}
                      </p>
                    </div>
                  )}

                  {reverseResult.englishTranslation && (
                    <div className="border-t border-[#2F2342]/70 pt-3">
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-[#F3ECE1]/55">
                        English Translation
                      </span>
                      <p className="mt-1 text-sm text-[#F3ECE1]/85">
                        {reverseResult.englishTranslation}
                      </p>
                    </div>
                  )}

                  {reverseResult.note && (
                    <div className="border-t border-[#2F2342]/70 pt-2.5 text-xs leading-relaxed text-[#F3ECE1]/65">
                      {reverseResult.note}
                      {reverseResult.requiresApiKey && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={onOpenApiModal}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/50 bg-[#0D0A12] px-2.5 py-1 text-[11px] font-semibold text-[#F2D675] hover:border-[#D4AF37]"
                          >
                            <KeyRound className="h-3 w-3" />
                            AI 번역 연결 설정 열기
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-[#2F2342] bg-[#0B0810]/70 p-6 text-center">
                  <Wand2 className="mb-2 h-6 w-6 text-[#D4AF37]/45" />
                  <p className="text-xs leading-relaxed text-[#F3ECE1]/50">
                    하단 가상 키보드로 원작 마녀문자를 조합한 뒤
                    <br />
                    <strong className="text-[#F2D675]">[해독 및 번역]</strong> 버튼을 누르면
                    띄어쓰기를 복원하고 한국어·영어로 번역합니다.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#2F2342]/70 pt-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-[#F3ECE1]/55">
                <span>작중 원전 문구는 오프라인에서도 즉시 해독됩니다.</span>
              </div>
              <button
                type="button"
                disabled={reverseRuneCount === 0}
                onClick={handleExportPng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/12 px-3 py-1.5 text-xs font-semibold text-[#F2D675] transition hover:bg-[#D4AF37]/25 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                PNG 저장
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
