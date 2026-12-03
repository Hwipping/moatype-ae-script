# MoaType for After Effects (CEP)

[한국어](#한국어) · [English](#english)

---

## 한국어

표준 두벌식 한글 조합 과정을 레이어 마커와 표현식으로 구현하고, 마커 타이밍에 맞춘 커서·키보드 사운드를 자동 생성하는 **Adobe After Effects 2023+ (v23.0 이상)** CEP 확장 패널입니다.

### 주요 기능

- **실제 두벌식 한글 조합**: `한글` → `ㅎ → 하 → 한 → 한ㄱ → 한그 → 한글` 등 복합 모음, 쌍자음, 겹받침, 연음 분해/조합 지원
- **마커 기반 3레이어 구조**:
  - `MoaType Text`: 0-키프레임 Source Text 표현식 + 레이어 마커(`mt_i`, `mt_c`, `mt_k`)로 동작해 타임라인에서 마커를 드래그해 타이밍을 자유롭게 수정 가능
  - `MoaType Cursor`: 텍스트 레이어에 종속된 프리컴프(`collapseTransformation` + `Fill` 이펙트). 막대(`|`), **색상 반전 블록(`▌`)**, 밑줄(`_`), 사용자 지정 기호 지원 및 한글 조합(IME) 규칙 반영
  - `MoaType Sounds`: 각 입력 이벤트별 1:1 오디오 레이어가 마커 타이밍에 맞춰 자동 정렬 (타자기·기계식·아이폰·노트북 내장 팩 및 사용자 WAV/MP3/M4A 5슬롯 지원)
- **리듬 및 속도 조절**: 6종 프리셋(균등·일반적인 타이핑·자연스러운·신중한 타이핑·독수리타법·빠른 채팅), `1×` 중심 로그 스케일 속도 슬라이더(`0.1×–10×`), 랜덤 편차·재현 시드
- **한/영 전환 및 업데이트**: 정보 탭에서 **한국어 / English** 즉시 전환, 시작 시 및 수동(`↻`) GitHub Releases 최신 버전 확인

### 요구 사양

- Adobe After Effects CC 2023 (v23.0) 이상 (macOS / Windows, CEP 11.0+)

### 설치 방법

최신 `.zxp` 파일은 [GitHub Releases](https://github.com/Hwipping/moatype-ae-script/releases/latest)에서 다운로드하세요.

#### 방법 1. ZXP 설치 프로그램 사용 (권장)

아래 ZXP 설치 도구 중 하나를 설치해 실행한 뒤, 다운로드한 `MoaType-1.3.0.zxp` 파일을 창에 드래그 앤 드롭(또는 더블클릭)합니다.

- **[aescripts + aeplugins ZXP/UXP Installer](https://aescripts.com/learn/zxp-installer/)** (권장 · macOS / Windows)
- **[Anastasiy's Extension Manager](https://install.anastasiy.com/)** (macOS / Windows)
- **[ZXPInstaller](https://zxpinstaller.com/)** (오픈소스 · macOS / Windows)

설치 후 After Effects를 재시작하고 **창 > 확장 > MoaType**(`Window > Extensions > MoaType`)에서 패널을 엽니다.

#### 방법 2. 수동 압축 해제 설치

1. 다운로드한 `MoaType-1.3.0.zxp` 파일의 확장자를 `.zip`으로 변경하고 압축을 풉니다. (`META-INF/signatures.xml` 포함 전체 유지)
2. 압축을 푼 폴더 이름을 `com.moatype.panel`로 지정하고 아래 경로에 복사합니다.
   - **macOS (현재 사용자)**: `~/Library/Application Support/Adobe/CEP/extensions/com.moatype.panel`
   - **macOS (전체 사용자)**: `/Library/Application Support/Adobe/CEP/extensions/com.moatype.panel`
   - **Windows (현재 사용자)**: `%APPDATA%\Adobe\CEP\extensions\com.moatype.panel`
   - **Windows (전체 사용자)**: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\com.moatype.panel`
3. After Effects를 재시작한 뒤 **창 > 확장 > MoaType**으로 실행합니다.

#### 방법 3. 개발자 심볼릭 링크 연결 (macOS)

저장소를 클론한 뒤 심볼릭 링크와 `PlayerDebugMode`를 한 번에 설정합니다.

```bash
npm run dev:link
```

- 연결 상태 확인 / 해제: `npm run dev:status`, `npm run dev:unlink`
- 패널 내 즉시 새로고침: 하단 `⋯` 메뉴 → `패널 새로고침 (Cmd+Shift+R)` 또는 플라이아웃 메뉴

### 사용법

1. 컴포지션을 열고 타이핑을 시작할 위치로 재생헤드(CTI)를 옮긴 뒤 텍스트 레이어를 선택합니다.
2. **타이핑** 탭에서 프리셋·속도 배율·커서 모양(깜빡임 옵션 포함)·리듬 편차를 설정합니다.
3. **사운드** 탭에서 내장 프리셋(타자기/기계식/아이폰/노트북) 또는 **커스텀** 5개 슬롯을 지정하고 볼륨·피치 편차를 맞춥니다.
4. **생성**을 클릭하면 `MoaType Text`, `MoaType Cursor`, `MoaType Sounds` 레이어가 생성되고 원본 레이어는 눈만 꺼집니다.
5. 수정 시에는 타임라인의 마커 위치를 직접 옮기거나, `MoaType Text` 레이어를 선택한 상태로 패널 옵션을 바꾸고 **옵션 반영**을 클릭하세요. (`MoaType Cursor` 색상은 이펙트 컨트롤의 `Fill` 색상으로 변경 가능)

### 업데이트

- 패널 실행 시 GitHub Releases에서 새 버전을 자동으로 확인하며, 업데이트가 있으면 **정보** 탭에 표시 점과 **업데이트** 버튼이 활성화됩니다.
- **정보** 탭의 `↻` 버튼으로 언제든 수동 확인할 수 있으며, **업데이트**를 누르면 최신 `.zxp` 다운로드가 열립니다. 받은 `.zxp`를 ZXP Installer로 다시 설치한 뒤 After Effects를 재시작하세요.

### 개발 및 테스트

```bash
npm test
npm run check
```

---

## English

**MoaType** is an **Adobe After Effects 2023+ (v23.0+)** CEP extension that builds authentic Korean 2-beolsik Hangul typing animations, IME-aware cursors, and 1:1 synced keystroke sound layers driven by timeline layer markers.

### Key Features

- **Authentic 2-beolsik Hangul IME Composition**: Breaks down compound vowels, double consonants, and complex final consonants (`한글` → `ㅎ → 하 → 한 → 한ㄱ → 한그 → 한글`).
- **Marker-Driven 3-Layer Architecture**:
  - `MoaType Text`: 0-keyframe Source Text expression driven by `mt_i` / `mt_c` / `mt_k` layer markers — drag markers freely on the timeline to re-time keystrokes.
  - `MoaType Cursor`: Parented precomp (`collapseTransformation` + editable `Fill` effect) supporting bar (`|`), **color-inverting block (`▌`)**, underline (`_`), and custom glyphs with IME composition positioning.
  - `MoaType Sounds`: Per-keystroke audio layers aligned 1:1 to marker timings, with 4 built-in packs (Typewriter, Mechanical, iPhone, Laptop) plus 5 custom audio slots (`WAV`/`MP3`/`M4A` preview).
- **Rhythm & Speed Controls**: 6 timing presets, center-anchored logarithmic `1×` speed multiplier (`0.1×–10×`), jitter, and reproducible seed.
- **Bilingual UI & Updater**: Instant **한국어 / English** switcher in the **Info** tab, preset JSON import/export, and automatic GitHub Releases update check.

### Requirements

- Adobe After Effects CC 2023 (v23.0) or later (macOS / Windows, CEP 11.0+)

### Installation

Download the latest `.zxp` package from [GitHub Releases](https://github.com/Hwipping/moatype-ae-script/releases/latest).

#### Method 1. ZXP Installer App (Recommended)

Install and open one of the ZXP installer utilities below, then drag and drop `MoaType-1.3.0.zxp` into the window (or double-click on Windows):

- **[aescripts + aeplugins ZXP/UXP Installer](https://aescripts.com/learn/zxp-installer/)** (Recommended · macOS / Windows)
- **[Anastasiy's Extension Manager](https://install.anastasiy.com/)** (macOS / Windows)
- **[ZXPInstaller](https://zxpinstaller.com/)** (Open-source · macOS / Windows)

Restart After Effects and open **Window > Extensions > MoaType**.

#### Method 2. Manual Zip Extraction

1. Rename `MoaType-1.3.0.zxp` to `MoaType-1.3.0.zip` and extract the archive (keep `META-INF/signatures.xml` intact).
2. Place the extracted folder named `com.moatype.panel` into your Adobe CEP extensions directory:
   - **macOS (Current user)**: `~/Library/Application Support/Adobe/CEP/extensions/com.moatype.panel`
   - **macOS (System-wide)**: `/Library/Application Support/Adobe/CEP/extensions/com.moatype.panel`
   - **Windows (Current user)**: `%APPDATA%\Adobe\CEP\extensions\com.moatype.panel`
   - **Windows (System-wide)**: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\com.moatype.panel`
3. Restart After Effects and launch **Window > Extensions > MoaType**.

#### Method 3. Developer Symlink (macOS)

Clone this repository and link it directly with `PlayerDebugMode` enabled:

```bash
npm run dev:link
```

- Check or remove link: `npm run dev:status`, `npm run dev:unlink`
- Hot reload panel & host JSX: `⋯` menu → `Reload Panel (Cmd+Shift+R)` or the panel flyout menu

### Usage

1. Open a composition, move the playhead (CTI) to the desired start time, and select a text layer.
2. Configure preset, speed multiplier, cursor style/blink behavior, and rhythm jitter in the **Typing** tab.
3. Choose a built-in sound pack or assign custom audio files in the **Sound** tab.
4. Click **Generate** to create `MoaType Text`, `MoaType Cursor`, and `MoaType Sounds` (your original text layer stays preserved with visibility turned off).
5. To adjust later, drag layer markers on the timeline or select `MoaType Text`, tweak options, and click **Apply Options**. (Cursor color can be changed anytime via the `Fill` effect on `MoaType Cursor`.)

### Updating

- MoaType checks GitHub Releases automatically on startup and shows an indicator dot on the **Info** tab when a newer release is available.
- Open the **Info** tab, click `↻` to check manually, and click **Update** to download the latest `.zxp`. Install it with your ZXP Installer and restart After Effects.

### Development & Tests

```bash
npm test
npm run check
```
