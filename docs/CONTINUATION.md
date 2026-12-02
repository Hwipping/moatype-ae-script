# MoaType 작업 인계 문서

최종 정리일은 2026-12-02입니다. 이 저장소의 `MoaType.jsx`와 `lib/hangul-engine.jsxinc`를 작업 원본으로 사용합니다.

## 1. 현재 상태

현재 구현은 After Effects ScriptUI 패널 **MoaType (v1.1.0)** 입니다. 패널 UI는 다음 세 탭으로 정리되어 있습니다.

- `기본`: 선택한 텍스트 레이어 기준 안내, 균등·일반·자연·신중·독수리·빠른 채팅 프리셋, 속도, 커서 모양(`없음`·`막대 |`·`블록 ▌`·`밑줄 _`·`사용자 지정`), 사운드 사용 여부, 예상 시간(`갱신` 버튼 포함), 생성, 옵션 반영
- `사운드`: 일반 키 3종, Space, Enter 사운드 파일과 볼륨/피치 설정
- `고급`: 랜덤 편차·시드(`새 시드` 버튼), 커서 깜빡임/종료 표시 방식, 프리셋 JSON 가져오기·내보내기

현재 생성 정책은 다음과 같습니다.

1. 타이핑 시작 시점은 컴포지션의 현재 재생헤드이며, 엔진이 정수 프레임 인덱스 기반으로 프레임에 맞춰 배치합니다.
2. 재생헤드(정렬 후)가 0보다 뒤에 있으면 시간 0에 빈 문자열 키프레임을 두고, 첫 입력 이벤트부터 재생헤드에서 시작합니다.
3. 텍스트 레이어(`MoaType Text`)와 사운드 레이어(`MoaType Sounds`)는 모두 컴포지션 전체 길이(`inPoint=0`, `outPoint=comp.duration`)를 유지합니다.
4. 선택한 텍스트 레이어에서 내용·서식·박스 텍스트 여부·전체 Transform·Parent·블렌딩 모드를 복사해 새 `MoaType Text` 레이어를 만듭니다. 생성에 성공하면 원본 레이어는 보존하고 눈동자만 끕니다.
5. 커서 모양의 기본값은 `없음`입니다. 커서가 선택된 경우에만 커서 표현식과 `MOATYPE_START` / `MOATYPE_END` 마커를 추가합니다.
6. 사운드 사용을 켜면 일반 키 사운드 3종이 입력마다 무작위 선택되고 Space/Enter는 전용 사운드를 사용합니다. 생성된 `MoaType_Sound_<ID>` 프리컴프는 프로젝트 패널의 `MoaType Sounds` 폴더에 정리됩니다.
7. `옵션 반영`은 기존 `MoaType Text` 및 이전 `KTYPE Text` 레이어 모두에서 속도·프리셋·편차·시드·커서·사운드(사용 토글·볼륨·피치·초과 이벤트 정리)를 다시 반영합니다.

## 2. 파일 구조와 역할

```text
.
├── MoaType.jsx                 # 실제 After Effects ScriptUI 패널
├── MoaTypeDebug.jsx            # ScriptUI가 표시되는지 확인하는 최소 디버그 패널
├── README.md                   # 기능/설치/사용법 요약
├── package.json                # Node 테스트 명령 정의, 외부 npm 의존성 없음
├── lib/
│   └── hangul-engine.jsxinc    # 두벌식 한글 조합·이벤트·타이밍·ES3 JSON 엔진
├── tests/
│   ├── hangul-engine.test.js   # Node에서 실행하는 엔진 회귀 테스트
│   └── after-effects-smoke.jsx # After Effects 호스트 스모크 테스트
└── docs/
    ├── CONTINUATION.md         # 이 문서: 작업 구조 및 검증 방법 요약
    └── CHANGELOG.md            # 요구사항과 수정 과정을 시간순으로 정리
```

`MoaType.jsx`는 실행 시 같은 폴더의 `lib/hangul-engine.jsxinc`를 읽습니다. 따라서 두 파일의 상대 경로를 유지해야 합니다.

## 3. 설치하기

1. `MoaType.jsx`와 `lib` 폴더를 After Effects의 ScriptUI Panels 폴더에 복사합니다.
   - macOS: `/Applications/Adobe After Effects <버전>/Scripts/ScriptUI Panels/`
   - Windows: `C:\Program Files\Adobe\Adobe After Effects <버전>\Support Files\Scripts\ScriptUI Panels\`
2. After Effects를 재실행합니다.
3. `환경 설정 > 스크립팅 및 표현식`에서 스크립트가 파일을 읽고 쓸 수 있도록 허용합니다.
4. `창 > MoaType.jsx`를 열어 `기본 / 사운드 / 고급` 탭이 보이는지 확인합니다.

## 4. 테스트 방법

### Node 엔진 테스트

```bash
npm test
```

현대 한글 11,172음절과 11,172개 전이, 혼합 문자열과 NFD 한글, 이모지 그래프임 클러스터, 사운드 이벤트 분류, 시드 재현성, 23.976fps/29.97fps 프레임 정렬, 균등/공백 휴지 규칙, ES3 JSON 직렬화/파싱을 검사합니다.

### JSX 구문 검사

```bash
node --check < MoaType.jsx
node --check < lib/hangul-engine.jsxinc
node --check < tests/after-effects-smoke.jsx
node --check < MoaTypeDebug.jsx
```

### After Effects 호스트 스모크 테스트

`tests/after-effects-smoke.jsx`는 엔진 로드, Source Text 키프레임, 박스 텍스트(`addBoxText`), 커서 표현식을 확인하는 보조 테스트입니다. 저장할 작업이 없는 별도 AE 세션에서만 실행합니다.

## 5. 주요 구현 위치

`MoaType.jsx`:
- `loadCore`: `lib/hangul-engine.jsxinc`를 로드하고 수정 시각(`__mtime`) 변경 시 자동 리로드합니다.
- `createTextLayerFromReference` / `copyTransformFromReference` / `makeTextDocument`: 포인트/박스 텍스트 생성 및 Transform·서식 복사.
- `generate`: 선택한 텍스트 레이어를 기준으로 `MoaType Text`와 선택적 사운드 레이어를 생성합니다.
- `applyOptionsToSelectedLayer` / `updateAudioForLayer`: 기존 `MoaType Text` / `KTYPE Text` 레이어에 텍스트·커서·사운드를 재반영합니다.
- `exportPreset` / `importPreset`: `MoaTypeCore.stringifyJson` / `parseJson` 기반의 안전한 프리셋 입출력.

`lib/hangul-engine.jsxinc`:
- `nextGrapheme` / `toPhysicalInputs` / `Composer` / `buildEvents`: 한글 자모 분해·조합 및 그래프임 클러스터링.
- `schedule`: 정수 프레임 인덱스 기반 스케줄링 및 옵션 정규화.
- `parseJson` / `stringifyJson`: ES3 호환 JSON 파서 및 직렬화기.

## 6. After Effects 수동 검증 권장 순서

1. 30fps 컴포지션에서 포인트 텍스트 및 박스 텍스트(`addBoxText` 영역) 레이어를 각각 선택해 생성 후 줄바꿈, 크기, 위치, 회전, 3D 좌표가 유지되는지 확인합니다.
2. WAV/AIFF 사운드 5종을 지정하고 피치 편차(`0–30 cent`)를 주어 생성한 뒤, `옵션 반영`으로 속도·볼륨·피치·사운드 끄기를 바꿨을 때 오디오와 타이밍이 정확히 맞는지 확인합니다.
3. 커서 모양(`없음` / `막대 |` / `블록 ▌` / `밑줄 _` / `사용자 지정`) 전환 및 프리셋 JSON 내보내기/불러오기를 확인합니다.
