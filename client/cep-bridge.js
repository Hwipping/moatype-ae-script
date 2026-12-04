(function (global) {
    "use strict";

    function isCep() {
        return !!(global.__adobe_cep__ && typeof global.__adobe_cep__.evalScript === "function");
    }

    function normalizeExtPath(raw) {
        var str = String(raw || "").trim();
        if (str.indexOf("file://") === 0) {
            str = str.slice(7);
            try {
                str = decodeURIComponent(str);
            } catch (ignoreDecode) {}
        }
        str = str.replace(/\\/g, "/");
        if (/^\/+[A-Za-z]:\//.test(str)) {
            str = str.replace(/^\/+/, "");
        }
        return str.replace(/\/+$/, "");
    }

    function getExtensionPath() {
        if (!isCep() || typeof global.__adobe_cep__.getSystemPath !== "function") {
            return "";
        }
        return normalizeExtPath(global.__adobe_cep__.getSystemPath("extension"));
    }

    function escapeJsLiteral(value) {
        return JSON.stringify(String(value))
            .replace(/\u2028/g, "\\u2028")
            .replace(/\u2029/g, "\\u2029");
    }

    function evalScript(script) {
        return new Promise(function (resolve, reject) {
            if (!isCep()) {
                reject(new Error("Not running in a CEP environment. Open MoaType inside After Effects."));
                return;
            }
            global.__adobe_cep__.evalScript(script, function (result) {
                if (result === "EvalScript error.") {
                    reject(new Error("ExtendScript execution error."));
                    return;
                }
                resolve(result);
            });
        });
    }

    function callHost(action, payload) {
        var data = payload || {};
        var extPath = getExtensionPath();
        var merged = {};
        var key;
        for (key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                merged[key] = data[key];
            }
        }
        if (extPath && !merged.extPath) {
            merged.extPath = extPath;
        }
        var payloadLiteral = escapeJsLiteral(JSON.stringify(merged));
        var actionLiteral = escapeJsLiteral(String(action));
        var code = [
            "(function(){",
            "if (typeof MoaTypeHost === 'undefined' || !MoaTypeHost) {",
            "  var f = new File(" + escapeJsLiteral(extPath + "/host/moatype-host.jsx") + ");",
            "  if (f.exists) { $.evalFile(f); }",
            "}",
            "if (typeof MoaTypeHost === 'undefined' || !MoaTypeHost) {",
            "  return '{\"ok\":false,\"error\":\"Failed to load MoaTypeHost.\"}';",
            "}",
            "return MoaTypeHost.dispatch(" + actionLiteral + ", " + payloadLiteral + ");",
            "})()"
        ].join("");

        return evalScript(code).then(function (raw) {
            var parsed;
            if (!raw) {
                return { ok: false, error: "Host returned an empty response." };
            }
            try {
                parsed = JSON.parse(raw);
                return parsed;
            } catch (err) {
                return { ok: false, error: "Failed to parse host response: " + String(raw) };
            }
        }, function (err) {
            return { ok: false, error: err && err.message ? err.message : String(err) };
        });
    }

    function reloadHostAndPanel() {
        var extPath = getExtensionPath();
        if (!isCep()) {
            global.location.reload();
            return Promise.resolve();
        }
        var coreLiteral = escapeJsLiteral(extPath + "/lib/hangul-engine.jsxinc");
        var hostLiteral = escapeJsLiteral(extPath + "/host/moatype-host.jsx");
        var script = [
            "(function(){",
            "var cf = new File(" + coreLiteral + ");",
            "if (cf.exists) { $.evalFile(cf); if (typeof MoaTypeCore !== 'undefined') { MoaTypeCore.__mtime = cf.modified ? cf.modified.getTime() : 0; } }",
            "var hf = new File(" + hostLiteral + ");",
            "if (hf.exists) { $.evalFile(hf); }",
            "return 'ok';",
            "})()"
        ].join("");
        return evalScript(script).catch(function () {
            return "error";
        }).then(function () {
            global.location.reload();
        });
    }

    function toRgbString(color, fallback) {
        if (!color || color.red === undefined) { return fallback; }
        var r = Math.max(0, Math.min(255, Math.round(color.red)));
        var g = Math.max(0, Math.min(255, Math.round(color.green)));
        var b = Math.max(0, Math.min(255, Math.round(color.blue)));
        return "rgb(" + r + ", " + g + ", " + b + ")";
    }

    function clampChannel(n) {
        return Math.max(0, Math.min(255, Math.round(n)));
    }

    function shiftColor(color, delta, fallback) {
        if (!color || color.red === undefined) { return fallback; }
        return "rgb(" +
            clampChannel(color.red + delta) + ", " +
            clampChannel(color.green + delta) + ", " +
            clampChannel(color.blue + delta) + ")";
    }

    function applySkinInfo(skinInfo, onTheme) {
        if (!skinInfo) { return; }
        var rootStyle = global.document.documentElement.style;
        var bg = skinInfo.panelBackgroundColor && skinInfo.panelBackgroundColor.color;
        var highlight = skinInfo.systemHighlightColor;
        var luminance = bg ? (0.299 * bg.red + 0.587 * bg.green + 0.114 * bg.blue) : 35;
        var isLight = luminance > 128;

        if (bg) {
            rootStyle.setProperty("--bg-panel", toRgbString(bg, "#232323"));
            rootStyle.setProperty("--bg-surface", shiftColor(bg, isLight ? -12 : 11, "#2d2d2d"));
            rootStyle.setProperty("--bg-input", shiftColor(bg, isLight ? -20 : -9, "#1a1a1a"));
            rootStyle.setProperty("--bg-hover", shiftColor(bg, isLight ? -24 : 20, "#383838"));
            rootStyle.setProperty("--border", shiftColor(bg, isLight ? -36 : 26, "#3e3e3e"));
        }
        if (highlight) {
            rootStyle.setProperty("--accent", toRgbString(highlight, "#2d8ceb"));
        }
        if (isLight) {
            rootStyle.setProperty("--text-main", "#1c1c1c");
            rootStyle.setProperty("--text-muted", "#555555");
            rootStyle.setProperty("--text-on-accent", "#ffffff");
        } else {
            rootStyle.setProperty("--text-main", "#e6e6e6");
            rootStyle.setProperty("--text-muted", "#9c9c9c");
            rootStyle.setProperty("--text-on-accent", "#ffffff");
        }
        if (typeof onTheme === "function") {
            onTheme(skinInfo);
        }
    }

    function initTheme(onTheme) {
        if (!isCep()) { return; }
        try {
            var envRaw = global.__adobe_cep__.getHostEnvironment();
            var env = typeof envRaw === "string" ? JSON.parse(envRaw) : envRaw;
            if (env && env.appSkinInfo) {
                applySkinInfo(env.appSkinInfo, onTheme);
            }
        } catch (ignoreEnv) {}

        if (typeof global.__adobe_cep__.addEventListener === "function") {
            global.__adobe_cep__.addEventListener("com.adobe.csxs.events.ThemeColorChanged", function () {
                try {
                    var nextRaw = global.__adobe_cep__.getHostEnvironment();
                    var nextEnv = typeof nextRaw === "string" ? JSON.parse(nextRaw) : nextRaw;
                    if (nextEnv && nextEnv.appSkinInfo) {
                        applySkinInfo(nextEnv.appSkinInfo, onTheme);
                    }
                } catch (ignoreTheme) {}
            });
        }
    }

    var flyoutListenerBound = false;
    var flyoutReloadCallback = null;

    function escapeXmlAttr(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "&quot;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    function initFlyoutMenu(onReload, label) {
        if (!isCep()) { return; }
        if (typeof onReload === "function") {
            flyoutReloadCallback = onReload;
        }
        var menuLabel = escapeXmlAttr(label || "Reload Panel");
        var menuXml = [
            "<Menu>",
            "  <MenuItem Id=\"moatype.reload\" Label=\"" + menuLabel + "\" Enabled=\"true\" Checked=\"false\"/>",
            "</Menu>"
        ].join("");
        try {
            if (typeof global.__adobe_cep__.invokeSync === "function") {
                global.__adobe_cep__.invokeSync("setPanelFlyoutMenu", menuXml);
            }
            if (!flyoutListenerBound && typeof global.__adobe_cep__.addEventListener === "function") {
                flyoutListenerBound = true;
                global.__adobe_cep__.addEventListener("com.adobe.csxs.events.flyoutMenuClicked", function (event) {
                    var menuId = event && event.data ? event.data.menuId : "";
                    if (menuId === "moatype.reload" && typeof flyoutReloadCallback === "function") {
                        flyoutReloadCallback();
                    }
                });
            }
        } catch (ignoreFlyout) {}
    }

    function cepFs() {
        return global.cep && global.cep.fs ? global.cep.fs : null;
    }

    function openFileDialog(title, extensions, hostFilter) {
        var fs = cepFs();
        if (fs && typeof fs.showOpenDialogEx === "function") {
            var res = fs.showOpenDialogEx(false, false, title, "", extensions || [], "", "");
            if (res && res.err === 0 && res.data && res.data.length > 0) {
                return Promise.resolve(String(res.data[0]));
            }
            return Promise.resolve("");
        }
        return callHost("browseFile", {
            mode: "open",
            title: title,
            filter: hostFilter || "All files:*.*"
        }).then(function (resp) {
            return resp && resp.ok && resp.data ? String(resp.data.path || "") : "";
        });
    }

    function saveFileDialog(title, defaultName, extensions, hostFilter) {
        var fs = cepFs();
        if (fs && typeof fs.showSaveDialogEx === "function") {
            var res = fs.showSaveDialogEx(title, "", extensions || [], defaultName || "preset.json", "", "", "");
            if (res && res.err === 0 && res.data) {
                return Promise.resolve(String(res.data));
            }
            return Promise.resolve("");
        }
        return callHost("browseFile", {
            mode: "save",
            title: title,
            filter: hostFilter || "JSON:*.json"
        }).then(function (resp) {
            return resp && resp.ok && resp.data ? String(resp.data.path || "") : "";
        });
    }

    function readTextFile(path) {
        var fs = cepFs();
        if (!fs || typeof fs.readFile !== "function") {
            return { ok: false, error: "CEP file system is unavailable." };
        }
        var res = fs.readFile(path);
        if (res && res.err === 0) {
            return { ok: true, data: String(res.data || "") };
        }
        return { ok: false, error: "Failed to read file (err=" + (res ? res.err : "unknown") + ")." };
    }

    function writeTextFile(path, content) {
        var fs = cepFs();
        if (!fs || typeof fs.writeFile !== "function") {
            return { ok: false, error: "CEP file system is unavailable." };
        }
        var res = fs.writeFile(path, String(content));
        if (res && res.err === 0) {
            return { ok: true };
        }
        return { ok: false, error: "Failed to write file (err=" + (res ? res.err : "unknown") + ")." };
    }

    function readBase64File(path) {
        var fs = cepFs();
        if (!fs || typeof fs.readFile !== "function") {
            return { ok: false, error: "CEP file system is unavailable." };
        }
        var res = fs.readFile(path, "Base64");
        if (res && res.err === 0 && res.data) {
            return { ok: true, data: String(res.data) };
        }
        return { ok: false, error: "Failed to read audio file." };
    }

    function fileExists(path) {
        var fs = cepFs();
        if (!path || !fs || typeof fs.stat !== "function") {
            return true;
        }
        var res = fs.stat(path);
        return !!(res && res.err === 0 && res.data && typeof res.data.isFile === "function" && res.data.isFile());
    }

    function openExternalUrl(url) {
        var target = String(url || "").trim();
        if (!target) { return false; }
        if (global.cep && global.cep.util && typeof global.cep.util.openURLInDefaultBrowser === "function") {
            global.cep.util.openURLInDefaultBrowser(target);
            return true;
        }
        if (typeof global.open === "function") {
            global.open(target, "_blank", "noopener,noreferrer");
            return true;
        }
        return false;
    }

    global.MoaTypeCep = {
        isCep: isCep,
        normalizeExtPath: normalizeExtPath,
        getExtensionPath: getExtensionPath,
        evalScript: evalScript,
        callHost: callHost,
        reloadHostAndPanel: reloadHostAndPanel,
        initTheme: initTheme,
        initFlyoutMenu: initFlyoutMenu,
        openFileDialog: openFileDialog,
        saveFileDialog: saveFileDialog,
        readTextFile: readTextFile,
        writeTextFile: writeTextFile,
        readBase64File: readBase64File,
        fileExists: fileExists,
        openExternalUrl: openExternalUrl
    };
}(window));
