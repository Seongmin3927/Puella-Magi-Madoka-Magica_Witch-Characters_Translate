import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X, Sparkles, ArrowUpRight, Keyboard } from 'lucide-react';
import { PRESET_PHRASES } from '../data/presetPhrases';
import { tokenizeRuneText } from '../utils/runeMapper';
import RuneGlyph from './RuneGlyph';

/**
 * Canon Witch Lore & Iconic Quotes Preset Modal (8 built-in entries)
 */
export default function LoreDictionaryModal({
  isOpen,
  onClose,
  onSelectPreset,
  onLoadToDecoder,
  runeStyle = 'archaic',
  renderEngine = 'svg',
  handwrittenInk = false,
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'witch' | 'quote'
  const [query, setQuery] = useState('');

  const filteredPhrases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRESET_PHRASES.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.epithet && item.epithet.toLowerCase().includes(q)) ||
        item.koreanTitle.toLowerCase().includes(q) ||
        item.koreanMeaning.toLowerCase().includes(q) ||
        item.lore.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lore-modal-title"
      onClick={onClose}
    >
      <div
        className="labyrinth-frame flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 bg-[#130D1D] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4AF37]/40 bg-[#E11D48]/15 text-[#F2D675]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="lore-modal-title"
                className="font-display text-lg font-bold tracking-wide text-[#F3ECE1]"
              >
                마녀 도감 &amp; 작중 명대사 프리셋
              </h2>
              <p className="text-xs text-[#F3ECE1]/60">
                클릭 한 번으로 원작 마녀 이명과 결계 문구를 입력창에 불러올 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#2F2342] p-2 text-[#F3ECE1]/70 transition hover:border-[#E11D48]/60 hover:text-white"
            aria-label="도감 닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 border-b border-[#2F2342]/80 bg-[#110C1A] px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: `전체 (${PRESET_PHRASES.length})` },
              {
                id: 'witch',
                label: `마녀 (${PRESET_PHRASES.filter((p) => p.category === 'witch').length})`,
              },
              {
                id: 'quote',
                label: `명대사 (${PRESET_PHRASES.filter((p) => p.category === 'quote').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  filter === tab.id
                    ? 'bg-[#E11D48] text-white shadow-magenta'
                    : 'border border-[#2F2342] bg-[#181224] text-[#F3ECE1]/70 hover:border-[#D4AF37]/40 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D4AF37]/70" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="마녀 이름, 이명, 한국어 검색..."
              className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] py-1.5 pl-8 pr-3 text-xs text-[#F3ECE1] placeholder-[#F3ECE1]/35 focus:border-[#D4AF37]/60 focus:outline-none"
            />
          </div>
        </div>

        {/* Preset Cards */}
        <div className="grid grid-cols-1 gap-3.5 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
          {filteredPhrases.map((item) => {
            const previewText = item.epithet || item.name;
            const { tokens } = tokenizeRuneText(previewText, { compact: true, runeStyle });
            const previewTokens = tokens.slice(0, 14);

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-xl border border-[#2F2342] bg-[#151020]/90 p-4 transition-all hover:border-[#D4AF37]/55 hover:bg-[#1A1328]"
              >
                <div>
                  {/* Top meta */}
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        borderColor: `${item.accent}66`,
                        color: item.accent,
                        backgroundColor: `${item.accent}18`,
                      }}
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {item.category === 'witch' ? 'WITCH CARD' : 'BARRIER QUOTE'}
                    </span>
                    <span className="text-[11px] text-[#F3ECE1]/45">{item.episode}</span>
                  </div>

                  {/* Korean Title & German Original */}
                  <h3 className="font-serif text-base font-bold text-[#F3ECE1]">
                    {item.koreanTitle}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-[#D4AF37]">
                    {item.name}
                    {item.epithet ? ` / ${item.epithet}` : ''}
                  </p>

                  {/* Live Miniature Rune Preview */}
                  <div className="my-3 flex flex-wrap items-center gap-0.5 rounded-lg border border-[#2F2342]/90 bg-[#0B0810] px-3 py-2.5">
                    {previewTokens.map((tok) => (
                      <RuneGlyph
                        key={tok.id}
                        char={tok.char}
                        runeStyle={runeStyle}
                        renderEngine={renderEngine}
                        handwrittenInk={handwrittenInk}
                        height={24}
                        showHint={false}
                      />
                    ))}
                    {tokens.length > 14 && (
                      <span className="ml-1 font-mono text-[10px] text-[#D4AF37]/60">…</span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[#F3ECE1]/65">{item.lore}</p>
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#2F2342]/70 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPreset({
                        text: item.epithet ? `${item.name} ${item.epithet}` : item.name,
                        koreanMeaning: item.koreanMeaning,
                        germanOriginal: item.germanOriginal,
                        title: item.koreanTitle,
                      });
                      onClose();
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                  >
                    전체 불러오기
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  {item.epithet && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPreset({
                            text: item.name,
                            koreanMeaning: item.koreanTitle,
                            germanOriginal: item.name,
                            title: item.koreanTitle,
                          });
                          onClose();
                        }}
                        className="rounded-lg border border-[#D4AF37]/35 bg-[#0D0A12] px-2.5 py-1.5 text-[11px] text-[#F2D675] transition hover:border-[#D4AF37]"
                      >
                        이름만
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPreset({
                            text: item.epithet,
                            koreanMeaning: item.koreanMeaning,
                            germanOriginal: item.epithet,
                            title: item.koreanTitle,
                          });
                          onClose();
                        }}
                        className="rounded-lg border border-[#D4AF37]/35 bg-[#0D0A12] px-2.5 py-1.5 text-[11px] text-[#F2D675] transition hover:border-[#D4AF37]"
                      >
                        이명만
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    title="마녀문자 역번역 입력창으로 보내기"
                    onClick={() => {
                      onLoadToDecoder(item.epithet || item.name);
                      onClose();
                    }}
                    className="rounded-lg border border-[#2F2342] bg-[#0D0A12] p-1.5 text-[#F3ECE1]/65 transition hover:border-[#E11D48]/60 hover:text-[#FB7185]"
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}

          {filteredPhrases.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-[#F3ECE1]/50">
              검색어와 일치하는 마녀 도감 항목이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
