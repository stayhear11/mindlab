# 마인드랩 개발 규칙

- 사용자 노출 브랜드명은 마인드랩, 저장소 및 경로는 mindlab로 유지한다.
- 첫 게임의 세부 규칙 및 디자인은 별도 요구사항 확정 후 구현한다.
- 게임별 소스는 `site/games/<game-id>/`, 공통 기능은 `site/shared/`에 둔다. 앱은 정적 HTML/CSS/JS 기반으로 유지하며 의존성 추가는 필요할 때 검토한다.
- GitHub Pages 하위 경로(`/mindlab/`) 지원: 앱 내부 URL은 상대 경로를 사용한다. PWA manifest의 id, scope, start_url을 유지한다.
- `site/version.json`이 앱 버전의 유일한 원본이다. 사용자에게 배포되는 변경은 docs/RELEASE.md에 따라 버전을 올리고 CHANGELOG.md에 기록한다.
- 게임별 저장 데이터는 `mindlab:<game-id>:<key>` 형태로 구분한다. 앱 업데이트에서 기존 저장 데이터를 지우지 않는다. 스키마 변경은 마이그레이션을 작성한다.
- PWA 캐시 키는 빌드에서 버전 및 콘텐츠 해시를 이용해 생성한다. 다른 앱의 캐시와 저장소를 삭제하지 않는다.
- 기본 동작: 브랜치에서 개발 → 검사 → main 병합 → Actions 배포 확인. 1인 개발이라도 불필요한 강제 푸시를 하지 않는다.
- 커밋은 feat/fix/docs/refactor/test/chore 등의 접두어를 사용한다. 비밀키, 계정 데이터, 생성된 dist 파일은 커밋하지 않는다.
- 작업 완료 전 `python scripts/build.py` 실행, 모바일 레이아웃/저장 데이터/오프라인 업데이트 영향 확인. 실제로 확인하지 못한 사항은 명시한다.
