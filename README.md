# 마녀문자 번역기 (`madoka-rune-translator`)

《마법소녀 마도카☆마기카》의 **원작 마녀문자(Witch Runes / 魔女文字)**와 한국어·영어·독일어 간의 양방향 번역 웹 애플리케이션입니다.

## 핵심 특징

- **100% 원작 마녀문자 4대 서체 구현 (하이브리드 렌더링)**
  - **고대체 (Archaic)**: `MadokaRunes-2.0.ttf` 대문자 슬롯 (MD5 `a34bd82eaf6250c042b824eb33b38e2e`)
  - **현대체 (Modern)**: `MadokaRunes-2.0.ttf` 소문자 슬롯
  - **음표체 (Musical)**: `MadokaMusical.ttf` (미등장 희귀 문자 `J/Q/W/X`는 고대체 자동 대체 + 호버 힌트 안내)
  - **라틴체 (Latin)**: `MajoPMMM6.ttf` (《마기아 레코드》·《발푸르기스의 회천》 계열)
  - **SVG 무손실 벡터 + WOFF2/TTF 웹폰트 하이브리드**: `scripts/extract-runes-svg.mjs` (`opentype.js`)로 원본 TTF에서 수학적 베지어 윤곽선을 무손실 추출해 [runeSvgPaths.js](src/data/runeSvgPaths.js)에 내장했으며, UI에서 **SVG 벡터 ↔ 웹폰트(WOFF2)** 실시간 전환 및 **필기 잉크 효과** 오버레이를 지원합니다.
- **안전한 양방향 번역 아키텍처 (서버리스 프록시 + 로컬 OmniRoute + BYOK)**
  - **공개 배포 (Vercel Serverless Proxy `/api/translate`)**: 운영자의 무료 티어 키(`GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` 등 — `VITE_` 접두사 없음)를 서버 환경변수에만 보관하고, IP당 분당 15회·일일 120회 Rate Limit 및 자동 폴백 체인으로 방문자에게 무료 번역을 제공합니다.
  - **로컬 개발 (OmniRoute)**: `vite.config.js` 프록시를 통해 로컬 `http://127.0.0.1:20128/v1` OmniRoute 게이트웨이와 CORS 없이 연동됩니다.
  - **오프라인 즉시 변환**: 영어·독일어 입력 및 작중 원전 8종 도감은 API 호출 없이 100% 오프라인으로 즉시 변환됩니다.
- **보안 및 안정성 하드닝**
  - 입력 글자 수 상한(원문 500자 / 역번역 300자 / PNG 300자), URL 스킴 검증, 프롬프트 인젝션 경계 지시
  - 공용 PC 보안을 위한 `sessionStorage` 모드 및 저장 키 즉시 초기화 버튼
  - `vercel.json` 및 `public/_headers` 보안 HTTP 헤더(CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`)

## Cloudflare Pages 공개 배포 방법 (무료, API 키 서버 은닉)

1. Cloudflare Pages에서 본 GitHub 저장소를 연결합니다 (`Build command: npm run build`, `Build output directory: dist`).
2. **Settings → Variables and Secrets (Environment variables)**에서 **Type: Secret (암호화)**으로 아래 **서버 전용 키 중 1개 이상**을 등록합니다 (**절대 `VITE_`를 붙이지 마세요**):
   - `GROQ_API_KEY` (추천 — 무료 일일 1,000회·20만 토큰, 응답 1초 이내)
   - `CEREBRAS_API_KEY` (무료 일일 100만 토큰)
   - `GEMINI_API_KEY` (Google AI Studio 무료 티어)
   - `OPENROUTER_API_KEY` (`openrouter/free` 자동 라우팅)
3. `functions/api/translate.js`가 Cloudflare Pages Functions로 자동 배포되며, 방문자는 별도 키 입력 없이 `/api/translate`로 무료 한국어 번역을 이용할 수 있습니다. (`public/_headers` 보안 헤더도 자동 적용됩니다.)

## Vercel 공개 배포 방법 (선택)

Vercel 배포 시에도 `api/translate.js` 및 `vercel.json`이 동일하게 지원됩니다. Project Settings → Environment Variables에 동일한 서버 전용 키를 등록하세요.

## 로컬 개발 실행

```bash
cp .env.example .env
npm install
npm run dev
```

로컬에서 OmniRoute를 함께 실행할 경우(보안상 루프백 바인딩 권장):

```bash
npm install -g omniroute
OMNIROUTE_SERVER_HOST=127.0.0.1 omniroute
```

## 저작권 및 면책 안내
- 본 사이트는 영리 목적(광고·유료 기능·후원 등)이 전혀 없는 **비공식 비상업적 팬 프로젝트**입니다.
- 마녀문자 디자인 및 작품 설정의 원저작권은 **Magica Quartet (Aniplex, Shaft, MBS 등) 및 극단 이누카레**에 있습니다.
- `public/fonts/`의 폰트 및 추출 벡터는 Puella Magi Wiki 커뮤니티의 비상업적 팬메이드 리소스이며, 원저작권자의 요청 시 즉시 삭제 조치됩니다.
