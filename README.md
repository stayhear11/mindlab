# 마인드랩 (MindLab)

스마트폰에 설치하여 즐기는 두뇌 퍼즐 PWA. 첫 게임은 숫자와 연산 기호를 중복 없이 배치하여 등식을 완성하는 퍼즐이다. 이후 게임을 독립 모듈로 추가한다.

- 배포 예정: https://stayhear11.github.io/mindlab/
- 기준 버전: `site/version.json`
- 개발 규칙: [AGENTS.md](AGENTS.md), [버전 및 배포 정책](docs/RELEASE.md)
- 변경 이력: [CHANGELOG.md](CHANGELOG.md)

## 로컬 개발
Python 3.10+ (빌드 도구에만 필요, 서버 또는 외부 패키지 불필요).

```sh
python scripts/build.py
python -m http.server 8000 --directory dist
```

http://localhost:8000 에서 확인한다. 소스 수정 후 다시 빌드한다. 서비스 워커 갱신 테스트 시 화면의 업데이트 버튼을 사용한다.

## 배포
GitHub Settings → Pages → Build and deployment → Source: GitHub Actions. `main` 푸시 시 검증 및 `dist/` 자동 배포. Actions에서 수동 실행도 가능하다. 배포 후 모바일 브라우저에서 열고 홈 화면에 추가한다.

GitHub Pages는 정적 호스팅이다. 현재 계정, 서버, 온라인 랭킹은 포함하지 않는다.
