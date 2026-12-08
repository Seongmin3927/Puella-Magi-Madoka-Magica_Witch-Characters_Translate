# 마녀문자 번역기 (`madoka-rune-translator`)

《마법소녀 마도카☆마기카》의 **원작 마녀문자(Witch Runes / 魔女文字)**와 한국어·영어·독일어 간의 양방향 번역 웹 애플리케이션입니다.

## 핵심 특징

- **100% 원작 마녀문자 4대 서체 구현 (하이브리드 렌더링)**
  - **고대체 (Archaic)**: `MadokaRunes-2.0.ttf` 대문자 슬롯 (MD5 `a34bd82eaf6250c042b824eb33b38e2e`)
  - **현대체 (Modern)**: `MadokaRunes-2.0.ttf` 소문자 슬롯
  - **음표체 (Musical)**: `MadokaMusical.ttf` (미등장 희귀 문자 `J/Q/W/X`는 고대체 자동 대체 + 호버 힌트 안내)
  - **라틴체 (Latin)**: `MajoPMMM6.ttf` (《마기아 레코드》·《발푸르기스의 회천》 계열)
  - **SVG 무손실 벡터 + WOFF2/TTF 웹폰트 하이브리드**: `scripts/extract-runes-svg.mjs` (`opentype.js`)로 원본 TTF에서 수학적 베지어 윤곽선을 무손실 추출해 [runeSvgPaths.js](src/data/runeSvgPaths.js)에 내장했으며, UI에서 **SVG 벡터 ↔ 웹폰트(WOFF2)** 실시간 전환 및 **필기 잉크 효과** 오버레이를 지원합니다.
- **양방향 번역 파이프라인 (OmniRoute 무료 AI 게이트웨이 + Gemini API 지원)**
  - **한/영/독 → 마녀문자**: 한국어 입력 시 **OmniRoute**(OpenAI 호환 로컬 무료 게이트웨이) 또는 **Gemini API (`gemini-2.5-flash`)**로 원작 고증 독일어(기본) 또는 영어로 번역합니다. 영어·독일어 입력 및 작중 원전 문구는 API 없이 100% 오프라인으로 즉시 변환됩니다.
  - **독일어 특수문자 2가지 모드**: `Ä→AE, Ö→OE, Ü→UE, ß→SS` 이중자 치환(기본) 또는 `Ä/Ö/Ü/ß` 원작 전용 마녀문자 글리프 직접 출력 선택 가능
  - **마녀문자 → 한/영 역번역**: 하단 26개 알파벳 + 숫자(`0–9`) + `ÄÖÜß` 가상 키보드로 문양을 조합해 띄어쓰기 복원 및 한국어/영어 자연어 역번역 실행
- **작중 마녀 도감 & PNG 이미지 내보내기**
  - 작중 대표 마녀 및 명대사 8종 프리셋 모달
  - 문양 호버 시 알파벳 해독 힌트 툴팁
  - Canvas API (`Path2D`) 기반 결계 테마 배경 / 투명 배경 2x 고해상도 PNG 저장

## 빠른 시작

```bash
cp .env.example .env
npm install
npm run dev
```

### OmniRoute 무료 AI 게이트웨이 연결 (선택, 0원)

별도의 Gemini API 키 없이 무료 AI 번역을 사용하려면 [OmniRoute](https://github.com/cheaper-inference/OmniRoute)를 로컬에서 함께 실행합니다.

```bash
npm install -g omniroute
omniroute
```

- Vite 개발 서버가 `/api/omniroute` 요청을 `http://127.0.0.1:20128`로 자동 프록시하여 CORS 없이 연결합니다.
- OmniRoute 대시보드(`http://localhost:20128/dashboard`)에서 `AI Horde`(무계정 무료), `Groq`, `Cerebras`, `OpenRouter` 등 원하는 무료 프로바이더를 연결해 사용할 수 있습니다.

### 원본 TTF에서 SVG 벡터 재추출

```bash
npm run extract:runes
```

## 저작권 안내
- 마녀문자 디자인의 원저작권은 **극단 이누카레 / Magica Quartet (Aniplex, Shaft, MBS 등)**에 있습니다.
- `public/fonts/`의 폰트 파일 및 추출된 벡터는 Puella Magi Wiki 커뮤니티의 비상업적 팬메이드 리소스를 기반으로 하며, **개인 학습 및 비상업적 팬 프로젝트 용도로만 사용**해야 합니다.
