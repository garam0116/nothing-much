# Nothing Much

> 별일 없었어. 네가 없는 동안 1,847가지 일이 일어났을 뿐이야.

[최신 기획안](game-plan.md) · [생활 소식 1집](daily-events-001.md)

[프로필에 따라 달라지는 세 가지 저녁](phase1/preview.html) · [변수 사전](phase1/variables.md) · [사건 12건과 누락 조건](phase1/events.md)

시안은 `phase1/preview.html`을 내려받아 브라우저에서 연다. 별도 설치 없이 동작한다. 저장소 루트에서 `node phase1/check.mjs`로 판정과 원문을 확인할 수 있다.

현재는 1단계 기획 검증을 마쳤다. 모바일과 데스크톱에서 같은 인물들의 일상을 이어서 관찰하는 웹 게임을 만든다.

## 새 세션에서 사용할 요청문

> game-plan.md의 12절에서 현재 진행 상황을 확인하고 11절의 다음 미완료 단계부터 진행해 줘. daily-events-001.md의 원고 번호를 유지하고, 중요한 결정은 내 확인을 받아 줘. 작업이 끝나면 기획안의 인수인계도 갱신해 줘.

원고와 기획안을 함께 보관한다. 실제 사용자 사진, 계정 정보, 비밀키는 저장소에 넣지 않는다.

시안 원본은 `phase1/profile.html.in`이다. 화면이나 판정 규칙을 수정하면 `node phase1/build.mjs`로 단일 HTML을 만들고 `node phase1/build.mjs --check`로 최신 상태를 확인한다.
