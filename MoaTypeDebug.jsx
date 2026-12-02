(function (thisObj) {
    var panel = thisObj instanceof Panel ? thisObj : new Window("palette", "MoaTypeDebug");
    panel.orientation = "column";
    panel.alignChildren = ["fill", "top"];
    panel.add("statictext", undefined, "MoaType debug panel loaded");
    panel.add("statictext", undefined, "If this is visible, ScriptUI is working.");
    if (panel instanceof Window) { panel.show(); }
}(this));
