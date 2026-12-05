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

웹 UI 데모는 샘플 데이터만 사용하며 실제 API에 연결하지 않는다.


## Android 앱

Android 프로젝트는 별도 [TENBAGGER-APP](../TENBAGGER-APP/)에 있다. 앱은 네이티브 WebView에서 배포된 웹사이트를 원격으로 열기 때문에 동일 URL로 새 웹 버전을 배포하면 앱 UI도 갱신된다. 설정과 빌드 방법은 [하이브리드 앱 안내](docs/hybrid-app.md)를 참고한다.
