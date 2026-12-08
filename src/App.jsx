import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  X,
  CheckCircle2,
  ShieldAlert,
  Radio,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Trash2,
  Server,
} from 'lucide-react';
import FontStyleToggle from './components/FontStyleToggle';
import TranslatorBox from './components/TranslatorBox';
import RuneKeyboard from './components/RuneKeyboard';
import LoreDictionaryModal from './components/LoreDictionaryModal';
import RuneGlyph from './components/RuneGlyph';
import { useRuneKeyboardSync } from './hooks/useRuneKeyboardSync';
import { containsKorean } from './utils/runeMapper';
import {
  clearAiConfig,
  decodeRunesToLanguage,
  getAiConfig,
  MAX_REVERSE_LENGTH,
  saveAiConfig,
  testOmniRouteConnection,
  testServerProxyConnection,
  translateToRunes,
  validateEndpointUrl,
} from './utils/geminiTranslator';

const INITIAL_INPUT = 'DIE ERMÄßIGUNGSHEXE';
const IS_DEV = Boolean(import.meta.env.DEV);

export default function App() {
  // Core Option D (Hybrid Authentic Witch Runes) controls
  const [direction, setDirection] = useState('encode');
  const [targetLang, setTargetLang] = useState('de');
  const [compactMode, setCompactMode] = useState(false);
  const [runeStyle, setRuneStyle] = useState('archaic');
  const [renderEngine, setRenderEngine] = useState('svg');
  const [handwrittenInk, setHandwrittenInk] = useState(false);
  const [preserveGermanSpecial, setPreserveGermanSpecial] = useState(false);
  const [keyboardSyncEnabled, setKeyboardSyncEnabled] = useState(true);

  // Forward (Encode) state
  const [forwardInput, setForwardInput] = useState(INITIAL_INPUT);
  const [forwardResult, setForwardResult] = useState({
    sourceText: INITIAL_INPUT,
    translatedOriginal: 'DIE ERMÄßIGUNGSHEXE',
    runeAlphabet: 'DIE ERMAESSIGUNGSHEXE',
    koreanMeaning: '구제의 마녀 (성질: 자비)',
    note: '',
    notice: '작중 원전 일치 (크림힐트 그레트헨 · 구제의 마녀)',
    error: '',
    requiresApiKey: false,
  });
  const [isForwardLoading, setIsForwardLoading] = useState(false);

  // Reverse (Decode) state
  const [reverseInput, setReverseInput] = useState('');
  const [reverseResult, setReverseResult] = useState({
    rawRunes: '',
    restoredText: '',
    detectedLanguage: '',
    koreanTranslation: '',
    englishTranslation: '',
    note: '',
    error: '',
    requiresApiKey: false,
  });
  const [isReverseLoading, setIsReverseLoading] = useState(false);

  // Modals & AI Provider state (Server Proxy / OmniRoute / Gemini BYOK)
  const [isLoreOpen, setIsLoreOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState(() => getAiConfig());
  const [draftConfig, setDraftConfig] = useState(() => getAiConfig());
  const [settingsError, setSettingsError] = useState('');

  // Live provider health status
  const [providerStatus, setProviderStatus] = useState({
    checking: false,
    connected: false,
    models: [],
    error: '',
  });

  // Automatically probe active provider on startup / config change
  useEffect(() => {
    let cancelled = false;

    if (aiConfig.provider === 'omniroute') {
      testOmniRouteConnection({
        baseUrl: aiConfig.omnirouteUrl,
        apiKey: aiConfig.omnirouteApiKey,
      }).then((res) => {
        if (cancelled) return;
        setProviderStatus({
          checking: false,
          connected: res.ok,
          models: res.models || [],
          error: res.error || '',
        });
      });
    } else if (aiConfig.provider === 'server') {
      testServerProxyConnection().then((res) => {
        if (cancelled) return;
        setProviderStatus({
          checking: false,
          connected: res.ok,
          models: [],
          error: res.error || '',
        });
      });
    } else {
      setProviderStatus({
        checking: false,
        connected: Boolean(aiConfig.geminiApiKey),
        models: [],
        error: '',
      });
    }

    return () => {
      cancelled = true;
    };
  }, [
    aiConfig.provider,
    aiConfig.omnirouteUrl,
    aiConfig.omnirouteApiKey,
    aiConfig.geminiApiKey,
  ]);

  // Instant offline conversion when typing non-Korean (English / German) text
  useEffect(() => {
    const trimmed = forwardInput.trim();
    if (!trimmed) {
      setForwardResult({
        sourceText: '',
        translatedOriginal: '',
        runeAlphabet: '',
        koreanMeaning: '',
        note: '',
        notice: '',
        error: '',
        requiresApiKey: false,
      });
      return;
    }

    if (!containsKorean(trimmed)) {
      let cancelled = false;
      translateToRunes({ text: trimmed, targetLang }).then((res) => {
        if (!cancelled) {
          setForwardResult({
            ...res,
            error: res.error || '',
          });
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [forwardInput, targetLang]);

  const handleRunForwardTranslate = async () => {
    if (!forwardInput.trim()) return;
    setIsForwardLoading(true);
    try {
      const res = await translateToRunes({
        text: forwardInput,
        targetLang,
      });
      setForwardResult({
        ...res,
        error: res.error || '',
      });
    } catch (err) {
      setForwardResult((prev) => ({
        ...prev,
        error: `AI 번역 호출에 실패했습니다: ${err?.message || '알 수 없는 오류'}`,
      }));
    } finally {
      setIsForwardLoading(false);
    }
  };

  const handleRunReverseDecode = async (overrideInput) => {
    const targetInput = typeof overrideInput === 'string' ? overrideInput : reverseInput;
    if (!targetInput.trim()) return;
    setDirection('decode');
    setIsReverseLoading(true);
    try {
      const res = await decodeRunesToLanguage({ runeInput: targetInput });
      setReverseResult({
        ...res,
        error: '',
      });
    } catch (err) {
      setReverseResult((prev) => ({
        ...prev,
        error: `역번역 API 호출에 실패했습니다: ${err?.message || '알 수 없는 오류'}`,
      }));
    } finally {
      setIsReverseLoading(false);
    }
  };

  const handleSelectPreset = ({ text, koreanMeaning, germanOriginal, title }) => {
    setDirection('encode');
    setForwardInput(text);
    setForwardResult({
      sourceText: text,
      translatedOriginal: germanOriginal || text,
      runeAlphabet: text,
      koreanMeaning: koreanMeaning || '',
      note: '',
      notice: `마녀 도감 프리셋 로드됨 (${title})`,
      error: '',
      requiresApiKey: false,
    });
  };

  const handleLoadToDecoder = (runeText) => {
    const safe = (runeText || '').slice(0, MAX_REVERSE_LENGTH);
    setDirection('decode');
    setReverseInput(safe);
    handleRunReverseDecode(safe);
  };

  const handleRuneKeyPress = (char) => {
    if (direction !== 'decode') {
      setDirection('decode');
    }
    setReverseInput((prev) =>
      prev.length >= MAX_REVERSE_LENGTH ? prev : `${prev}${char}`
    );
  };

  const handleRuneSpace = () => {
    if (direction !== 'decode') {
      setDirection('decode');
    }
    setReverseInput((prev) => {
      if (!prev || prev.endsWith(' ') || prev.length >= MAX_REVERSE_LENGTH) return prev;
      return `${prev} `;
    });
  };

  const handleRuneBackspace = () => {
    setReverseInput((prev) => prev.slice(0, -1));
  };

  const handleClearReverse = () => {
    setReverseInput('');
    setReverseResult({
      rawRunes: '',
      restoredText: '',
      detectedLanguage: '',
      koreanTranslation: '',
      englishTranslation: '',
      note: '',
      error: '',
      requiresApiKey: false,
    });
  };

  // Real-time physical keyboard <-> Witch Rune sync in decode mode
  const { activeKey } = useRuneKeyboardSync({
    enabled:
      direction === 'decode' &&
      keyboardSyncEnabled &&
      !isLoreOpen &&
      !isApiModalOpen,
    onRuneKey: handleRuneKeyPress,
    onSpace: handleRuneSpace,
    onBackspace: handleRuneBackspace,
    onClear: handleClearReverse,
    onDecode: () => handleRunReverseDecode(),
  });

  const handleOpenSettings = () => {
    const latest = getAiConfig();
    setDraftConfig(latest);
    setSettingsError('');
    setIsApiModalOpen(true);
  };

  const handleTestDraftProvider = async () => {
    setSettingsError('');
    setProviderStatus((prev) => ({ ...prev, checking: true, error: '' }));

    if (draftConfig.provider === 'server') {
      const res = await testServerProxyConnection();
      setProviderStatus({
        checking: false,
        connected: res.ok,
        models: [],
        error: res.error || '',
      });
      return;
    }

    const res = await testOmniRouteConnection({
      baseUrl: draftConfig.omnirouteUrl,
      apiKey: draftConfig.omnirouteApiKey,
    });
    setProviderStatus({
      checking: false,
      connected: res.ok,
      models: res.models || [],
      error: res.error || '',
    });
    if (res.ok && res.models?.length > 0 && !draftConfig.omnirouteModel) {
      setDraftConfig((prev) => ({ ...prev, omnirouteModel: res.models[0] }));
    }
  };

  const handleSaveAiSettings = (e) => {
    e.preventDefault();
    setSettingsError('');

    if (draftConfig.provider === 'omniroute') {
      const check = validateEndpointUrl(draftConfig.omnirouteUrl);
      if (!check.valid) {
        setSettingsError(check.error);
        return;
      }
    }

    const saved = saveAiConfig(draftConfig);
    setAiConfig(saved);
    setIsApiModalOpen(false);
  };

  const handleResetSavedKeys = () => {
    const reset = clearAiConfig();
    setAiConfig(reset);
    setDraftConfig(reset);
    setSettingsError('');
  };

  const isConnectedBadge = providerStatus.connected;

  const headerStatusLabel =
    aiConfig.provider === 'server'
      ? isConnectedBadge
        ? '무료 번역 서버 연결됨'
        : 'AI 번역 연결 설정'
      : aiConfig.provider === 'omniroute'
        ? isConnectedBadge
          ? `OmniRoute 연결됨 (${aiConfig.omnirouteModel})`
          : 'OmniRoute 연결 설정'
        : aiConfig.geminiApiKey
          ? 'Gemini AI 연결됨'
          : 'AI 번역 연결 설정';

  return (
    <div className="labyrinth-backdrop min-h-screen pb-14 text-[#F3ECE1]">
      {/* Top Baroque Accent Ribbon */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0D0A12] via-[#E11D48] to-[#D4AF37]" />

      {/* Header */}
      <header className="mx-auto max-w-6xl px-4 pb-5 pt-7 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/55 bg-[#161022] p-1.5 shadow-magenta">
              <RuneGlyph
                char="M"
                runeStyle={runeStyle}
                renderEngine={renderEngine}
                handwrittenInk={handwrittenInk}
                height={34}
                showHint={false}
              />
              <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rotate-45 border border-[#D4AF37] bg-[#E11D48]" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-wider text-[#F3ECE1] sm:text-2xl">
                  마녀문자 번역기
                </h1>
                <span className="rounded border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#F2D675]">
                  Authentic Witch Runes
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#F3ECE1]/60 sm:text-sm">
                《마법소녀 마도카☆마기카》 원작 고대체·현대체·음표체·라틴체 하이브리드 번역기
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLoreOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#181224] px-3.5 py-2 text-xs font-semibold text-[#F2D675] transition hover:border-[#D4AF37] hover:bg-[#221934]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              마녀 도감
            </button>

            <button
              type="button"
              onClick={handleOpenSettings}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                isConnectedBadge
                  ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400'
                  : 'border-[#2F2342] bg-[#161120] text-[#F3ECE1]/80 hover:border-[#E11D48]/60 hover:text-white'
              }`}
            >
              {isConnectedBadge ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Radio className="h-3.5 w-3.5 text-[#D4AF37]" />
              )}
              {headerStatusLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6">
        <FontStyleToggle
          targetLang={targetLang}
          onTargetLangChange={setTargetLang}
          compactMode={compactMode}
          onCompactModeChange={setCompactMode}
          runeStyle={runeStyle}
          onRuneStyleChange={setRuneStyle}
          handwrittenInk={handwrittenInk}
          onHandwrittenInkChange={setHandwrittenInk}
          renderEngine={renderEngine}
          onRenderEngineChange={setRenderEngine}
          preserveGermanSpecial={preserveGermanSpecial}
          onPreserveGermanSpecialChange={setPreserveGermanSpecial}
        />

        <TranslatorBox
          direction={direction}
          onDirectionChange={setDirection}
          targetLang={targetLang}
          compactMode={compactMode}
          runeStyle={runeStyle}
          renderEngine={renderEngine}
          handwrittenInk={handwrittenInk}
          preserveGermanSpecial={preserveGermanSpecial}
          forwardInput={forwardInput}
          onForwardInputChange={setForwardInput}
          forwardResult={forwardResult}
          isForwardLoading={isForwardLoading}
          onRunForwardTranslate={handleRunForwardTranslate}
          onClearForward={() => setForwardInput('')}
          reverseInput={reverseInput}
          onReverseInputChange={setReverseInput}
          reverseResult={reverseResult}
          isReverseLoading={isReverseLoading}
          onRunReverseDecode={() => handleRunReverseDecode()}
          onReverseBackspace={handleRuneBackspace}
          onClearReverse={handleClearReverse}
          aiProvider={aiConfig.provider}
          aiModelLabel={aiConfig.omnirouteModel}
          onOpenLoreModal={() => setIsLoreOpen(true)}
          onOpenApiModal={handleOpenSettings}
        />

        <RuneKeyboard
          runeStyle={runeStyle}
          renderEngine={renderEngine}
          handwrittenInk={handwrittenInk}
          onKeyPress={handleRuneKeyPress}
          onSpace={handleRuneSpace}
          onBackspace={handleRuneBackspace}
          onClear={handleClearReverse}
          onDecode={() => handleRunReverseDecode()}
          hasReverseInput={Boolean(reverseInput.trim())}
          activeKey={activeKey}
          isDecodeMode={direction === 'decode'}
          keyboardSyncEnabled={keyboardSyncEnabled}
          onToggleKeyboardSync={() => setKeyboardSyncEnabled((prev) => !prev)}
        />
      </main>

      {/* Footer with Unofficial Fan Project Legal Disclaimer */}
      <footer className="mx-auto mt-10 max-w-6xl space-y-1.5 px-4 text-center text-[11px] text-[#F3ECE1]/45 sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#E11D48]" />
            비공식 비상업적 팬 프로젝트 (광고·영리 목적 없음)
          </span>
          <span>·</span>
          <span>원작 IP 및 마녀문자 디자인 © Magica Quartet / Aniplex / Shaft / Gekidan Inu Curry</span>
        </div>
        <p className="text-[10px] text-[#F3ECE1]/35">
          본 사이트는 원작 팬 커뮤니티의 비상업적 폰트·벡터 자료를 바탕으로 제작되었으며 공식 제작사와 무관합니다. 원저작권자의 요청 시 즉시 삭제 조치됩니다.
        </p>
      </footer>

      {/* Lore Dictionary Modal */}
      <LoreDictionaryModal
        isOpen={isLoreOpen}
        onClose={() => setIsLoreOpen(false)}
        onSelectPreset={handleSelectPreset}
        onLoadToDecoder={handleLoadToDecoder}
        runeStyle={runeStyle}
        renderEngine={renderEngine}
        handwrittenInk={handwrittenInk}
      />

      {/* AI Provider Settings Modal (Server Proxy / OmniRoute / Gemini BYOK) */}
      {isApiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsApiModalOpen(false)}
        >
          <div
            className="labyrinth-frame max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-[#D4AF37]" />
                <h2 className="font-display text-base font-bold text-[#F3ECE1]">
                  AI 번역 엔진 연결 설정
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsApiModalOpen(false)}
                className="rounded-lg border border-[#2F2342] p-1.5 text-[#F3ECE1]/65 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Provider Selector Tabs */}
            <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-[#2F2342] bg-[#0D0A12] p-1">
              <button
                type="button"
                onClick={() => {
                  setSettingsError('');
                  setDraftConfig((prev) => ({ ...prev, provider: 'server' }));
                }}
                className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                  draftConfig.provider === 'server'
                    ? 'bg-[#E11D48] text-white shadow-magenta'
                    : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
                }`}
              >
                무료 번역 서버
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsError('');
                  setDraftConfig((prev) => ({ ...prev, provider: 'omniroute' }));
                }}
                className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                  draftConfig.provider === 'omniroute'
                    ? 'bg-[#E11D48] text-white shadow-magenta'
                    : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
                }`}
              >
                OmniRoute / 호환
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsError('');
                  setDraftConfig((prev) => ({ ...prev, provider: 'gemini' }));
                }}
                className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                  draftConfig.provider === 'gemini'
                    ? 'bg-[#E11D48] text-white shadow-magenta'
                    : 'text-[#F3ECE1]/65 hover:text-[#F3ECE1]'
                }`}
              >
                Gemini (본인 키)
              </button>
            </div>

            <form onSubmit={handleSaveAiSettings} className="space-y-3.5">
              {draftConfig.provider === 'server' ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-[#140E1F] p-3.5 text-xs leading-relaxed text-[#F3ECE1]/80">
                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#F2D675]">
                      <Server className="h-3.5 w-3.5" />
                      배포용 서버리스 보안 프록시 (<code className="font-mono">/api/translate</code>)
                    </div>
                    <p>
                      운영자의 무료 티어 API 키를 서버 환경변수에만 안전하게 보관하고, 방문자는
                      별도 키 입력 없이 한국어 번역을 이용할 수 있는 모드입니다. (IP당 분당 15회 ·
                      일일 120회 제한 적용)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestDraftProvider}
                    disabled={providerStatus.checking}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#F2D675] hover:bg-[#D4AF37]/20 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${providerStatus.checking ? 'animate-spin' : ''}`}
                    />
                    서버 프록시 상태 확인
                  </button>

                  {providerStatus.error && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#E11D48]/45 bg-[#E11D48]/10 p-2.5 text-[11px] text-[#FDA4AF]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{providerStatus.error}</span>
                    </div>
                  )}

                  {providerStatus.connected && (
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
                      ✓ 무료 번역 서버(`/api/translate`)가 정상 연결되었습니다.
                    </div>
                  )}
                </div>
              ) : draftConfig.provider === 'omniroute' ? (
                <>
                  {IS_DEV && (
                    <div className="flex items-center justify-between rounded-lg border border-[#D4AF37]/30 bg-[#140E1F] px-3 py-2 text-xs">
                      <span className="text-[#F3ECE1]/75">
                        로컬 OmniRoute 대시보드에서 무료 프로바이더를 관리하세요.
                      </span>
                      <a
                        href="http://127.0.0.1:20128/dashboard"
                        target="_blank"
                        rel="noreferrer"
                        className="ml-2 inline-flex shrink-0 items-center gap-1 font-semibold text-[#F2D675] hover:underline"
                      >
                        대시보드 열기
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="omni-url-input"
                      className="mb-1 block text-[11px] font-medium text-[#D4AF37]"
                    >
                      OpenAI 호환 Base URL (https:// 또는 로컬 루프백·상대경로만 허용)
                    </label>
                    <input
                      id="omni-url-input"
                      type="text"
                      value={draftConfig.omnirouteUrl}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, omnirouteUrl: e.target.value }))
                      }
                      placeholder="/api/omniroute/v1 또는 https://api.groq.com/openai/v1"
                      className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-2 font-mono text-xs text-[#F3ECE1] focus:border-[#D4AF37]/65 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="omni-key-input"
                      className="mb-1 block text-[11px] font-medium text-[#D4AF37]"
                    >
                      API Key (선택 — 로컬 무인증 OmniRoute면 비워도 됨)
                    </label>
                    <input
                      id="omni-key-input"
                      type="password"
                      value={draftConfig.omnirouteApiKey}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, omnirouteApiKey: e.target.value }))
                      }
                      placeholder="sk-... 또는 gsk_..."
                      className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-2 font-mono text-xs text-[#F3ECE1] placeholder-[#F3ECE1]/30 focus:border-[#D4AF37]/65 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="omni-model-input"
                        className="text-[11px] font-medium text-[#D4AF37]"
                      >
                        사용할 모델 또는 콤보(Combo) 이름
                      </label>
                      <button
                        type="button"
                        onClick={handleTestDraftProvider}
                        disabled={providerStatus.checking}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-2 py-0.5 text-[11px] font-semibold text-[#F2D675] hover:bg-[#D4AF37]/20 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${providerStatus.checking ? 'animate-spin' : ''}`}
                        />
                        연결 테스트 · 모델 조회
                      </button>
                    </div>
                    <input
                      id="omni-model-input"
                      type="text"
                      value={draftConfig.omnirouteModel}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, omnirouteModel: e.target.value }))
                      }
                      placeholder="예: auto 또는 llama-3.3-70b-versatile"
                      className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-2 font-mono text-xs text-[#F3ECE1] focus:border-[#D4AF37]/65 focus:outline-none"
                    />
                  </div>

                  {providerStatus.error && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#E11D48]/45 bg-[#E11D48]/10 p-2.5 text-[11px] text-[#FDA4AF]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{providerStatus.error}</span>
                    </div>
                  )}

                  {providerStatus.connected && (
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
                      <p className="font-semibold">
                        ✓ 연결 성공 ({providerStatus.models.length}개 모델 감지됨)
                      </p>
                      {providerStatus.models.length > 0 && (
                        <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                          {providerStatus.models.slice(0, 24).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() =>
                                setDraftConfig((prev) => ({ ...prev, omnirouteModel: m }))
                              }
                              className={`rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                                draftConfig.omnirouteModel === m
                                  ? 'border-[#E11D48] bg-[#E11D48] text-white'
                                  : 'border-emerald-400/30 bg-[#0D0A12]/80 text-emerald-200 hover:border-[#D4AF37]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-xs leading-relaxed text-[#F3ECE1]/65">
                    Google AI Studio에서 발급한 본인 무료 API 키로{' '}
                    <code className="rounded bg-[#0D0A12] px-1.5 py-0.5 text-[#F2D675]">
                      gemini-2.5-flash
                    </code>
                    를 브라우저에서 직접 호출합니다.
                  </p>
                  <div>
                    <label
                      htmlFor="gemini-api-key-input"
                      className="mb-1 block text-[11px] font-medium text-[#D4AF37]"
                    >
                      Gemini API Key
                    </label>
                    <input
                      id="gemini-api-key-input"
                      type="password"
                      value={draftConfig.geminiApiKey}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, geminiApiKey: e.target.value }))
                      }
                      placeholder="AIza..."
                      className="w-full rounded-lg border border-[#2F2342] bg-[#0D0A12] px-3 py-2 font-mono text-xs text-[#F3ECE1] placeholder-[#F3ECE1]/30 focus:border-[#D4AF37]/65 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {settingsError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#E11D48]/50 bg-[#E11D48]/12 p-2.5 text-[11px] text-[#FDA4AF]">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{settingsError}</span>
                </div>
              )}

              {/* Shared PC Security: sessionStorage toggle */}
              {draftConfig.provider !== 'server' && (
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#2F2342] bg-[#0D0A12]/80 px-3 py-2 text-[11px] text-[#F3ECE1]/75">
                  <input
                    type="checkbox"
                    checked={draftConfig.storageMode === 'session'}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({
                        ...prev,
                        storageMode: e.target.checked ? 'session' : 'local',
                      }))
                    }
                    className="accent-[#E11D48]"
                  />
                  <span>공용 PC 보안: 브라우저 탭을 닫을 때 API 키 자동 삭제 (sessionStorage)</span>
                </label>
              )}

              <div className="flex items-start gap-2 rounded-lg border border-[#2F2342] bg-[#0D0A12]/80 p-2.5 text-[11px] text-[#F3ECE1]/55">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                <span>
                  입력한 키는 이 브라우저에만 저장되며 외부로 수집되지 않습니다. 영어·독일어 변환과
                  도감 프리셋은 API 없이 항상 오프라인으로 작동합니다.
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetSavedKeys}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2F2342] px-3 py-1.5 text-xs text-[#F3ECE1]/65 transition hover:border-[#E11D48]/60 hover:text-[#FDA4AF]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  저장된 키·설정 초기화
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsApiModalOpen(false)}
                    className="rounded-lg border border-[#2F2342] px-3 py-1.5 text-xs text-[#F3ECE1]/70 hover:text-white"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#E11D48] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
                  >
                    저장 및 적용
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
