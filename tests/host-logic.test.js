const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const ENGINE_PATH = path.join(ROOT, 'lib', 'hangul-engine.jsxinc');
const HOST_PATH = path.join(ROOT, 'host', 'moatype-host.jsx');

function createMockEnv(options) {
  const opts = options || {};
  const existingFiles = new Set(opts.existingFiles || []);
  existingFiles.add(ENGINE_PATH);
  existingFiles.add(HOST_PATH);

  const KeyframeInterpolationType = { HOLD: 'HOLD', LINEAR: 'LINEAR', BEZIER: 'BEZIER' };
  const ParagraphJustification = {
    LEFT_JUSTIFY: 'LEFT_JUSTIFY',
    CENTER_JUSTIFY: 'CENTER_JUSTIFY',
    RIGHT_JUSTIFY: 'RIGHT_JUSTIFY'
  };

  class FolderItem {
    constructor(name, parentFolder) {
      this.name = name;
      this.parentFolder = parentFolder;
    }
  }

  class FootageItem {
    constructor(filePath, duration) {
      this.file = { fsName: filePath };
      this.duration = duration;
      this.parentFolder = null;
    }
  }

  class TextDocument {
    constructor(text) {
      this.text = text === undefined ? '' : String(text);
    }
    clone() {
      const copy = new TextDocument(this.text);
      for (const k of Object.keys(this)) {
        const val = this[k];
        copy[k] = Array.isArray(val) ? val.slice() : val;
      }
      return copy;
    }
  }

  class MarkerValue {
    constructor(comment) {
      this.comment = comment;
      this._params = {};
    }
    setParameters(obj) {
      this._params = Object.assign({}, obj || {});
    }
    getParameters() {
      return Object.assign({}, this._params);
    }
  }

  class MockProperty {
    constructor(initialValue, name) {
      this._value = initialValue;
      this._keys = [];
      this.name = name || '';
      this.expression = '';
      this.dimensionsSeparated = false;
    }
    get numKeys() {
      return this._keys.length;
    }
    get value() {
      if (this._value instanceof TextDocument) {
        const c = this._value.clone();
        if (this.expression && this._keys.length === 0) {
          c.text = '';
        }
        return c;
      }
      return this._value;
    }
    valueAtTime(time, preExpression) {
      if (this._value instanceof TextDocument) {
        if (preExpression) {
          return this._value.clone();
        }
        return this.value;
      }
      return this._value;
    }
    setValue(v) {
      this._value = v instanceof TextDocument ? v.clone() : v;
    }
    setValueAtTime(time, val) {
      const stored = val instanceof TextDocument ? val.clone() : val;
      const idx = this._keys.findIndex((k) => Math.abs(k.time - time) < 1e-9);
      const entry = {
        time,
        value: stored,
        inInterp: KeyframeInterpolationType.HOLD,
        outInterp: KeyframeInterpolationType.HOLD
      };
      if (idx >= 0) {
        this._keys[idx] = entry;
      } else {
        this._keys.push(entry);
        this._keys.sort((a, b) => a.time - b.time);
      }
      if (!(stored instanceof TextDocument)) {
        this._value = stored;
      }
    }
    setValuesAtTimes(times, values) {
      this.batchCallCount = (this.batchCallCount || 0) + 1;
      for (let i = 0; i < times.length; i += 1) {
        this.setValueAtTime(times[i], values[i]);
      }
    }
    removeKey(oneBasedIndex) {
      this._keys.splice(oneBasedIndex - 1, 1);
    }
    keyTime(oneBasedIndex) {
      return this._keys[oneBasedIndex - 1].time;
    }
    keyValue(oneBasedIndex) {
      const v = this._keys[oneBasedIndex - 1].value;
      return v instanceof TextDocument ? v.clone() : v;
    }
    keyInInterpolationType(oneBasedIndex) {
      return this._keys[oneBasedIndex - 1].inInterp;
    }
    keyOutInterpolationType(oneBasedIndex) {
      return this._keys[oneBasedIndex - 1].outInterp;
    }
    setInterpolationTypeAtKey(oneBasedIndex, inType, outType) {
      this.interpolationCalls = (this.interpolationCalls || 0) + 1;
      this._keys[oneBasedIndex - 1].inInterp = inType;
      this._keys[oneBasedIndex - 1].outInterp = outType;
    }
    addToMotionGraphicsTemplateAs(targetComp, displayName) {
      if (!targetComp._essentialDefs) { targetComp._essentialDefs = []; }
      targetComp._essentialDefs.push({ name: displayName, defaultValue: this._value });
      return true;
    }
  }

  class PropertyGroup {
    constructor(props, factory) {
      this._props = props || {};
      this._list = Object.values(this._props);
      this._factory = factory || null;
      this.name = '';
    }
    get numProperties() {
      return this._list.length;
    }
    property(keyOrIndex) {
      if (typeof keyOrIndex === 'number') {
        return this._list[keyOrIndex - 1] || null;
      }
      if (this._props[keyOrIndex]) { return this._props[keyOrIndex]; }
      return this._list.find((p) => p && p.name === keyOrIndex) || null;
    }
    addProperty(matchName) {
      if (!this._factory) {
        const p = new MockProperty(null, matchName);
        this._props[matchName] = p;
        this._list.push(p);
        return p;
      }
      const created = this._factory(matchName);
      this._list.push(created);
      return created;
    }
  }

  function createEffectParade() {
    return new PropertyGroup({}, (matchName) => {
      if (matchName === 'ADBE Layer Control') {
        const val = new MockProperty(0, 'Layer');
        const g = new PropertyGroup({ 'ADBE Layer Control-0001': val });
        g.name = matchName;
        return g;
      }
      if (matchName === 'ADBE Slider Control') {
        const val = new MockProperty(0, 'Slider');
        const g = new PropertyGroup({ 'ADBE Slider Control-0001': val });
        g.name = matchName;
        return g;
      }
      if (matchName === 'ADBE Color Control') {
        const val = new MockProperty([1, 1, 1, 1], 'Color');
        const g = new PropertyGroup({ 'ADBE Color Control-0001': val });
        g.name = matchName;
        g.matchName = matchName;
        return g;
      }
      if (matchName === 'ADBE Fill') {
        const val = new MockProperty([1, 0, 0, 1], 'Color');
        const g = new PropertyGroup({ 'ADBE Fill-0002': val });
        g.name = matchName;
        g.matchName = matchName;
        return g;
      }
      const fallback = new MockProperty(null, matchName);
      return fallback;
    });
  }

  function createTextAnimatorsGroup() {
    return new PropertyGroup({}, () => {
      const fillColor = new MockProperty([1, 0, 0, 1], 'ADBE Text Fill Color');
      fillColor._added = false;
      fillColor._expr = '';
      const origSetValue = fillColor.setValue.bind(fillColor);
      fillColor.setValue = (v) => {
        if (!fillColor._added) {
          throw new Error('Hidden animator property must be added via addProperty');
        }
        return origSetValue(v);
      };
      Object.defineProperty(fillColor, 'expression', {
        get() { return fillColor._expr; },
        set(val) {
          if (!fillColor._added) {
            throw new Error('Hidden animator property must be added via addProperty');
          }
          fillColor._expr = val;
        }
      });
      const animProps = new PropertyGroup({ 'ADBE Text Fill Color': fillColor }, (m) => {
        if (m === 'ADBE Text Fill Color') {
          fillColor._added = true;
          return fillColor;
        }
        return new MockProperty([1, 1, 1, 1], m);
      });
      animProps.canAddProperty = (m) => (m === 'ADBE Text Fill Color' ? !fillColor._added : true);
      const selectors = new PropertyGroup({}, () => {
        const adv = new PropertyGroup({
          'ADBE Text Range Units': new MockProperty(1, 'Units'),
          'ADBE Text Range Type2': new MockProperty(1, 'Type')
        });
        return new PropertyGroup({
          'ADBE Text Range Advanced': adv,
          'ADBE Text Index Start': new MockProperty(0, 'Start'),
          'ADBE Text Index End': new MockProperty(0, 'End')
        });
      });
      return new PropertyGroup({
        'ADBE Text Animator Properties': animProps,
        'ADBE Text Selectors': selectors
      });
    });
  }

  function createRootVectorsGroup() {
    return new PropertyGroup({}, () => {
      const inner = new PropertyGroup({}, (matchName) => {
        if (matchName === 'ADBE Vector Shape - Rect') {
          return new PropertyGroup({
            'ADBE Vector Rect Size': new MockProperty([10, 10]),
            'ADBE Vector Rect Position': new MockProperty([0, 0])
          });
        }
        if (matchName === 'ADBE Vector Graphic - Fill') {
          return new PropertyGroup({
            'ADBE Vector Fill Color': new MockProperty([1, 1, 1, 1])
          });
        }
        throw new Error(`Unsupported vector matchName: ${matchName}`);
      });
      return new PropertyGroup({ 'ADBE Vectors Group': inner });
    });
  }

  class Layer {
    constructor(comp, name) {
      this._comp = comp;
      this.name = name || 'Layer';
      this.comment = '';
      this.enabled = true;
      this.audioEnabled = true;
      this.threeDLayer = false;
      this.collapseTransformation = false;
      this.parent = null;
      this.blendingMode = 'NORMAL';
      this.inPoint = 0;
      this.outPoint = comp.duration;
      this.startTime = 0;
      this._stretch = 100;
      this.stretchBeforeStartHistory = [];
      this.source = null;

      const posProp = new MockProperty([960, 540]);
      const pos0 = new MockProperty(960);
      const pos1 = new MockProperty(540);
      const pos2 = new MockProperty(0);
      const transform = new PropertyGroup({
        'ADBE Anchor Point': new MockProperty([0, 0]),
        'ADBE Position': posProp,
        'ADBE Position_0': pos0,
        'ADBE Position_1': pos1,
        'ADBE Position_2': pos2,
        'ADBE Scale': new MockProperty([100, 100]),
        'ADBE Orientation': new MockProperty([0, 0, 0]),
        'ADBE Rotate X': new MockProperty(0),
        'ADBE Rotate Y': new MockProperty(0),
        'ADBE Rotate Z': new MockProperty(0),
        'ADBE Opacity': new MockProperty(100)
      });

      const audioLevels = new MockProperty([0, 0]);
      const audioGroup = new PropertyGroup({ 'ADBE Audio Levels': audioLevels });
      const markerProp = new MockProperty(null);
      const effects = createEffectParade();
      const overrides = new PropertyGroup({});

      this._rootProps = {
        'ADBE Transform Group': transform,
        'ADBE Audio Group': audioGroup,
        'ADBE Marker': markerProp,
        'ADBE Effect Parade': effects,
        'ADBE Layer Overrides': overrides
      };
    }
    get index() {
      return this._comp._layers.indexOf(this) + 1;
    }
    get stretch() {
      return this._stretch;
    }
    set stretch(val) {
      this._stretch = val;
      this.stretchBeforeStartHistory.push({ event: 'stretch', val });
    }
    get startTime() {
      return this._startTime;
    }
    set startTime(val) {
      this._startTime = val;
      if (this.stretchBeforeStartHistory) {
        this.stretchBeforeStartHistory.push({ event: 'startTime', val, stretchAtSet: this._stretch });
      }
    }
    property(name) {
      return this._rootProps[name] || null;
    }
    essentialProperty(name) {
      return this._rootProps['ADBE Layer Overrides'].property(name);
    }
    moveBefore(other) {
      const layers = this._comp._layers;
      const myIdx = layers.indexOf(this);
      const otherIdx = layers.indexOf(other);
      if (myIdx >= 0 && otherIdx >= 0 && myIdx !== otherIdx) {
        layers.splice(myIdx, 1);
        const nextOtherIdx = layers.indexOf(other);
        layers.splice(nextOtherIdx, 0, this);
      }
    }
    moveAfter(other) {
      const layers = this._comp._layers;
      const myIdx = layers.indexOf(this);
      const otherIdx = layers.indexOf(other);
      if (myIdx >= 0 && otherIdx >= 0 && myIdx !== otherIdx) {
        layers.splice(myIdx, 1);
        const nextOtherIdx = layers.indexOf(other);
        layers.splice(nextOtherIdx + 1, 0, this);
      }
    }
    remove() {
      const layers = this._comp._layers;
      const idx = layers.indexOf(this);
      if (idx >= 0) { layers.splice(idx, 1); }
    }
  }

  class CompItem {
    constructor(name, width, height, pixelAspect, duration, frameRate) {
      this.name = name;
      this.width = width;
      this.height = height;
      this.pixelAspect = pixelAspect;
      this.duration = duration;
      this.frameRate = frameRate;
      this.frameDuration = 1 / frameRate;
      this.time = 0;
      this.comment = '';
      this.parentFolder = null;
      this._layers = [];
      this._essentialDefs = [];
      this.selectedLayers = [];

      const comp = this;
      this.layers = {
        addText(text) {
          const layer = new Layer(comp, 'Text');
          const doc = new TextDocument(text || '');
          const srcProp = new MockProperty(doc);
          const animators = createTextAnimatorsGroup();
          layer._rootProps['ADBE Text Properties'] = new PropertyGroup({
            'ADBE Text Document': srcProp,
            'ADBE Text Animators': animators
          });
          comp._layers.unshift(layer);
          return layer;
        },
        addBoxText(size, text) {
          const layer = comp.layers.addText(text || '');
          const srcProp = layer.property('ADBE Text Properties').property('ADBE Text Document');
          const doc = srcProp.value;
          doc.boxText = true;
          doc.boxTextSize = size.slice();
          doc.boxTextPos = [0, 0];
          srcProp.setValue(doc);
          return layer;
        },
        addNull() {
          const layer = new Layer(comp, 'Null');
          comp._layers.unshift(layer);
          return layer;
        },
        addShape() {
          const layer = new Layer(comp, 'Shape Layer');
          layer._rootProps['ADBE Root Vectors Group'] = createRootVectorsGroup();
          comp._layers.unshift(layer);
          return layer;
        },
        add(source) {
          const layer = new Layer(comp, source.name || 'AVLayer');
          layer.source = source;
          if (source instanceof CompItem && Array.isArray(source._essentialDefs)) {
            const ov = layer.property('ADBE Layer Overrides');
            for (const def of source._essentialDefs) {
              const ep = new MockProperty(def.defaultValue, def.name);
              ov._props[def.name] = ep;
              ov._list.push(ep);
            }
          }
          comp._layers.unshift(layer);
          return layer;
        }
      };
    }
    get numLayers() {
      return this._layers.length;
    }
    layer(keyOrOneBased) {
      if (typeof keyOrOneBased === 'number') {
        return this._layers[keyOrOneBased - 1];
      }
      return this._layers.find((l) => l.name === keyOrOneBased) || null;
    }
  }

  const rootFolder = new FolderItem('Root', null);
  const projectItems = [];
  const undoGroups = [];
  const alerts = [];
  const settingsMap = opts.settings || {};

  const app = {
    version: opts.appVersion || '23.0.0x59',
    beginUndoGroup(name) { undoGroups.push({ type: 'begin', name }); },
    endUndoGroup() { undoGroups.push({ type: 'end' }); },
    settings: {
      haveSetting(section, key) { return !!(settingsMap[section] && Object.prototype.hasOwnProperty.call(settingsMap[section], key)); },
      getSetting(section, key) { return settingsMap[section][key]; }
    },
    project: {
      rootFolder,
      activeItem: null,
      get numItems() { return projectItems.length; },
      item(oneBased) { return projectItems[oneBased - 1]; },
      items: {
        addFolder(name) {
          const folder = new FolderItem(name, rootFolder);
          projectItems.push(folder);
          return folder;
        },
        addComp(name, w, h, pa, dur, fps) {
          const c = new CompItem(name, w, h, pa, dur, fps);
          c.parentFolder = rootFolder;
          projectItems.push(c);
          return c;
        }
      },
      importFile(importOpts) {
        const item = new FootageItem(importOpts.file.fsName, 0.25);
        item.parentFolder = rootFolder;
        projectItems.push(item);
        return item;
      }
    }
  };

  const fileAliasMap = opts.fileAliasMap || {};

  class MockFile {
    constructor(filePath) {
      this.fsName = String(filePath);
      this.name = path.basename(this.fsName);
      this.exists = existingFiles.has(this.fsName) || Object.prototype.hasOwnProperty.call(fileAliasMap, this.fsName);
      this.modified = new Date(1700000000000);
    }
    get parent() {
      return new MockFile(path.dirname(this.fsName));
    }
  }

  class ImportOptions {
    constructor(file) { this.file = file; }
  }

  const sandbox = {
    app,
    CompItem,
    FolderItem,
    FootageItem,
    TextDocument,
    MarkerValue,
    File: MockFile,
    ImportOptions,
    KeyframeInterpolationType,
    ParagraphJustification,
    encodeURIComponent,
    decodeURIComponent,
    decodeURI,
    alert(msg) { alerts.push(String(msg)); },
    $: {
      fileName: opts.initialFileName !== undefined ? opts.initialFileName : HOST_PATH,
      global: null,
      evalFile(fileObj) {
        const mappedPath = fileAliasMap[fileObj.fsName] || fileObj.fsName;
        const code = fs.readFileSync(mappedPath, 'utf8');
        vm.runInContext(code, sandbox);
      }
    }
  };
  sandbox.$.global = sandbox;
  vm.createContext(sandbox);
  if (!opts.skipEnginePreload) {
    vm.runInContext(fs.readFileSync(ENGINE_PATH, 'utf8'), sandbox);
  }
  vm.runInContext(fs.readFileSync(HOST_PATH, 'utf8'), sandbox);

  function call(action, payload) {
    const raw = sandbox.MoaTypeHost.dispatch(action, JSON.stringify(payload || {}));
    return JSON.parse(raw);
  }

  return { sandbox, app, CompItem, FolderItem, FootageItem, TextDocument, alerts, undoGroups, projectItems, call };
}

// 1. Error paths without active comp / layer / alerts
{
  const env = createMockEnv();
  const r1 = env.call('getContext');
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1.data.hasComp, false);

  const r2 = env.call('generate', {});
  assert.strictEqual(r2.ok, false);
  assert.match(r2.error, /composition/i);
  assert.strictEqual(env.alerts.length, 0);

  const rBad = JSON.parse(env.sandbox.MoaTypeHost.dispatch('generate', '{bad json'));
  assert.strictEqual(rBad.ok, false);
  assert.strictEqual(env.alerts.length, 0);
}

// 2. AE 2023 marker-driven generate: 0 keyframes, markers, IME invert block cursor precomp, 1:1 audio sync
{
  const wav1 = '/tmp/key1.wav';
  const wav2 = '/tmp/key2.wav';
  const spaceWav = '/tmp/space.wav';
  const env = createMockEnv({ existingFiles: [wav1, wav2, spaceWav], appVersion: '23.0.0x59' });

  const comp = env.app.project.items.addComp('Main', 1920, 1080, 1, 10, 30);
  comp.time = 0.51; // rounds to frame 15 = 0.5s
  env.app.project.activeItem = comp;

  const refLayer = comp.layers.addBoxText([500, 200], '한 글');
  refLayer.name = 'Ref Text';
  refLayer.threeDLayer = true;
  const refTextProp = refLayer.property('ADBE Text Properties').property('ADBE Text Document');
  const refDoc = refTextProp.value;
  refDoc.font = 'AppleSDGothicNeo-Bold';
  refDoc.fontSize = 72;
  refDoc.fillColor = [1, 0.5, 0.2];
  refDoc.applyFill = true;
  refDoc.justification = 'CENTER_JUSTIFY';
  refTextProp.setValue(refDoc);

  const refTransform = refLayer.property('ADBE Transform Group');
  const refPos = refTransform.property('ADBE Position');
  refPos.dimensionsSeparated = true;
  refTransform.property('ADBE Position_0').setValue(320);
  refTransform.property('ADBE Position_1').setValue(240);
  refTransform.property('ADBE Position_2').setValue(-150);

  comp.selectedLayers = [refLayer];

  const genRes = env.call('generate', {
    options: {
      preset: 'uniform',
      speed: 1,
      jitter: 0,
      seed: 7,
      cursor: { styleIndex: 2, glyph: '▌', blinkHz: 2, during: 'blink', after: 'hold' },
      sound: { enabled: true, volumeDb: -3, pitchCents: 20 }
    },
    soundPaths: { normal: [wav1, wav2, ''], space: spaceWav, enter: '' }
  });
  assert.strictEqual(genRes.ok, true, genRes.error);
  assert.strictEqual(genRes.data.hasSound, true);
  assert.strictEqual(genRes.data.hasCursor, true);
  assert.strictEqual(refLayer.enabled, false);

  const genLayer = comp._layers.find((l) => l.name === 'MoaType Text');
  assert.ok(genLayer, 'MoaType Text layer must exist');
  assert.strictEqual(genLayer.threeDLayer, true);
  assert.deepStrictEqual(Array.from(genLayer.property('ADBE Transform Group').property('ADBE Position').value), [320, 240, -150]);

  const genTextProp = genLayer.property('ADBE Text Properties').property('ADBE Text Document');
  assert.strictEqual(genTextProp.numKeys, 0, 'marker-driven text layer must have 0 keyframes');
  assert.match(genTextProp.expression, /thisLayer\.marker/);
  assert.strictEqual(genTextProp.valueAtTime(0, true).text, '한 글', 'preExpression base doc retains full text');
  assert.strictEqual(genTextProp.valueAtTime(0, true).font, 'AppleSDGothicNeo-Bold');
  assert.strictEqual(genTextProp.valueAtTime(0, true).boxText, true);

  // Verify markers on MoaType Text
  const markers = genLayer.property('ADBE Marker');
  assert.strictEqual(markers.numKeys, 7, '한 글 has 7 input markers');
  assert.ok(Math.abs(markers.keyTime(1) - 0.5) < 1e-9, `expected aligned 0.5s first marker, got ${markers.keyTime(1)}`);
  assert.strictEqual(markers.keyValue(1).getParameters().mt_i, '0');
  assert.strictEqual(markers.keyValue(1).getParameters().mt_c, '1');
  assert.strictEqual(markers.keyValue(4).comment, '␣');
  assert.strictEqual(markers.keyValue(4).getParameters().mt_c, '0');

  // Verify Invert Text Animator
  const animators = genLayer.property('ADBE Text Properties').property('ADBE Text Animators');
  const invertAnim = animators.property('MoaType Invert');
  assert.ok(invertAnim, 'MoaType Invert animator must exist');
  const invertFillProp = invertAnim.property('ADBE Text Animator Properties').property('ADBE Text Fill Color');
  assert.strictEqual(invertFillProp._added, true, 'ADBE Text Fill Color must be explicitly added via addProperty');
  const invertFillExpr = invertFillProp.expression;
  assert.match(invertFillExpr, /effect\("Fill"\)\("ADBE Fill-0002"\)\.value/);
  const startExpr = invertAnim.property('ADBE Text Selectors').property(1).property('ADBE Text Index Start').expression;
  assert.match(startExpr, /MoaType Cursor Link/);
  assert.match(startExpr, /Composing/);

  // Verify MoaType Cursor precomp, Essential Properties & ADBE Fill effect
  const cursorFolder = env.projectItems.find((it) => it instanceof env.FolderItem && it.name === 'MoaType Cursors');
  assert.ok(cursorFolder, 'MoaType Cursors folder must exist');
  const cursorLayer = comp._layers.find((l) => l.name === 'MoaType Cursor');
  assert.ok(cursorLayer && cursorLayer.enabled === true);
  assert.strictEqual(cursorLayer.parent, genLayer);
  assert.strictEqual(cursorLayer.threeDLayer, true);
  assert.strictEqual(cursorLayer.collapseTransformation, true);
  assert.strictEqual(cursorLayer.essentialProperty('Style').value, 2);
  assert.strictEqual(cursorLayer.essentialProperty('Align').value, 1);
  assert.match(cursorLayer.essentialProperty('Target Text').expression, /MoaType Target/);
  assert.match(cursorLayer.essentialProperty('Composing').expression, /mt_c/);
  assert.match(cursorLayer.essentialProperty('Composing').expression, /var comps = \[1,1,1,0,1,1,1\]/);
  assert.match(cursorLayer.essentialProperty('Visible').expression, /m\.key\(1\)\.time/);

  const cursorFillFx = cursorLayer.property('ADBE Effect Parade').property('Fill');
  assert.ok(cursorFillFx, 'MoaType Cursor must have Fill effect');
  const cursorFillColor = cursorFillFx.property('ADBE Fill-0002');
  assert.deepStrictEqual(Array.from(cursorFillColor.value), [1, 0.5, 0.2, 1]);
  assert.strictEqual(cursorFillColor.expression, '', 'Fill Color must remain unlocked for user edits');

  // Simulate user customizing Fill color -> must be preserved across applyOptions
  cursorFillColor.setValue([0.2, 0.8, 0.9, 1]);

  const cursorComp = cursorLayer.source;
  assert.strictEqual(cursorComp.parentFolder, cursorFolder);
  assert.ok(cursorComp.layer('_Ctrl'));
  assert.ok(cursorComp.layer('_Full'));
  assert.ok(cursorComp.layer('_Ref1'));
  assert.ok(cursorComp.layer('_Ref2'));
  assert.ok(cursorComp.layer('_Sp1'));
  assert.ok(cursorComp.layer('_Sp2'));
  assert.ok(cursorComp.layer('_LineRaw'));
  assert.ok(cursorComp.layer('_LastChar'));
  assert.strictEqual(cursorComp.layer('_Pipe'), null);
  assert.ok(cursorComp.layer('_CursorShape'));
  assert.ok(cursorComp.layer('_CustomGlyph'));

  // Verify Sound precomp & 1:1 marker-matched audio startTimes
  const soundFolder = env.projectItems.find((it) => it instanceof env.FolderItem && it.name === 'MoaType Sounds');
  assert.ok(soundFolder);
  const soundLayer = comp._layers.find((l) => l.name === 'MoaType Sounds');
  assert.ok(soundLayer && soundLayer.enabled === false && soundLayer.audioEnabled === true);
  const soundComp = soundLayer.source;
  assert.strictEqual(soundComp.numLayers, 7);
  const firstAudioEvent = soundComp._layers[0];
  assert.strictEqual(firstAudioEvent.stretchBeforeStartHistory[0].event, 'stretch');
  assert.strictEqual(firstAudioEvent.stretchBeforeStartHistory[1].event, 'startTime');

  // getContext on marker-driven MoaType Text at comp.time = 0 must STILL return full pre-expression text!
  comp.time = 0;
  comp.selectedLayers = [genLayer];
  const ctxGen = env.call('getContext');
  assert.strictEqual(ctxGen.data.isGeneratedLayer, true);
  assert.strictEqual(ctxGen.data.hasLinkedSound, true);
  assert.strictEqual(ctxGen.data.text, '한 글');

  // 3. Way 2 Marker Preservation: drag marker #2 manually & add a manual sound layer inside soundComp
  const manualMovedTime = 1.25;
  const mv2 = markers.keyValue(2);
  markers.removeKey(2);
  markers.setValueAtTime(manualMovedTime, mv2);

  const manualLayer = soundComp.layers.add(new env.FootageItem('/tmp/manual-sfx.wav', 0.5));
  manualLayer.name = 'User Manual Whoosh';
  manualLayer.startTime = 0.2;

  const preserveRes = env.call('applyOptions', {
    options: {
      preset: 'uniform',
      speed: 1,
      jitter: 0,
      seed: 7,
      cursor: { styleIndex: 1, glyph: '|', blinkHz: 3, during: 'always', after: 'blink' },
      sound: { enabled: true, volumeDb: -6, pitchCents: 0 }
    },
    soundPaths: { normal: ['', '', ''], space: '', enter: '' }
  });
  assert.strictEqual(preserveRes.ok, true, preserveRes.error);
  assert.strictEqual(preserveRes.data.markersPreserved, true, 'unchanged timing params must preserve manual markers');
  assert.strictEqual(cursorLayer.essentialProperty('Style').value, 1);
  assert.deepStrictEqual(Array.from(cursorFillColor.value), [0.2, 0.8, 0.9, 1], 'user Fill color must be preserved across applyOptions');

  // Verify soundEvent index 1 snapped 1:1 to manualMovedTime (1.25s) while manual layer was untouched!
  const event1Audio = soundComp._layers.find((l) => l.comment.endsWith('|soundEvent|key|1'));
  assert.ok(event1Audio, 'audio event #1 must exist');
  assert.ok(Math.abs(event1Audio.startTime - manualMovedTime) < 1e-9, `expected 1:1 sync to ${manualMovedTime}, got ${event1Audio.startTime}`);
  assert.ok(soundComp._layers.includes(manualLayer), 'user manual audio layer must be preserved');

  // Change speed -> should re-schedule markers & sync audio 1:1
  const rescheduleRes = env.call('applyOptions', {
    options: {
      preset: 'fast',
      speed: 2,
      jitter: 0.1,
      seed: 7,
      cursor: { styleIndex: 0, glyph: '', blinkHz: 2, during: 'blink', after: 'hide' },
      sound: { enabled: true, volumeDb: -9, pitchCents: 0 }
    },
    soundPaths: { normal: ['', '', ''], space: '', enter: '' }
  });
  assert.strictEqual(rescheduleRes.ok, true, rescheduleRes.error);
  assert.strictEqual(rescheduleRes.data.markersPreserved, false);
  assert.strictEqual(rescheduleRes.data.soundAction, 'retimed');
  assert.strictEqual(cursorLayer.enabled, false, 'cursor style 0 must disable cursor layer');

  // Change sound paths -> rebuild inside same soundComp
  const prevSoundCount = soundComp.numLayers;
  const rebuildRes = env.call('applyOptions', {
    options: {
      preset: 'natural',
      speed: 1.5,
      jitter: 0.15,
      seed: 9,
      cursor: { styleIndex: 3, glyph: '_', blinkHz: 2, during: 'always', after: 'blink' },
      sound: { enabled: true, volumeDb: -6, pitchCents: 10 }
    },
    soundPaths: { normal: [wav1, '', ''], space: '', enter: '' }
  });
  assert.strictEqual(rebuildRes.ok, true, rebuildRes.error);
  assert.strictEqual(rebuildRes.data.soundAction, 'rebuilt');
  assert.strictEqual(cursorLayer.enabled, true);
  assert.strictEqual(cursorLayer.essentialProperty('Style').value, 3);
  assert.ok(soundComp.numLayers > 0 && soundComp.numLayers < prevSoundCount);

  // Toggle sound off
  const disableRes = env.call('applyOptions', {
    options: {
      preset: 'natural', speed: 1, jitter: 0.15, seed: 9,
      cursor: { styleIndex: 4, glyph: '▶', blinkHz: 2, during: 'blink', after: 'hide' },
      sound: { enabled: false, volumeDb: -6, pitchCents: 0 }
    },
    soundPaths: { normal: [wav1, '', ''], space: '', enter: '' }
  });
  assert.strictEqual(disableRes.ok, true);
  assert.strictEqual(disableRes.data.soundAction, 'disabled');
  assert.strictEqual(soundLayer.audioEnabled, false);
  assert.strictEqual(cursorLayer.essentialProperty('Style').value, 4);

  // Duration overflow check
  comp.duration = 5;
  const overflowRes = env.call('applyOptions', {
    options: {
      preset: 'deliberate', speed: 0.1, jitter: 0, seed: 1,
      cursor: { styleIndex: 0, glyph: '', blinkHz: 2, during: 'blink', after: 'hide' },
      sound: { enabled: false, volumeDb: -6, pitchCents: 0 }
    }
  });
  assert.strictEqual(overflowRes.ok, false);
  assert.match(overflowRes.error, /exceeds composition duration/i);
}

// 4. Legacy keyframe KTYPE upgrade + loadLegacySettings + missing sound error
{
  const env = createMockEnv({
    settings: {
      KoreanTypingPanel: {
        preset: '1',
        presetVersion: '0',
        speed: '1.5',
        soundEnabled: '0'
      }
    }
  });
  const legacyRes = env.call('loadLegacySettings');
  assert.strictEqual(legacyRes.ok, true);
  assert.strictEqual(legacyRes.data.presetIndex, 5);
  assert.strictEqual(legacyRes.data.speed, 1.5);
  assert.strictEqual(legacyRes.data.soundEnabled, false);

  const comp = env.app.project.items.addComp('Legacy', 1920, 1080, 1, 10, 30);
  env.app.project.activeItem = comp;
  const legacyLayer = comp.layers.addText('');
  legacyLayer.name = 'KTYPE Text';
  legacyLayer.comment = 'KTYPE|999|textLayer';
  const legacySrc = legacyLayer.property('ADBE Text Properties').property('ADBE Text Document');
  legacySrc.setValueAtTime(0.5, new env.TextDocument('가'));
  comp.selectedLayers = [legacyLayer];

  const legacyCtx = env.call('getContext');
  assert.strictEqual(legacyCtx.data.isGeneratedLayer, true);
  assert.strictEqual(legacyCtx.data.text, '가');

  const upgradeRes = env.call('applyOptions', {
    options: {
      preset: 'uniform', speed: 1, jitter: 0, seed: 1,
      cursor: { styleIndex: 2, glyph: '▌', blinkHz: 2, during: 'blink', after: 'hide' },
      sound: { enabled: false, volumeDb: -6, pitchCents: 0 }
    }
  });
  assert.strictEqual(upgradeRes.ok, true, upgradeRes.error);
  assert.strictEqual(legacySrc.numKeys, 0, 'legacy layer upgraded to 0-keyframe marker-driven format');
  assert.strictEqual(legacyLayer.property('ADBE Marker').numKeys, 2);

  const missingSoundRes = env.call('generate', {
    options: { preset: 'natural', speed: 1, sound: { enabled: true } },
    soundPaths: { normal: ['/nonexistent/sound.wav', '', ''], space: '', enter: '' }
  });
  assert.strictEqual(missingSoundRes.ok, false);
  assert.match(missingSoundRes.error, /Sound file\(s\) not found/i);
}

// 5. Static checks: CSXS/manifest.xml and Chromium 88 compatibility
{
  const manifest = fs.readFileSync(path.join(ROOT, 'CSXS', 'manifest.xml'), 'utf8');
  assert.match(manifest, /<Host Name="AEFT" Version="\[23\.0,99\.9\]"/);
  assert.match(manifest, /<RequiredRuntime Name="CSXS" Version="11\.0"/);
  assert.match(manifest, /<MainPath>\.\/client\/index\.html<\/MainPath>/);
  assert.match(manifest, /<ScriptPath>\.\/host\/moatype-host\.jsx<\/ScriptPath>/);
  assert.ok(fs.existsSync(path.join(ROOT, 'client', 'index.html')));
  assert.ok(fs.existsSync(path.join(ROOT, 'host', 'moatype-host.jsx')));

  const clientCss = fs.readFileSync(path.join(ROOT, 'client', 'styles.css'), 'utf8');
  assert.strictEqual(/:has\(|color-mix\(|accent-color/.test(clientCss), false, 'CSS must remain Chromium 88 compatible');

  for (const jsFile of ['client/cep-bridge.js', 'client/app.js']) {
    const src = fs.readFileSync(path.join(ROOT, jsFile), 'utf8');
    assert.strictEqual(/Object\.hasOwn\(|structuredClone\(|\.at\(/.test(src), false, `${jsFile} must remain Chromium 88 compatible`);
  }

  // 6. 3-tab UI (typing, sound, info), sticky footer with contextCard + square menu button, centered info panel
  const clientHtml = fs.readFileSync(path.join(ROOT, 'client', 'index.html'), 'utf8');
  assert.strictEqual(/<header\s+class="header"/.test(clientHtml), false, 'top header should be removed');
  assert.match(clientHtml, /id="moreMenuBtn"[^>]*action-menu-btn/);
  assert.match(clientHtml, /id="moreMenu"[^>]*dropdown-menu-up/);
  const tabsIdx = clientHtml.indexOf('<nav class="tabs"');
  const footerIdx = clientHtml.indexOf('id="footerActions"');
  const contextIdx = clientHtml.indexOf('id="contextCard"');
  const statusIdx = clientHtml.indexOf('id="statusBar"');
  const moreMenuIdx = clientHtml.indexOf('id="moreMenuBtn"');
  assert.ok(tabsIdx >= 0 && tabsIdx < contextIdx, 'tabs must sit above contextCard');
  assert.ok(footerIdx >= 0 && contextIdx > footerIdx && statusIdx > contextIdx && moreMenuIdx > statusIdx, 'footerActions must wrap contextCard -> statusBar -> moreMenuBtn');
  assert.match(clientHtml, /data-tab="typing"/);
  assert.match(clientHtml, /data-tab="sound"/);
  assert.match(clientHtml, /data-tab="info"/);
  assert.strictEqual(/data-tab="advanced"/.test(clientHtml), false, 'UI should not have legacy advanced tab');
  assert.match(clientHtml, /id="infoPanel"/);
  assert.match(clientHtml, /id="appVersionBadge"/);
  assert.match(clientHtml, /Hwipping/);
  assert.match(clientHtml, /github\.com\/Hwipping\/moatype-ae-script/);
  assert.match(clientHtml, /id="checkUpdateBtn"[^>]*>↻<\/button>/);
  assert.match(clientHtml, /id="applyUpdateBtn"/);
  assert.match(clientHtml, /id="languageBtn"/);
  assert.match(clientHtml, /id="languageMenu"/);
  assert.match(clientHtml, /data-lang="ko"[^>]*>한국어<\/button>/);
  assert.match(clientHtml, /data-lang="en"[^>]*>English<\/button>/);
  assert.strictEqual(/제작자|updateVersionMeta/.test(clientHtml), false, 'info tab should omit redundant labels/version duplicates');
  assert.match(clientHtml, /id="presetDesc"/);
  assert.match(clientHtml, /id="cursorStyleGroup"/);
  for (let idx = 0; idx <= 4; idx += 1) {
    assert.match(clientHtml, new RegExp(`data-cursor-style="${idx}"`));
  }
  assert.match(clientHtml, /id="cursorDetails"/);
  assert.match(clientHtml, /id="rhythmDetails"/);
  assert.match(clientHtml, /id="soundPresetGroup"/);
  for (const soundPreset of ['typewriter', 'mechanical', 'iphone', 'laptop', 'custom']) {
    assert.match(clientHtml, new RegExp(`data-sound-preset="${soundPreset}"`));
  }
  assert.match(clientHtml, /id="soundPresetPreviewCard"/);
  assert.match(clientHtml, /id="customSoundList"/);
  assert.match(clientHtml, /id="soundChip_key1"/);
  assert.match(clientHtml, /class="footer-actions"/);
  assert.match(clientHtml, /id="speedSlider"[^>]*min="-100"[^>]*max="100"/);
  assert.match(clientHtml, /◀ 느리게/);
  assert.match(clientHtml, /1× 기본/);
  assert.match(clientHtml, /빠르게 ▶/);

  // 7. Verify all 20 bundled WAV sound files are valid non-empty PCM RIFF/WAVE assets
  for (const pack of ['typewriter', 'mechanical', 'iphone', 'laptop']) {
    for (const fileName of ['key1.wav', 'key2.wav', 'key3.wav', 'space.wav', 'enter.wav']) {
      const wavPath = path.join(ROOT, 'assets', 'sounds', pack, fileName);
      assert.ok(fs.existsSync(wavPath), `missing bundled wav: ${wavPath}`);
      const buf = fs.readFileSync(wavPath);
      assert.ok(buf.length > 44, `wav too small: ${wavPath}`);
      assert.strictEqual(buf.toString('ascii', 0, 4), 'RIFF');
      assert.strictEqual(buf.toString('ascii', 8, 12), 'WAVE');
      const dataSize = buf.readUInt32LE(40);
      assert.strictEqual(dataSize, buf.length - 44, `data chunk size mismatch: ${wavPath}`);
      let nonZero = false;
      for (let b = 44; b < Math.min(buf.length, 400); b += 2) {
        if (buf.readInt16LE(b) !== 0) { nonZero = true; break; }
      }
      assert.ok(nonZero, `leading attack must have non-zero PCM samples: ${wavPath}`);
    }
  }

  const appSandbox = {
    window: null,
    MoaTypeCep: {},
    MoaTypeCore: {},
    addEventListener() {}
  };
  appSandbox.window = appSandbox;
  vm.createContext(appSandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'client', 'app.js'), 'utf8'), appSandbox);
  const scale = appSandbox.MoaTypeSpeedScale;
  assert.strictEqual(scale.sliderToSpeed(-100), 0.25);
  assert.strictEqual(scale.sliderToSpeed(-50), 0.5);
  assert.strictEqual(scale.sliderToSpeed(0), 1);
  assert.strictEqual(scale.sliderToSpeed(50), 2);
  assert.strictEqual(scale.sliderToSpeed(100), 4);
  assert.strictEqual(scale.speedToSlider(0.1), -100);
  assert.strictEqual(scale.speedToSlider(0.25), -100);
  assert.strictEqual(scale.speedToSlider(0.5), -50);
  assert.strictEqual(scale.speedToSlider(1), 0);
  assert.strictEqual(scale.speedToSlider(2), 50);
  assert.strictEqual(scale.speedToSlider(4), 100);
  assert.strictEqual(scale.speedToSlider(10), 100);

  const i18n = appSandbox.MoaTypeI18n;
  assert.ok(i18n && i18n.ko && i18n.en, 'MoaTypeI18n ko and en packs must exist');
  const koKeys = Object.keys(i18n.ko).sort();
  const enKeys = Object.keys(i18n.en).sort();
  assert.deepStrictEqual(enKeys, koKeys, 'ko and en i18n dictionaries must have identical keys');
  const attrRegex = /data-i18n(?:-[a-z]+)?="([^"]+)"/g;
  let attrMatch;
  while ((attrMatch = attrRegex.exec(clientHtml)) !== null) {
    const key = attrMatch[1];
    assert.ok(Object.prototype.hasOwnProperty.call(i18n.ko, key), `Missing ko i18n key for HTML attribute: ${key}`);
    assert.ok(Object.prototype.hasOwnProperty.call(i18n.en, key), `Missing en i18n key for HTML attribute: ${key}`);
  }
}

// 8. Windows & macOS CEP extension path normalization and lazy host->engine loading
{
  const bridgeSandbox = { window: null };
  bridgeSandbox.window = bridgeSandbox;
  vm.createContext(bridgeSandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'client', 'cep-bridge.js'), 'utf8'), bridgeSandbox);

  const norm = bridgeSandbox.MoaTypeCep.normalizeExtPath;
  assert.strictEqual(
    norm('file:///C:/Program%20Files%20(x86)/Common%20Files/Adobe/CEP/extensions/com.moatype.panel'),
    'C:/Program Files (x86)/Common Files/Adobe/CEP/extensions/com.moatype.panel'
  );
  assert.strictEqual(
    norm('C:\\Program Files (x86)\\Common Files\\Adobe\\CEP\\extensions\\com.moatype.panel\\'),
    'C:/Program Files (x86)/Common Files/Adobe/CEP/extensions/com.moatype.panel'
  );
  assert.strictEqual(
    norm('C:\\Users\\홍길동\\AppData\\Roaming\\Adobe\\CEP\\extensions\\com.moatype.panel'),
    'C:/Users/홍길동/AppData/Roaming/Adobe/CEP/extensions/com.moatype.panel'
  );
  assert.strictEqual(
    norm('file:///Users/test/Library/Application%20Support/Adobe/CEP/extensions/com.moatype.panel/'),
    '/Users/test/Library/Application Support/Adobe/CEP/extensions/com.moatype.panel'
  );

  const winEngineForward = 'C:/Program Files (x86)/Common Files/Adobe/CEP/extensions/com.moatype.panel/lib/hangul-engine.jsxinc';
  for (const winExtPath of [
    'C:\\Program Files (x86)\\Common Files\\Adobe\\CEP\\extensions\\com.moatype.panel',
    'file:///C:/Program%20Files%20(x86)/Common%20Files/Adobe/CEP/extensions/com.moatype.panel'
  ]) {
    const winEnv = createMockEnv({
      skipEnginePreload: true,
      initialFileName: '',
      fileAliasMap: { [winEngineForward]: ENGINE_PATH }
    });
    const res = JSON.parse(winEnv.sandbox.MoaTypeHost.dispatch('getContext', JSON.stringify({ extPath: winExtPath })));
    assert.strictEqual(res.ok, true, `Expected Windows extPath lookup to succeed for ${winExtPath}: ${res.error}`);
    assert.strictEqual(res.data.hasComp, false);
  }
}

console.log('host-logic: marker-driven text, IME invert cursor precomp, 1:1 audio marker sync, legacy upgrade, WAV assets, Chromium 88, and Windows path checks passed');
