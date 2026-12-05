# 프롬프트 규격

`MODE: what=완료 결과 | where=대상 | why=필요 | how=접근 | done=완료 기준(선택)`

예:

```text
ASK: what=React와 서버 렌더링 차이를 두 문장으로 설명
ANALYZE: what=로그인 화면 진입점 확인 | where=src/auth | why=리팩터링 준비 | how=라우팅과 직접 호출부만 추적
IMPLEMENT: what=로그인 실패 메시지 수정 | where=src/auth | why=사용자 혼동 감소 | how=기존 UI 패턴 유지 | done=관련 테스트 통과
VERIFY: what=로그인 회귀 확인 | where=src/auth | why=변경 검증 | how=확인된 로컬 테스트 명령
```

`주문 고쳐줘`처럼 형식이 부족하면 다음 한 줄만 제안한다.

`제안: IMPLEMENT: what=<수정 결과> | where=<범위> | why=<문제> | how=기존 패턴 우선`

ASK에서 파일 수정·검색을 요청하면 IMPLEMENT 또는 ANALYZE 형식으로 제안한다. 제안 뒤 같은 턴에 탐색·수정하지 않는다.
