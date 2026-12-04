/* MoaType CEP ExtendScript Host - strictly ES3 compatible for AE 2023+ (v23.0+). */
(function (root) {
    "use strict";

    var SCRIPT_NAME = "MoaType";
    var SETTINGS = "MoaType";
    var LEGACY_SETTINGS = "KoreanTypingPanel";
    var TAG = "MOATYPE|";
    var LEGACY_TAG = "KTYPE|";
    var PRESET_KEYS = ["uniform", "standard", "natural", "deliberate", "hunt", "fast"];
    var HOST_FILE_NAME = (typeof $.fileName === "string" && $.fileName) ? $.fileName : "";

    function escapeJsonFallback(str) {
        return String(str)
            .replace(/\\/g, "\\\\")
            .replace(/\"/g, "\\\"")
            .replace(/\r/g, "\\r")
            .replace(/\n/g, "\\n")
            .replace(/\t/g, "\\t");
    }

    function encodeResponse(ok, dataOrError) {
        if (typeof MoaTypeCore !== "undefined" && MoaTypeCore && typeof MoaTypeCore.stringifyJson === "function") {
            if (ok) {
                return MoaTypeCore.stringifyJson({ ok: true, data: dataOrError });
            }
            return MoaTypeCore.stringifyJson({ ok: false, error: String(dataOrError) });
        }
        if (ok) {
            return "{\"ok\":true,\"data\":{}}";
        }
        return "{\"ok\":false,\"error\":\"" + escapeJsonFallback(dataOrError) + "\"}";
    }

    function normalizeBasePath(raw) {
        var str = String(raw || "").replace(/^\s+|\s+$/g, "");
        if (str.indexOf("file://") === 0) {
            str = str.slice(7);
            try {
                str = decodeURI(str);
            } catch (ignoreDecode) {}
        }
        str = str.replace(/\\/g, "/");
        if (/^\/+[A-Za-z]:\//.test(str)) {
            str = str.replace(/^\/+/, "");
        }
        return str.replace(/\/+$/, "");
    }

    function tryResolveFromHostFile(fileName, relativePath) {
        var hostFile;
        var baseDir;
        var candidate;
        var baseFs;
        var baseFull;
        if (!fileName) { return null; }
        try {
            hostFile = new File(fileName);
            baseDir = (hostFile.parent && hostFile.parent.parent) ? hostFile.parent.parent : null;
            if (!baseDir) { return null; }
            baseFs = baseDir.fsName ? normalizeBasePath(baseDir.fsName) : "";
            if (baseFs) {
                candidate = new File(baseFs + "/" + relativePath);
                if (candidate.exists) { return candidate; }
            }
            baseFull = baseDir.fullName ? normalizeBasePath(baseDir.fullName) : "";
            if (baseFull && baseFull !== baseFs) {
                candidate = new File(baseFull + "/" + relativePath);
                if (candidate.exists) { return candidate; }
            }
        } catch (ignoreHostPath) {}
        return null;
    }

    function resolveRepoPath(relativePath, extPath) {
        var resolved;
        var base;
        var candidate;
        resolved = tryResolveFromHostFile(HOST_FILE_NAME, relativePath);
        if (resolved) { return resolved; }
        if (typeof $.fileName === "string" && $.fileName && $.fileName !== HOST_FILE_NAME) {
            resolved = tryResolveFromHostFile($.fileName, relativePath);
            if (resolved) { return resolved; }
        }
        if (extPath) {
            base = normalizeBasePath(extPath);
            if (base) {
                candidate = new File(base + "/" + relativePath);
                if (candidate.exists) { return candidate; }
            }
        }
        return null;
    }

    function ensureCore(extPath) {
        var coreFile = resolveRepoPath("lib/hangul-engine.jsxinc", extPath);
        var mtime;
        if (!coreFile) {
            if (typeof MoaTypeCore !== "undefined" && MoaTypeCore) { return null; }
            return "Could not find lib/hangul-engine.jsxinc.";
        }
        mtime = coreFile.modified ? coreFile.modified.getTime() : 0;
        if (typeof MoaTypeCore !== "undefined" && MoaTypeCore && MoaTypeCore.__mtime === mtime) {
            return null;
        }
        try {
            $.evalFile(coreFile);
        } catch (error) {
            return "Failed to load Hangul engine: " + error.toString() + (error.line ? " (Line " + error.line + ")" : "");
        }
        if (typeof MoaTypeCore === "undefined" || !MoaTypeCore) {
            return "MoaTypeCore was not found in lib/hangul-engine.jsxinc.";
        }
        MoaTypeCore.__mtime = mtime;
        return null;
    }

    function reload(extPath) {
        var coreFile = resolveRepoPath("lib/hangul-engine.jsxinc", extPath);
        var hostFile = resolveRepoPath("host/moatype-host.jsx", extPath);
        var coreErr;
        if (coreFile) {
            try {
                $.evalFile(coreFile);
                if (typeof MoaTypeCore !== "undefined" && MoaTypeCore) {
                    MoaTypeCore.__mtime = coreFile.modified ? coreFile.modified.getTime() : 0;
                }
            } catch (coreError) {
                return encodeResponse(false, "Failed to reload engine: " + coreError.toString());
            }
        } else {
            coreErr = ensureCore(extPath);
            if (coreErr) { return encodeResponse(false, coreErr); }
        }
        if (hostFile) {
            try {
                $.evalFile(hostFile);
            } catch (hostError) {
                return encodeResponse(false, "Failed to reload host script: " + hostError.toString());
            }
        }
        return encodeResponse(true, { reloaded: true });
    }

    function setting(key, fallback) {
        try {
            if (app.settings.haveSetting(SETTINGS, key)) { return app.settings.getSetting(SETTINGS, key); }
            if (app.settings.haveSetting(LEGACY_SETTINGS, key)) { return app.settings.getSetting(LEGACY_SETTINGS, key); }
        } catch (ignore) {}
        return fallback;
    }

    function isArray(value) {
        return Object.prototype.toString.call(value) === "[object Array]";
    }

    function copyValue(value) {
        return isArray(value) ? value.slice(0) : value;
    }

    function clampNumber(value, fallback, minimum, maximum) {
        var n = parseFloat(value);
        if (isNaN(n) || !isFinite(n)) { n = fallback; }
        if (minimum !== undefined) { n = Math.max(minimum, n); }
        if (maximum !== undefined) { n = Math.min(maximum, n); }
        return n;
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
        var comment = String((layer && layer.comment) || "");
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
        var comment = String((layer && layer.comment) || "");
        var prefix;
        var start;
        var end;
        if (!isGeneratedTextLayer(layer)) { return ""; }
        prefix = comment.indexOf(TAG) === 0 ? TAG : LEGACY_TAG;
        start = prefix.length;
        end = comment.indexOf("|", start);
        return end < 0 ? comment.substring(start) : comment.substring(start, end);
    }

    function buildTimingSignature(options) {
        return [
            String(options.preset || "natural"),
            Number(options.speed).toFixed(4),
            Number(options.jitter).toFixed(4),
            String(options.seed)
        ].join(",");
    }

    function parseTimingSignature(comment) {
        var str = String(comment || "");
        var idx = str.indexOf("|t:");
        var end;
        if (idx < 0) { return ""; }
        end = str.indexOf("|", idx + 3);
        return end < 0 ? str.substring(idx + 3) : str.substring(idx + 3, end);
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

    function applyTemplateToTextDocument(doc, template) {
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
        if (!template) { return doc; }
        /* AE 24+ supports fontObject; AE 23 falls back to font string. */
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

    function makeTextDocument(sourceText, template, text) {
        var doc;
        try { doc = sourceText.value; } catch (ignoreBase) { doc = null; }
        if (doc) {
            doc.text = String(text);
        } else {
            doc = new TextDocument(String(text));
        }
        return applyTemplateToTextDocument(doc, template);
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

    function preExpressionTextDocument(source, time) {
        var doc;
        try {
            doc = source.valueAtTime(time, true);
            if (doc) { return doc; }
        } catch (ignorePre) {}
        try {
            return source.value;
        } catch (ignoreVal) {
            return null;
        }
    }

    function currentTextDocument(layer, comp) {
        var source = textSourceProperty(layer);
        if (!source) { return null; }
        try { return source.valueAtTime(comp ? comp.time : 0, false); }
        catch (ignore) { return source.value; }
    }

    function lastTextDocumentInfo(source, comp) {
        var i;
        var doc;
        if (!source) { return { document: null, text: "" }; }
        for (i = source.numKeys; i >= 1; i -= 1) {
            try {
                doc = source.keyValue(i);
                if (doc && String(doc.text) !== "") { return { document: doc, text: String(doc.text) }; }
            } catch (ignoreKey) {}
        }
        doc = preExpressionTextDocument(source, comp ? comp.time : 0);
        return { document: doc, text: doc ? String(doc.text) : "" };
    }

    function textInfoForLayer(layer, comp) {
        var doc;
        if (isGeneratedTextLayer(layer)) { return lastTextDocumentInfo(textSourceProperty(layer), comp); }
        doc = currentTextDocument(layer, comp);
        return { document: doc, text: doc ? String(doc.text) : "" };
    }

    function markerParameters(markerVal) {
        if (!markerVal) { return null; }
        try {
            if (typeof markerVal.getParameters === "function") {
                return markerVal.getParameters();
            }
        } catch (ignore) {}
        return null;
    }

    function markerLabelForEvent(ev) {
        if (ev.category === "space" || ev.input === " ") { return "␣"; }
        if (ev.category === "enter" || ev.input === "\n") { return "↵"; }
        return String(ev.input || "");
    }

    function removeMoaTypeMarkers(layer) {
        var markers = layer.property("ADBE Marker");
        var i;
        var value;
        var c;
        var params;
        if (!markers) { return; }
        for (i = markers.numKeys; i >= 1; i -= 1) {
            try {
                value = markers.keyValue(i);
                c = value ? value.comment : "";
                params = markerParameters(value);
                if (
                    c === "MOATYPE_START" || c === "MOATYPE_END" ||
                    c === "KTYPE_START" || c === "KTYPE_END" ||
                    (params && params.mt_i !== undefined)
                ) {
                    markers.removeKey(i);
                }
            } catch (ignore) {}
        }
    }

    function writeTypingMarkers(layer, scheduled) {
        var markers = layer.property("ADBE Marker");
        var i;
        var mv;
        if (!markers) { return; }
        removeMoaTypeMarkers(layer);
        for (i = 0; i < scheduled.length; i += 1) {
            mv = new MarkerValue(markerLabelForEvent(scheduled[i]));
            try {
                if (typeof mv.setParameters === "function") {
                    mv.setParameters({
                        mt_i: String(i),
                        mt_c: scheduled[i].composing ? "1" : "0",
                        mt_k: String(scheduled[i].category || "key")
                    });
                }
            } catch (ignoreParams) {}
            markers.setValueAtTime(scheduled[i].time, mv);
        }
    }

    function readTypingMarkers(layer) {
        var markers = layer ? layer.property("ADBE Marker") : null;
        var list = [];
        var i;
        var value;
        var params;
        var idx;
        if (!markers) { return list; }
        for (i = 1; i <= markers.numKeys; i += 1) {
            try {
                value = markers.keyValue(i);
                params = markerParameters(value);
                if (params && params.mt_i !== undefined) {
                    idx = parseInt(params.mt_i, 10);
                    list.push({
                        index: isNaN(idx) ? list.length : idx,
                        time: Number(markers.keyTime(i)),
                        composing: params.mt_c === "1",
                        category: String(params.mt_k || "key")
                    });
                }
            } catch (ignore) {}
        }
        list.sort(function (a, b) {
            if (a.time !== b.time) { return a.time - b.time; }
            return a.index - b.index;
        });
        return list;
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

    function buildSourceTextExpression(scheduled) {
        var stateLiterals = [];
        var i;
        for (i = 0; i < scheduled.length; i += 1) {
            stateLiterals.push("\"" + escapeExpressionString(scheduled[i].text) + "\"");
        }
        return [
            "var states = [" + stateLiterals.join(",") + "];",
            "var m = thisLayer.marker;",
            "var out = \"\";",
            "if (m.numKeys > 0 && states.length > 0) {",
            "  var nk = m.nearestKey(time);",
            "  var idx = nk.index;",
            "  if (nk.time - time > 0.000001) { idx -= 1; }",
            "  if (idx >= 1) {",
            "    var k = m.key(idx);",
            "    var si = idx - 1;",
            "    try {",
            "      var p = k.parameters;",
            "      if (p && p.mt_i !== undefined) { si = parseInt(p.mt_i, 10); }",
            "    } catch (e) {}",
            "    if (isNaN(si)) { si = idx - 1; }",
            "    if (si < 0) { si = 0; }",
            "    if (si >= states.length) { si = states.length - 1; }",
            "    out = states[si];",
            "  }",
            "}",
            "out;"
        ].join("\n");
    }

    function writeMarkerDrivenText(textLayer, sourceText, template, fullText, scheduled) {
        var baseDoc;
        sourceText.expression = "";
        while (sourceText.numKeys > 0) { sourceText.removeKey(sourceText.numKeys); }
        baseDoc = makeTextDocument(sourceText, template, fullText);
        sourceText.setValue(baseDoc);
        writeTypingMarkers(textLayer, scheduled);
        sourceText.expression = buildSourceTextExpression(scheduled);
    }

    function ensureLayerControlEffect(layer, effectName, targetLayer) {
        var fxGroup = layer ? layer.property("ADBE Effect Parade") : null;
        var fx = null;
        var i;
        var prop;
        if (!fxGroup) { return null; }
        for (i = 1; i <= fxGroup.numProperties; i += 1) {
            if (fxGroup.property(i).name === effectName) {
                fx = fxGroup.property(i);
                break;
            }
        }
        if (!fx) {
            fx = fxGroup.addProperty("ADBE Layer Control");
            fx.name = effectName;
        }
        try {
            prop = fx.property("ADBE Layer Control-0001") || fx.property(1);
            if (prop) { prop.setValue(targetLayer ? targetLayer.index : 0); }
        } catch (ignoreSet) {}
        return fx;
    }

    function templateFillRgb(template) {
        var c;
        try {
            if (template && template.applyFill && isArray(template.fillColor) && template.fillColor.length >= 3) {
                c = template.fillColor;
                return [Number(c[0]), Number(c[1]), Number(c[2])];
            }
        } catch (ignore) {}
        return [1, 1, 1];
    }

    function contrastRgbFor(rgb) {
        var lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        return lum > 0.5 ? [0.06, 0.06, 0.06] : [1, 1, 1];
    }

    function ensureInvertAnimator(textLayer, template, cursorLayer) {
        var textProps = textLayer ? textLayer.property("ADBE Text Properties") : null;
        var animators = textProps ? textProps.property("ADBE Text Animators") : null;
        var anim = null;
        var i;
        var animProps;
        var fillProp;
        var selectors;
        var sel;
        var adv;
        var startProp;
        var endProp;
        var contrast = contrastRgbFor(templateFillRgb(template));

        if (!animators) { return; }
        ensureLayerControlEffect(textLayer, "MoaType Cursor Link", cursorLayer);

        for (i = 1; i <= animators.numProperties; i += 1) {
            if (animators.property(i).name === "MoaType Invert") {
                anim = animators.property(i);
                break;
            }
        }
        if (!anim) {
            anim = animators.addProperty("ADBE Text Animator");
            anim.name = "MoaType Invert";
        }

        animProps = anim.property("ADBE Text Animator Properties");
        if (animProps) {
            fillProp = null;
            try {
                if (typeof animProps.canAddProperty !== "function" || animProps.canAddProperty("ADBE Text Fill Color")) {
                    fillProp = animProps.addProperty("ADBE Text Fill Color");
                }
            } catch (ignoreAddFill) {}
            if (!fillProp) {
                fillProp = animProps.property("ADBE Text Fill Color");
            }
            if (fillProp) {
                try { fillProp.setValue([contrast[0], contrast[1], contrast[2], 1]); }
                catch (ignoreFill3) {
                    try { fillProp.setValue(contrast); } catch (ignoreFill2) {}
                }
                try {
                    fillProp.expression = [
                        "var fc = [" + contrast[0] + ", " + contrast[1] + ", " + contrast[2] + ", 1];",
                        "try {",
                        "  var baseC = null;",
                        "  try {",
                        "    var cl = thisLayer.effect(\"MoaType Cursor Link\")(\"Layer\");",
                        "    if (cl && cl.effect(\"Fill\").active) { baseC = cl.effect(\"Fill\")(\"ADBE Fill-0002\").value; }",
                        "  } catch (e1) {}",
                        "  if (!baseC) { baseC = thisLayer.text.sourceText.style.fillColor; }",
                        "  var lum = 0.299 * baseC[0] + 0.587 * baseC[1] + 0.114 * baseC[2];",
                        "  fc = lum > 0.5 ? [0.06, 0.06, 0.06, 1] : [1, 1, 1, 1];",
                        "} catch (e) {}",
                        "fc;"
                    ].join("\n");
                } catch (ignoreExpr) {}
            }
        }

        selectors = anim.property("ADBE Text Selectors");
        if (!selectors) { return; }
        sel = selectors.numProperties > 0 ? selectors.property(1) : selectors.addProperty("ADBE Text Selector");
        if (!sel) { return; }

        adv = sel.property("ADBE Text Range Advanced");
        if (adv) {
            try { if (adv.property("ADBE Text Range Units")) { adv.property("ADBE Text Range Units").setValue(2); } } catch (ignoreU) {}
            try { if (adv.property("ADBE Text Range Type2")) { adv.property("ADBE Text Range Type2").setValue(1); } } catch (ignoreT) {}
        }

        startProp = sel.property("ADBE Text Index Start") || sel.property("ADBE Text Percent Start");
        endProp = sel.property("ADBE Text Index End") || sel.property("ADBE Text Percent End");

        if (startProp) {
            startProp.expression = [
                "var activeInvert = false;",
                "try {",
                "  var c = thisLayer.effect(\"MoaType Cursor Link\")(\"Layer\");",
                "  if (c && c.active && Math.round(c.essentialProperty(\"Style\")) == 2 && c.essentialProperty(\"Visible\") > 0.5 && c.essentialProperty(\"Composing\") > 0.5) {",
                "    activeInvert = true;",
                "  }",
                "} catch (e) {}",
                "var cleanLen = text.sourceText.toString().replace(/[\\r\\n]/g, \"\").length;",
                "(activeInvert && cleanLen > 0) ? (cleanLen - 1) : cleanLen;"
            ].join("\n");
        }
        if (endProp) {
            endProp.expression = "text.sourceText.toString().replace(/[\\r\\n]/g, \"\").length;";
        }
    }

    function cursorStyleCode(cursorOpts) {
        var idx = parseInt(cursorOpts.styleIndex, 10);
        if (!isNaN(idx) && idx >= 0 && idx <= 4) { return idx; }
        if (!cursorOpts.glyph) { return 0; }
        if (cursorOpts.glyph === "|") { return 1; }
        if (cursorOpts.glyph === "▌") { return 2; }
        if (cursorOpts.glyph === "_") { return 3; }
        return 4;
    }

    function alignCodeForTemplate(template) {
        try {
            if (template && typeof ParagraphJustification !== "undefined") {
                if (template.justification === ParagraphJustification.CENTER_JUSTIFY) { return 1; }
                if (template.justification === ParagraphJustification.RIGHT_JUSTIFY) { return 2; }
            }
        } catch (ignore) {}
        return 0;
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

    function findLinkedCursorLayer(comp, id) {
        var i;
        var layer;
        var comment;
        if (!id) { return null; }
        for (i = 1; i <= comp.numLayers; i += 1) {
            layer = comp.layer(i);
            comment = String(layer.comment || "");
            if (comment === TAG + id + "|cursorLayer") { return layer; }
        }
        return null;
    }

    function addEssentialProp(prop, targetComp, displayName) {
        if (!prop) { return; }
        try {
            if (typeof prop.addToMotionGraphicsTemplateAs === "function") {
                prop.addToMotionGraphicsTemplateAs(targetComp, displayName);
                return;
            }
        } catch (ignoreAs) {}
        try {
            if (typeof prop.addToMotionGraphicsTemplate === "function") {
                prop.addToMotionGraphicsTemplate(targetComp);
            }
        } catch (ignoreLegacy) {}
    }

    function addControlEffect(ctrlLayer, matchName, displayName, defaultValue, targetComp) {
        var fxGroup = ctrlLayer.property("ADBE Effect Parade");
        var fx = fxGroup.addProperty(matchName);
        var valProp;
        fx.name = displayName;
        valProp = fx.property(matchName + "-0001") || fx.property(1);
        if (valProp) {
            try { valProp.setValue(defaultValue); } catch (ignoreSet) {}
            addEssentialProp(valProp, targetComp, displayName);
        }
        return fx;
    }

    function createMeasureTextLayer(comp, name, template, initialText, w, h, enabled) {
        var layer;
        var boxSize;
        var src;
        var tr;
        if (isBoxTextDocument(template)) {
            try { boxSize = copyValue(template.boxTextSize); } catch (ignore) { boxSize = null; }
        }
        if (boxSize && isArray(boxSize) && boxSize.length >= 2) {
            layer = comp.layers.addBoxText(boxSize);
        } else {
            layer = comp.layers.addText(initialText);
        }
        layer.name = name;
        layer.enabled = !!enabled;
        tr = layer.property("ADBE Transform Group");
        if (tr) {
            try { tr.property("ADBE Anchor Point").setValue([0, 0]); } catch (ignoreA) {}
            try { tr.property("ADBE Position").setValue([w * 0.5, h * 0.5]); } catch (ignoreP) {}
        }
        src = textSourceProperty(layer);
        if (src) {
            src.setValue(makeTextDocument(src, template, initialText));
        }
        return layer;
    }

    function styleInheritExpression(textExpr) {
        return [
            "var f = thisComp.layer(\"_Full\").text.sourceText;",
            "var t = " + textExpr + ";",
            "try { f.style.setText(t); } catch (e) { t; }"
        ].join("\n");
    }

    function buildCursorGeomHeader() {
        return [
            "var c = thisComp.layer(\"_Ctrl\");",
            "var styleMode = Math.round(c.effect(\"Style\")(\"Slider\"));",
            "var composing = c.effect(\"Composing\")(\"Slider\") > 0.5;",
            "var alignMode = Math.round(c.effect(\"Align\")(\"Slider\"));",
            "var r1 = thisComp.layer(\"_Ref1\").sourceRectAtTime(time, false);",
            "var r2 = thisComp.layer(\"_Ref2\").sourceRectAtTime(time, false);",
            "var rSp1 = thisComp.layer(\"_Sp1\").sourceRectAtTime(time, false);",
            "var rSp2 = thisComp.layer(\"_Sp2\").sourceRectAtTime(time, false);",
            "var rRaw = thisComp.layer(\"_LineRaw\").sourceRectAtTime(time, false);",
            "var rChar = thisComp.layer(\"_LastChar\").sourceRectAtTime(time, false);",
            "var fullTxt = thisComp.layer(\"_Full\").text.sourceText.toString();",
            "var lines = fullTxt.split(/\\r\\n|\\r|\\n/);",
            "var lineIdx = Math.max(0, lines.length - 1);",
            "var lastLine = lines[lineIdx] || \"\";",
            "var trimmed = lastLine.replace(/ +$/, \"\");",
            "var spCount = lastLine.length - trimmed.length;",
            "var lineH = Math.max(4, r1.height);",
            "var lineStep = Math.max(1, r2.height - r1.height);",
            "var lineTop = r1.top + lineIdx * lineStep;",
            "var wSpace = Math.max(lineH * 0.25, rSp2.width - rSp1.width);",
            "var lineRightX = r1.left;",
            "if (trimmed.length > 0) {",
            "  if (alignMode == 1) { lineRightX = rRaw.left + rRaw.width + spCount * wSpace * 0.5; }",
            "  else if (alignMode == 2) { lineRightX = rRaw.left + rRaw.width; }",
            "  else { lineRightX = rRaw.left + rRaw.width + spCount * wSpace; }",
            "} else {",
            "  if (alignMode == 1) { lineRightX = r1.left + r1.width * 0.5 + spCount * wSpace * 0.5; }",
            "  else if (alignMode == 2) { lineRightX = r1.left + r1.width; }",
            "  else { lineRightX = r1.left + spCount * wSpace; }",
            "}",
            "var barGap = Math.max(2, lineH * 0.08);",
            "var charW = Math.max(lineH * 0.35, rChar.width);",
            "var isComposingChar = (composing && trimmed.length > 0 && spCount == 0);"
        ].join("\n");
    }

    function cursorShapeSizeExpression() {
        return [
            buildCursorGeomHeader(),
            "var cw = 2;",
            "var ch = lineH;",
            "if (styleMode == 1) {",
            "  cw = Math.max(2, lineH * 0.075);",
            "  ch = lineH * 1.04;",
            "} else if (styleMode == 2) {",
            "  var padX = Math.max(2, lineH * 0.08);",
            "  cw = isComposingChar ? (charW + padX * 2) : (lineH * 0.55);",
            "  ch = lineH * 1.12;",
            "} else if (styleMode == 3) {",
            "  cw = isComposingChar ? (charW + Math.max(2, lineH * 0.06)) : (lineH * 0.55);",
            "  ch = Math.max(2, lineH * 0.09);",
            "}",
            "[cw, ch];"
        ].join("\n");
    }

    function cursorShapePosExpression() {
        return [
            buildCursorGeomHeader(),
            "var cx = lineRightX;",
            "var cy = lineTop + lineH * 0.5;",
            "if (styleMode == 1) {",
            "  var barW = Math.max(2, lineH * 0.075);",
            "  cx = lineRightX + barGap + barW * 0.5;",
            "} else if (styleMode == 2) {",
            "  if (isComposingChar) {",
            "    cx = (rRaw.left + rRaw.width) - charW * 0.5;",
            "  } else {",
            "    cx = lineRightX + barGap + (lineH * 0.55) * 0.5;",
            "  }",
            "} else if (styleMode == 3) {",
            "  cy = lineTop + lineH * 1.08;",
            "  if (isComposingChar) {",
            "    cx = (rRaw.left + rRaw.width) - charW * 0.5;",
            "  } else {",
            "    cx = lineRightX + barGap + (lineH * 0.55) * 0.5;",
            "  }",
            "}",
            "[cx, cy];"
        ].join("\n");
    }

    function cursorOpacityExpression(allowedStylesCondition) {
        return [
            "var c = thisComp.layer(\"_Ctrl\");",
            "var s = Math.round(c.effect(\"Style\")(\"Slider\"));",
            "var vis = c.effect(\"Visible\")(\"Slider\") > 0.5;",
            "(" + allowedStylesCondition + " && vis) ? 100 : 0;"
        ].join("\n");
    }

    function customGlyphPosExpression() {
        return [
            buildCursorGeomHeader(),
            "var w = thisComp.width * 0.5;",
            "var h = thisComp.height * 0.5;",
            "[w + lineRightX + barGap, h + lineTop + lineH * 0.5];"
        ].join("\n");
    }

    function customGlyphAnchorExpression() {
        return [
            "var r = sourceRectAtTime(time, false);",
            "[r.left, r.top + r.height * 0.5];"
        ].join("\n");
    }

    function findCursorComp(cursorLayer, id) {
        var i;
        var item;
        try {
            if (cursorLayer && cursorLayer.source instanceof CompItem) {
                return cursorLayer.source;
            }
        } catch (ignoreSrc) {}
        for (i = 1; i <= app.project.numItems; i += 1) {
            item = app.project.item(i);
            if (item instanceof CompItem && String(item.comment || "") === TAG + id + "|cursorComp") {
                return item;
            }
        }
        return null;
    }

    function populateCursorComp(cursorComp, comp, template, options, id) {
        var w = Math.max(4, comp.width);
        var h = Math.max(4, comp.height);
        var folder = null;
        var ctrl;
        var fullLayer;
        var fullSrc;
        var ref1Layer;
        var ref2Layer;
        var sp1Layer;
        var sp2Layer;
        var lineRawLayer;
        var lastCharLayer;
        var shapeLayer;
        var contents;
        var rectGroup;
        var rectPath;
        var fillGroup;
        var glyphLayer;
        var glyphSrc;
        var glyphTemplate;

        cursorComp.comment = TAG + id + "|cursorComp";
        try { folder = findOrCreateFolder("MoaType Cursors"); } catch (ignoreF) { folder = null; }
        if (folder) {
            try { cursorComp.parentFolder = folder; } catch (ignorePF) {}
        }

        ctrl = cursorComp.layers.addNull(comp.duration);
        ctrl.name = "_Ctrl";
        ctrl.enabled = false;
        addControlEffect(ctrl, "ADBE Slider Control", "Event Index", -1, cursorComp);
        addControlEffect(ctrl, "ADBE Slider Control", "Composing", 0, cursorComp);
        addControlEffect(ctrl, "ADBE Slider Control", "Visible", 0, cursorComp);
        addControlEffect(ctrl, "ADBE Slider Control", "Style", cursorStyleCode(options.cursor), cursorComp);
        addControlEffect(ctrl, "ADBE Slider Control", "Align", alignCodeForTemplate(template), cursorComp);

        fullLayer = createMeasureTextLayer(cursorComp, "_Full", template, "", w, h, false);
        fullSrc = textSourceProperty(fullLayer);
        addEssentialProp(fullSrc, cursorComp, "Target Text");

        ref1Layer = createMeasureTextLayer(cursorComp, "_Ref1", template, "한", w, h, false);
        textSourceProperty(ref1Layer).expression = styleInheritExpression("\"한\"");

        ref2Layer = createMeasureTextLayer(cursorComp, "_Ref2", template, "한\r한", w, h, false);
        textSourceProperty(ref2Layer).expression = styleInheritExpression("\"한\\r한\"");

        sp1Layer = createMeasureTextLayer(cursorComp, "_Sp1", template, "가가", w, h, false);
        textSourceProperty(sp1Layer).expression = styleInheritExpression("\"가가\"");

        sp2Layer = createMeasureTextLayer(cursorComp, "_Sp2", template, "가 가", w, h, false);
        textSourceProperty(sp2Layer).expression = styleInheritExpression("\"가 가\"");

        lineRawLayer = createMeasureTextLayer(cursorComp, "_LineRaw", template, "한", w, h, false);
        textSourceProperty(lineRawLayer).expression = styleInheritExpression(
            "((function(){ var ls = thisComp.layer(\"_Full\").text.sourceText.toString().split(/\\r\\n|\\r|\\n/); var tr = (ls[ls.length - 1] || \"\").replace(/ +$/, \"\"); return tr || \"한\"; })())"
        );

        lastCharLayer = createMeasureTextLayer(cursorComp, "_LastChar", template, "한", w, h, false);
        textSourceProperty(lastCharLayer).expression = styleInheritExpression([
            "((function(){",
            "  var ls = thisComp.layer(\"_Full\").text.sourceText.toString().split(/\\r\\n|\\r|\\n/);",
            "  var tr = (ls[ls.length - 1] || \"\").replace(/ +$/, \"\");",
            "  return tr.length > 0 ? tr.substring(tr.length - 1) : \"한\";",
            "})())"
        ].join("\n"));

        shapeLayer = cursorComp.layers.addShape();
        shapeLayer.name = "_CursorShape";
        shapeLayer.inPoint = 0;
        shapeLayer.outPoint = comp.duration;
        try { shapeLayer.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]); } catch (ignoreSA) {}
        try { shapeLayer.property("ADBE Transform Group").property("ADBE Position").setValue([w * 0.5, h * 0.5]); } catch (ignoreSP) {}
        try {
            shapeLayer.property("ADBE Transform Group").property("ADBE Opacity").expression = cursorOpacityExpression("(s >= 1 && s <= 3)");
        } catch (ignoreSO) {}

        contents = shapeLayer.property("ADBE Root Vectors Group");
        if (contents) {
            rectGroup = contents.addProperty("ADBE Vector Group");
            rectGroup.name = "CursorBox";
            rectPath = rectGroup.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
            rectPath.property("ADBE Vector Rect Size").expression = cursorShapeSizeExpression();
            rectPath.property("ADBE Vector Rect Position").expression = cursorShapePosExpression();
            fillGroup = rectGroup.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
            try { fillGroup.property("ADBE Vector Fill Color").setValue([1, 1, 1, 1]); } catch (ignoreFC) {}
        }

        glyphLayer = cursorComp.layers.addText(options.cursor.glyph || "|");
        glyphLayer.name = "_CustomGlyph";
        glyphLayer.inPoint = 0;
        glyphLayer.outPoint = comp.duration;
        glyphSrc = textSourceProperty(glyphLayer);
        glyphTemplate = applyTemplateToTextDocument(new TextDocument(options.cursor.glyph || "|"), template);
        try { glyphTemplate.applyFill = true; glyphTemplate.fillColor = [1, 1, 1]; } catch (ignoreGF) {}
        try {
            if (typeof ParagraphJustification !== "undefined") {
                glyphTemplate.justification = ParagraphJustification.LEFT_JUSTIFY;
            }
        } catch (ignoreJust) {}
        glyphSrc.setValue(glyphTemplate);
        try { glyphSrc.expression = "var f = thisComp.layer(\"_Full\").text.sourceText; var t = value.toString(); try { f.style.setText(t); } catch (e) { t; }"; } catch (ignoreGE) {}
        try {
            glyphLayer.property("ADBE Transform Group").property("ADBE Anchor Point").expression = customGlyphAnchorExpression();
            glyphLayer.property("ADBE Transform Group").property("ADBE Position").expression = customGlyphPosExpression();
            glyphLayer.property("ADBE Transform Group").property("ADBE Opacity").expression = cursorOpacityExpression("s == 4");
        } catch (ignoreGT) {}
    }

    function updateCursorCompTemplates(cursorComp, template, options) {
        var names = ["_Full", "_Ref1", "_Ref2", "_Sp1", "_Sp2", "_LineRaw", "_LastChar"];
        var i;
        var lyr;
        var src;
        var glyphLayer;
        var glyphSrc;
        var glyphDoc;
        if (!cursorComp) { return; }
        for (i = 0; i < names.length; i += 1) {
            lyr = cursorComp.layer(names[i]);
            src = textSourceProperty(lyr);
            if (src && template) {
                try {
                    src.setValue(makeTextDocument(src, template, src.value ? src.value.text : ""));
                } catch (ignoreU) {}
            }
        }
        glyphLayer = cursorComp.layer("_CustomGlyph");
        glyphSrc = textSourceProperty(glyphLayer);
        if (glyphSrc) {
            glyphDoc = applyTemplateToTextDocument(new TextDocument(options.cursor.glyph || ""), template);
            try { glyphDoc.applyFill = true; glyphDoc.fillColor = [1, 1, 1]; } catch (ignoreGF2) {}
            try {
                if (typeof ParagraphJustification !== "undefined") {
                    glyphDoc.justification = ParagraphJustification.LEFT_JUSTIFY;
                }
            } catch (ignoreJ) {}
            glyphSrc.setValue(glyphDoc);
        }
    }

    function findEssentialProp(overrides, name) {
        var i;
        var p;
        if (!overrides) { return null; }
        try {
            p = overrides.property(name);
            if (p) { return p; }
        } catch (ignoreDirect) {}
        for (i = 1; i <= overrides.numProperties; i += 1) {
            p = overrides.property(i);
            if (p && p.name === name) { return p; }
        }
        return null;
    }

    function cursorVisibleExpression(cursorOpts) {
        var blink = Number(cursorOpts.blinkHz).toFixed(3);
        var during = cursorOpts.during === "always" ? "always" : "blink";
        var after = cursorOpts.after;
        return [
            "var vis = 0;",
            "try {",
            "  var t = thisLayer.effect(\"MoaType Target\")(\"Layer\");",
            "  var m = t.marker;",
            "  if (m.numKeys > 0) {",
            "    var startT = m.key(1).time;",
            "    var endT = m.key(m.numKeys).time + thisComp.frameDuration;",
            "    var during = \"" + during + "\";",
            "    var afterMode = \"" + after + "\";",
            "    if (time >= startT && time <= endT) {",
            "      vis = (during == \"always\" || Math.floor((time - startT) * " + blink + " * 2) % 2 == 0) ? 1 : 0;",
            "    } else if (time > endT) {",
            "      vis = (afterMode == \"hold\" || (afterMode == \"blink\" && Math.floor((time - endT) * " + blink + " * 2) % 2 == 0)) ? 1 : 0;",
            "    }",
            "  }",
            "} catch (e) {}",
            "vis;"
        ].join("\n");
    }

    function cursorIndexExpression(fieldName, fallbackVal) {
        return [
            "var res = " + fallbackVal + ";",
            "try {",
            "  var t = thisLayer.effect(\"MoaType Target\")(\"Layer\");",
            "  var m = t.marker;",
            "  if (m.numKeys > 0) {",
            "    var nk = m.nearestKey(time);",
            "    var idx = nk.index;",
            "    if (nk.time - time > 0.000001) { idx -= 1; }",
            "    if (idx >= 1) {",
            "      var p = m.key(idx).parameters;",
            "      if (p && p." + fieldName + " !== undefined) {",
            "        res = parseFloat(p." + fieldName + ");",
            "      } else {",
            "        res = " + (fieldName === "mt_i" ? "(idx - 1)" : "0") + ";",
            "      }",
            "    }",
            "  }",
            "} catch (e) {}",
            "isNaN(res) ? " + fallbackVal + " : res;"
        ].join("\n");
    }

    function cursorComposingExpression(scheduled) {
        var comps = [];
        var i;
        if (scheduled && scheduled.length) {
            for (i = 0; i < scheduled.length; i += 1) {
                comps.push(scheduled[i].composing ? "1" : "0");
            }
        }
        return [
            "var comps = [" + comps.join(",") + "];",
            "var res = 0;",
            "try {",
            "  var t = thisLayer.effect(\"MoaType Target\")(\"Layer\");",
            "  var m = t.marker;",
            "  if (m.numKeys > 0) {",
            "    var nk = m.nearestKey(time);",
            "    var idx = nk.index;",
            "    if (nk.time - time > 0.000001) { idx -= 1; }",
            "    if (idx >= 1) {",
            "      var si = idx - 1;",
            "      var p = m.key(idx).parameters;",
            "      if (p && p.mt_i !== undefined) {",
            "        var parsedIdx = parseInt(p.mt_i, 10);",
            "        if (!isNaN(parsedIdx)) { si = parsedIdx; }",
            "      }",
            "      if (p && p.mt_c !== undefined) {",
            "        res = parseFloat(p.mt_c);",
            "      } else if (comps.length > 0) {",
            "        if (si < 0) { si = 0; }",
            "        if (si >= comps.length) { si = comps.length - 1; }",
            "        res = comps[si];",
            "      }",
            "    }",
            "  }",
            "} catch (e) {}",
            "isNaN(res) ? 0 : res;"
        ].join("\n");
    }

    function ensureCursorFillEffect(cursorLayer, template) {
        var fxGroup = cursorLayer ? cursorLayer.property("ADBE Effect Parade") : null;
        var fx = null;
        var i;
        var prop;
        var colorProp;
        var rgb = templateFillRgb(template);
        if (!fxGroup) { return; }
        for (i = 1; i <= fxGroup.numProperties; i += 1) {
            prop = fxGroup.property(i);
            if (prop && (prop.matchName === "ADBE Fill" || prop.name === "Fill")) {
                fx = prop;
                break;
            }
        }
        if (fx) { return; }
        fx = fxGroup.addProperty("ADBE Fill");
        fx.name = "Fill";
        colorProp = fx.property("ADBE Fill-0002") || fx.property("Color") || fx.property(2);
        if (colorProp) {
            try { colorProp.setValue([rgb[0], rgb[1], rgb[2], 1]); } catch (ignoreC) {}
        }
    }

    function bindCursorLayerOverrides(cursorLayer, textLayer, template, options, comp, scheduled) {
        var overrides;
        var pTargetText;
        var pEventIndex;
        var pComposing;
        var pVisible;
        var pStyle;
        var pAlign;
        var styleCode = cursorStyleCode(options.cursor);
        var alignCode = alignCodeForTemplate(template);

        ensureLayerControlEffect(cursorLayer, "MoaType Target", textLayer);
        overrides = cursorLayer.property("ADBE Layer Overrides");
        if (!overrides) { return; }

        pTargetText = findEssentialProp(overrides, "Target Text");
        if (pTargetText) {
            pTargetText.expression = "var s = \"\"; try { s = thisLayer.effect(\"MoaType Target\")(\"Layer\").text.sourceText.toString(); } catch (e) {} s;";
        }
        pEventIndex = findEssentialProp(overrides, "Event Index");
        if (pEventIndex) {
            pEventIndex.expression = cursorIndexExpression("mt_i", "-1");
        }
        pComposing = findEssentialProp(overrides, "Composing");
        if (pComposing) {
            pComposing.expression = cursorComposingExpression(scheduled);
        }
        pVisible = findEssentialProp(overrides, "Visible");
        if (pVisible) {
            pVisible.expression = cursorVisibleExpression(options.cursor);
        }
        pStyle = findEssentialProp(overrides, "Style");
        if (pStyle) {
            pStyle.expression = "";
            try { pStyle.setValue(styleCode); } catch (ignoreS) {}
        }
        pAlign = findEssentialProp(overrides, "Align");
        if (pAlign) {
            pAlign.expression = "";
            try { pAlign.setValue(alignCode); } catch (ignoreAl) {}
        }
    }

    function syncCursorLayerTransform(cursorLayer, textLayer, comp) {
        var is3D = false;
        var tr;
        var w = Math.max(4, comp.width);
        var h = Math.max(4, comp.height);
        try { is3D = !!textLayer.threeDLayer; } catch (ignore3d) {}
        try { cursorLayer.threeDLayer = is3D; } catch (ignoreSet3d) {}
        try { cursorLayer.parent = textLayer; } catch (ignoreParent) {}
        try { cursorLayer.collapseTransformation = true; } catch (ignoreCollapse) {}
        tr = cursorLayer.property("ADBE Transform Group");
        if (tr) {
            try { tr.property("ADBE Anchor Point").setValue(is3D ? [w * 0.5, h * 0.5, 0] : [w * 0.5, h * 0.5]); } catch (ignoreAP) {}
            try { tr.property("ADBE Position").setValue(is3D ? [0, 0, 0] : [0, 0]); } catch (ignorePos) {}
            try { tr.property("ADBE Scale").setValue(is3D ? [100, 100, 100] : [100, 100]); } catch (ignoreScale) {}
            if (is3D) {
                try { tr.property("ADBE Orientation").setValue([0, 0, 0]); } catch (ignoreOri) {}
                try { tr.property("ADBE Rotate X").setValue(0); } catch (ignoreRX) {}
                try { tr.property("ADBE Rotate Y").setValue(0); } catch (ignoreRY) {}
            }
            try { tr.property("ADBE Rotate Z").setValue(0); } catch (ignoreRZ) {}
        }
    }

    function createOrUpdateCursorPrecomp(comp, textLayer, template, options, id, scheduled) {
        var styleCode = cursorStyleCode(options.cursor);
        var cursorLayer = findLinkedCursorLayer(comp, id);
        var cursorComp;
        var w = Math.max(4, comp.width);
        var h = Math.max(4, comp.height);
        var needsUpgrade = false;

        if (styleCode === 0) {
            if (cursorLayer) { cursorLayer.enabled = false; }
            return cursorLayer;
        }

        cursorComp = findCursorComp(cursorLayer, id);
        if (cursorComp && (!cursorComp.layer("_LineRaw") || !cursorComp.layer("_LastChar"))) {
            needsUpgrade = true;
            cursorComp = null;
        }
        if (!cursorComp) {
            cursorComp = app.project.items.addComp(
                "MoaType_Cursor_" + id,
                w,
                h,
                comp.pixelAspect,
                comp.duration,
                comp.frameRate
            );
            populateCursorComp(cursorComp, comp, template, options, id);
            if (cursorLayer && needsUpgrade) {
                try { cursorLayer.replaceSource(cursorComp, false); } catch (ignoreReplace) {}
            }
        } else {
            if (cursorComp.duration < comp.duration) { cursorComp.duration = comp.duration; }
            updateCursorCompTemplates(cursorComp, template, options);
        }

        if (!cursorLayer) {
            cursorLayer = comp.layers.add(cursorComp);
            cursorLayer.name = "MoaType Cursor";
            cursorLayer.comment = TAG + id + "|cursorLayer";
        }
        cursorLayer.enabled = true;
        cursorLayer.startTime = 0;
        cursorLayer.inPoint = 0;
        cursorLayer.outPoint = comp.duration;
        try { cursorLayer.moveAfter(textLayer); } catch (ignoreMove) {}
        syncCursorLayerTransform(cursorLayer, textLayer, comp);
        ensureCursorFillEffect(cursorLayer, template);
        bindCursorLayerOverrides(cursorLayer, textLayer, template, options, comp, scheduled);
        return cursorLayer;
    }

    function makeId() {
        return String((new Date()).getTime()) + "_" + String(Math.floor(Math.random() * 100000));
    }

    function normalizeSoundPaths(raw) {
        var src = raw || {};
        var norm = isArray(src.normal) ? src.normal : [];
        return {
            normal: [String(norm[0] || ""), String(norm[1] || ""), String(norm[2] || "")],
            space: String(src.space || ""),
            enter: String(src.enter || "")
        };
    }

    function hasAnySoundPath(paths) {
        return !!(paths.normal[0] || paths.normal[1] || paths.normal[2] || paths.space || paths.enter);
    }

    function buildSoundSignature(paths) {
        var parts = [
            encodeURIComponent(paths.normal[0]),
            encodeURIComponent(paths.normal[1]),
            encodeURIComponent(paths.normal[2]),
            encodeURIComponent(paths.space),
            encodeURIComponent(paths.enter)
        ];
        return parts.join(",");
    }

    function parseSoundSignature(comment) {
        var str = String(comment || "");
        var idx = str.indexOf("|sig:");
        return idx < 0 ? "" : str.substring(idx + 5);
    }

    function validateAndResolveSoundFiles(paths) {
        var entries = [
            { label: "Key 1", path: paths.normal[0] },
            { label: "Key 2", path: paths.normal[1] },
            { label: "Key 3", path: paths.normal[2] },
            { label: "Space", path: paths.space },
            { label: "Enter", path: paths.enter }
        ];
        var missing = [];
        var resolved = [];
        var i;
        var file;
        for (i = 0; i < entries.length; i += 1) {
            if (!entries[i].path) {
                resolved.push(null);
            } else {
                file = new File(entries[i].path);
                if (!file.exists) {
                    missing.push(entries[i].label);
                    resolved.push(null);
                } else {
                    resolved.push(file);
                }
            }
        }
        if (missing.length) {
            return { error: "Sound file(s) not found: " + missing.join(", "), files: null };
        }
        return {
            error: null,
            files: {
                normal: [resolved[0], resolved[1], resolved[2]],
                space: resolved[3],
                enter: resolved[4]
            }
        };
    }

    function buildFootageCache() {
        var cache = {};
        var i;
        var item;
        for (i = 1; i <= app.project.numItems; i += 1) {
            item = app.project.item(i);
            try {
                if (item instanceof FootageItem && item.file && item.file.fsName) {
                    cache[item.file.fsName] = item;
                }
            } catch (ignore) {}
        }
        return cache;
    }

    function findOrImportCached(file, cache, soundFolder) {
        var key;
        var imported;
        if (!file || !file.exists) { return null; }
        key = file.fsName;
        if (cache[key]) { return cache[key]; }
        imported = app.project.importFile(new ImportOptions(file));
        if (imported) {
            cache[key] = imported;
            try { if (soundFolder) { imported.parentFolder = soundFolder; } } catch (ignoreFolder) {}
        }
        return imported;
    }

    function chooseNormalSound(files, random, state) {
        var available = [];
        var i;
        var pick;
        for (i = 0; i < files.length; i += 1) { if (files[i]) { available.push(files[i]); } }
        if (!available.length) { return null; }
        pick = Math.floor(random() * available.length);
        if (available.length > 1 && pick === state.lastNormal) {
            pick = (pick + 1 + Math.floor(random() * (available.length - 1))) % available.length;
        }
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
        if (pitchCents > 0) {
            cents = (random() * 2 - 1) * pitchCents;
            pitch = Math.pow(2, cents / 1200);
            stretch = 100 / pitch;
        }
        /* Apply stretch before startTime/inPoint so AE anchors the clipped head at startTime. */
        try { layer.stretch = stretch; } catch (ignoreStretch) {}
        try { actualStretch = layer.stretch; } catch (ignoreReadStretch) { actualStretch = stretch; }
        if (!(actualStretch > 0)) { actualStretch = stretch; }

        layer.startTime = startTime;
        try { layer.inPoint = startTime; } catch (ignoreIn) {}

        levels = layer.property("ADBE Audio Group");
        if (levels) {
            levels = levels.property("ADBE Audio Levels");
            if (levels) { levels.setValue([volumeDb, volumeDb]); }
        }
        if (sourceDuration !== undefined && sourceDuration > 0) {
            effectiveDuration = sourceDuration * (actualStretch / 100);
            targetOut = Math.min(compDuration, Math.max(startTime + compFrameDuration, startTime + effectiveDuration));
            try { layer.outPoint = targetOut; } catch (ignoreOut) {}
        }
    }

    function populateSoundComp(soundComp, comp, scheduled, files, options, id, signature) {
        var soundFolder = null;
        var cache = buildFootageCache();
        var imported = { normal: [], space: null, enter: null };
        var selectRandom;
        var state = { lastNormal: -1 };
        var i;
        var source;
        var layer;
        var pitchRandom;
        try { soundFolder = findOrCreateFolder("MoaType Sounds"); } catch (ignoreFolder) { soundFolder = null; }
        if (soundFolder) {
            try { soundComp.parentFolder = soundFolder; } catch (ignoreCompFolder) {}
        }
        soundComp.comment = TAG + id + "|soundComp|sig:" + signature;
        for (i = 0; i < files.normal.length; i += 1) {
            imported.normal.push(findOrImportCached(files.normal[i], cache, soundFolder));
        }
        imported.space = findOrImportCached(files.space, cache, soundFolder);
        imported.enter = findOrImportCached(files.enter, cache, soundFolder);

        selectRandom = MoaTypeCore.makeRandom(Number(options.seed) + 7919);
        for (i = 0; i < scheduled.length; i += 1) {
            if (scheduled[i].category === "space") { source = imported.space; }
            else if (scheduled[i].category === "enter") { source = imported.enter; }
            else { source = chooseNormalSound(imported.normal, selectRandom, state); }
            if (!source) { continue; }
            layer = soundComp.layers.add(source);
            layer.name = "MOATYPE_" + scheduled[i].category.toUpperCase() + "_" + (i + 1);
            layer.comment = TAG + id + "|soundEvent|" + scheduled[i].category + "|" + i;
            pitchRandom = MoaTypeCore.makeRandom(Number(options.seed) + 7919 + i);
            applyAudioLayerSettings(
                layer,
                source.duration,
                scheduled[i].time,
                soundComp.duration,
                comp.frameDuration,
                options.sound.volumeDb,
                options.sound.pitchCents,
                pitchRandom
            );
        }
    }

    function addAudioEvents(comp, anchorLayer, scheduled, files, options, id, signature) {
        var hasAny = files.normal[0] || files.normal[1] || files.normal[2] || files.space || files.enter;
        var soundComp;
        var soundLayer;
        if (!hasAny) { return null; }
        soundComp = app.project.items.addComp(
            "MoaType_Sound_" + id,
            Math.max(4, comp.width),
            Math.max(4, comp.height),
            comp.pixelAspect,
            comp.duration,
            comp.frameRate
        );
        populateSoundComp(soundComp, comp, scheduled, files, options, id, signature);
        soundLayer = comp.layers.add(soundComp);
        soundLayer.name = "MoaType Sounds";
        soundLayer.comment = TAG + id + "|soundLayer";
        soundLayer.startTime = 0;
        soundLayer.inPoint = 0;
        soundLayer.outPoint = comp.duration;
        soundLayer.audioEnabled = true;
        soundLayer.enabled = false;
        try { soundLayer.moveAfter(anchorLayer); } catch (ignoreMove) {}
        return soundComp;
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

    function updateAudioForLayer(comp, anchorLayer, scheduled, options, soundPaths, id) {
        var soundLayer = findLinkedSoundLayer(comp, id);
        var hasAnyPaths = hasAnySoundPath(soundPaths);
        var soundComp;
        var existingSig;
        var nextSig;
        var resolved;
        var j;
        var soundEvent;
        var comment;
        var index;
        var sourceDuration;
        var pitchRandom;

        if (!options.sound.enabled) {
            if (soundLayer) { soundLayer.audioEnabled = false; }
            return "disabled";
        }

        if (!soundLayer) {
            if (!hasAnyPaths) { return "none"; }
            resolved = validateAndResolveSoundFiles(soundPaths);
            if (resolved.error) { throw new Error(resolved.error); }
            addAudioEvents(comp, anchorLayer, scheduled, resolved.files, options, id || makeId(), buildSoundSignature(soundPaths));
            return "created";
        }

        soundLayer.audioEnabled = true;
        try { soundComp = soundLayer.source; } catch (ignoreSource) { return "missing_comp"; }
        if (!(soundComp instanceof CompItem)) { return "missing_comp"; }
        if (soundComp.duration < comp.duration) { soundComp.duration = comp.duration; }
        if (soundLayer.outPoint < comp.duration) { soundLayer.outPoint = comp.duration; }

        existingSig = parseSoundSignature(soundComp.comment);
        nextSig = buildSoundSignature(soundPaths);

        if (hasAnyPaths && existingSig !== nextSig) {
            resolved = validateAndResolveSoundFiles(soundPaths);
            if (resolved.error) { throw new Error(resolved.error); }
            for (j = soundComp.numLayers; j >= 1; j -= 1) {
                soundEvent = soundComp.layer(j);
                comment = String(soundEvent.comment || "");
                if (isSoundEventForId(comment, id)) {
                    soundEvent.remove();
                }
            }
            populateSoundComp(soundComp, comp, scheduled, resolved.files, options, id, nextSig);
            return "rebuilt";
        }

        var timeByIndex = {};
        var k;
        for (k = 0; k < scheduled.length; k += 1) {
            timeByIndex[String(scheduled[k].index)] = scheduled[k].time;
        }

        for (j = soundComp.numLayers; j >= 1; j -= 1) {
            soundEvent = soundComp.layer(j);
            comment = String(soundEvent.comment || "");
            if (!isSoundEventForId(comment, id)) { continue; }
            index = parseSoundEventIndex(soundEvent);
            if (index < 0 || timeByIndex[String(index)] === undefined) {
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
            applyAudioLayerSettings(
                soundEvent,
                sourceDuration,
                timeByIndex[String(index)],
                soundComp.duration,
                comp.frameDuration,
                options.sound.volumeDb,
                options.sound.pitchCents,
                pitchRandom
            );
        }
        return "retimed";
    }

    function normalizeOptions(raw) {
        var opts = raw || {};
        var cursorRaw = opts.cursor || {};
        var soundRaw = opts.sound || {};
        var preset = String(opts.preset || "natural");
        var presetValid = false;
        var i;
        var after = String(cursorRaw.after || "hide");
        var styleIndex = cursorRaw.styleIndex !== undefined ? parseInt(cursorRaw.styleIndex, 10) : NaN;
        var glyph = cursorRaw.glyph !== undefined && cursorRaw.glyph !== null ? String(cursorRaw.glyph) : "";
        if (isNaN(styleIndex) || styleIndex < 0 || styleIndex > 4) {
            if (!glyph) { styleIndex = 0; }
            else if (glyph === "|") { styleIndex = 1; }
            else if (glyph === "▌") { styleIndex = 2; }
            else if (glyph === "_") { styleIndex = 3; }
            else { styleIndex = 4; }
        }
        for (i = 0; i < PRESET_KEYS.length; i += 1) {
            if (PRESET_KEYS[i] === preset) { presetValid = true; break; }
        }
        if (!presetValid) { preset = "natural"; }
        if (after !== "hide" && after !== "hold" && after !== "blink") { after = "hide"; }
        return {
            preset: preset,
            speed: clampNumber(opts.speed, 1, 0.1, 10),
            jitter: clampNumber(opts.jitter, 0.15, 0, 1),
            seed: Math.round(clampNumber(opts.seed, 1, 1, 2147483647)),
            cursor: {
                styleIndex: styleIndex,
                glyph: glyph,
                blinkHz: clampNumber(cursorRaw.blinkHz, 2, 0.1, 20),
                during: cursorRaw.during === "always" ? "always" : "blink",
                after: after
            },
            sound: {
                enabled: soundRaw.enabled !== false,
                volumeDb: clampNumber(soundRaw.volumeDb, -6, -96, 24),
                pitchCents: clampNumber(soundRaw.pitchCents, 0, 0, 1200)
            }
        };
    }

    function generatedStartTime(layer, sourceText) {
        var markers = readTypingMarkers(layer);
        var i;
        var doc;
        var marked;
        if (markers.length > 0) {
            return Math.max(0, markers[0].time);
        }
        for (i = 1; i <= sourceText.numKeys; i += 1) {
            try {
                doc = sourceText.keyValue(i);
                if (doc && String(doc.text) !== "") { return sourceText.keyTime(i); }
            } catch (ignore) {}
        }
        marked = markerTime(layer, ["MOATYPE_START", "KTYPE_START"]);
        return marked !== null ? Math.max(0, marked) : 0;
    }

    function handleGetContext() {
        var comp = activeComp();
        var layer = comp ? selectedTextLayer(comp) : null;
        var info = layer ? textInfoForLayer(layer, comp) : { document: null, text: "" };
        var isGen = layer ? isGeneratedTextLayer(layer) : false;
        var genId = isGen ? generatedLayerId(layer) : "";
        var hasLinkedSound = isGen && comp ? !!findLinkedSoundLayer(comp, genId) : false;
        return {
            appVersion: String(app.version || ""),
            hasComp: !!comp,
            compName: comp ? String(comp.name || "") : "",
            fps: comp ? Number(comp.frameRate) : 30,
            compDuration: comp ? Number(comp.duration) : 0,
            compTime: comp ? Number(comp.time) : 0,
            hasTextLayer: !!layer,
            layerName: layer ? String(layer.name || "") : "",
            isGeneratedLayer: isGen,
            hasLinkedSound: hasLinkedSound,
            text: info.text
        };
    }

    function handleLoadLegacySettings() {
        var presetIdx = parseInt(setting("preset", "2"), 10);
        var presetVer = parseInt(setting("presetVersion", "0"), 10);
        var cursorIdx = parseInt(setting("cursorStyle", "0"), 10);
        var duringIdx = parseInt(setting("cursorDuring", "0"), 10);
        var afterIdx = parseInt(setting("cursorAfter", "0"), 10);
        if (isNaN(presetIdx)) { presetIdx = 2; }
        if (isNaN(presetVer)) { presetVer = 0; }
        if (presetVer < 1 && presetIdx === 1) { presetIdx = 5; }
        presetIdx = Math.max(0, Math.min(5, presetIdx));
        if (isNaN(cursorIdx)) { cursorIdx = 0; }
        cursorIdx = Math.max(0, Math.min(4, cursorIdx));
        if (isNaN(duringIdx)) { duringIdx = 0; }
        duringIdx = Math.max(0, Math.min(1, duringIdx));
        if (isNaN(afterIdx)) { afterIdx = 0; }
        afterIdx = Math.max(0, Math.min(2, afterIdx));
        return {
            presetIndex: presetIdx,
            speed: clampNumber(setting("speed", "1"), 1, 0.1, 10),
            jitterPercent: clampNumber(setting("jitter", "15"), 15, 0, 100),
            seed: Math.round(clampNumber(setting("seed", "1"), 1, 1, 2147483647)),
            cursorStyleIndex: cursorIdx,
            customCursor: String(setting("customCursor", "")),
            blinkHz: clampNumber(setting("blinkHz", "2"), 2, 0.1, 20),
            cursorDuringIndex: duringIdx,
            cursorAfterIndex: afterIdx,
            soundEnabled: setting("soundEnabled", "1") !== "0",
            volumeDb: clampNumber(setting("volumeDb", "-6"), -6, -96, 24),
            pitchCents: clampNumber(setting("pitchCents", "0"), 0, 0, 1200),
            keySounds: [
                String(setting("key1", "")),
                String(setting("key2", "")),
                String(setting("key3", ""))
            ],
            spaceSound: String(setting("spaceSound", "")),
            enterSound: String(setting("enterSound", ""))
        };
    }

    function handleGenerate(payload) {
        var comp = activeComp();
        var reference;
        var referenceInfo;
        var options;
        var soundPaths;
        var resolvedSounds = { error: null, files: null };
        var events;
        var start;
        var scheduled;
        var alignedStart;
        var lastTime;
        var id;
        var template;
        var textLayer;
        var sourceText;
        var cursorLayer;
        var createdSound = null;

        if (!comp) { throw new Error("Please select an active composition first."); }
        reference = selectedTextLayer(comp);
        if (!reference) { throw new Error("Please select a text layer to animate."); }
        referenceInfo = textInfoForLayer(reference, comp);
        if (!referenceInfo.text) { throw new Error("The selected text layer is empty."); }

        options = normalizeOptions(payload.options);
        soundPaths = normalizeSoundPaths(payload.soundPaths);
        if (options.sound.enabled && hasAnySoundPath(soundPaths)) {
            resolvedSounds = validateAndResolveSoundFiles(soundPaths);
            if (resolvedSounds.error) { throw new Error(resolvedSounds.error); }
        }

        events = MoaTypeCore.buildEvents(referenceInfo.text);
        if (!events.length) { throw new Error("No typing events could be generated."); }
        start = comp.time;
        if (start >= comp.duration) {
            throw new Error("Playhead is past the composition end. Move it earlier to generate.");
        }
        scheduled = MoaTypeCore.schedule(events, {
            fps: comp.frameRate,
            preset: options.preset,
            speed: options.speed,
            jitter: options.jitter,
            seed: options.seed,
            startTime: start
        });
        alignedStart = scheduled[0].time;
        lastTime = scheduled[scheduled.length - 1].time;
        if (lastTime >= comp.duration) {
            throw new Error("Generated animation exceeds composition duration. Increase speed or comp duration.");
        }

        id = makeId();
        app.beginUndoGroup("Create MoaType");
        try {
            template = referenceInfo.document;
            textLayer = createTextLayerFromReference(comp, reference, template);
            textLayer.name = "MoaType Text";
            textLayer.comment = TAG + id + "|textLayer|t:" + buildTimingSignature(options);
            sourceText = textSourceProperty(textLayer);
            writeMarkerDrivenText(textLayer, sourceText, template, referenceInfo.text, scheduled);
            textLayer.inPoint = 0;
            textLayer.outPoint = comp.duration;

            cursorLayer = createOrUpdateCursorPrecomp(comp, textLayer, template, options, id, scheduled);
            ensureInvertAnimator(textLayer, template, cursorLayer);

            if (options.sound.enabled && resolvedSounds.files) {
                createdSound = addAudioEvents(
                    comp,
                    cursorLayer || textLayer,
                    scheduled,
                    resolvedSounds.files,
                    options,
                    id,
                    buildSoundSignature(soundPaths)
                );
            }
            reference.enabled = false;
        } finally {
            app.endUndoGroup();
        }

        return {
            count: scheduled.length,
            duration: lastTime - alignedStart,
            layerName: String(textLayer.name || "MoaType Text"),
            hasSound: !!createdSound,
            hasCursor: !!cursorLayer
        };
    }

    function buildScheduledFromMarkers(events, markers) {
        var result = [];
        var i;
        var evIdx;
        var ev;
        for (i = 0; i < markers.length; i += 1) {
            evIdx = markers[i].index;
            if (evIdx < 0 || evIdx >= events.length) {
                evIdx = Math.min(i, events.length - 1);
            }
            ev = events[evIdx];
            result.push({
                index: ev.index,
                text: ev.text,
                input: ev.input,
                category: ev.category,
                composing: !!ev.composing,
                time: markers[i].time
            });
        }
        return result;
    }

    function handleApplyOptions(payload) {
        var comp = activeComp();
        var textLayer;
        var sourceText;
        var info;
        var options;
        var soundPaths;
        var events;
        var start;
        var existingMarkers;
        var existingTimingSig;
        var nextTimingSig;
        var markersPreserved = false;
        var scheduled;
        var alignedStart;
        var lastTime;
        var id;
        var resolvedCheck;
        var cursorLayer;
        var soundAction = "none";

        if (!comp) { throw new Error("Please select an active composition first."); }
        textLayer = selectedGeneratedTextLayer(comp);
        if (!textLayer) { throw new Error("Please select a MoaType Text layer to apply options."); }
        sourceText = textSourceProperty(textLayer);
        info = lastTextDocumentInfo(sourceText, comp);
        if (!info.text) { throw new Error("Could not find source text on the selected MoaType Text layer."); }

        options = normalizeOptions(payload.options);
        soundPaths = normalizeSoundPaths(payload.soundPaths);
        id = generatedLayerId(textLayer) || makeId();
        if (options.sound.enabled && !findLinkedSoundLayer(comp, id) && hasAnySoundPath(soundPaths)) {
            resolvedCheck = validateAndResolveSoundFiles(soundPaths);
            if (resolvedCheck.error) { throw new Error(resolvedCheck.error); }
        }

        events = MoaTypeCore.buildEvents(info.text);
        if (!events.length) { throw new Error("No typing events could be generated."); }

        existingMarkers = readTypingMarkers(textLayer);
        existingTimingSig = parseTimingSignature(textLayer.comment);
        nextTimingSig = buildTimingSignature(options);

        if (existingMarkers.length > 0 && existingMarkers.length === events.length && existingTimingSig === nextTimingSig) {
            scheduled = buildScheduledFromMarkers(events, existingMarkers);
            markersPreserved = true;
        } else {
            start = generatedStartTime(textLayer, sourceText);
            scheduled = MoaTypeCore.schedule(events, {
                fps: comp.frameRate,
                preset: options.preset,
                speed: options.speed,
                jitter: options.jitter,
                seed: options.seed,
                startTime: start
            });
            markersPreserved = false;
        }

        alignedStart = scheduled[0].time;
        lastTime = scheduled[scheduled.length - 1].time;
        if (lastTime >= comp.duration) {
            throw new Error("Updated animation exceeds composition duration. Increase speed or comp duration.");
        }

        app.beginUndoGroup("Update MoaType Options");
        try {
            if (!markersPreserved) {
                textLayer.comment = TAG + id + "|textLayer|t:" + nextTimingSig;
                writeMarkerDrivenText(textLayer, sourceText, info.document, info.text, scheduled);
            } else {
                sourceText.expression = buildSourceTextExpression(events);
            }
            cursorLayer = createOrUpdateCursorPrecomp(comp, textLayer, info.document, options, id, markersPreserved ? events : scheduled);
            ensureInvertAnimator(textLayer, info.document, cursorLayer);
            soundAction = updateAudioForLayer(comp, cursorLayer || textLayer, scheduled, options, soundPaths, id);
        } finally {
            app.endUndoGroup();
        }

        return {
            count: scheduled.length,
            duration: lastTime - alignedStart,
            layerName: String(textLayer.name || "MoaType Text"),
            soundAction: soundAction,
            markersPreserved: markersPreserved
        };
    }

    function handleBrowseFile(payload) {
        var mode = payload.mode === "save" ? "save" : "open";
        var title = String(payload.title || SCRIPT_NAME);
        var filter = String(payload.filter || "All files:*.*");
        var file = mode === "save" ? File.saveDialog(title, filter) : File.openDialog(title, filter, false);
        return { path: file ? file.fsName : "" };
    }

    function dispatch(action, payloadJson) {
        var payload = {};
        var coreErr;
        var result;
        coreErr = ensureCore();
        if (coreErr) {
            if (payloadJson && typeof MoaTypeCore === "undefined") {
                try {
                    var match = String(payloadJson).match(/\"extPath\"\s*:\s*\"((?:\\.|[^\"\\])*)\"/);
                    if (match && match[1]) {
                        var rawExtPath = match[1].replace(/\\\//g, "/").replace(/\\\\/g, "\\");
                        coreErr = ensureCore(rawExtPath);
                    }
                } catch (ignoreMatch) {}
            }
            if (coreErr) { return encodeResponse(false, coreErr); }
        }
        try {
            if (payloadJson !== undefined && payloadJson !== null && String(payloadJson) !== "") {
                payload = MoaTypeCore.parseJson(String(payloadJson));
                if (!payload || typeof payload !== "object" || isArray(payload)) {
                    return encodeResponse(false, "Invalid request payload format.");
                }
            }
            if (action === "getContext") { result = handleGetContext(); }
            else if (action === "loadLegacySettings") { result = handleLoadLegacySettings(); }
            else if (action === "generate") { result = handleGenerate(payload); }
            else if (action === "applyOptions") { result = handleApplyOptions(payload); }
            else if (action === "browseFile") { result = handleBrowseFile(payload); }
            else { return encodeResponse(false, "Unsupported action: " + String(action)); }
            return encodeResponse(true, result);
        } catch (error) {
            return encodeResponse(false, error && error.message ? error.message : String(error));
        }
    }

    var hostApi = {
        version: "1.3.1",
        dispatch: dispatch,
        reload: reload
    };

    root.MoaTypeHost = hostApi;
    if (typeof $ !== "undefined" && $ && $.global) {
        $.global.MoaTypeHost = hostApi;
    }
}(this));
