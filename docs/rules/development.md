# 개발 원칙

| 원칙 | 실행 | 목적 |
| --- | --- | --- |
| Think Before Coding | 목표·제약·완료 기준 확인 | 재작업 감소 |
| Simplicity First | 기존 패턴·작은 diff 우선 | 유지 비용 감소 |
| Code Analysis First | 구현·호출부·테스트 확인 후 수정 | 부작용 파악 |
| Token Efficiency | 관련 경로·키워드만 검색 | 문맥 비용 감소 |
| Caveman style | 결론·근거·다음 행동을 짧게 | 판단 속도 향상 |
| Validation | 위험에 맞는 최소 검증 실행 | 추측과 사실 분리 |

IMPLEMENT 순서: 관련 지침과 코드를 읽고, 영향과 검증을 정한 뒤 최소 수정하고, 실제 존재하는 명령을 실행한다. 실패하면 원인과 미실행 범위를 보고한다.
