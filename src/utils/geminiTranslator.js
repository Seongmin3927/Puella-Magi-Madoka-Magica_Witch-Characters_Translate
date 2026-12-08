import { GoogleGenerativeAI } from '@google/generative-ai';
import { PRESET_PHRASES } from '../data/presetPhrases';
import { containsKorean, normalizeToRuneText } from './runeMapper';

const GEMINI_MODEL_NAME = 'gemini-2.5-flash';
const STORAGE_CONFIG_KEY = 'madoka_rune_ai_config_v2';
const LEGACY_GEMINI_KEY = 'madoka_rune_gemini_api_key';

const DEFAULT_OMNIROUTE_URL =
  (import.meta.env.VITE_OMNIROUTE_URL || '/api/omniroute/v1').trim();
const DEFAULT_OMNIROUTE_KEY = (import.meta.env.VITE_OMNIROUTE_API_KEY || '').trim();
const DEFAULT_OMNIROUTE_MODEL = (import.meta.env.VITE_OMNIROUTE_MODEL || 'auto').trim();
const DEFAULT_GEMINI_KEY = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
const DEFAULT_PROVIDER =
  (import.meta.env.VITE_AI_PROVIDER || (DEFAULT_GEMINI_KEY ? 'gemini' : 'omniroute')).trim();

/**
 * Loads active AI provider configuration (localStorage overrides .env defaults).
 */
export function getAiConfig() {
  let stored = null;
  let legacyGemini = '';

  try {
    const raw = window.localStorage.getItem(STORAGE_CONFIG_KEY);
    if (raw) stored = JSON.parse(raw);
    legacyGemini = window.localStorage.getItem(LEGACY_GEMINI_KEY) || '';
  } catch {
    // Ignore storage errors
  }

  return {
    provider: stored?.provider || DEFAULT_PROVIDER || 'omniroute',
    omnirouteUrl: (stored?.omnirouteUrl ?? DEFAULT_OMNIROUTE_URL).trim() || '/api/omniroute/v1',
    omnirouteApiKey: (stored?.omnirouteApiKey ?? DEFAULT_OMNIROUTE_KEY).trim(),
    omnirouteModel: (stored?.omnirouteModel ?? DEFAULT_OMNIROUTE_MODEL).trim() || 'auto',
    geminiApiKey: (stored?.geminiApiKey ?? (legacyGemini || DEFAULT_GEMINI_KEY)).trim(),
  };
}

/**
 * Saves AI provider configuration to localStorage.
 */
export function saveAiConfig(nextConfig) {
  const merged = {
    ...getAiConfig(),
    ...nextConfig,
  };
  try {
    window.localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(merged));
    if (merged.geminiApiKey) {
      window.localStorage.setItem(LEGACY_GEMINI_KEY, merged.geminiApiKey);
    } else {
      window.localStorage.removeItem(LEGACY_GEMINI_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return merged;
}

// Legacy helper wrappers kept for backwards compatibility
export function getEffectiveApiKey(overrideKey = '') {
  if (overrideKey && overrideKey.trim()) return overrideKey.trim();
  return getAiConfig().geminiApiKey;
}

export function saveLocalApiKey(key = '') {
  saveAiConfig({ geminiApiKey: key.trim() });
}

export function hasConfiguredApiKey(overrideKey = '') {
  const cfg = getAiConfig();
  if (cfg.provider === 'omniroute') {
    return Boolean(cfg.omnirouteUrl);
  }
  return Boolean(overrideKey?.trim() || cfg.geminiApiKey);
}

/**
 * Normalizes a base URL by removing trailing slash.
 */
function cleanBaseUrl(url = '/api/omniroute/v1') {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Tests connection to OmniRoute (or any OpenAI-compatible gateway).
 * Checks /api/health (for keyless local OmniRoute) and /v1/models.
 */
export async function testOmniRouteConnection({ baseUrl, apiKey = '' } = {}) {
  const cfg = getAiConfig();
  const targetBase = cleanBaseUrl(baseUrl || cfg.omnirouteUrl);
  const rootBase = targetBase.replace(/\/v1$/i, '');
  const key = (apiKey ?? cfg.omnirouteApiKey).trim();

  const headers = { Accept: 'application/json' };
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }

  // 1. Check OmniRoute /api/health first (works even in local keyless mode)
  let healthOk = false;
  try {
    const healthRes = await fetch(`${rootBase}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (healthRes.ok) {
      const hJson = await healthRes.json().catch(() => null);
      healthOk = hJson?.status === 'ok' || healthRes.ok;
    }
  } catch {
    healthOk = false;
  }

  // 2. Try /v1/models for model discovery
  try {
    const res = await fetch(`${targetBase}/models`, {
      method: 'GET',
      headers,
    });

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }

    if (res.ok) {
      const models = Array.isArray(json?.data)
        ? json.data
            .map((item) => item?.id || item?.name)
            .filter(Boolean)
            .sort()
        : [];

      return {
        ok: true,
        status: res.status,
        models: models.length > 0 ? models : ['auto'],
        error: '',
      };
    }

    // In OmniRoute keyless local mode, /api/health and /v1/chat/completions succeed even if /v1/models returns 401
    if (healthOk) {
      return {
        ok: true,
        status: 200,
        models: ['auto'],
        error: '',
      };
    }

    const msg = json?.error?.message || json?.message || `HTTP ${res.status}`;
    return {
      ok: false,
      status: res.status,
      models: [],
      error: `OmniRoute 응답 오류 (${res.status}): ${msg}`,
    };
  } catch (err) {
    if (healthOk) {
      return {
        ok: true,
        status: 200,
        models: ['auto'],
        error: '',
      };
    }
    return {
      ok: false,
      status: 0,
      models: [],
      error: `OmniRoute 서버(${targetBase})에 연결할 수 없습니다. 로컬에서 OmniRoute가 실행 중인지 확인해 주세요. (${err?.message || '네트워크 오류'})`,
    };
  }
}

/**
 * Calls an OpenAI-compatible /chat/completions endpoint (OmniRoute, Groq, OpenRouter, Ollama, etc.)
 */
async function callOmniRouteChat({ prompt, config }) {
  const baseUrl = cleanBaseUrl(config.omnirouteUrl);
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (config.omnirouteApiKey) {
    headers.Authorization = `Bearer ${config.omnirouteApiKey}`;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: config.omnirouteModel || 'auto',
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content:
            'You are a specialist translator for a Puella Magi Madoka Magica Witch Runes translator web app. Always reply with strictly valid JSON only and no markdown fences.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
  });

  const rawBody = await res.text();
  let data = null;
  try {
    data = JSON.parse(rawBody);
  } catch {
    data = null;
  }

  if (!res.ok) {
    const apiErr = data?.error?.message || data?.message || rawBody.slice(0, 220) || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `OmniRoute 인증이 필요합니다 (${res.status}). OmniRoute 대시보드(http://localhost:20128/dashboard)의 Endpoints에서 API 키를 생성해 설정에 입력해 주세요. (${apiErr})`
      );
    }
    if (res.status === 404 || res.status === 400 || res.status === 502 || res.status === 503) {
      throw new Error(
        `OmniRoute 모델 호출 오류 (${res.status}): ${apiErr} — 대시보드(http://localhost:20128/dashboard)에서 무료 프로바이더 연결 및 모델명(${config.omnirouteModel})을 확인해 주세요.`
      );
    }
    throw new Error(`OmniRoute 호출 오류 (${res.status}): ${apiErr}`);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('OmniRoute로부터 빈 번역 응답을 받았습니다.');
  }

  const usedModel = data?.model || config.omnirouteModel;
  return { rawText: content, usedModel };
}

/**
 * Parses a JSON block out of LLM output safely.
 */
function parseJsonResponse(rawText = '') {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Checks if a Korean input matches one of the built-in canon lore presets.
 */
function matchPresetByKorean(input = '') {
  const cleaned = input.replace(/\s+/g, '').toLowerCase();
  if (!cleaned) return null;

  return PRESET_PHRASES.find((item) => {
    const koTitle = item.koreanTitle.replace(/\s+/g, '').toLowerCase();
    const koMeaning = item.koreanMeaning.replace(/\s+/g, '').toLowerCase();
    const shortMeaning = koMeaning.split('(')[0];
    return (
      koTitle.includes(cleaned) ||
      cleaned.includes(shortMeaning) ||
      shortMeaning === cleaned
    );
  });
}

/**
 * Checks if a rune alphabet string matches a canon preset.
 */
function matchPresetByRunes(runeInput = '') {
  const compact = normalizeToRuneText(runeInput, { compact: true });
  if (!compact || compact.length < 4) return null;

  return PRESET_PHRASES.find((item) => {
    const fullCompact = normalizeToRuneText(item.runeText, { compact: true });
    const nameCompact = normalizeToRuneText(item.name, { compact: true });
    const epithetCompact = item.epithet
      ? normalizeToRuneText(item.epithet, { compact: true })
      : '';
    return (
      compact === fullCompact ||
      compact === nameCompact ||
      (epithetCompact && compact === epithetCompact)
    );
  });
}

/**
 * Forward Translation: Korean / English / German -> Witch Rune alphabet string
 */
export async function translateToRunes({
  text,
  targetLang = 'de',
  apiKey = '',
}) {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    return {
      sourceText: '',
      translatedOriginal: '',
      runeAlphabet: '',
      koreanMeaning: '',
      usedApi: false,
      notice: null,
    };
  }

  // Case 1: Pure Latin/English/German text -> Offline instant conversion
  if (!containsKorean(trimmed)) {
    const runeAlphabet = normalizeToRuneText(trimmed, { compact: false });
    const presetMatch = matchPresetByRunes(trimmed);
    return {
      sourceText: trimmed,
      translatedOriginal: trimmed,
      runeAlphabet,
      koreanMeaning: presetMatch ? presetMatch.koreanMeaning : '',
      usedApi: false,
      notice: presetMatch
        ? `작중 원전 일치 (${presetMatch.koreanTitle})`
        : '오프라인 즉시 변환 (API 호출 없음)',
    };
  }

  const config = getAiConfig();
  const presetMatch = matchPresetByKorean(trimmed);

  const langInstruction =
    targetLang === 'de'
      ? 'Translate the Korean input into dramatic, literary, canon-authentic German reminiscent of Puella Magi Madoka Magica (Goethe / Faust / Gekidan Inu Curry witch barrier style). Keep it concise and natural.'
      : 'Translate the Korean input into poetic, atmospheric English fitting a gothic fairy-tale witch labyrinth. Keep it concise.';

  const prompt = `${langInstruction}

Return ONLY valid JSON with these exact keys (no markdown code fences):
{
  "translated": "the translated text in ${targetLang === 'de' ? 'German (standard orthography with Ä/Ö/Ü/ß where appropriate)' : 'English'}",
  "koreanMeaning": "clean Korean meaning or nuance summary of the phrase",
  "note": "very brief 1-line translator note in Korean (e.g. German grammar/lore nuance)"
}

Input Korean text:
"""${trimmed}"""`;

  // Case 2A: OmniRoute (OpenAI-compatible local gateway)
  if (config.provider === 'omniroute') {
    try {
      const { rawText, usedModel } = await callOmniRouteChat({ prompt, config });
      const parsed = parseJsonResponse(rawText);
      const translatedOriginal = (parsed?.translated || rawText || '').trim();
      const runeAlphabet = normalizeToRuneText(translatedOriginal, { compact: false });

      return {
        sourceText: trimmed,
        translatedOriginal,
        runeAlphabet,
        koreanMeaning: parsed?.koreanMeaning || trimmed,
        note: parsed?.note || '',
        usedApi: true,
        notice: `OmniRoute (${usedModel}) · ${
          targetLang === 'de' ? '원작 고증 독일어' : '영어'
        } 번역 완료`,
      };
    } catch (err) {
      // Offline preset fallback if OmniRoute isn't ready yet
      if (presetMatch) {
        const translatedOriginal =
          targetLang === 'en' ? presetMatch.englishMeaning : presetMatch.germanOriginal;
        const runeSource =
          targetLang === 'en' ? presetMatch.englishMeaning : presetMatch.runeText;
        return {
          sourceText: trimmed,
          translatedOriginal,
          runeAlphabet: normalizeToRuneText(runeSource, { compact: false }),
          koreanMeaning: presetMatch.koreanMeaning,
          usedApi: false,
          notice: '내장 마녀 도감 데이터로 오프라인 변환되었습니다.',
        };
      }

      return {
        sourceText: trimmed,
        translatedOriginal: '',
        runeAlphabet: '',
        koreanMeaning: trimmed,
        usedApi: false,
        requiresApiKey: true,
        error: err?.message || 'OmniRoute 번역 호출에 실패했습니다.',
      };
    }
  }

  // Case 2B: Direct Gemini API
  const key = apiKey?.trim() || config.geminiApiKey;
  if (!key) {
    if (presetMatch) {
      const translatedOriginal =
        targetLang === 'en' ? presetMatch.englishMeaning : presetMatch.germanOriginal;
      const runeSource =
        targetLang === 'en' ? presetMatch.englishMeaning : presetMatch.runeText;
      return {
        sourceText: trimmed,
        translatedOriginal,
        runeAlphabet: normalizeToRuneText(runeSource, { compact: false }),
        koreanMeaning: presetMatch.koreanMeaning,
        usedApi: false,
        notice: '내장 마녀 도감 데이터로 오프라인 변환되었습니다.',
      };
    }

    return {
      sourceText: trimmed,
      translatedOriginal: '',
      runeAlphabet: '',
      koreanMeaning: trimmed,
      usedApi: false,
      requiresApiKey: true,
      error:
        '한국어 자동 번역에는 OmniRoute 연결 또는 Gemini API 키가 필요합니다. 상단의 [AI 번역 연결] 버튼에서 설정해 주세요.',
    };
  }

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL_NAME });
  const result = await model.generateContent(prompt);
  const raw = result.response.text();
  const parsed = parseJsonResponse(raw);

  const translatedOriginal = (parsed?.translated || raw || '').trim();
  const runeAlphabet = normalizeToRuneText(translatedOriginal, { compact: false });

  return {
    sourceText: trimmed,
    translatedOriginal,
    runeAlphabet,
    koreanMeaning: parsed?.koreanMeaning || trimmed,
    note: parsed?.note || '',
    usedApi: true,
    notice:
      targetLang === 'de'
        ? 'Gemini 2.5 Flash · 원작 고증 독일어 번역 완료'
        : 'Gemini 2.5 Flash · 영어 번역 완료',
  };
}

/**
 * Reverse Translation: Witch Runes alphabet sequence -> Restored spacing + Korean/English translation
 */
export async function decodeRunesToLanguage({ runeInput, apiKey = '' }) {
  const cleaned = normalizeToRuneText(runeInput, { compact: false, preserveGermanSpecial: true });
  if (!cleaned) {
    return {
      rawRunes: '',
      restoredText: '',
      detectedLanguage: '',
      koreanTranslation: '',
      englishTranslation: '',
      note: '',
      usedApi: false,
    };
  }

  const preset = matchPresetByRunes(cleaned);
  const config = getAiConfig();

  // Instant accurate canon decode when matched offline
  if (preset) {
    return {
      rawRunes: cleaned,
      restoredText: preset.germanOriginal,
      detectedLanguage: '독일어 (작중 원전)',
      koreanTranslation: preset.koreanTitle,
      englishTranslation: preset.englishMeaning,
      note: `${preset.episode} — ${preset.lore}`,
      usedApi: false,
      fromPreset: true,
    };
  }

  const prompt = `You are decoding Witch Runes from Puella Magi Madoka Magica.
The user entered a sequence of Latin letters decoded from witch runes. It may have NO spaces and uses canon digraph substitutions (AE for Ä, OE for Ö, UE for Ü, SS for ß).

Your task:
1. Segment words and restore natural spacing (and German Ä/Ö/Ü/ß where appropriate).
2. Identify the language (German, English, Latin, or a Madoka Magica Witch Name/Epithet).
3. Translate it naturally into Korean and English.

Return ONLY valid JSON with these exact keys (no markdown fences):
{
  "restoredText": "properly spaced and cased original text",
  "detectedLanguage": "language label in Korean (e.g. 독일어, 영어, 마녀 고유명사)",
  "koreanTranslation": "natural Korean translation",
  "englishTranslation": "natural English translation",
  "note": "brief 1-sentence lore or linguistic explanation in Korean"
}

Decoded rune letters:
"${cleaned}"`;

  // OmniRoute reverse decode
  if (config.provider === 'omniroute') {
    try {
      const { rawText } = await callOmniRouteChat({ prompt, config });
      const parsed = parseJsonResponse(rawText);
      if (!parsed) {
        return {
          rawRunes: cleaned,
          restoredText: cleaned,
          detectedLanguage: 'OmniRoute 해독 결과',
          koreanTranslation: rawText.trim(),
          englishTranslation: '',
          note: '',
          usedApi: true,
        };
      }
      return {
        rawRunes: cleaned,
        restoredText: parsed.restoredText || cleaned,
        detectedLanguage: parsed.detectedLanguage || '독일어/영어',
        koreanTranslation: parsed.koreanTranslation || '',
        englishTranslation: parsed.englishTranslation || '',
        note: parsed.note || '',
        usedApi: true,
      };
    } catch (err) {
      return {
        rawRunes: cleaned,
        restoredText: cleaned,
        detectedLanguage: '알파벳 직독 (오프라인)',
        koreanTranslation: '',
        englishTranslation: '',
        note: err?.message || 'OmniRoute 연결을 확인해 주세요.',
        usedApi: false,
        requiresApiKey: true,
      };
    }
  }

  // Direct Gemini reverse decode
  const key = apiKey?.trim() || config.geminiApiKey;
  if (!key) {
    return {
      rawRunes: cleaned,
      restoredText: cleaned,
      detectedLanguage: '알파벳 직독 (오프라인)',
      koreanTranslation: '',
      englishTranslation: '',
      note: '띄어쓰기 자동 복원 및 AI 한국어/영어 역번역을 사용하려면 상단에서 OmniRoute 또는 Gemini API를 연결해 주세요.',
      usedApi: false,
      requiresApiKey: true,
    };
  }

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL_NAME });
  const result = await model.generateContent(prompt);
  const raw = result.response.text();
  const parsed = parseJsonResponse(raw);

  if (!parsed) {
    return {
      rawRunes: cleaned,
      restoredText: cleaned,
      detectedLanguage: '해독 결과',
      koreanTranslation: raw.trim(),
      englishTranslation: '',
      note: '',
      usedApi: true,
    };
  }

  return {
    rawRunes: cleaned,
    restoredText: parsed.restoredText || cleaned,
    detectedLanguage: parsed.detectedLanguage || '독일어/영어',
    koreanTranslation: parsed.koreanTranslation || '',
    englishTranslation: parsed.englishTranslation || '',
    note: parsed.note || '',
    usedApi: true,
  };
}
