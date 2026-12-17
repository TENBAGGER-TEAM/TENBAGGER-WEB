# TENBAGGER-WEB 하네스

## 현재 프로젝트 기반

Next.js + React + TypeScript로 실행·빌드하는 초기 앱 구조를 구성했다. Wiki의 React + Vite 방향과 요청된 Next.js는 동일한 빌드 역할이 겹치므로, 이번 프로젝트는 Next.js를 선택했고 Vite는 함께 설치하지 않았다.

```bash
pnpm install
pnpm dev
pnpm lint
pnpm build
```

포함한 공용 기반은 Tailwind CSS, TanStack Query, Zustand다. UI 컴포넌트·도메인 기능·shadcn/ui 컴포넌트는 아직 추가하지 않았다.

루트 `AGENTS.md`는 입력 모드, 최소 검색, 개발 원칙, 간결한 출력을 정의한다. `docs/rules/`는 필요한 작업에서만 읽는다. 실제 도메인이 생기면 `docs/templates/`에서 도메인 지침과 Runbook을 복사하고 `docs/domain-map.md`를 갱신한다.

홈 시장 브리핑은 대표 지수와 섹터 ETF에 관한 출처 있는 AI 요약을 `TENBAGGER-API`에서 조회한다. 섹터 ETF 등락률은 API의 Twelve Data 조회 결과를 표시한다. Basic 계정은 ETF 7종의 최근 시세를 16분마다 서버에서 조회하고, 웹은 저장된 결과를 5분마다 확인한다. 미국 지수 흐름은 TradingView Ticker Tag 위젯의 FOREXCOM CFD 참고 시세를 표시하며 실제 지수 종가와 다를 수 있다. TradingView 위젯은 KRX 시세를 제공하지 않아 코스피·코스닥은 원본 페이지 링크를 표시한다. 최신 뉴스도 API 조회 경로에 연결된다. 로컬 실행은 `TENBAGGER_API_BASE_URL=http://localhost:8080`을 사용하며 웹의 `/api/data/*`가 서버 쪽에서 API에 요청한다. 로그인·프로필·커뮤니티·매매일지는 `/api/v1/*` 프록시를 통해 API에 연결된다. 비회원 매매일지는 localStorage에 저장하고, 로그인 후 프로필의 가져오기 버튼으로 계정에 옮길 수 있다.

웹과 API의 `WEB_ORIGIN`을 같은 값으로 설정한다(로컬 `http://localhost:3000`). OAuth 공급자 키·시크릿·JWT 서명 키와 DB 비밀번호는 API 서버에만 설정한다. 브라우저 공개 환경변수에 넣지 않는다. 로그인 쿠키는 HttpOnly이며 프록시가 쿠키와 CSRF 헤더를 전달한다. 상세한 키와 콜백 등록 방법은 API README를 참고한다.

`pnpm build`는 현재 환경에서 프로세스 바인딩 오류가 발생하는 Turbopack 대신 webpack 빌드를 사용한다.

OpenAI API 키는 웹이 아닌 API 서버의 `OPENAI_API_KEY` 또는 운영 Secrets Manager에만 둔다. 설정과 갱신 동작은 `TENBAGGER-API/README.md`에 적혀 있다.


## Android 앱

Android 프로젝트는 별도 [TENBAGGER-APP](../TENBAGGER-APP/)에 있다. 앱은 네이티브 WebView에서 배포된 웹사이트를 원격으로 열기 때문에 동일 URL로 새 웹 버전을 배포하면 앱 UI도 갱신된다. 설정과 빌드 방법은 [하이브리드 앱 안내](docs/hybrid-app.md)를 참고한다.
