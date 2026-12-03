# MoaType 작업 인계 문서

최종 정리일은 2026-12-03입니다. 현재 버전은 **MoaType CEP (v1.2.0)** 이며, Adobe After Effects 2023(`23.0`) 이상을 지원합니다.

## 1. 아키텍처 개요

- **CEP 11+ / Chromium 88 타겟**: 외부 npm 번들러나 빌드 단계 없이 순수 HTML/CSS/JS로 동작하며, `.zxp` 패키징 전까지 저장소 루트를 CEP `extensions` 폴더에 심볼릭 링크해 바로 실행합니다.
- **코어 엔진 공유**: `lib/hangul-engine.jsxinc`는 ES3 호환 IIFE로 작성되어 브라우저(`client/index.html`), ExtendScript(`host/moatype-host.jsx`), Node(`tests/*.test.js`)에서 동일하게 실행됩니다. 조합 상태(`composing`)도 함께 생성합니다.
- **3레이어 분리 아키텍처**:
  1. `MoaType Text`: 0-키프레임 텍스트 레이어(기본 `TextDocument`에 전체 원문 보관) + 각 입력 시점 레이어 마커(`mt_i`, `mt_c`, `mt_k`) + `MoaType Invert` Text Animator.
  2. `MoaType Cursor`: `MoaType_Cursor_<ID>` 프리컴프(`MoaType Cursors` 폴더)를 `MoaType Text`에 Parent하고 Essential Properties(`Target Text`, `Event Index`, `Composing`, `Visible`, `Style`, `Align`, `Cursor Color`)로 막대(`|`)·IME 반전 블록(`▌`)·밑줄(`_`)·사용자 기호를 폰트 글리프에 의존하지 않고 렌더링합니다.
  3. `MoaType Sounds`: `MoaType_Sound_<ID>` 프리컴프(`MoaType Sounds` 폴더) 안에 개별 오디오 레이어를 마커 시간과 1:1로 배치합니다. 타이밍 옵션이 바뀌지 않은 상태로 `옵션 반영`을 누르면 수동으로 드래그한 마커 시간을 유지한 채 사운드를 1:1 재정렬합니다.
- **내장 사운드 팩**: `scripts/generate-sounds.js`가 생성한 4종(`typewriter`, `mechanical`, `iphone`, `laptop`) × 5파일 무손실 WAV가 `assets/sounds/`에 포함됩니다.

## 2. 파일 구조와 역할

```text
.
├── CSXS/
│   └── manifest.xml            # CEP 11+ 매니페스트 (AEFT [23.0,99.9])
├── .debug                      # Chromium 원격 디버깅 포트 (8092)
├── assets/
│   └── sounds/                 # 내장 사운드 팩 4종 (20개 WAV)
├── client/
│   ├── index.html              # 타이핑 / 사운드 2탭 UI + 하단 고정 액션 바
│   ├── styles.css              # Chromium 88 호환 AE 테마 연동 스타일
│   ├── cep-bridge.js           # __adobe_cep__ / cep.fs 브리지 & 핫 리로드
│   └── app.js                  # 상태 관리, 대칭 1× 속도 스케일, 미리듣기, 프리셋 I/O
├── host/
│   └── moatype-host.jsx        # ES3 ExtendScript 호스트 (마커 기반 텍스트·커서 프리컴프·1:1 오디오)
├── lib/
│   └── hangul-engine.jsxinc    # 두벌식 한글 조합(composing 포함)·타이밍·ES3 JSON 엔진
├── scripts/
│   ├── generate-sounds.js      # 내장 WAV 20종 합성 스크립트
│   └── link-cep.sh             # PlayerDebugMode + CEP 심볼릭 링크 관리
├── tests/
│   ├── hangul-engine.test.js   # 엔진 회귀 테스트 (11,172음절, composing 등)
│   ├── host-logic.test.js      # Mock AE 호스트 로직 + 마커/커서/오디오 + WAV/Chromium 88 검증
│   └── after-effects-smoke.jsx # 실제 AE 호스트 스모크 테스트
├── package.json                # test / check / dev:link / dev:unlink / dev:status
├── README.md
└── docs/
    ├── CONTINUATION.md
    └── CHANGELOG.md
```

## 3. 검증 명령

```bash
npm test          # 엔진 테스트 + Mock AE 호스트/마커/커서/오디오/WAV/Chromium 88 테스트
npm run check     # JS/JSX/JSXINC 구문 검사 + link-cep.sh 셸 문법 검사
xmllint --noout CSXS/manifest.xml .debug
```

## 4. After Effects 연동 및 수동 테스트 순서

1. `npm run dev:link` 실행 후 After Effects 재실행.
2. `창 > 확장 > MoaType` 열기 (`http://localhost:8092`에서 DevTools 확인 가능).
3. 한글 텍스트 레이어로 `▌` 반전 블록 커서 생성 시 조합 중 글자 색 반전 및 `한` 완성 직후 커서 유지, 스페이스 입력 시 다음 칸 이동 확인.
4. `MoaType Text`의 레이어 마커 몇 개를 타임라인에서 직접 드래그한 뒤 `옵션 반영`을 눌렀을 때 마커 위치가 유지되면서 `MoaType Sounds`의 각 오디오 레이어가 마커 시점에 1:1 정렬되는지 확인.
5. `MoaType Cursor` 눈 끄기/삭제 시 `MoaType Text` 글자 색 반전도 즉시 해제되는지 확인.
