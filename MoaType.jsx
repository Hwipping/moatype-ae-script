/*
 * MoaType for Adobe After Effects
 * Install this file and the adjacent lib folder into Scripts/ScriptUI Panels.
 */
(function MoaTypePanel(thisObj) {
    "use strict";

    var SCRIPT_NAME = "MoaType";
    var SETTINGS = "MoaType";
    var LEGACY_SETTINGS = "KoreanTypingPanel";
    var TAG = "MOATYPE|";
    var LEGACY_TAG = "KTYPE|";
    var coreLoadError = "";

    function alertError(message) { alert(SCRIPT_NAME + "\n\n" + message); }

    function loadCore() {
        var scriptFile = new File($.fileName);
        var coreFile = new File(scriptFile.parent.fsName + "/lib/hangul-engine.jsxinc");
        var mtime;
        if (!coreFile.exists) {
            coreLoadError = "lib/hangul-engine.jsxinc 파일을 찾을 수 없습니다.\n예상 경로:\n" + coreFile.fsName + "\n\nMoaType.jsx와 lib 폴더를 같은 ScriptUI Panels 폴더에 넣어 주세요.";
            return false;
        }
        mtime = coreFile.modified ? coreFile.modified.getTime() : 0;
        if (typeof MoaTypeCore !== "undefined" && MoaTypeCore.__mtime === mtime) {
            return true;
        }
        try { $.evalFile(coreFile); }
        catch (error) {
            coreLoadError = "한글 엔진을 불러오지 못했습니다.\n" + error.toString() + (error.line ? "\nLine: " + error.line : "");
            return false;
        }
        if (typeof MoaTypeCore === "undefined") {
            coreLoadError = "한글 엔진은 읽었지만 MoaTypeCore를 찾지 못했습니다.\n" + coreFile.fsName;
            return false;
        }
        MoaTypeCore.__mtime = mtime;
        return true;
    }

    function setting(key, fallback) {
        try {
            if (app.settings.haveSetting(SETTINGS, key)) { return app.settings.getSetting(SETTINGS, key); }
            if (app.settings.haveSetting(LEGACY_SETTINGS, key)) { return app.settings.getSetting(LEGACY_SETTINGS, key); }
        } catch (ignore) {}
        return fallback;
    }

    function saveSetting(key, value) {
        try { app.settings.saveSetting(SETTINGS, key, String(value)); } catch (ignore) {}
    }

    function parseClampedNumber(text, fallback, minimum, maximum) {
        var n = parseFloat(text);
        if (isNaN(n) || !isFinite(n)) { n = fallback; }
        if (minimum !== undefined) { n = Math.max(minimum, n); }
        if (maximum !== undefined) { n = Math.min(maximum, n); }
        return n;
    }

    function numberValue(field, fallback, minimum, maximum) {
        var n = parseClampedNumber(field.text, fallback, minimum, maximum);
        field.text = String(n);
        return n;
    }

    function selectedIndex(dropdown, fallback) {
        return dropdown && dropdown.selection ? dropdown.selection.index : fallback;
    }

    function escapeExpressionString(text) {
        return String(text).replace(/\\/g, "\\\\").replace(/\"/g, "\\\"").replace(/\r/g, "").replace(/\n/g, "\\n");
    }

    function activeComp() {
        var item = app.project ? app.project.activeItem : null;
        return item && item instanceof CompItem ? item : null;
    }

    function textSourceProperty(layer) {
        var textProps = layer ? layer.property("ADBE Text Properties") : null;
        return textProps ? textProps.property("ADBE Text Document") : null;
    }

    function selectedTextLayer(comp) {
        var selected = comp ? comp.selectedLayers : [];
        var i;
        for (i = 0; i < selected.length; i += 1) {
            if (textSourceProperty(selected[i])) { return selected[i]; }
        }
        return null;
    }

    function isGeneratedTextLayer(layer) {
        var comment = String(layer && layer.comment || "");
        var isTag = comment.indexOf(TAG) === 0 || comment.indexOf(LEGACY_TAG) === 0;
        return isTag && comment.indexOf("|textLayer") >= 0;
    }

    function selectedGeneratedTextLayer(comp) {
        var selected = comp ? comp.selectedLayers : [];
        var i;
        for (i = 0; i < selected.length; i += 1) {
            if (isGeneratedTextLayer(selected[i])) { return selected[i]; }
        }
        return null;
    }

    function generatedLayerId(layer) {
        var comment = String(layer && layer.comment || "");
        var prefix;
        var start;
        var end;
        if (!isGeneratedTextLayer(layer)) { return ""; }
        prefix = comment.indexOf(TAG) === 0 ? TAG : LEGACY_TAG;
        start = prefix.length;
        end = comment.indexOf("|", start);
        return end < 0 ? comment.substring(start) : comment.substring(start, end);
    }

    function isArray(value) {
        return Object.prototype.toString.call(value) === "[object Array]";
    }

    function copyValue(value) {
        return isArray(value) ? value.slice(0) : value;
    }

    function isBoxTextDocument(doc) {
        try { return !!(doc && doc.boxText); } catch (ignore) { return false; }
    }

    function copyTextDocumentProperty(target, source, name) {
        var value;
        try {
            value = source[name];
            if (value === undefined) { return false; }
            target[name] = copyValue(value);
            return true;
        } catch (ignore) {
            return false;
        }
    }

    function makeTextDocument(sourceText, template, text) {
        var doc;
        var fontCopied;
        var i;
        var characterProperties = [
            "fontSize", "baselineShift", "horizontalScale", "verticalScale", "tracking", "tsume",
            "kerning", "autoKernType", "fauxBold", "fauxItalic", "ligature", "noBreak",
            "fontBaselineOption", "fontCapsOption"
        ];
        var paragraphProperties = [
            "justification", "firstLineIndent", "startIndent", "endIndent", "leftIndent", "rightIndent",
            "spaceBefore", "spaceAfter", "leading", "leadingType", "autoLeading", "everyLineComposer",
            "autoHyphenate", "hangingRoman"
        ];
        try {
            doc = sourceText.value;
        } catch (ignoreBase) {
            doc = null;
        }
        if (doc) {
            doc.text = String(text);
        } else {
            doc = new TextDocument(String(text));
        }
        if (!template) { return doc; }
        fontCopied = copyTextDocumentProperty(doc, template, "fontObject");
        if (!fontCopied) { copyTextDocumentProperty(doc, template, "font"); }
        for (i = 0; i < characterProperties.length; i += 1) {
            copyTextDocumentProperty(doc, template, characterProperties[i]);
        }
        if (copyTextDocumentProperty(doc, template, "applyFill")) {
            try { if (template.applyFill) { copyTextDocumentProperty(doc, template, "fillColor"); } } catch (ignoreFill) {}
        }
        if (copyTextDocumentProperty(doc, template, "applyStroke")) {
            try {
                if (template.applyStroke) {
                    copyTextDocumentProperty(doc, template, "strokeColor");
                    copyTextDocumentProperty(doc, template, "strokeWidth");
                }
            } catch (ignoreStroke) {}
        }
        copyTextDocumentProperty(doc, template, "strokeOverFill");
        copyTextDocumentProperty(doc, template, "lineJoinType");
        for (i = 0; i < paragraphProperties.length; i += 1) {
            copyTextDocumentProperty(doc, template, paragraphProperties[i]);
        }
        if (isBoxTextDocument(template)) {
            copyTextDocumentProperty(doc, template, "boxTextSize");
            copyTextDocumentProperty(doc, template, "boxTextPos");
        }
        return doc;
    }

    function copyTransformProperty(targetGroup, refGroup, matchName) {
        var refProp;
        var targetProp;
        try {
            refProp = refGroup.property(matchName);
            targetProp = targetGroup.property(matchName);
            if (refProp && targetProp) { targetProp.setValue(copyValue(refProp.value)); }
        } catch (ignore) {}
    }

    function copyPositionProperty(targetGroup, refGroup, isThreeD) {
        var refPos;
        var targetPos;
        var px;
        var py;
        var pz;
        var pos;
        try {
            refPos = refGroup.property("ADBE Position");
            targetPos = targetGroup.property("ADBE Position");
            if (!refPos || !targetPos) { return; }
            if (refPos.dimensionsSeparated) {
                px = refGroup.property("ADBE Position_0");
                py = refGroup.property("ADBE Position_1");
                pz = isThreeD ? refGroup.property("ADBE Position_2") : null;
                pos = [px ? px.value : 0, py ? py.value : 0];
                if (isThreeD) { pos.push(pz ? pz.value : 0); }
                targetPos.setValue(pos);
            } else {
                targetPos.setValue(copyValue(refPos.value));
            }
        } catch (ignore) {}
    }

    function copyTransformFromReference(target, reference) {
        var refGroup;
        var targetGroup;
        var isThreeD = false;
        if (!target || !reference) { return; }
        try {
            isThreeD = !!reference.threeDLayer;
            target.threeDLayer = isThreeD;
        } catch (ignore3d) {}
        try { target.parent = reference.parent; } catch (ignoreParent) {}
        try { target.blendingMode = reference.blendingMode; } catch (ignoreBlend) {}
        refGroup = reference.property("ADBE Transform Group");
        targetGroup = target.property("ADBE Transform Group");
        if (!refGroup || !targetGroup) { return; }
        copyTransformProperty(targetGroup, refGroup, "ADBE Anchor Point");
        copyPositionProperty(targetGroup, refGroup, isThreeD);
        copyTransformProperty(targetGroup, refGroup, "ADBE Scale");
        if (isThreeD) {
            copyTransformProperty(targetGroup, refGroup, "ADBE Orientation");
            copyTransformProperty(targetGroup, refGroup, "ADBE Rotate X");
            copyTransformProperty(targetGroup, refGroup, "ADBE Rotate Y");
        }
        copyTransformProperty(targetGroup, refGroup, "ADBE Rotate Z");
        copyTransformProperty(targetGroup, refGroup, "ADBE Opacity");
    }

    function createTextLayerFromReference(comp, reference, template) {
        var textLayer;
        var boxSize;
        if (isBoxTextDocument(template)) {
            try { boxSize = copyValue(template.boxTextSize); } catch (ignoreSize) { boxSize = null; }
        }
        if (boxSize && isArray(boxSize) && boxSize.length >= 2) {
            textLayer = comp.layers.addBoxText(boxSize);
        } else {
            textLayer = comp.layers.addText("");
        }
        try { textLayer.moveBefore(reference); } catch (ignoreMove) {}
        copyTransformFromReference(textLayer, reference);
        return textLayer;
    }

    function currentTextDocument(layer, comp) {
        var source = textSourceProperty(layer);
        if (!source) { return null; }
        try { return source.valueAtTime(comp.time, false); }
        catch (ignore) { return source.value; }
    }

    function lastTextDocumentInfo(source) {
        var i;
        var doc;
        if (!source) { return {document: null, text: ""}; }
        for (i = source.numKeys; i >= 1; i -= 1) {
            try {
                doc = source.keyValue(i);
                if (doc && String(doc.text) !== "") { return {document: doc, text: String(doc.text)}; }
            } catch (ignoreKey) {}
        }
        try {
            doc = source.value;
            return {document: doc, text: doc ? String(doc.text) : ""};
        } catch (ignoreValue) {
            return {document: null, text: ""};
        }
    }

    function textInfoForLayer(layer, comp) {
        var doc;
        if (isGeneratedTextLayer(layer)) { return lastTextDocumentInfo(textSourceProperty(layer)); }
        doc = currentTextDocument(layer, comp);
        return {document: doc, text: doc ? String(doc.text) : ""};
    }

    function markerTime(layer, names) {
        var markers = layer.property("ADBE Marker");
        var i;
        var j;
        var value;
        if (!markers) { return null; }
        for (i = 1; i <= markers.numKeys; i += 1) {
            try {
                value = markers.keyValue(i);
                if (!value) { continue; }
                for (j = 0; j < names.length; j += 1) {
                    if (value.comment === names[j]) { return markers.keyTime(i); }
                }
            } catch (ignore) {}
        }
        return null;
    }

    function removeMoaTypeMarkers(layer) {
        var markers = layer.property("ADBE Marker");
        var i;
        var value;
        var c;
        if (!markers) { return; }
        for (i = markers.numKeys; i >= 1; i -= 1) {
            try {
                value = markers.keyValue(i);
                c = value ? value.comment : "";
                if (c === "MOATYPE_START" || c === "MOATYPE_END" || c === "KTYPE_START" || c === "KTYPE_END") {
                    markers.removeKey(i);
                }
            } catch (ignore) {}
        }
    }

    function makeId() {
        return String((new Date()).getTime()) + "_" + String(Math.floor(Math.random() * 100000));
    }

    function fileFromField(field) {
        if (!field.text) { return null; }
        var file = new File(field.text);
        return file.exists ? file : null;
    }

    function hasAnySoundFile(ui) {
        return !!(fileFromField(ui.key1) || fileFromField(ui.key2) || fileFromField(ui.key3) || fileFromField(ui.spaceSound) || fileFromField(ui.enterSound));
    }

    function findOrCreateFolder(name) {
        var i;
        var item;
        for (i = 1; i <= app.project.numItems; i += 1) {
            item = app.project.item(i);
            if (item instanceof FolderItem && item.name === name && item.parentFolder === app.project.rootFolder) {
                return item;
            }
        }
        return app.project.items.addFolder(name);
    }

    function findOrImport(file) {
        var i;
        var item;
        if (!file || !file.exists) { return null; }
        for (i = 1; i <= app.project.numItems; i += 1) {
            item = app.project.item(i);
            try {
                if (item instanceof FootageItem && item.file && item.file.fsName === file.fsName) { return item; }
            } catch (ignore) {}
        }
        return app.project.importFile(new ImportOptions(file));
    }

    function setTextDocumentText(property, template, text, time) {
        property.setValueAtTime(time, makeTextDocument(property, template, text));
    }

    function addLayerMarker(layer, time, name) {
        try { layer.property("ADBE Marker").setValueAtTime(time, new MarkerValue(name)); } catch (ignore) {}
    }

    function writeScheduledText(sourceText, template, scheduled) {
        var i;
        sourceText.expression = "";
        while (sourceText.numKeys > 0) { sourceText.removeKey(sourceText.numKeys); }
        if (scheduled.length > 0 && scheduled[0].time > 0) {
            setTextDocumentText(sourceText, template, "", 0);
        }
        for (i = 0; i < scheduled.length; i += 1) {
            setTextDocumentText(sourceText, template, scheduled[i].text, scheduled[i].time);
        }
        for (i = 1; i <= sourceText.numKeys; i += 1) {
            try { sourceText.setInterpolationTypeAtKey(i, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); } catch (ignoreInterpolation) {}
        }
    }

    function applyCursorToLayer(textLayer, sourceText, options, start, end, comp) {
        var startMarker;
        var endMarker;
        removeMoaTypeMarkers(textLayer);
        if (options.cursor.glyph) {
            startMarker = Math.max(0, Math.min(comp.duration, start));
            endMarker = Math.min(comp.duration, Math.max(startMarker, end + comp.frameDuration));
            addLayerMarker(textLayer, startMarker, "MOATYPE_START");
            addLayerMarker(textLayer, endMarker, "MOATYPE_END");
            sourceText.expression = cursorExpression(options.cursor);
        } else {
            sourceText.expression = "";
        }
    }

    function cursorExpression(options) {
        var glyph = escapeExpressionString(options.glyph);
        var blink = Number(options.blinkHz).toFixed(3);
        var during = options.during === "always" ? "always" : "blink";
        var after = options.after;
        return [
            "var base = value.toString();",
            "var startT = 0;",
            "var endT = 999999;",
            "var markerCount = marker.numKeys;",
            "var markerIndex;",
            "var markerItem;",
            "for (markerIndex = 1; markerIndex <= markerCount; markerIndex++) {",
            "  markerItem = marker.key(markerIndex);",
            "  if (markerItem.comment == \"MOATYPE_START\") startT = markerItem.time;",
            "  if (markerItem.comment == \"MOATYPE_END\") endT = markerItem.time;",
            "}",
            "var during = \"" + during + "\";",
            "var afterMode = \"" + after + "\";",
            "var visible = false;",
            "if (time >= startT && time <= endT) {",
            "  visible = during == \"always\" || Math.floor((time-startT)*" + blink + "*2)%2 == 0;",
            "} else if (time > endT) {",
            "  visible = afterMode == \"hold\" || (afterMode == \"blink\" && Math.floor((time-endT)*" + blink + "*2)%2 == 0);",
            "}",
            "base + (visible ? \"" + glyph + "\" : \"\");"
        ].join("\n");
    }

    function chooseNormalSound(files, random, state) {
        var available = [];
        var i;
        var pick;
        for (i = 0; i < files.length; i += 1) { if (files[i]) { available.push(files[i]); } }
        if (!available.length) { return null; }
        pick = Math.floor(random() * available.length);
        if (available.length > 1 && pick === state.lastNormal) { pick = (pick + 1 + Math.floor(random() * (available.length - 1))) % available.length; }
        state.lastNormal = pick;
        return available[pick];
    }

    function applyAudioLayerSettings(layer, sourceDuration, startTime, compDuration, compFrameDuration, volumeDb, pitchCents, random) {
        var levels;
        var stretch = 100;
        var cents;
        var pitch;
        var actualStretch;
        var effectiveDuration;
        var targetOut;
        layer.startTime = startTime;
        levels = layer.property("ADBE Audio Group");
        if (levels) {
            levels = levels.property("ADBE Audio Levels");
            if (levels) { levels.setValue([volumeDb, volumeDb]); }
        }
        if (pitchCents > 0) {
            cents = (random() * 2 - 1) * pitchCents;
            pitch = Math.pow(2, cents / 1200);
            stretch = 100 / pitch;
        }
        try { layer.stretch = stretch; } catch (ignoreStretch) {}
        try { actualStretch = layer.stretch; } catch (ignoreReadStretch) { actualStretch = stretch; }
        if (!(actualStretch > 0)) { actualStretch = stretch; }
        if (sourceDuration !== undefined && sourceDuration > 0) {
            effectiveDuration = sourceDuration * (actualStretch / 100);
            targetOut = Math.min(compDuration, Math.max(startTime + compFrameDuration, startTime + effectiveDuration));
            try { layer.outPoint = targetOut; } catch (ignoreOut) {}
        }
    }

    function addAudioEvents(comp, textLayer, scheduled, files, options, id) {
        var hasAny = files.normal[0] || files.normal[1] || files.normal[2] || files.space || files.enter;
        var soundComp;
        var imported;
        var selectRandom;
        var state;
        var i;
        var source;
        var layer;
        var soundLayer;
        var pitchRandom;
        if (!hasAny) { return null; }
        soundComp = app.project.items.addComp("MoaType_Sound_" + id, Math.max(4, comp.width), Math.max(4, comp.height), comp.pixelAspect, comp.duration, comp.frameRate);
        soundComp.comment = TAG + id + "|soundComp";
        try { soundComp.parentFolder = findOrCreateFolder("MoaType Sounds"); } catch (ignoreFolder) {}
        imported = {normal: [], space: null, enter: null};
        for (i = 0; i < files.normal.length; i += 1) { imported.normal.push(findOrImport(files.normal[i])); }
        imported.space = findOrImport(files.space);
        imported.enter = findOrImport(files.enter);
        selectRandom = MoaTypeCore.makeRandom(Number(options.seed) + 7919);
        state = {lastNormal: -1};
        for (i = 0; i < scheduled.length; i += 1) {
            if (scheduled[i].category === "space") { source = imported.space; }
            else if (scheduled[i].category === "enter") { source = imported.enter; }
            else { source = chooseNormalSound(imported.normal, selectRandom, state); }
            if (!source) { continue; }
            layer = soundComp.layers.add(source);
            layer.name = "MOATYPE_" + scheduled[i].category.toUpperCase() + "_" + (i + 1);
            layer.comment = TAG + id + "|soundEvent|" + scheduled[i].category + "|" + i;
            pitchRandom = MoaTypeCore.makeRandom(Number(options.seed) + 7919 + i);
            applyAudioLayerSettings(layer, source.duration, scheduled[i].time, soundComp.duration, comp.frameDuration, options.volumeDb, options.pitchCents, pitchRandom);
        }
        soundLayer = comp.layers.add(soundComp);
        soundLayer.name = "MoaType Sounds";
        soundLayer.comment = TAG + id + "|soundLayer";
        soundLayer.startTime = 0;
        soundLayer.inPoint = 0;
        soundLayer.outPoint = comp.duration;
        soundLayer.audioEnabled = true;
        soundLayer.enabled = false;
        try { soundLayer.moveAfter(textLayer); } catch (ignoreMove) {}
        return soundComp;
    }

    function validateSoundFields(ui) {
        var fields = [ui.key1, ui.key2, ui.key3, ui.spaceSound, ui.enterSound];
        var names = ["일반 키 1", "일반 키 2", "일반 키 3", "Space", "Enter"];
        var missing = [];
        var i;
        for (i = 0; i < fields.length; i += 1) {
            if (fields[i].text && !(new File(fields[i].text)).exists) { missing.push(names[i]); }
        }
        if (missing.length) { return "다음 사운드 파일을 찾을 수 없습니다: " + missing.join(", "); }
        return null;
    }

    function collectOptions(ui) {
        var presetKeys = ["uniform", "standard", "natural", "deliberate", "hunt", "fast"];
        var cursorGlyphs = ["", "|", "▌", "_"];
        var afterModes = ["hide", "hold", "blink"];
        var cursorIndex = Math.max(0, Math.min(4, selectedIndex(ui.cursorStyle, 0)));
        var glyph = "";
        if (cursorIndex === 4) {
            glyph = String(ui.customCursor.text || "");
        } else {
            glyph = cursorGlyphs[cursorIndex] || "";
        }
        return {
            preset: presetKeys[Math.max(0, Math.min(5, selectedIndex(ui.preset, 2)))],
            speed: numberValue(ui.speed, 1, 0.1, 10),
            jitter: numberValue(ui.jitter, 15, 0, 100) / 100,
            seed: Math.round(numberValue(ui.seed, 1, 1, 2147483647)),
            cursor: {
                glyph: glyph,
                blinkHz: numberValue(ui.blinkHz, 2, 0.1, 20),
                during: selectedIndex(ui.cursorDuring, 0) === 0 ? "blink" : "always",
                after: afterModes[Math.max(0, Math.min(2, selectedIndex(ui.cursorAfter, 0)))]
            },
            sound: {
                enabled: ui.soundEnabled.value,
                volumeDb: numberValue(ui.volumeDb, -6, -96, 24),
                pitchCents: numberValue(ui.pitchCents, 0, 0, 1200)
            }
        };
    }

    function presetSelectionIndex() {
        var stored = parseInt(setting("preset", "2"), 10);
        var version = parseInt(setting("presetVersion", "0"), 10);
        if (isNaN(stored)) { stored = 2; }
        if (version < 1) {
            if (stored === 1) { stored = 5; }
            saveSetting("preset", stored);
            saveSetting("presetVersion", "1");
        }
        return Math.max(0, Math.min(5, stored));
    }

    function initialCursorStyleIndex() {
        var stored = parseInt(setting("cursorStyle", "0"), 10);
        if (isNaN(stored)) { stored = 0; }
        return Math.max(0, Math.min(4, stored));
    }

    function saveUiSettings(ui, options) {
        saveSetting("preset", selectedIndex(ui.preset, 2));
        saveSetting("presetVersion", "2");
        saveSetting("speed", options.speed); saveSetting("jitter", options.jitter * 100); saveSetting("seed", options.seed);
        saveSetting("cursorStyle", selectedIndex(ui.cursorStyle, 0)); saveSetting("customCursor", ui.customCursor.text);
        saveSetting("blinkHz", options.cursor.blinkHz); saveSetting("cursorDuring", selectedIndex(ui.cursorDuring, 0)); saveSetting("cursorAfter", selectedIndex(ui.cursorAfter, 0));
        saveSetting("soundEnabled", options.sound.enabled ? "1" : "0");
        saveSetting("volumeDb", options.sound.volumeDb); saveSetting("pitchCents", options.sound.pitchCents);
        saveSetting("key1", ui.key1.text); saveSetting("key2", ui.key2.text); saveSetting("key3", ui.key3.text);
        saveSetting("spaceSound", ui.spaceSound.text); saveSetting("enterSound", ui.enterSound.text);
    }

    function generatedStartTime(layer, sourceText) {
        var i;
        var doc;
        var marked;
        for (i = 1; i <= sourceText.numKeys; i += 1) {
            try {
                doc = sourceText.keyValue(i);
                if (doc && String(doc.text) !== "") { return sourceText.keyTime(i); }
            } catch (ignore) {}
        }
        marked = markerTime(layer, ["MOATYPE_START", "KTYPE_START"]);
        return marked !== null ? Math.max(0, marked) : 0;
    }

    function findLinkedSoundLayer(comp, id) {
        var i;
        var layer;
        var comment;
        if (!id) { return null; }
        for (i = 1; i <= comp.numLayers; i += 1) {
            layer = comp.layer(i);
            comment = String(layer.comment || "");
            if (comment === TAG + id + "|soundLayer" || comment === LEGACY_TAG + id + "|soundLayer") {
                return layer;
            }
        }
        return null;
    }

    function parseSoundEventIndex(soundEvent) {
        var comment = String(soundEvent.comment || "");
        var parts = comment.split("|");
        var idx;
        var match;
        if (parts.length >= 4) {
            idx = parseInt(parts[3], 10);
            if (!isNaN(idx)) { return idx; }
        }
        match = String(soundEvent.name).match(/_(\d+)$/);
        return match ? (parseInt(match[1], 10) - 1) : -1;
    }

    function isSoundEventForId(comment, id) {
        return comment.indexOf(TAG + id + "|soundEvent|") === 0 || comment.indexOf(LEGACY_TAG + id + "|soundEvent|") === 0;
    }

    function updateAudioForLayer(comp, textLayer, scheduled, options, ui) {
        var id = generatedLayerId(textLayer);
        var soundLayer = findLinkedSoundLayer(comp, id);
        var soundComp;
        var j;
        var soundEvent;
        var comment;
        var index;
        var sourceDuration;
        var pitchRandom;
        if (!options.sound.enabled) {
            if (soundLayer) { soundLayer.audioEnabled = false; }
            return;
        }
        if (!soundLayer) {
            if (hasAnySoundFile(ui)) {
                addAudioEvents(comp, textLayer, scheduled, {
                    normal: [fileFromField(ui.key1), fileFromField(ui.key2), fileFromField(ui.key3)],
                    space: fileFromField(ui.spaceSound), enter: fileFromField(ui.enterSound)
                }, {seed: options.seed, volumeDb: options.sound.volumeDb, pitchCents: options.sound.pitchCents}, id || makeId());
            }
            return;
        }
        soundLayer.audioEnabled = true;
        try { soundComp = soundLayer.source; } catch (ignoreSource) { return; }
        if (!(soundComp instanceof CompItem)) { return; }
        if (soundComp.duration < comp.duration) { soundComp.duration = comp.duration; }
        if (soundLayer.outPoint < comp.duration) { soundLayer.outPoint = comp.duration; }
        for (j = soundComp.numLayers; j >= 1; j -= 1) {
            soundEvent = soundComp.layer(j);
            comment = String(soundEvent.comment || "");
            if (!isSoundEventForId(comment, id)) { continue; }
            index = parseSoundEventIndex(soundEvent);
            if (index < 0 || index >= scheduled.length) {
                soundEvent.remove();
                continue;
            }
            sourceDuration = undefined;
            try {
                if (soundEvent.source && soundEvent.source.duration !== undefined) {
                    sourceDuration = soundEvent.source.duration;
                }
            } catch (ignoreDur) {}
            pitchRandom = MoaTypeCore.makeRandom(Number(options.seed) + 7919 + index);
            applyAudioLayerSettings(soundEvent, sourceDuration, scheduled[index].time, soundComp.duration, comp.frameDuration, options.sound.volumeDb, options.sound.pitchCents, pitchRandom);
        }
    }

    function applyOptionsToSelectedLayer(ui) {
        var comp = activeComp();
        var textLayer;
        var sourceText;
        var info;
        var options;
        var soundError;
        var events;
        var start;
        var scheduled;
        var id;
        if (!comp) { alertError("활성 컴포지션을 먼저 선택해 주세요."); return; }
        textLayer = selectedGeneratedTextLayer(comp);
        if (!textLayer) { alertError("옵션을 반영할 MoaType Text 레이어를 선택해 주세요."); return; }
        sourceText = textSourceProperty(textLayer);
        info = lastTextDocumentInfo(sourceText);
        if (!info.text) { alertError("선택한 MoaType Text 레이어에서 원본 텍스트를 찾을 수 없습니다."); return; }
        options = collectOptions(ui);
        id = generatedLayerId(textLayer);
        if (options.sound.enabled && !findLinkedSoundLayer(comp, id)) {
            soundError = validateSoundFields(ui);
            if (soundError) { alertError(soundError); return; }
        }
        events = MoaTypeCore.buildEvents(info.text);
        if (!events.length) { alertError("생성할 입력 이벤트가 없습니다."); return; }
        start = generatedStartTime(textLayer, sourceText);
        scheduled = MoaTypeCore.schedule(events, {fps: comp.frameRate, preset: options.preset, speed: options.speed, jitter: options.jitter, seed: options.seed, startTime: start});
        if (scheduled[scheduled.length - 1].time >= comp.duration) {
            alertError("수정 결과가 컴포지션 길이를 넘습니다. 속도를 높이거나 컴포지션 길이를 늘려 주세요.");
            return;
        }
        app.beginUndoGroup("Update MoaType Options");
        try {
            writeScheduledText(sourceText, info.document, scheduled);
            applyCursorToLayer(textLayer, sourceText, options, start, scheduled[scheduled.length - 1].time, comp);
            updateAudioForLayer(comp, textLayer, scheduled, options, ui);
            saveUiSettings(ui, options);
            ui.summary.text = scheduled.length + "개 입력 · " + (scheduled[scheduled.length - 1].time - start).toFixed(2) + "초 · 옵션 반영 완료";
        } catch (error) {
            alertError("옵션 반영 중 오류가 발생했습니다.\n" + error.toString() + (error.line ? "\nLine: " + error.line : ""));
        } finally {
            app.endUndoGroup();
        }
    }

    function generate(ui) {
        var comp = activeComp();
        var reference;
        var referenceInfo;
        var options;
        var soundError;
        var events;
        var start;
        var scheduled;
        var id;
        var template;
        var textLayer;
        var sourceText;
        if (!comp) { alertError("활성 컴포지션을 먼저 선택해 주세요."); return; }
        reference = selectedTextLayer(comp);
        if (!reference) { alertError("타이핑할 텍스트 레이어를 선택해 주세요."); return; }
        referenceInfo = textInfoForLayer(reference, comp);
        if (!referenceInfo.text) { alertError("선택한 텍스트 레이어에 내용이 없습니다."); return; }
        options = collectOptions(ui);
        soundError = options.sound.enabled ? validateSoundFields(ui) : null;
        if (soundError) { alertError(soundError); return; }
        events = MoaTypeCore.buildEvents(referenceInfo.text);
        if (!events.length) { alertError("생성할 입력 이벤트가 없습니다."); return; }
        start = comp.time;
        if (start >= comp.duration) {
            alertError("현재 재생헤드가 컴포지션 끝 이후에 있습니다. 시작 위치를 앞으로 옮겨 주세요.");
            return;
        }
        scheduled = MoaTypeCore.schedule(events, {fps: comp.frameRate, preset: options.preset, speed: options.speed, jitter: options.jitter, seed: options.seed, startTime: start});
        if (scheduled[scheduled.length - 1].time >= comp.duration) {
            alertError("생성 결과가 컴포지션 길이를 넘습니다. 속도를 높이거나 컴포지션 길이를 늘려 주세요.");
            return;
        }
        id = makeId();
        app.beginUndoGroup("Create MoaType");
        try {
            template = referenceInfo.document;
            textLayer = createTextLayerFromReference(comp, reference, template);
            textLayer.name = "MoaType Text";
            textLayer.comment = TAG + id + "|textLayer";
            sourceText = textSourceProperty(textLayer);
            writeScheduledText(sourceText, template, scheduled);
            applyCursorToLayer(textLayer, sourceText, options, start, scheduled[scheduled.length - 1].time, comp);
            textLayer.inPoint = 0;
            textLayer.outPoint = comp.duration;
            if (options.sound.enabled) {
                addAudioEvents(comp, textLayer, scheduled, {
                    normal: [fileFromField(ui.key1), fileFromField(ui.key2), fileFromField(ui.key3)],
                    space: fileFromField(ui.spaceSound), enter: fileFromField(ui.enterSound)
                }, {seed: options.seed, volumeDb: options.sound.volumeDb, pitchCents: options.sound.pitchCents}, id);
            }
            reference.enabled = false;
            saveUiSettings(ui, options);
            ui.summary.text = scheduled.length + "개 입력 · " + (scheduled[scheduled.length - 1].time - start).toFixed(2) + "초 · 생성 완료";
        } catch (error) {
            alertError("생성 중 오류가 발생했습니다.\n" + error.toString() + (error.line ? "\nLine: " + error.line : ""));
        } finally {
            app.endUndoGroup();
        }
    }

    function browseSound(field) {
        var file = File.openDialog("키보드 사운드 선택", "Audio:*.wav;*.aif;*.aiff;*.mp3;*.m4a,All files:*.*", false);
        if (file) { field.text = file.fsName; }
    }

    function addSoundRow(parent, label, initial) {
        var row = parent.add("group");
        row.orientation = "row";
        row.add("statictext", undefined, label).preferredSize.width = 62;
        var field = row.add("edittext", undefined, initial || "");
        field.characters = 18;
        var button = row.add("button", undefined, "선택");
        button.onClick = function () { browseSound(field); };
        return field;
    }

    function addLabeledField(parent, label, value, chars) {
        var row = parent.add("group");
        row.add("statictext", undefined, label).preferredSize.width = 76;
        var field = row.add("edittext", undefined, String(value));
        field.characters = chars || 7;
        return field;
    }

    function presetObject(ui) {
        return {
            presetVersion: 2,
            presetIndex: selectedIndex(ui.preset, 2),
            speed: String(ui.speed.text),
            jitter: String(ui.jitter.text),
            seed: String(ui.seed.text),
            cursorStyleIndex: selectedIndex(ui.cursorStyle, 0),
            customCursor: String(ui.customCursor.text),
            blinkHz: String(ui.blinkHz.text),
            cursorDuringIndex: selectedIndex(ui.cursorDuring, 0),
            cursorAfterIndex: selectedIndex(ui.cursorAfter, 0),
            soundEnabled: !!ui.soundEnabled.value,
            volumeDb: String(ui.volumeDb.text),
            pitchCents: String(ui.pitchCents.text),
            keySounds: [String(ui.key1.text), String(ui.key2.text), String(ui.key3.text)],
            spaceSound: String(ui.spaceSound.text),
            enterSound: String(ui.enterSound.text)
        };
    }

    function exportPreset(ui) {
        var file = File.saveDialog("MoaType 프리셋 저장", "JSON:*.json");
        if (!file) { return; }
        if (!/\.json$/i.test(file.name)) { file = new File(file.fsName + ".json"); }
        file.encoding = "UTF-8";
        if (file.open("w")) {
            file.write(MoaTypeCore.stringifyJson(presetObject(ui)) + "\n");
            file.close();
        } else {
            alertError("프리셋 파일을 저장할 수 없습니다.");
        }
    }

    function importPreset(ui, soundTab, syncUiState, updateEstimate) {
        var file = File.openDialog("MoaType 프리셋 불러오기", "JSON:*.json", false);
        var raw;
        var data;
        var idx;
        if (!file) { return; }
        file.encoding = "UTF-8";
        if (!file.open("r")) { alertError("프리셋 파일을 읽을 수 없습니다."); return; }
        raw = file.read();
        file.close();
        try {
            data = MoaTypeCore.parseJson(raw);
            if (!data || typeof data !== "object" || isArray(data)) {
                throw new Error("프리셋 최상위 구조가 객체가 아닙니다.");
            }
            if (data.presetIndex !== undefined) {
                idx = parseInt(data.presetIndex, 10);
                if (!isNaN(idx)) {
                    if (data.presetVersion === undefined && idx === 1) { idx = 5; }
                    ui.preset.selection = Math.max(0, Math.min(5, idx));
                }
            }
            if (data.speed !== undefined) { ui.speed.text = String(data.speed); }
            if (data.jitter !== undefined) { ui.jitter.text = String(data.jitter); }
            if (data.seed !== undefined) { ui.seed.text = String(data.seed); }
            if (data.cursorStyleIndex !== undefined) {
                idx = parseInt(data.cursorStyleIndex, 10);
                if (!isNaN(idx)) {
                    if (data.presetVersion === undefined && data.customCursor && idx > 0) {
                        idx = 4;
                    }
                    ui.cursorStyle.selection = Math.max(0, Math.min(4, idx));
                }
            }
            if (data.customCursor !== undefined) { ui.customCursor.text = String(data.customCursor); }
            if (data.blinkHz !== undefined) { ui.blinkHz.text = String(data.blinkHz); }
            if (data.cursorDuringIndex !== undefined) {
                idx = parseInt(data.cursorDuringIndex, 10);
                if (!isNaN(idx)) { ui.cursorDuring.selection = Math.max(0, Math.min(1, idx)); }
            }
            if (data.cursorAfterIndex !== undefined) {
                idx = parseInt(data.cursorAfterIndex, 10);
                if (!isNaN(idx)) { ui.cursorAfter.selection = Math.max(0, Math.min(2, idx)); }
            }
            if (data.soundEnabled !== undefined) { ui.soundEnabled.value = !!data.soundEnabled; }
            if (data.volumeDb !== undefined) { ui.volumeDb.text = String(data.volumeDb); }
            if (data.pitchCents !== undefined) { ui.pitchCents.text = String(data.pitchCents); }
            if (isArray(data.keySounds)) {
                ui.key1.text = String(data.keySounds[0] || "");
                ui.key2.text = String(data.keySounds[1] || "");
                ui.key3.text = String(data.keySounds[2] || "");
            }
            if (data.spaceSound !== undefined) { ui.spaceSound.text = String(data.spaceSound || ""); }
            if (data.enterSound !== undefined) { ui.enterSound.text = String(data.enterSound || ""); }
            soundTab.enabled = ui.soundEnabled.value;
            syncUiState();
            updateEstimate();
        } catch (error) {
            alertError("올바른 프리셋 JSON이 아닙니다.\n" + error.toString());
        }
    }

    function buildUi(thisObj) {
        var panel = thisObj instanceof Panel ? thisObj : new Window("palette", SCRIPT_NAME, undefined, {resizeable: true});
        panel.orientation = "column";
        panel.alignChildren = ["fill", "top"];
        panel.spacing = 6;
        panel.margins = 8;
        var ui = {};
        var tabs = panel.add("tabbedpanel");
        tabs.alignChildren = ["fill", "top"];

        var basic = tabs.add("tab", undefined, "기본");
        basic.orientation = "column";
        basic.alignChildren = ["fill", "top"];
        basic.add("statictext", undefined, "선택한 텍스트 레이어의 내용을 사용합니다.");

        var mainRow = basic.add("group");
        mainRow.orientation = "row";
        var presetGroup = mainRow.add("group");
        presetGroup.add("statictext", undefined, "프리셋").preferredSize.width = 42;
        ui.preset = presetGroup.add("dropdownlist", undefined, ["균등", "일반적인 타이핑", "자연스러운", "신중한 타이핑", "독수리타법", "빠른 채팅"]);
        ui.preset.selection = presetSelectionIndex();
        ui.speed = addLabeledField(mainRow, "속도", setting("speed", "1"), 5);

        var cursorGroup = basic.add("group");
        cursorGroup.orientation = "row";
        cursorGroup.add("statictext", undefined, "커서").preferredSize.width = 42;
        ui.cursorStyle = cursorGroup.add("dropdownlist", undefined, ["없음", "막대 |", "블록 ▌", "밑줄 _", "사용자 지정"]);
        ui.cursorStyle.selection = initialCursorStyleIndex();
        ui.customCursor = cursorGroup.add("edittext", undefined, setting("customCursor", ""));
        ui.customCursor.characters = 4;
        ui.soundEnabled = cursorGroup.add("checkbox", undefined, "사운드 사용");
        ui.soundEnabled.value = setting("soundEnabled", "1") !== "0";

        var summaryRow = basic.add("group");
        summaryRow.orientation = "row";
        summaryRow.alignChildren = ["fill", "center"];
        ui.summary = summaryRow.add("statictext", undefined, "텍스트 레이어를 선택하면 이벤트 수를 계산합니다.");
        ui.summary.alignment = ["fill", "center"];
        var refreshButton = summaryRow.add("button", undefined, "갱신");
        refreshButton.preferredSize.width = 46;

        var actions = basic.add("group");
        actions.alignment = ["fill", "top"];
        var create = actions.add("button", undefined, "생성");
        create.onClick = function () { generate(ui); };
        var apply = actions.add("button", undefined, "옵션 반영");
        apply.onClick = function () { applyOptionsToSelectedLayer(ui); };

        var sound = tabs.add("tab", undefined, "사운드");
        sound.orientation = "column";
        sound.alignChildren = ["fill", "top"];
        sound.add("statictext", undefined, "일반 키 3개는 입력마다 무작위로 선택됩니다.");
        ui.key1 = addSoundRow(sound, "일반 1", setting("key1", ""));
        ui.key2 = addSoundRow(sound, "일반 2", setting("key2", ""));
        ui.key3 = addSoundRow(sound, "일반 3", setting("key3", ""));
        ui.spaceSound = addSoundRow(sound, "Space", setting("spaceSound", ""));
        ui.enterSound = addSoundRow(sound, "Enter", setting("enterSound", ""));
        var audioRow = sound.add("group");
        ui.volumeDb = addLabeledField(audioRow, "볼륨", setting("volumeDb", "-6"), 5);
        ui.pitchCents = addLabeledField(audioRow, "피치", setting("pitchCents", "0"), 5);

        var advanced = tabs.add("tab", undefined, "고급");
        advanced.orientation = "column";
        advanced.alignChildren = ["fill", "top"];
        advanced.add("statictext", undefined, "입력은 항상 현재 재생헤드에서 시작하고 레이어는 컴포지션 전체 길이를 유지합니다.");
        var timingRow = advanced.add("group");
        ui.jitter = addLabeledField(timingRow, "랜덤 편차", setting("jitter", "15"), 5);
        ui.seed = addLabeledField(timingRow, "시드", setting("seed", "1"), 8);
        var seedButton = timingRow.add("button", undefined, "새 시드");
        var cursorRow = advanced.add("group");
        ui.blinkHz = addLabeledField(cursorRow, "깜빡임 Hz", setting("blinkHz", "2"), 5);
        var duringRow = advanced.add("group");
        duringRow.add("statictext", undefined, "입력 중").preferredSize.width = 76;
        ui.cursorDuring = duringRow.add("dropdownlist", undefined, ["깜빡임", "항상 표시"]);
        ui.cursorDuring.selection = Math.max(0, Math.min(1, parseInt(setting("cursorDuring", "0"), 10) || 0));
        duringRow.add("statictext", undefined, "종료 후").preferredSize.width = 60;
        ui.cursorAfter = duringRow.add("dropdownlist", undefined, ["숨김", "고정", "계속 깜빡임"]);
        ui.cursorAfter.selection = Math.max(0, Math.min(2, parseInt(setting("cursorAfter", "0"), 10) || 0));
        var presetActions = advanced.add("group");
        var savePresetButton = presetActions.add("button", undefined, "프리셋 내보내기");
        var loadPresetButton = presetActions.add("button", undefined, "프리셋 불러오기");

        function syncUiState() {
            ui.customCursor.enabled = selectedIndex(ui.cursorStyle, 0) === 4;
            sound.enabled = ui.soundEnabled.value;
        }

        function updateEstimate() {
            var comp = activeComp();
            var layer = selectedTextLayer(comp);
            var info;
            var events;
            var fps;
            var presetKeys;
            var scheduled;
            if (!layer) { ui.summary.text = "텍스트 레이어를 선택하면 이벤트 수를 계산합니다."; return; }
            info = textInfoForLayer(layer, comp);
            events = MoaTypeCore.buildEvents(info.text);
            if (!events.length) { ui.summary.text = "0개 키 입력 이벤트"; return; }
            fps = comp ? comp.frameRate : 30;
            presetKeys = ["uniform", "standard", "natural", "deliberate", "hunt", "fast"];
            scheduled = MoaTypeCore.schedule(events, {
                fps: fps,
                preset: presetKeys[Math.max(0, Math.min(5, selectedIndex(ui.preset, 2)))],
                speed: parseClampedNumber(ui.speed.text, 1, 0.1, 10),
                jitter: parseClampedNumber(ui.jitter.text, 15, 0, 100) / 100,
                seed: Math.round(parseClampedNumber(ui.seed.text, 1, 1, 2147483647)),
                startTime: 0
            });
            ui.summary.text = events.length + "개 입력 · 예상 " + (scheduled[scheduled.length - 1].time - scheduled[0].time).toFixed(2) + "초";
        }

        savePresetButton.onClick = function () { exportPreset(ui); };
        loadPresetButton.onClick = function () { importPreset(ui, sound, syncUiState, updateEstimate); };
        seedButton.onClick = function () {
            ui.seed.text = String(Math.floor(Math.random() * 2147483646) + 1);
            updateEstimate();
        };
        refreshButton.onClick = updateEstimate;
        ui.cursorStyle.onChange = syncUiState;
        ui.preset.onChange = updateEstimate;
        ui.speed.onChange = updateEstimate;
        ui.jitter.onChange = updateEstimate;
        ui.seed.onChange = updateEstimate;
        ui.soundEnabled.onClick = syncUiState;

        tabs.selection = basic;
        syncUiState();
        panel.layout.layout(true);
        panel.layout.resize();
        updateEstimate();
        panel.onResizing = panel.onResize = function () { this.layout.resize(); };
        return panel;
    }

    function buildFailureUi(thisObj, message) {
        var failedPanel = thisObj instanceof Panel ? thisObj : new Window("palette", SCRIPT_NAME, undefined, {resizeable: true});
        failedPanel.orientation = "column";
        failedPanel.alignChildren = ["fill", "top"];
        failedPanel.margins = 12;
        failedPanel.add("statictext", undefined, "MoaType 패널을 시작하지 못했습니다.");
        var errorText = failedPanel.add("edittext", undefined, message, {multiline: true, readonly: true, scrolling: true});
        errorText.preferredSize = [420, 140];
        failedPanel.add("statictext", undefined, "파일 위치를 확인한 뒤 After Effects를 재시작해 주세요.");
        failedPanel.layout.layout(true);
        failedPanel.layout.resize();
        failedPanel.onResizing = failedPanel.onResize = function () { this.layout.resize(); };
        return failedPanel;
    }

    var panel;
    if (!loadCore()) {
        panel = buildFailureUi(thisObj, coreLoadError);
    } else {
        try { panel = buildUi(thisObj); }
        catch (startupError) {
            panel = buildFailureUi(thisObj, "패널 UI 생성 중 오류가 발생했습니다.\n" + startupError.toString() + (startupError.line ? "\nLine: " + startupError.line : ""));
        }
    }
    if (panel instanceof Window) { panel.center(); panel.show(); }
}(this));
