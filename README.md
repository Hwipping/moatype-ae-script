# MoaType for After Effects

표준 두벌식 한글 입력 과정을 Source Text 키프레임으로 만들고, 입력 시점에 키보드 사운드와 커서를 자동 생성하는 Adobe After Effects ScriptUI 패널입니다.

## 주요 기능

- 실제 두벌식 조합 상태 생성: `한글` → `ㅎ → 하 → 한 → 한ㄱ → 한그 → 한글`
- 복합 모음, 쌍자음, 겹받침과 다음 음절로 넘어가는 조합 처리
- 균등·일반적인 타이핑·자연스러운·신중한 타이핑·독수리타법·빠른 채팅 프리셋
- 프레임레이트 정렬, 속도 배율, 랜덤 편차, 재현 가능한 랜덤 시드
- 일반 키 사운드 3종 무작위 교대 및 Space·Enter 전용 사운드
- 사운드 볼륨과 피치 편차
- 없음·막대·블록·밑줄·사용자 지정 커서, 깜빡임 및 종료 표시 방식
- 예상 길이, 프리셋 JSON 가져오기·내보내기
- 현재 재생헤드부터 시작하는 새 레이어 생성과 단일 Undo 그룹
- 선택한 텍스트 레이어의 내용·서체·문단·박스 텍스트·Transform 설정을 기준으로 생성
- 기존 `MoaType Text`(및 기존 `KTYPE Text`) 레이어에 속도·커서·사운드 옵션을 다시 반영

## 설치

1. After Effects를 종료합니다.
2. [MoaType.jsx](./MoaType.jsx)와 [lib](./lib) 폴더를 함께 After Effects의 `Scripts/ScriptUI Panels` 폴더에 복사합니다.
   - macOS: `/Applications/Adobe After Effects <버전>/Scripts/ScriptUI Panels/`
   - Windows: `C:\Program Files\Adobe\Adobe After Effects <버전>\Support Files\Scripts\ScriptUI Panels\`
3. After Effects를 다시 실행합니다.
4. `환경 설정 > 스크립팅 및 표현식`에서 스크립트의 파일 쓰기 접근을 허용합니다.
5. `창 > MoaType.jsx`를 열어 원하는 위치에 도킹합니다.

`lib/hangul-engine.jsxinc`는 패널 파일 기준 `lib` 하위 경로에 있어야 합니다.

작업 인계 및 변경 내역은 [작업 인계 문서](./docs/CONTINUATION.md)와 [변경 이력](./docs/CHANGELOG.md)을 참고하세요.

## 사용법

1. 컴포지션을 열고 타이핑을 시작할 시간으로 Current Time Indicator를 이동합니다.
2. 타이핑할 내용이 들어 있는 텍스트 레이어를 선택합니다. 서체·크기·색상·문단·박스 텍스트·Transform 설정도 이 레이어를 기준으로 복사됩니다.
3. 타이밍 프리셋·속도·편차·시드를 설정합니다.
4. 필요하면 일반 키 3개, Space, Enter 오디오 파일을 지정합니다. 모든 파일을 비워 두면 텍스트만 생성됩니다.
5. 커서 모양(기본값은 `없음`)과 사운드 사용 여부를 고른 뒤 `생성`을 누릅니다.
6. 이미 생성된 `MoaType Text`(또는 기존 `KTYPE Text`) 레이어를 선택한 상태에서 속도·커서·사운드 설정을 바꾸고 `옵션 반영`을 누르면 기존 텍스트·커서·사운드가 함께 갱신됩니다.

생성 결과는 다음과 같이 정리됩니다. 두 레이어 모두 컴포지션 전체 길이를 유지하며, 재생헤드 이전에는 텍스트가 비어 있습니다.

- 메인 컴포지션: `MoaType Text`, 눈동자가 꺼진 `MoaType Sounds`
- 프로젝트 패널: `MoaType Sounds` 폴더 안의 `MoaType_Sound_<ID>` 프리컴프
- 사운드 프리컴프 내부: 실제 입력 이벤트별 오디오 레이어

선택한 원본 텍스트 레이어를 수정하거나 교체하지 않고 항상 새 `MoaType Text` 레이어를 만듭니다. 생성이 완료되면 원본 텍스트 레이어의 눈동자를 끄며, 레이어 자체는 유지합니다.

## 타이밍 프리셋

| 프리셋 | 용도 |
|---|---|
| 균등 | 자음·모음·공백·기호를 포함한 모든 개별 입력 이벤트를 같은 프레임 간격으로 배치합니다. `편차`와 `랜덤 시드`를 무시합니다. |
| 일반적인 타이핑 | 음절 내부는 빠르게 이어가고, 모든 공백 뒤에 짧은 휴지를 둡니다. |
| 자연스러운 | 입력은 연속된 덩어리로 이어가며, 공백 뒤 휴지는 약 35% 확률로만 길게 만듭니다. |
| 신중한 타이핑 | 전체 속도가 느리고 모든 공백·문장부호·Enter 뒤에 비교적 긴 휴지를 둡니다. |
| 독수리타법 | 전체 속도가 느리고 키 간 편차가 크며, 공백 뒤 휴지도 불규칙하게 넣습니다. |
| 빠른 채팅 | 음절 내부와 단어 경계를 가장 빠르게 이어가며 문장부호와 Enter도 짧게 처리합니다. |

`속도`는 모든 프리셋의 전체 배율입니다. `편차`는 균등을 제외한 프리셋의 키 간 변동 폭이며, `랜덤 시드`는 편차와 자연스러운 공백 휴지 선택을 재현합니다. 간격은 컴포지션 프레임레이트에 맞춰 반올림되며 모든 입력 이벤트 사이에 최소 1프레임을 둡니다.

이 구성은 한국어 키스트로크 로깅 연구에서 보고된 어절 경계 휴지, 단어 내부보다 경계에서 상대적으로 많은 휴지, 휴지 없이 이어지는 연속 입력 단위를 참고한 영상용 모델입니다. 연구 결과가 모든 한국어 모어 화자의 타이핑 속도를 정의하는 표준값은 아니므로, 절대적인 평균 속도보다 서로 다른 입력 습관이 구분되도록 설계했습니다.

- [키스트로크 분석을 활용한 한국어 학습자의 실시간 쓰기 과정 연구](https://www.dbpia.co.kr/journal/detail?nodeId=T15736466)
- [키스트로크 로깅 프로그램의 개발 및 활용](https://scholarworks.dongguk.edu/bitstream/sw.dongguk/26477/1/%EC%9D%BC%EB%B0%98%2005_%EA%B9%80%ED%98%9C%EC%97%B0%EC%99%B8%28%EC%B5%9C%EC%A2%85%29.pdf)

## 개발 및 테스트

한글 조합과 타이밍 엔진은 After Effects API에서 분리되어 있습니다.

```bash
npm test
```

테스트는 대표 단어, 혼합 문자열, NFD 한글, 이모지 그래프임 클러스터(피부색·국기·ZWJ·키캡), 전체 현대 한글 11,172음절 및 전이, 사운드 이벤트 분류, 랜덤 시드 재현성, 23.976fps/29.97fps 프레임 정렬, ES3 JSON 파서/직렬화를 검사합니다.

## 현재 제약

- 커서는 Source Text 표현식으로 마지막에 붙기 때문에 본문과 같은 글꼴·색상을 사용합니다.
- 사용자 지정 커서가 너무 넓으면 박스 텍스트의 마지막 줄바꿈에 영향을 줄 수 있습니다.
- 피치 편차는 오디오 레이어의 Time Stretch를 이용하므로 큰 값을 주면 소리 길이도 달라집니다. 자연스러운 결과에는 `0–30 cent` 정도가 적합합니다.
- AE 호스트 동작은 설치된 AE 버전·코덱에 영향을 받습니다. WAV 또는 AIFF 사용을 권장합니다.

## Premiere Pro 확장

현재 구현은 AE 패널입니다. 다음 단계에서는 동일한 `hangul-engine.jsxinc`의 호스트 비종속 로직을 JavaScript 모듈로 옮겨 Premiere UXP 패널에서 재사용할 수 있습니다.

권장 방식은 Premiere UXP가 입력 상태와 타이밍을 계산하고 MOGRT 및 사운드 클립을 타임라인에 삽입하는 구조입니다. Premiere 25.6 이상은 UXP와 `insertMogrtFromPath`를 제공하지만, MOGRT 텍스트 파라미터의 키프레임 지원 여부는 템플릿과 Premiere 버전별 PoC가 필요합니다.

- [Premiere UXP API](https://developer.adobe.com/premiere-pro/uxp/)
- [Premiere SequenceEditor API](https://developer.adobe.com/premiere-pro/uxp/ppro_reference/classes/sequenceeditor/)
- [Premiere의 MOGRT 설치와 사용](https://helpx.adobe.com/uk/premiere/desktop/add-text-images/use-motion-graphics-templates/where-do-i-get-motion-graphics-templates.html)
