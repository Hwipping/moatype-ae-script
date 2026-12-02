/* Isolated After Effects host smoke test. Run with a fresh AE instance only. */
(function () {
    var output = new File(Folder.temp.fsName + "/moatype-after-effects-smoke.txt");
    var message = "";
    try {
        var here = new File($.fileName).parent;
        $.evalFile(new File(here.parent.fsName + "/lib/hangul-engine.jsxinc"));
        if (typeof MoaTypeCore === "undefined") { throw new Error("MoaTypeCore did not load"); }
        app.newProject();
        var comp = app.project.items.addComp("MOATYPE_SMOKE", 640, 360, 1, 5, 30);
        var events = MoaTypeCore.buildEvents("한글");
        var scheduled = MoaTypeCore.schedule(events, {fps: 30, preset: "natural", seed: 42, startTime: 0.5});
        if (events.length !== 6 || events[5].text !== "한글") { throw new Error("Hangul event generation failed"); }
        var layer = comp.layers.addText("");
        var source = layer.property("ADBE Text Properties").property("ADBE Text Document");
        var i;
        var doc;
        for (i = 0; i < scheduled.length; i += 1) {
            doc = source.value;
            doc.text = scheduled[i].text;
            source.setValueAtTime(scheduled[i].time, doc);
        }
        layer.property("ADBE Marker").setValueAtTime(0.45, new MarkerValue("MOATYPE_START"));
        layer.property("ADBE Marker").setValueAtTime(scheduled[scheduled.length - 1].time + 0.05, new MarkerValue("MOATYPE_END"));
        source.expression = [
            "var b = value.toString();",
            "var startT = 0; var endT = 999999;",
            "for (var i = 1; i <= marker.numKeys; i++) {",
            "  var m = marker.key(i);",
            "  if (m.comment == \"MOATYPE_START\") startT = m.time;",
            "  if (m.comment == \"MOATYPE_END\") endT = m.time;",
            "}",
            "b + ((time >= startT && time <= endT) ? \"|\" : \"\");"
        ].join("\n");
        if (source.numKeys !== 6 || source.expressionError) { throw new Error("AE text keyframe/expression smoke test failed: " + source.expressionError); }

        var boxLayer = comp.layers.addBoxText([400, 200]);
        var boxSource = boxLayer.property("ADBE Text Properties").property("ADBE Text Document");
        var boxDoc = boxSource.value;
        boxDoc.text = "한글 박스";
        boxSource.setValueAtTime(0, boxDoc);
        if (!boxSource.value.boxText) { throw new Error("AE box text smoke check failed"); }

        message = "PASS AE " + app.version + " | " + source.numKeys + " text keys | boxText=true | final=" + events[5].text;
    } catch (error) {
        message = "FAIL " + error.toString() + (error.line ? " line=" + error.line : "");
    }
    try {
        if (app.project) { app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES); }
        output.encoding = "UTF-8";
        if (output.open("w")) { output.write(message); output.close(); }
    } catch (ignore) {}
    try { app.quit(); } catch (ignoreQuit) {}
}());
