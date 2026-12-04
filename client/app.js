(function (global) {
    "use strict";

    var STORAGE_KEY = "moatype.settings.v2";
    var LANG_STORAGE_KEY = "moatype.lang.v1";
    var APP_VERSION = "1.3.1";
    var GITHUB_REPO_URL = "https://github.com/Hwipping/moatype-ae-script";
    var GITHUB_RELEASES_API = "https://api.github.com/repos/Hwipping/moatype-ae-script/releases/latest";
    var PRESET_KEYS = ["uniform", "standard", "natural", "deliberate", "hunt", "fast"];
    var CURSOR_GLYPHS = ["", "|", "▌", "_"];
    var AFTER_MODES = ["hide", "hold", "blink"];
    var SOUND_SLOTS = ["key1", "key2", "key3", "space", "enter"];
    var SOUND_PRESETS = ["typewriter", "mechanical", "iphone", "laptop", "custom"];

    var I18N = {
        ko: {
            "tab.typing": "타이핑",
            "tab.sound": "사운드",
            "tab.info": "정보",
            "label.preset": "프리셋",
            "preset.0.name": "균등",
            "preset.1.name": "일반적인 타이핑",
            "preset.2.name": "자연스러운",
            "preset.3.name": "신중한 타이핑",
            "preset.4.name": "독수리타법",
            "preset.5.name": "빠른 채팅",
            "preset.0.desc": "모든 자모·공백·기호를 동일한 프레임 간격으로 배치",
            "preset.1.desc": "음절 안은 빠르게 이어가고 공백마다 짧은 휴지",
            "preset.2.desc": "연속 입력 흐름에 일부 어절 끝만 자연스러운 호흡",
            "preset.3.desc": "차분한 속도로 공백·문장부호·줄바꿈마다 여유 있는 휴지",
            "preset.4.desc": "느리고 키 간 편차가 큰 불규칙한 리듬",
            "preset.5.desc": "짧은 간격과 최소 휴지로 빠르게 입력",
            "label.speed": "속도 배율",
            "aria.speedSlider": "속도 배율 슬라이더",
            "speed.slow": "느리게",
            "speed.fast": "빠르게",
            "speed.normal": "기본",
            "speed.scaleSlow": "◀ 느리게",
            "speed.scaleSlowTitle": "0.5× (2배 느리게)",
            "speed.scaleReset": "1× 기본",
            "speed.scaleResetTitle": "기본 속도(1×)로 초기화",
            "speed.scaleFast": "빠르게 ▶",
            "speed.scaleFastTitle": "2× (2배 빠르게)",
            "label.cursor": "커서",
            "aria.cursorShape": "커서 모양",
            "cursor.none": "없음",
            "cursor.barTitle": "막대 |",
            "cursor.blockTitle": "반전 블록 ▌",
            "cursor.underTitle": "밑줄 _",
            "cursor.custom": "직접",
            "label.customCursor": "사용자 기호",
            "cursor.customPlaceholder": "예: ◀ 또는 _>",
            "label.blinkHz": "깜빡임(Hz)",
            "label.cursorDuring": "입력 중",
            "cursor.during.0": "깜빡임",
            "cursor.during.1": "항상 표시",
            "label.cursorAfter": "종료 후",
            "cursor.after.0": "숨김",
            "cursor.after.1": "고정",
            "cursor.after.2": "계속 깜빡임",
            "label.rhythm": "리듬 세부 설정",
            "rhythm.uniformMode": "균등 모드",
            "rhythm.summary": "편차 {jitter}% · 시드 #{seed}",
            "label.jitter": "랜덤 편차",
            "rhythm.uniformHint": "균등 프리셋은 편차와 리듬 섞기를 무시합니다.",
            "label.seed": "변화 패턴",
            "rhythm.newSeed": "리듬 다시 섞기",
            "rhythm.seedTitle": "재현용 패턴 번호(시드)",
            "sound.toggleTitle": "키보드 사운드 사용",
            "sound.toggleHint": "생성 시 오디오 프리컴프 추가",
            "aria.soundPreset": "사운드 프리셋",
            "soundPreset.typewriter": "타자기",
            "soundPreset.mechanical": "기계식",
            "soundPreset.iphone": "아이폰",
            "soundPreset.laptop": "노트북",
            "soundPreset.custom": "커스텀",
            "soundPreset.typewriter.desc": "금속 타격음과 Enter 캐리지 리턴 벨 사운드",
            "soundPreset.mechanical.desc": "묵직한 타건감과 깊은 스태빌라이저 사운드",
            "soundPreset.iphone.desc": "짧고 부드러운 모바일 터치 키보드 사운드",
            "soundPreset.laptop.desc": "가볍고 선명한 팬터그래프 키보드 사운드",
            "sound.previewNormal": "일반 키 ▶",
            "sound.previewSpace": "Space ▶",
            "sound.previewEnter": "Enter ▶",
            "sound.slot.key1": "일반 1",
            "sound.slot.key2": "일반 2",
            "sound.slot.key3": "일반 3",
            "sound.slot.space": "Space",
            "sound.slot.enter": "Enter",
            "sound.unassigned": "미지정",
            "sound.chipAssignTitle": "클릭하여 사운드 파일 선택",
            "sound.chipMissingTitle": "파일을 찾을 수 없습니다: {path}",
            "sound.previewTitle": "미리듣기",
            "sound.browse": "선택",
            "sound.clearTitle": "비우기",
            "label.volume": "볼륨",
            "label.pitch": "피치 편차",
            "sound.hint": "일반 키 3종은 입력마다 무작위 교대 · 미리듣기는 WAV/MP3/M4A 지원",
            "info.updateBtn": "업데이트",
            "info.checkTitle": "업데이트 확인",
            "aria.language": "언어 선택",
            "update.idle": "GitHub 릴리즈에서 최신 버전을 확인합니다.",
            "update.checking": "GitHub 릴리즈 확인 중...",
            "update.unsupported": "이 환경에서는 업데이트 확인을 지원하지 않습니다.",
            "update.noRelease": "배포된 릴리즈가 아직 없습니다.",
            "update.available": "새 버전 {version} 사용 가능",
            "update.latest": "최신 버전입니다 (v{version}).",
            "update.checkError": "릴리즈 정보를 확인할 수 없습니다.",
            "context.refreshTitle": "선택 레이어 새로고침",
            "context.previewMode": "브라우저 미리보기 모드 (After Effects 미연결)",
            "context.noComp": "활성 컴포지션 없음",
            "context.selectTextLayer": "{compName} · 텍스트 레이어를 선택하세요",
            "estimate.idle": "텍스트 레이어를 선택하면 입력 수와 예상 길이를 계산합니다.",
            "estimate.empty": "0개 키 입력 이벤트 (레이어 내용이 비어 있습니다)",
            "estimate.summary": "{count}개 입력 · 예상 {duration}초",
            "estimate.overflow": "현재 재생헤드 기준으로 컴포지션 길이({duration}초)를 넘습니다.",
            "action.generate": "생성",
            "action.duplicate": "복제 생성",
            "action.apply": "옵션 반영",
            "menu.moreTitle": "프리셋 · 패널 메뉴",
            "menu.export": "프리셋 내보내기 (.json)",
            "menu.import": "프리셋 불러오기 (.json)",
            "menu.reload": "패널 새로고침 (Cmd+Shift+R)",
            "flyout.reload": "패널 새로고침 (Reload)",
            "dialog.browseSoundTitle": "키보드 사운드 선택",
            "dialog.savePresetTitle": "MoaType 프리셋 저장",
            "dialog.loadPresetTitle": "MoaType 프리셋 불러오기",
            "status.ready": "준비됨",
            "status.ctxRefreshed": "레이어 컨텍스트를 갱신했습니다.",
            "status.ctxFailed": "컨텍스트 확인 실패",
            "status.generating": "타이핑 레이어 생성 중...",
            "status.generated": "{count}개 입력 · {duration}초 · 생성 완료",
            "status.generateFailed": "생성에 실패했습니다.",
            "status.applying": "옵션 반영 중...",
            "status.appliedMarkers": "마커 타이밍 유지 · 사운드·커서 반영 완료",
            "status.appliedFull": "{count}개 입력 · {duration}초 · 옵션 반영 완료",
            "status.applyFailed": "옵션 반영에 실패했습니다.",
            "status.selectAudioFirst": "먼저 사운드 파일을 선택해 주세요.",
            "status.aiffUnsupported": "AIFF 형식은 패널 미리듣기를 지원하지 않습니다. AE 타임라인에서는 정상 동작합니다.",
            "status.audioReadFailed": "오디오 파일을 읽을 수 없습니다.",
            "status.previewCepOnly": "로컬 경로 미리듣기는 After Effects CEP 패널에서 지원됩니다.",
            "status.audioCodecUnsupported": "이 오디오 코덱은 Chromium 미리듣기에서 재생할 수 없습니다.",
            "status.previewFailed": "오디오 미리듣기 실패: {err}",
            "status.soundAssigned": "사운드 지정: {name}",
            "status.presetSaved": "프리셋을 저장했습니다.",
            "status.presetSaveFailed": "프리셋을 저장할 수 없습니다.",
            "status.presetReadFailed": "프리셋 파일을 읽을 수 없습니다.",
            "status.presetNotObject": "프리셋 최상위 구조가 객체가 아닙니다.",
            "status.presetLoaded": "프리셋을 불러왔습니다.",
            "status.presetInvalid": "올바른 프리셋 JSON이 아닙니다: {err}",
            "update.opened": "업데이트 파일 다운로드를 열었습니다. ZXP Installer로 설치 후 AE를 재시작하세요."
        },
        en: {
            "tab.typing": "Typing",
            "tab.sound": "Sound",
            "tab.info": "Info",
            "label.preset": "Preset",
            "preset.0.name": "Uniform",
            "preset.1.name": "Standard Typing",
            "preset.2.name": "Natural",
            "preset.3.name": "Deliberate",
            "preset.4.name": "Hunt & Peck",
            "preset.5.name": "Fast Chat",
            "preset.0.desc": "Uniform frame spacing for every jamo, space, and symbol",
            "preset.1.desc": "Fast inside syllables with short pauses at spaces",
            "preset.2.desc": "Continuous typing flow with natural pauses at phrase ends",
            "preset.3.desc": "Steady pace with clear pauses at spaces, punctuation, and breaks",
            "preset.4.desc": "Slow, irregular rhythm with wide timing variation",
            "preset.5.desc": "Short intervals with minimal pauses for rapid input",
            "label.speed": "Speed",
            "aria.speedSlider": "Speed multiplier slider",
            "speed.slow": "Slower",
            "speed.fast": "Faster",
            "speed.normal": "Normal",
            "speed.scaleSlow": "◀ Slower",
            "speed.scaleSlowTitle": "0.5× (Half speed)",
            "speed.scaleReset": "1× Normal",
            "speed.scaleResetTitle": "Reset to 1× speed",
            "speed.scaleFast": "Faster ▶",
            "speed.scaleFastTitle": "2× (Double speed)",
            "label.cursor": "Cursor",
            "aria.cursorShape": "Cursor style",
            "cursor.none": "None",
            "cursor.barTitle": "Bar |",
            "cursor.blockTitle": "Invert Block ▌",
            "cursor.underTitle": "Underline _",
            "cursor.custom": "Custom",
            "label.customCursor": "Symbol",
            "cursor.customPlaceholder": "e.g. ◀ or _>",
            "label.blinkHz": "Blink (Hz)",
            "label.cursorDuring": "Typing",
            "cursor.during.0": "Blink",
            "cursor.during.1": "Always On",
            "label.cursorAfter": "After End",
            "cursor.after.0": "Hide",
            "cursor.after.1": "Hold",
            "cursor.after.2": "Keep Blinking",
            "label.rhythm": "Rhythm Details",
            "rhythm.uniformMode": "Uniform mode",
            "rhythm.summary": "Jitter {jitter}% · Seed #{seed}",
            "label.jitter": "Jitter",
            "rhythm.uniformHint": "Uniform preset ignores jitter and seed.",
            "label.seed": "Pattern",
            "rhythm.newSeed": "Shuffle Rhythm",
            "rhythm.seedTitle": "Reproducible seed number",
            "sound.toggleTitle": "Enable Keystroke Sound",
            "sound.toggleHint": "Adds audio precomp on generate",
            "aria.soundPreset": "Sound preset",
            "soundPreset.typewriter": "Typewriter",
            "soundPreset.mechanical": "Mechanical",
            "soundPreset.iphone": "iPhone",
            "soundPreset.laptop": "Laptop",
            "soundPreset.custom": "Custom",
            "soundPreset.typewriter.desc": "Crisp metal strikes with carriage return bell",
            "soundPreset.mechanical.desc": "Deep tactile switch with solid stabilizer thock",
            "soundPreset.iphone.desc": "Short, soft mobile touch keyboard taps",
            "soundPreset.laptop.desc": "Light, crisp scissor-switch laptop keys",
            "sound.previewNormal": "Key ▶",
            "sound.previewSpace": "Space ▶",
            "sound.previewEnter": "Enter ▶",
            "sound.slot.key1": "Key 1",
            "sound.slot.key2": "Key 2",
            "sound.slot.key3": "Key 3",
            "sound.slot.space": "Space",
            "sound.slot.enter": "Enter",
            "sound.unassigned": "Unassigned",
            "sound.chipAssignTitle": "Click to choose audio file",
            "sound.chipMissingTitle": "File not found: {path}",
            "sound.previewTitle": "Preview",
            "sound.browse": "Browse",
            "sound.clearTitle": "Clear",
            "label.volume": "Volume",
            "label.pitch": "Pitch",
            "sound.hint": "3 normal keys alternate randomly · Preview supports WAV/MP3/M4A",
            "info.updateBtn": "Update",
            "info.checkTitle": "Check for Updates",
            "aria.language": "Language",
            "update.idle": "Check GitHub Releases for the latest version.",
            "update.checking": "Checking GitHub Releases...",
            "update.unsupported": "Update checks are not supported in this environment.",
            "update.noRelease": "No published release found yet.",
            "update.available": "New version {version} available",
            "update.latest": "Up to date (v{version}).",
            "update.checkError": "Unable to check release info.",
            "context.refreshTitle": "Refresh selected layer",
            "context.previewMode": "Browser preview (After Effects disconnected)",
            "context.noComp": "No active composition",
            "context.selectTextLayer": "{compName} · Select a text layer",
            "estimate.idle": "Select a text layer to estimate keystrokes and duration.",
            "estimate.empty": "0 keystroke events (text layer is empty)",
            "estimate.summary": "{count} keys · ~{duration}s",
            "estimate.overflow": "Exceeds comp duration ({duration}s) at current playhead.",
            "action.generate": "Generate",
            "action.duplicate": "Duplicate",
            "action.apply": "Apply Options",
            "menu.moreTitle": "Presets · Panel Menu",
            "menu.export": "Export Preset (.json)",
            "menu.import": "Import Preset (.json)",
            "menu.reload": "Reload Panel (Cmd+Shift+R)",
            "flyout.reload": "Reload Panel",
            "dialog.browseSoundTitle": "Select Keystroke Sound",
            "dialog.savePresetTitle": "Save MoaType Preset",
            "dialog.loadPresetTitle": "Load MoaType Preset",
            "status.ready": "Ready",
            "status.ctxRefreshed": "Layer context refreshed.",
            "status.ctxFailed": "Context check failed",
            "status.generating": "Generating typing layers...",
            "status.generated": "{count} keys · {duration}s · Generated",
            "status.generateFailed": "Generation failed.",
            "status.applying": "Applying options...",
            "status.appliedMarkers": "Markers kept · Sound & cursor updated",
            "status.appliedFull": "{count} keys · {duration}s · Updated",
            "status.applyFailed": "Failed to apply options.",
            "status.selectAudioFirst": "Select a sound file first.",
            "status.aiffUnsupported": "AIFF preview isn't supported in the panel; works normally in AE.",
            "status.audioReadFailed": "Unable to read audio file.",
            "status.previewCepOnly": "Local file preview works inside After Effects CEP.",
            "status.audioCodecUnsupported": "Codec not playable in Chromium preview.",
            "status.previewFailed": "Audio preview failed: {err}",
            "status.soundAssigned": "Sound set: {name}",
            "status.presetSaved": "Preset saved.",
            "status.presetSaveFailed": "Failed to save preset.",
            "status.presetReadFailed": "Failed to read preset file.",
            "status.presetNotObject": "Preset root must be a JSON object.",
            "status.presetLoaded": "Preset loaded.",
            "status.presetInvalid": "Invalid preset JSON: {err}",
            "update.opened": "Opened ZXP download. Install via ZXP Installer and restart AE."
        }
    };

    global.MoaTypeI18n = I18N;

    var cep = global.MoaTypeCep;
    var core = global.MoaTypeCore;

    var state = {
        lang: "ko",
        busy: false,
        cursorStyleIndex: 0,
        soundPreset: "mechanical",
        presetPreviewKeyIdx: 0,
        soundPaths: {
            key1: "",
            key2: "",
            key3: "",
            space: "",
            enter: ""
        },
        context: {
            hasComp: false,
            compName: "",
            fps: 30,
            compDuration: 0,
            compTime: 0,
            hasTextLayer: false,
            layerName: "",
            isGeneratedLayer: false,
            hasLinkedSound: false,
            text: ""
        },
        previewAudio: null,
        focusTimer: null,
        statusKey: "status.ready",
        statusVars: null,
        statusTone: "",
        update: {
            checking: false,
            latestVersion: "",
            downloadUrl: "",
            statusKey: "update.idle",
            statusVars: null,
            statusTone: ""
        }
    };

    var dom = {};

    function byId(id) {
        return global.document.getElementById(id);
    }

    function clampNum(raw, fallback, min, max) {
        var n = parseFloat(raw);
        if (isNaN(n) || !isFinite(n)) { n = fallback; }
        if (min !== undefined) { n = Math.max(min, n); }
        if (max !== undefined) { n = Math.min(max, n); }
        return n;
    }

    function clampInt(raw, fallback, min, max) {
        var n = parseInt(raw, 10);
        if (isNaN(n)) { n = fallback; }
        if (min !== undefined) { n = Math.max(min, n); }
        if (max !== undefined) { n = Math.min(max, n); }
        return n;
    }

    function basename(filePath) {
        var str = String(filePath || "").trim();
        if (!str) { return ""; }
        var parts = str.split(/[\\/]/);
        return parts[parts.length - 1] || str;
    }

    function sliderToSpeed(sliderVal) {
        var v = clampNum(sliderVal, 0, -100, 100);
        if (Math.abs(v) < 0.001) { return 1; }
        return Math.round(Math.pow(4, v / 100) * 100) / 100;
    }

    function speedToSlider(speed) {
        var s = clampNum(speed, 1, 0.1, 10);
        var raw = Math.round((Math.log(s) / Math.log(4)) * 100);
        return Math.max(-100, Math.min(100, raw));
    }

    global.MoaTypeSpeedScale = {
        sliderToSpeed: sliderToSpeed,
        speedToSlider: speedToSlider
    };

    function t(key, vars) {
        var pack = I18N[state.lang] || I18N.ko;
        var template = pack[key] !== undefined ? pack[key] : (I18N.ko[key] !== undefined ? I18N.ko[key] : key);
        var str = String(template);
        if (vars && typeof vars === "object") {
            var k;
            for (k in vars) {
                if (Object.prototype.hasOwnProperty.call(vars, k)) {
                    str = str.split("{" + k + "}").join(String(vars[k]));
                }
            }
        }
        return str;
    }

    function loadSavedLanguage() {
        try {
            var saved = String(global.localStorage.getItem(LANG_STORAGE_KEY) || "");
            if (saved === "ko" || saved === "en") { return saved; }
        } catch (ignoreLang) {}
        return "ko";
    }

    function saveLanguage(lang) {
        try {
            global.localStorage.setItem(LANG_STORAGE_KEY, lang);
        } catch (ignoreLang) {}
    }

    function syncSpeedUi(speed, updateInput) {
        var s = clampNum(speed, 1, 0.1, 10);
        if (updateInput) {
            dom.speedInput.value = String(s);
        }
        dom.speedSlider.value = String(speedToSlider(s));
        if (s < 0.995) {
            dom.speedModeBadge.textContent = t("speed.slow");
            dom.speedModeBadge.className = "speed-badge is-slow";
        } else if (s > 1.005) {
            dom.speedModeBadge.textContent = t("speed.fast");
            dom.speedModeBadge.className = "speed-badge is-fast";
        } else {
            dom.speedModeBadge.textContent = t("speed.normal");
            dom.speedModeBadge.className = "speed-badge is-normal";
        }
    }

    function syncJitterUi(jitterPercent, updateInput) {
        var j = clampNum(jitterPercent, 15, 0, 100);
        if (updateInput) {
            dom.jitterInput.value = String(j);
        }
        dom.jitterSlider.value = String(j);
    }

    function syncVolumeUi(volumeDb, updateInput) {
        var v = clampNum(volumeDb, -6, -96, 24);
        if (updateInput) {
            dom.volumeDbInput.value = String(v);
        }
        dom.volumeSlider.value = String(Math.max(-36, Math.min(12, v)));
    }

    function syncPitchUi(pitchCents, updateInput) {
        var p = clampNum(pitchCents, 0, 0, 1200);
        if (updateInput) {
            dom.pitchCentsInput.value = String(p);
        }
        dom.pitchSlider.value = String(Math.max(0, Math.min(100, p)));
    }

    function setStatus(message, tone) {
        state.statusKey = "";
        state.statusVars = null;
        state.statusTone = tone || "";
        dom.statusBar.textContent = message;
        dom.statusBar.className = "status-bar" + (tone ? " is-" + tone : "");
    }

    function setStatusKey(key, tone, vars) {
        state.statusKey = key;
        state.statusVars = vars || null;
        state.statusTone = tone || "";
        dom.statusBar.textContent = t(key, vars);
        dom.statusBar.className = "status-bar" + (tone ? " is-" + tone : "");
    }

    function readSettingsFromDom() {
        var presetIndex = clampInt(dom.presetSelect.value, 2, 0, 5);
        var speed = clampNum(dom.speedInput.value, 1, 0.1, 10);
        var jitterPercent = clampNum(dom.jitterInput.value, 15, 0, 100);
        var seed = Math.round(clampNum(dom.seedInput.value, 1, 1, 2147483647));
        var cursorStyleIndex = clampInt(state.cursorStyleIndex, 0, 0, 4);
        var customCursor = String(dom.customCursorInput.value || "");
        var blinkHz = clampNum(dom.blinkHzInput.value, 2, 0.1, 20);
        var cursorDuringIndex = clampInt(dom.cursorDuringSelect.value, 0, 0, 1);
        var cursorAfterIndex = clampInt(dom.cursorAfterSelect.value, 0, 0, 2);
        var soundEnabled = !!dom.soundEnabledCheck.checked;
        var volumeDb = clampNum(dom.volumeDbInput.value, -6, -96, 24);
        var pitchCents = clampNum(dom.pitchCentsInput.value, 0, 0, 1200);

        return {
            presetVersion: 2,
            presetIndex: presetIndex,
            speed: String(speed),
            jitter: String(jitterPercent),
            seed: String(seed),
            cursorStyleIndex: cursorStyleIndex,
            customCursor: customCursor,
            blinkHz: String(blinkHz),
            cursorDuringIndex: cursorDuringIndex,
            cursorAfterIndex: cursorAfterIndex,
            soundEnabled: soundEnabled,
            soundPreset: state.soundPreset,
            volumeDb: String(volumeDb),
            pitchCents: String(pitchCents),
            keySounds: [
                String(state.soundPaths.key1 || "").trim(),
                String(state.soundPaths.key2 || "").trim(),
                String(state.soundPaths.key3 || "").trim()
            ],
            spaceSound: String(state.soundPaths.space || "").trim(),
            enterSound: String(state.soundPaths.enter || "").trim()
        };
    }

    function isValidSoundPreset(name) {
        var i;
        for (i = 0; i < SOUND_PRESETS.length; i += 1) {
            if (SOUND_PRESETS[i] === name) { return true; }
        }
        return false;
    }

    function hasAnyCustomSound() {
        return !!(
            state.soundPaths.key1 ||
            state.soundPaths.key2 ||
            state.soundPaths.key3 ||
            state.soundPaths.space ||
            state.soundPaths.enter
        );
    }

    function resolveBundledSoundPaths(presetId) {
        var base = cep.isCep()
            ? cep.getExtensionPath() + "/assets/sounds/" + presetId
            : "../assets/sounds/" + presetId;
        return {
            normal: [base + "/key1.wav", base + "/key2.wav", base + "/key3.wav"],
            space: base + "/space.wav",
            enter: base + "/enter.wav"
        };
    }

    function applySettingsToDom(data) {
        if (!data || typeof data !== "object") { return; }
        if (data.presetIndex !== undefined) {
            var pIdx = clampInt(data.presetIndex, 2, 0, 5);
            if (data.presetVersion === undefined && pIdx === 1) { pIdx = 5; }
            dom.presetSelect.value = String(pIdx);
        }
        if (data.speed !== undefined) {
            syncSpeedUi(clampNum(data.speed, 1, 0.1, 10), true);
        }
        if (data.jitter !== undefined) {
            syncJitterUi(clampNum(data.jitter, 15, 0, 100), true);
        } else if (data.jitterPercent !== undefined) {
            syncJitterUi(clampNum(data.jitterPercent, 15, 0, 100), true);
        }
        if (data.seed !== undefined) {
            dom.seedInput.value = String(Math.round(clampNum(data.seed, 1, 1, 2147483647)));
        }
        if (data.cursorStyleIndex !== undefined) {
            var cIdx = clampInt(data.cursorStyleIndex, 0, 0, 4);
            if (data.presetVersion === undefined && data.customCursor && cIdx > 0) {
                cIdx = 4;
            }
            state.cursorStyleIndex = cIdx;
        }
        if (data.customCursor !== undefined) {
            dom.customCursorInput.value = String(data.customCursor);
        }
        if (data.blinkHz !== undefined) {
            dom.blinkHzInput.value = String(clampNum(data.blinkHz, 2, 0.1, 20));
        }
        if (data.cursorDuringIndex !== undefined) {
            dom.cursorDuringSelect.value = String(clampInt(data.cursorDuringIndex, 0, 0, 1));
        }
        if (data.cursorAfterIndex !== undefined) {
            dom.cursorAfterSelect.value = String(clampInt(data.cursorAfterIndex, 0, 0, 2));
        }
        if (data.soundEnabled !== undefined) {
            dom.soundEnabledCheck.checked = !!data.soundEnabled;
        }
        if (data.volumeDb !== undefined) {
            syncVolumeUi(clampNum(data.volumeDb, -6, -96, 24), true);
        }
        if (data.pitchCents !== undefined) {
            syncPitchUi(clampNum(data.pitchCents, 0, 0, 1200), true);
        }
        if (Array.isArray(data.keySounds)) {
            state.soundPaths.key1 = String(data.keySounds[0] || "").trim();
            state.soundPaths.key2 = String(data.keySounds[1] || "").trim();
            state.soundPaths.key3 = String(data.keySounds[2] || "").trim();
        }
        if (data.spaceSound !== undefined) {
            state.soundPaths.space = String(data.spaceSound || "").trim();
        }
        if (data.enterSound !== undefined) {
            state.soundPaths.enter = String(data.enterSound || "").trim();
        }
        if (data.soundPreset !== undefined && isValidSoundPreset(String(data.soundPreset))) {
            state.soundPreset = String(data.soundPreset);
        } else {
            state.soundPreset = hasAnyCustomSound() ? "custom" : "mechanical";
        }
        syncUiState();
        updateEstimate();
    }

    function saveLocalSettings() {
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(readSettingsFromDom()));
        } catch (ignoreStorage) {}
    }

    function loadLocalSettings() {
        try {
            var raw = global.localStorage.getItem(STORAGE_KEY);
            if (!raw) { return null; }
            return JSON.parse(raw);
        } catch (ignoreStorage) {
            return null;
        }
    }

    function buildHostPayload() {
        var s = readSettingsFromDom();
        var cursorIdx = s.cursorStyleIndex;
        var glyph = cursorIdx === 4 ? s.customCursor : (CURSOR_GLYPHS[cursorIdx] || "");
        var soundPaths = state.soundPreset === "custom"
            ? { normal: s.keySounds, space: s.spaceSound, enter: s.enterSound }
            : resolveBundledSoundPaths(state.soundPreset);
        return {
            options: {
                preset: PRESET_KEYS[s.presetIndex] || "natural",
                speed: parseFloat(s.speed),
                jitter: parseFloat(s.jitter) / 100,
                seed: parseInt(s.seed, 10),
                cursor: {
                    styleIndex: cursorIdx,
                    glyph: glyph,
                    blinkHz: parseFloat(s.blinkHz),
                    during: s.cursorDuringIndex === 1 ? "always" : "blink",
                    after: AFTER_MODES[s.cursorAfterIndex] || "hide"
                },
                sound: {
                    enabled: s.soundEnabled,
                    volumeDb: parseFloat(s.volumeDb),
                    pitchCents: parseFloat(s.pitchCents)
                }
            },
            soundPaths: soundPaths
        };
    }

    function syncSoundChips() {
        var i;
        for (i = 0; i < SOUND_SLOTS.length; i += 1) {
            var slot = SOUND_SLOTS[i];
            var chip = dom.soundChips[slot];
            if (!chip) { continue; }
            var fullPath = String(state.soundPaths[slot] || "").trim();
            var name = basename(fullPath);
            chip.classList.remove("is-empty");
            chip.classList.remove("is-missing");
            if (!fullPath) {
                chip.textContent = t("sound.unassigned");
                chip.title = t("sound.chipAssignTitle");
                chip.classList.add("is-empty");
            } else {
                chip.textContent = name;
                chip.title = fullPath;
                if (!cep.fileExists(fullPath)) {
                    chip.classList.add("is-missing");
                    chip.title = t("sound.chipMissingTitle", { path: fullPath });
                }
            }
        }
    }

    function syncSegmentedButtons(buttons, activeAttr, activeVal) {
        var i;
        for (i = 0; i < buttons.length; i += 1) {
            var isMatch = buttons[i].getAttribute(activeAttr) === String(activeVal);
            if (isMatch) {
                buttons[i].classList.add("is-active");
                buttons[i].setAttribute("aria-checked", "true");
            } else {
                buttons[i].classList.remove("is-active");
                buttons[i].setAttribute("aria-checked", "false");
            }
        }
    }

    function syncUiState() {
        var presetIdx = clampInt(dom.presetSelect.value, 2, 0, 5);
        dom.presetDesc.textContent = t("preset." + presetIdx + ".desc");

        var cursorIdx = clampInt(state.cursorStyleIndex, 0, 0, 4);
        syncSegmentedButtons(dom.cursorStyleButtons, "data-cursor-style", cursorIdx);
        if (cursorIdx === 4) {
            dom.customCursorRow.classList.remove("hidden");
        } else {
            dom.customCursorRow.classList.add("hidden");
        }
        if (cursorIdx === 0) {
            dom.cursorDetails.classList.add("hidden");
        } else {
            dom.cursorDetails.classList.remove("hidden");
        }

        var isUniform = presetIdx === 0;
        var jitterVal = clampNum(dom.jitterInput.value, 15, 0, 100);
        var seedVal = Math.round(clampNum(dom.seedInput.value, 1, 1, 2147483647));
        if (isUniform) {
            dom.uniformJitterHint.classList.remove("hidden");
            dom.rhythmSummary.textContent = t("rhythm.uniformMode");
        } else {
            dom.uniformJitterHint.classList.add("hidden");
            dom.rhythmSummary.textContent = t("rhythm.summary", { jitter: jitterVal, seed: seedVal });
        }

        var soundOn = !!dom.soundEnabledCheck.checked;
        if (soundOn) {
            dom.soundBody.classList.remove("is-dimmed");
            dom.soundTabBadge.textContent = "ON";
            dom.soundTabBadge.classList.add("is-on");
        } else {
            dom.soundBody.classList.add("is-dimmed");
            dom.soundTabBadge.textContent = "OFF";
            dom.soundTabBadge.classList.remove("is-on");
        }

        syncSegmentedButtons(dom.soundPresetButtons, "data-sound-preset", state.soundPreset);
        if (state.soundPreset === "custom") {
            dom.soundPresetPreviewCard.classList.add("hidden");
            dom.customSoundList.classList.remove("hidden");
        } else {
            dom.soundPresetPreviewCard.classList.remove("hidden");
            dom.customSoundList.classList.add("hidden");
            dom.soundPresetDesc.textContent = t("soundPreset." + state.soundPreset + ".desc");
        }

        syncSoundChips();
    }

    function renderContext() {
        var ctx = state.context;
        dom.contextDot.className = "status-dot";
        dom.fpsBadge.classList.add("hidden");
        dom.generatedBadge.classList.add("hidden");

        if (!cep.isCep()) {
            dom.contextLabel.textContent = t("context.previewMode");
            dom.generateBtn.className = "btn btn-primary";
            dom.generateBtn.textContent = t("action.generate");
            dom.applyBtn.className = "btn btn-secondary";
            dom.applyBtn.textContent = t("action.apply");
            dom.generateBtn.disabled = true;
            dom.applyBtn.disabled = true;
            return;
        }

        if (!ctx.hasComp) {
            dom.contextLabel.textContent = t("context.noComp");
        } else if (!ctx.hasTextLayer) {
            dom.contextLabel.textContent = t("context.selectTextLayer", { compName: ctx.compName });
            dom.fpsBadge.textContent = Number(ctx.fps).toFixed(ctx.fps % 1 === 0 ? 0 : 2) + "fps";
            dom.fpsBadge.classList.remove("hidden");
        } else {
            dom.contextLabel.textContent = ctx.layerName;
            dom.fpsBadge.textContent = Number(ctx.fps).toFixed(ctx.fps % 1 === 0 ? 0 : 2) + "fps";
            dom.fpsBadge.classList.remove("hidden");
            dom.contextDot.classList.add(ctx.isGeneratedLayer ? "is-generated" : "is-ready");
            if (ctx.isGeneratedLayer) {
                dom.generatedBadge.classList.remove("hidden");
            }
        }

        if (ctx.isGeneratedLayer) {
            dom.applyBtn.className = "btn btn-primary";
            dom.applyBtn.textContent = t("action.apply");
            dom.generateBtn.className = "btn btn-secondary";
            dom.generateBtn.textContent = t("action.duplicate");
        } else {
            dom.generateBtn.className = "btn btn-primary";
            dom.generateBtn.textContent = t("action.generate");
            dom.applyBtn.className = "btn btn-secondary";
            dom.applyBtn.textContent = t("action.apply");
        }

        dom.generateBtn.disabled = state.busy || !ctx.hasComp || !ctx.hasTextLayer;
        dom.applyBtn.disabled = state.busy || !ctx.hasComp || !ctx.isGeneratedLayer;
    }

    function updateEstimate() {
        var ctx = state.context;
        dom.estimateWarn.classList.add("hidden");
        dom.estimateWarn.textContent = "";

        if (!ctx.hasTextLayer) {
            dom.estimateText.textContent = t("estimate.idle");
            return;
        }

        var events = core.buildEvents(ctx.text);
        if (!events.length) {
            dom.estimateText.textContent = t("estimate.empty");
            return;
        }

        var s = readSettingsFromDom();
        var fps = ctx.fps > 0 ? ctx.fps : 30;
        var scheduled = core.schedule(events, {
            fps: fps,
            preset: PRESET_KEYS[s.presetIndex] || "natural",
            speed: parseFloat(s.speed),
            jitter: parseFloat(s.jitter) / 100,
            seed: parseInt(s.seed, 10),
            startTime: ctx.hasComp ? Math.max(0, ctx.compTime) : 0
        });
        var firstTime = scheduled[0].time;
        var lastTime = scheduled[scheduled.length - 1].time;
        var duration = lastTime - firstTime;

        dom.estimateText.textContent = t("estimate.summary", { count: events.length, duration: duration.toFixed(2) });

        if (ctx.hasComp && ctx.compDuration > 0 && lastTime >= ctx.compDuration) {
            dom.estimateWarn.textContent = t("estimate.overflow", { duration: ctx.compDuration.toFixed(2) });
            dom.estimateWarn.classList.remove("hidden");
        }
    }

    function refreshContext(silent) {
        if (!cep.isCep()) {
            renderContext();
            updateEstimate();
            return Promise.resolve();
        }
        return cep.callHost("getContext", {}).then(function (resp) {
            if (resp && resp.ok && resp.data) {
                state.context = resp.data;
                renderContext();
                updateEstimate();
                if (!silent) {
                    setStatusKey("status.ctxRefreshed", "ok");
                }
            } else if (!silent) {
                if (resp && resp.error) {
                    setStatus(resp.error, "error");
                } else {
                    setStatusKey("status.ctxFailed", "error");
                }
            }
        });
    }

    function setBusy(nextBusy) {
        state.busy = nextBusy;
        renderContext();
        dom.refreshContextBtn.disabled = nextBusy;
    }

    function runGenerate() {
        if (state.busy) { return; }
        saveLocalSettings();
        setBusy(true);
        setStatusKey("status.generating", "");
        cep.callHost("generate", buildHostPayload()).then(function (resp) {
            if (resp && resp.ok && resp.data) {
                var d = resp.data;
                setStatusKey("status.generated", "ok", { count: d.count, duration: Number(d.duration).toFixed(2) });
                return refreshContext(true);
            }
            if (resp && resp.error) {
                setStatus(resp.error, "error");
            } else {
                setStatusKey("status.generateFailed", "error");
            }
        }).finally(function () {
            setBusy(false);
        });
    }

    function runApplyOptions() {
        if (state.busy) { return; }
        saveLocalSettings();
        setBusy(true);
        setStatusKey("status.applying", "");
        cep.callHost("applyOptions", buildHostPayload()).then(function (resp) {
            if (resp && resp.ok && resp.data) {
                var d = resp.data;
                if (d.markersPreserved) {
                    setStatusKey("status.appliedMarkers", "ok");
                } else {
                    setStatusKey("status.appliedFull", "ok", { count: d.count, duration: Number(d.duration).toFixed(2) });
                }
                return refreshContext(true);
            }
            if (resp && resp.error) {
                setStatus(resp.error, "error");
            } else {
                setStatusKey("status.applyFailed", "error");
            }
        }).finally(function () {
            setBusy(false);
        });
    }

    function mimeForAudioPath(filePath) {
        var lower = String(filePath || "").toLowerCase();
        if (/\.wav$/.test(lower)) { return "audio/wav"; }
        if (/\.mp3$/.test(lower)) { return "audio/mpeg"; }
        if (/\.m4a$/.test(lower)) { return "audio/mp4"; }
        if (/\.aac$/.test(lower)) { return "audio/aac"; }
        if (/\.ogg$/.test(lower)) { return "audio/ogg"; }
        if (/\.aiff?$/.test(lower)) { return "audio/aiff"; }
        return "";
    }

    function playAudioPath(filePath) {
        if (!filePath) {
            setStatusKey("status.selectAudioFirst", "warn");
            return;
        }
        if (/\.aiff?$/i.test(filePath)) {
            setStatusKey("status.aiffUnsupported", "warn");
            return;
        }
        try {
            if (state.previewAudio) {
                state.previewAudio.pause();
                state.previewAudio = null;
            }
            var srcUrl;
            if (cep.isCep()) {
                var res = cep.readBase64File(filePath);
                if (!res.ok) {
                    if (res.error) {
                        setStatus(res.error, "error");
                    } else {
                        setStatusKey("status.audioReadFailed", "error");
                    }
                    return;
                }
                var mime = mimeForAudioPath(filePath) || "audio/wav";
                srcUrl = "data:" + mime + ";base64," + res.data;
            } else if (/^\.\.\//.test(filePath)) {
                srcUrl = filePath;
            } else {
                setStatusKey("status.previewCepOnly", "warn");
                return;
            }
            var audio = new global.Audio(srcUrl);
            var volDb = clampNum(dom.volumeDbInput.value, -6, -96, 24);
            var linearGain = Math.min(1, Math.max(0.02, Math.pow(10, volDb / 20)));
            audio.volume = linearGain;
            state.previewAudio = audio;
            audio.play().catch(function () {
                setStatusKey("status.audioCodecUnsupported", "warn");
            });
        } catch (err) {
            setStatusKey("status.previewFailed", "error", { err: String(err) });
        }
    }

    function previewSound(slot) {
        playAudioPath(String(state.soundPaths[slot] || "").trim());
    }

    function previewPresetSound(kind) {
        if (state.soundPreset === "custom") { return; }
        var bundle = resolveBundledSoundPaths(state.soundPreset);
        var targetPath;
        if (kind === "space") {
            targetPath = bundle.space;
        } else if (kind === "enter") {
            targetPath = bundle.enter;
        } else {
            targetPath = bundle.normal[state.presetPreviewKeyIdx % bundle.normal.length];
            state.presetPreviewKeyIdx = (state.presetPreviewKeyIdx + 1) % bundle.normal.length;
        }
        playAudioPath(targetPath);
    }

    function browseSoundFor(slot) {
        cep.openFileDialog(
            t("dialog.browseSoundTitle"),
            ["wav", "aif", "aiff", "mp3", "m4a"],
            "Audio:*.wav;*.aif;*.aiff;*.mp3;*.m4a,All files:*.*"
        ).then(function (selectedPath) {
            if (!selectedPath) { return; }
            state.soundPaths[slot] = String(selectedPath).trim();
            syncSoundChips();
            saveLocalSettings();
            setStatusKey("status.soundAssigned", "ok", { name: basename(selectedPath) });
        });
    }

    function exportPreset() {
        cep.saveFileDialog(
            t("dialog.savePresetTitle"),
            "moatype-preset.json",
            ["json"],
            "JSON:*.json"
        ).then(function (filePath) {
            if (!filePath) { return; }
            if (!/\.json$/i.test(filePath)) {
                filePath += ".json";
            }
            var content = core.stringifyJson(readSettingsFromDom()) + "\n";
            var res = cep.writeTextFile(filePath, content);
            if (res.ok) {
                setStatusKey("status.presetSaved", "ok");
            } else if (res.error) {
                setStatus(res.error, "error");
            } else {
                setStatusKey("status.presetSaveFailed", "error");
            }
        });
    }

    function importPreset() {
        cep.openFileDialog(
            t("dialog.loadPresetTitle"),
            ["json"],
            "JSON:*.json"
        ).then(function (filePath) {
            if (!filePath) { return; }
            var read = cep.readTextFile(filePath);
            if (!read.ok) {
                if (read.error) {
                    setStatus(read.error, "error");
                } else {
                    setStatusKey("status.presetReadFailed", "error");
                }
                return;
            }
            try {
                var parsed = core.parseJson(read.data);
                if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                    setStatusKey("status.presetNotObject", "error");
                    return;
                }
                applySettingsToDom(parsed);
                saveLocalSettings();
                setStatusKey("status.presetLoaded", "ok");
            } catch (err) {
                setStatusKey("status.presetInvalid", "error", { err: err && err.message ? err.message : String(err) });
            }
        });
    }

    function setMoreMenuOpen(open) {
        if (open) {
            dom.moreMenu.classList.remove("hidden");
            dom.moreMenuBtn.setAttribute("aria-expanded", "true");
        } else {
            dom.moreMenu.classList.add("hidden");
            dom.moreMenuBtn.setAttribute("aria-expanded", "false");
        }
    }

    function setLanguageMenuOpen(open) {
        if (!dom.languageMenu || !dom.languageBtn) { return; }
        if (open) {
            dom.languageMenu.classList.remove("hidden");
            dom.languageBtn.setAttribute("aria-expanded", "true");
        } else {
            dom.languageMenu.classList.add("hidden");
            dom.languageBtn.setAttribute("aria-expanded", "false");
        }
    }

    function compareSemver(a, b) {
        var pa = String(a || "").replace(/^v/i, "").split(".");
        var pb = String(b || "").replace(/^v/i, "").split(".");
        var len = Math.max(pa.length, pb.length);
        var i;
        var na;
        var nb;
        for (i = 0; i < len; i += 1) {
            na = parseInt(pa[i], 10);
            nb = parseInt(pb[i], 10);
            if (isNaN(na)) { na = 0; }
            if (isNaN(nb)) { nb = 0; }
            if (na > nb) { return 1; }
            if (na < nb) { return -1; }
        }
        return 0;
    }

    function setUpdateStatus(key, tone, vars) {
        state.update.statusKey = key;
        state.update.statusVars = vars || null;
        state.update.statusTone = tone || "";
        dom.updateStatusText.textContent = t(key, vars);
        dom.updateStatusText.className = "info-update-status" + (tone ? " is-" + tone : "");
    }

    function applyLanguage(lang, persist) {
        var nextLang = lang === "en" ? "en" : "ko";
        var i;
        var nodes;
        var key;
        state.lang = nextLang;
        if (global.document && global.document.documentElement) {
            global.document.documentElement.lang = nextLang;
        }
        if (dom.languageBtnLabel) {
            dom.languageBtnLabel.textContent = nextLang === "en" ? "English" : "한국어";
        }
        if (dom.languageOptions) {
            for (i = 0; i < dom.languageOptions.length; i += 1) {
                var opt = dom.languageOptions[i];
                var isSelected = opt.getAttribute("data-lang") === nextLang;
                if (isSelected) {
                    opt.classList.add("is-selected");
                    opt.setAttribute("aria-selected", "true");
                } else {
                    opt.classList.remove("is-selected");
                    opt.setAttribute("aria-selected", "false");
                }
            }
        }

        nodes = global.document.querySelectorAll("[data-i18n]");
        for (i = 0; i < nodes.length; i += 1) {
            key = nodes[i].getAttribute("data-i18n");
            if (key) { nodes[i].textContent = t(key); }
        }
        nodes = global.document.querySelectorAll("[data-i18n-title]");
        for (i = 0; i < nodes.length; i += 1) {
            key = nodes[i].getAttribute("data-i18n-title");
            if (key) { nodes[i].setAttribute("title", t(key)); }
        }
        nodes = global.document.querySelectorAll("[data-i18n-placeholder]");
        for (i = 0; i < nodes.length; i += 1) {
            key = nodes[i].getAttribute("data-i18n-placeholder");
            if (key) { nodes[i].setAttribute("placeholder", t(key)); }
        }
        nodes = global.document.querySelectorAll("[data-i18n-aria]");
        for (i = 0; i < nodes.length; i += 1) {
            key = nodes[i].getAttribute("data-i18n-aria");
            if (key) { nodes[i].setAttribute("aria-label", t(key)); }
        }

        cep.initFlyoutMenu(function () {
            cep.reloadHostAndPanel();
        }, t("flyout.reload"));

        syncSpeedUi(clampNum(dom.speedInput.value, 1, 0.1, 10), false);
        syncUiState();
        renderContext();
        updateEstimate();
        if (state.statusKey) {
            setStatusKey(state.statusKey, state.statusTone, state.statusVars);
        }
        if (state.update.statusKey) {
            setUpdateStatus(state.update.statusKey, state.update.statusTone, state.update.statusVars);
        }
        if (persist) {
            saveLanguage(nextLang);
        }
    }

    function setUpdateBadge(hasUpdate) {
        if (!dom.infoUpdateDot) { return; }
        if (hasUpdate) {
            dom.infoUpdateDot.classList.remove("hidden");
        } else {
            dom.infoUpdateDot.classList.add("hidden");
        }
    }

    function checkForUpdates(silent) {
        if (state.update.checking) { return; }
        state.update.checking = true;
        dom.checkUpdateBtn.disabled = true;
        dom.applyUpdateBtn.disabled = true;
        if (!silent) {
            setUpdateStatus("update.checking", "");
        }

        if (typeof global.fetch !== "function") {
            state.update.checking = false;
            dom.checkUpdateBtn.disabled = false;
            if (!silent) {
                setUpdateStatus("update.unsupported", "warn");
            }
            return;
        }

        global.fetch(GITHUB_RELEASES_API, {
            headers: { Accept: "application/vnd.github+json" }
        }).then(function (res) {
            if (res.status === 404) {
                return { notFound: true };
            }
            if (!res.ok) {
                throw new Error("HTTP " + res.status);
            }
            return res.json();
        }).then(function (data) {
            if (data && data.notFound) {
                state.update.latestVersion = "";
                state.update.downloadUrl = "";
                setUpdateBadge(false);
                if (!silent) {
                    setUpdateStatus("update.noRelease", "");
                }
                return;
            }
            var rawTag = String((data && (data.tag_name || data.name)) || "").trim();
            var latestTag = rawTag ? (rawTag.charAt(0).toLowerCase() === "v" ? rawTag : "v" + rawTag) : "";
            var assets = data && Array.isArray(data.assets) ? data.assets : [];
            var zxpUrl = "";
            var i;
            for (i = 0; i < assets.length; i += 1) {
                if (assets[i] && /\.zxp$/i.test(String(assets[i].name || ""))) {
                    zxpUrl = String(assets[i].browser_download_url || "");
                    break;
                }
            }
            state.update.latestVersion = latestTag;
            state.update.downloadUrl = zxpUrl || String((data && data.html_url) || (GITHUB_REPO_URL + "/releases/latest"));

            if (latestTag && compareSemver(latestTag, APP_VERSION) > 0) {
                dom.applyUpdateBtn.disabled = false;
                setUpdateBadge(true);
                setUpdateStatus("update.available", "ok", { version: latestTag });
            } else {
                dom.applyUpdateBtn.disabled = true;
                setUpdateBadge(false);
                setUpdateStatus("update.latest", "ok", { version: APP_VERSION });
            }
        }).catch(function () {
            if (!silent) {
                setUpdateStatus("update.checkError", "warn");
            }
        }).then(function () {
            state.update.checking = false;
            dom.checkUpdateBtn.disabled = false;
        });
    }

    function openUpdateDownload() {
        var url = state.update.downloadUrl || (GITHUB_REPO_URL + "/releases/latest");
        cep.openExternalUrl(url);
        setUpdateStatus("update.opened", "ok");
    }

    function setupTabs() {
        var tabButtons = global.document.querySelectorAll(".tab-btn");
        var tabPanels = global.document.querySelectorAll(".tab-panel");
        var i;
        function activateTab(tabName) {
            var j;
            for (j = 0; j < tabButtons.length; j += 1) {
                var active = tabButtons[j].getAttribute("data-tab") === tabName;
                if (active) {
                    tabButtons[j].classList.add("is-active");
                    tabButtons[j].setAttribute("aria-selected", "true");
                } else {
                    tabButtons[j].classList.remove("is-active");
                    tabButtons[j].setAttribute("aria-selected", "false");
                }
            }
            for (j = 0; j < tabPanels.length; j += 1) {
                if (tabPanels[j].getAttribute("data-panel") === tabName) {
                    tabPanels[j].classList.add("is-active");
                } else {
                    tabPanels[j].classList.remove("is-active");
                }
            }
            if (dom.footerActions) {
                if (tabName === "info") {
                    setMoreMenuOpen(false);
                    dom.footerActions.classList.add("hidden");
                } else {
                    setLanguageMenuOpen(false);
                    dom.footerActions.classList.remove("hidden");
                }
            }
        }
        for (i = 0; i < tabButtons.length; i += 1) {
            tabButtons[i].addEventListener("click", function () {
                activateTab(this.getAttribute("data-tab"));
            });
        }
    }

    function bindEvents() {
        dom.moreMenuBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            var isOpen = !dom.moreMenu.classList.contains("hidden");
            setMoreMenuOpen(!isOpen);
        });

        global.document.addEventListener("click", function (event) {
            if (!dom.moreMenu.classList.contains("hidden")) {
                if (!dom.moreMenu.contains(event.target) && event.target !== dom.moreMenuBtn) {
                    setMoreMenuOpen(false);
                }
            }
            if (dom.languageMenu && !dom.languageMenu.classList.contains("hidden")) {
                if (!dom.languageMenu.contains(event.target) && !dom.languageBtn.contains(event.target)) {
                    setLanguageMenuOpen(false);
                }
            }
        });

        dom.exportPresetBtn.addEventListener("click", function () {
            setMoreMenuOpen(false);
            exportPreset();
        });
        dom.importPresetBtn.addEventListener("click", function () {
            setMoreMenuOpen(false);
            importPreset();
        });
        dom.reloadExtBtn.addEventListener("click", function () {
            setMoreMenuOpen(false);
            cep.reloadHostAndPanel();
        });

        dom.presetSelect.addEventListener("change", function () {
            syncUiState();
            updateEstimate();
            saveLocalSettings();
        });

        dom.speedSlider.addEventListener("input", function () {
            var sp = sliderToSpeed(dom.speedSlider.value);
            syncSpeedUi(sp, true);
            updateEstimate();
        });
        dom.speedSlider.addEventListener("change", saveLocalSettings);
        dom.speedSlider.addEventListener("dblclick", function () {
            syncSpeedUi(1, true);
            updateEstimate();
            saveLocalSettings();
        });

        dom.speedInput.addEventListener("input", function () {
            var raw = parseFloat(dom.speedInput.value);
            if (!isNaN(raw) && isFinite(raw)) {
                syncSpeedUi(raw, false);
            }
            updateEstimate();
        });
        dom.speedInput.addEventListener("change", function () {
            var sp = clampNum(dom.speedInput.value, 1, 0.1, 10);
            syncSpeedUi(sp, true);
            saveLocalSettings();
            updateEstimate();
        });

        function setPresetSpeed(val) {
            syncSpeedUi(val, true);
            updateEstimate();
            saveLocalSettings();
        }
        dom.speedSlowBtn.addEventListener("click", function () { setPresetSpeed(0.5); });
        dom.speedResetBtn.addEventListener("click", function () { setPresetSpeed(1); });
        dom.speedFastBtn.addEventListener("click", function () { setPresetSpeed(2); });

        var i;
        for (i = 0; i < dom.cursorStyleButtons.length; i += 1) {
            dom.cursorStyleButtons[i].addEventListener("click", function () {
                state.cursorStyleIndex = clampInt(this.getAttribute("data-cursor-style"), 0, 0, 4);
                syncUiState();
                saveLocalSettings();
            });
        }
        dom.customCursorInput.addEventListener("change", saveLocalSettings);

        for (i = 0; i < dom.soundPresetButtons.length; i += 1) {
            dom.soundPresetButtons[i].addEventListener("click", function () {
                var nextPreset = String(this.getAttribute("data-sound-preset") || "mechanical");
                if (isValidSoundPreset(nextPreset)) {
                    state.soundPreset = nextPreset;
                    syncUiState();
                    saveLocalSettings();
                }
            });
        }

        var presetAuditionButtons = global.document.querySelectorAll(".preset-audition-btn");
        for (i = 0; i < presetAuditionButtons.length; i += 1) {
            presetAuditionButtons[i].addEventListener("click", function () {
                previewPresetSound(this.getAttribute("data-preset-preview"));
            });
        }

        dom.soundEnabledCheck.addEventListener("change", function () {
            syncUiState();
            saveLocalSettings();
        });

        dom.jitterSlider.addEventListener("input", function () {
            syncJitterUi(dom.jitterSlider.value, true);
            syncUiState();
            updateEstimate();
        });
        dom.jitterSlider.addEventListener("change", saveLocalSettings);
        dom.jitterInput.addEventListener("input", function () {
            var raw = parseFloat(dom.jitterInput.value);
            if (!isNaN(raw) && isFinite(raw)) {
                syncJitterUi(raw, false);
                syncUiState();
            }
            updateEstimate();
        });
        dom.jitterInput.addEventListener("change", function () {
            syncJitterUi(clampNum(dom.jitterInput.value, 15, 0, 100), true);
            syncUiState();
            saveLocalSettings();
            updateEstimate();
        });

        dom.seedInput.addEventListener("input", function () {
            syncUiState();
            updateEstimate();
        });
        dom.seedInput.addEventListener("change", function () {
            dom.seedInput.value = String(Math.round(clampNum(dom.seedInput.value, 1, 1, 2147483647)));
            syncUiState();
            saveLocalSettings();
            updateEstimate();
        });

        dom.newSeedBtn.addEventListener("click", function () {
            dom.seedInput.value = String(Math.floor(Math.random() * 2147483646) + 1);
            syncUiState();
            updateEstimate();
            saveLocalSettings();
        });

        dom.volumeSlider.addEventListener("input", function () {
            syncVolumeUi(dom.volumeSlider.value, true);
        });
        dom.volumeSlider.addEventListener("change", saveLocalSettings);
        dom.volumeDbInput.addEventListener("input", function () {
            var raw = parseFloat(dom.volumeDbInput.value);
            if (!isNaN(raw) && isFinite(raw)) {
                syncVolumeUi(raw, false);
            }
        });
        dom.volumeDbInput.addEventListener("change", function () {
            syncVolumeUi(clampNum(dom.volumeDbInput.value, -6, -96, 24), true);
            saveLocalSettings();
        });

        dom.pitchSlider.addEventListener("input", function () {
            syncPitchUi(dom.pitchSlider.value, true);
        });
        dom.pitchSlider.addEventListener("change", saveLocalSettings);
        dom.pitchCentsInput.addEventListener("input", function () {
            var raw = parseFloat(dom.pitchCentsInput.value);
            if (!isNaN(raw) && isFinite(raw)) {
                syncPitchUi(raw, false);
            }
        });
        dom.pitchCentsInput.addEventListener("change", function () {
            syncPitchUi(clampNum(dom.pitchCentsInput.value, 0, 0, 1200), true);
            saveLocalSettings();
        });

        var plainSaveInputs = [dom.blinkHzInput, dom.cursorDuringSelect, dom.cursorAfterSelect];
        var i;
        for (i = 0; i < plainSaveInputs.length; i += 1) {
            plainSaveInputs[i].addEventListener("change", saveLocalSettings);
        }

        dom.refreshContextBtn.addEventListener("click", function () {
            refreshContext(false);
        });

        dom.generateBtn.addEventListener("click", runGenerate);
        dom.applyBtn.addEventListener("click", runApplyOptions);

        dom.githubLinkBtn.addEventListener("click", function () {
            cep.openExternalUrl(GITHUB_REPO_URL);
        });
        dom.checkUpdateBtn.addEventListener("click", function () {
            checkForUpdates(false);
        });
        dom.applyUpdateBtn.addEventListener("click", openUpdateDownload);
        dom.languageBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            var isOpen = !dom.languageMenu.classList.contains("hidden");
            setLanguageMenuOpen(!isOpen);
        });
        for (i = 0; i < dom.languageOptions.length; i += 1) {
            dom.languageOptions[i].addEventListener("click", function () {
                var nextLang = String(this.getAttribute("data-lang") || "ko");
                setLanguageMenuOpen(false);
                applyLanguage(nextLang, true);
            });
        }

        var chipAndBrowse = global.document.querySelectorAll(".sound-chip, .browse-btn");
        for (i = 0; i < chipAndBrowse.length; i += 1) {
            chipAndBrowse[i].addEventListener("click", function () {
                browseSoundFor(this.getAttribute("data-sound-slot"));
            });
        }

        var clearButtons = global.document.querySelectorAll(".clear-btn");
        for (i = 0; i < clearButtons.length; i += 1) {
            clearButtons[i].addEventListener("click", function () {
                var slot = this.getAttribute("data-sound-slot");
                state.soundPaths[slot] = "";
                syncSoundChips();
                saveLocalSettings();
            });
        }

        var previewButtons = global.document.querySelectorAll(".preview-btn");
        for (i = 0; i < previewButtons.length; i += 1) {
            previewButtons[i].addEventListener("click", function () {
                previewSound(this.getAttribute("data-sound-slot"));
            });
        }

        global.addEventListener("focus", function () {
            if (state.focusTimer) { global.clearTimeout(state.focusTimer); }
            state.focusTimer = global.setTimeout(function () {
                refreshContext(true);
            }, 120);
        });

        global.addEventListener("keydown", function (event) {
            var key = String(event.key || "").toLowerCase();
            if (key === "escape") {
                setMoreMenuOpen(false);
                setLanguageMenuOpen(false);
                return;
            }
            if ((event.metaKey || event.ctrlKey) && key === "r") {
                var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
                var isEditing = tag === "input" || tag === "textarea";
                if (event.shiftKey || !isEditing) {
                    event.preventDefault();
                    cep.reloadHostAndPanel();
                }
            }
        });
    }

    function cacheDom() {
        dom.moreMenuBtn = byId("moreMenuBtn");
        dom.moreMenu = byId("moreMenu");
        dom.exportPresetBtn = byId("exportPresetBtn");
        dom.importPresetBtn = byId("importPresetBtn");
        dom.reloadExtBtn = byId("reloadExtBtn");
        dom.refreshContextBtn = byId("refreshContextBtn");
        dom.contextDot = byId("contextDot");
        dom.contextLabel = byId("contextLabel");
        dom.fpsBadge = byId("fpsBadge");
        dom.generatedBadge = byId("generatedBadge");
        dom.estimateText = byId("estimateText");
        dom.estimateWarn = byId("estimateWarn");
        dom.soundTabBadge = byId("soundTabBadge");
        dom.presetSelect = byId("presetSelect");
        dom.presetDesc = byId("presetDesc");
        dom.speedModeBadge = byId("speedModeBadge");
        dom.speedSlider = byId("speedSlider");
        dom.speedInput = byId("speedInput");
        dom.speedSlowBtn = byId("speedSlowBtn");
        dom.speedResetBtn = byId("speedResetBtn");
        dom.speedFastBtn = byId("speedFastBtn");
        dom.cursorStyleButtons = global.document.querySelectorAll("#cursorStyleGroup .seg-btn");
        dom.customCursorRow = byId("customCursorRow");
        dom.customCursorInput = byId("customCursorInput");
        dom.cursorDetails = byId("cursorDetails");
        dom.blinkHzInput = byId("blinkHzInput");
        dom.cursorDuringSelect = byId("cursorDuringSelect");
        dom.cursorAfterSelect = byId("cursorAfterSelect");
        dom.rhythmDetails = byId("rhythmDetails");
        dom.rhythmSummary = byId("rhythmSummary");
        dom.jitterSlider = byId("jitterSlider");
        dom.jitterInput = byId("jitterInput");
        dom.uniformJitterHint = byId("uniformJitterHint");
        dom.newSeedBtn = byId("newSeedBtn");
        dom.seedInput = byId("seedInput");
        dom.soundEnabledCheck = byId("soundEnabledCheck");
        dom.soundBody = byId("soundBody");
        dom.soundPresetButtons = global.document.querySelectorAll("#soundPresetGroup .seg-btn");
        dom.soundPresetPreviewCard = byId("soundPresetPreviewCard");
        dom.soundPresetDesc = byId("soundPresetDesc");
        dom.customSoundList = byId("customSoundList");
        dom.soundChips = {
            key1: byId("soundChip_key1"),
            key2: byId("soundChip_key2"),
            key3: byId("soundChip_key3"),
            space: byId("soundChip_space"),
            enter: byId("soundChip_enter")
        };
        dom.volumeSlider = byId("volumeSlider");
        dom.volumeDbInput = byId("volumeDbInput");
        dom.pitchSlider = byId("pitchSlider");
        dom.pitchCentsInput = byId("pitchCentsInput");
        dom.footerActions = byId("footerActions");
        dom.statusBar = byId("statusBar");
        dom.generateBtn = byId("generateBtn");
        dom.applyBtn = byId("applyBtn");
        dom.appVersionBadge = byId("appVersionBadge");
        dom.githubLinkBtn = byId("githubLinkBtn");
        dom.updateStatusText = byId("updateStatusText");
        dom.checkUpdateBtn = byId("checkUpdateBtn");
        dom.applyUpdateBtn = byId("applyUpdateBtn");
        dom.infoUpdateDot = byId("infoUpdateDot");
        dom.languageBtn = byId("languageBtn");
        dom.languageBtnLabel = byId("languageBtnLabel");
        dom.languageMenu = byId("languageMenu");
        dom.languageOptions = global.document.querySelectorAll("#languageMenu .lang-option");
    }

    function init() {
        cacheDom();
        setupTabs();
        bindEvents();

        cep.initTheme();
        applyLanguage(loadSavedLanguage(), false);

        var local = loadLocalSettings();
        if (local) {
            applySettingsToDom(local);
        } else {
            syncSpeedUi(1, true);
            syncJitterUi(15, true);
            syncVolumeUi(-6, true);
            syncPitchUi(0, true);
            syncUiState();
            if (cep.isCep()) {
                cep.callHost("loadLegacySettings", {}).then(function (resp) {
                    if (resp && resp.ok && resp.data) {
                        applySettingsToDom(resp.data);
                        saveLocalSettings();
                    }
                });
            }
        }

        refreshContext(true);
        checkForUpdates(true);
    }

    global.addEventListener("DOMContentLoaded", init);
}(window));
