const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const source = fs.readFileSync(path.join(__dirname, '..', 'lib', 'hangul-engine.jsxinc'), 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source, context);
const core = context.MoaTypeCore;

function states(text) {
  return Array.from(core.buildEvents(text), (event) => event.text);
}

assert.deepStrictEqual(states('한글'), ['ㅎ', '하', '한', '한ㄱ', '한그', '한글']);
assert.deepStrictEqual(states('과'), ['ㄱ', '고', '과']);
assert.deepStrictEqual(states('값'), ['ㄱ', '가', '갑', '값']);
assert.deepStrictEqual(states('가나'), ['ㄱ', '가', '간', '가나']);
assert.deepStrictEqual(states('과외'), ['ㄱ', '고', '과', '광', '과오', '과외']);
assert.strictEqual(states('먹어').slice(-1)[0], '먹어');
assert.strictEqual(states('읽다').slice(-1)[0], '읽다');
assert.strictEqual(states('한글 ABC 1!\n끝').slice(-1)[0], '한글 ABC 1!\n끝');
assert.strictEqual(states('😀👍🏻').slice(-1)[0], '😀👍🏻');
assert.strictEqual(states('한'.normalize('NFD')).slice(-1)[0], '한');

for (let code = 0xAC00; code <= 0xD7A3; code += 1) {
  const syllable = String.fromCharCode(code);
  assert.strictEqual(states(syllable).slice(-1)[0], syllable, `failed syllable U+${code.toString(16)}`);
}

for (let tail = 0; tail < 28; tail += 1) {
  const first = String.fromCharCode(0xAC00 + tail);
  for (let lead = 0; lead < 19; lead += 1) {
    for (let vowel = 0; vowel < 21; vowel += 1) {
      const second = String.fromCharCode(0xAC00 + (lead * 21 + vowel) * 28);
      const phrase = first + second;
      assert.strictEqual(states(phrase).slice(-1)[0], phrase, `failed transition ${phrase}`);
    }
  }
}

const soundKinds = Array.from(core.buildEvents('가 나\n!'), (event) => event.category);
assert.ok(soundKinds.includes('space'));
assert.ok(soundKinds.includes('enter'));
assert.ok(soundKinds.includes('punctuation'));

const events = core.buildEvents('테스트');
const a = core.schedule(events, {fps: 23.976, preset: 'natural', seed: 42});
const b = core.schedule(events, {fps: 23.976, preset: 'natural', seed: 42});
assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
for (let i = 1; i < a.length; i += 1) {
  assert.ok(a[i].time > a[i - 1].time, 'scheduled events must be strictly increasing');
  assert.ok(Math.abs(a[i].time * 23.976 - Math.round(a[i].time * 23.976)) < 1e-8, 'event must align to a frame');
}

const uniformEvents = core.buildEvents('가 나\n다');
const uniformA = core.schedule(uniformEvents, {fps: 30, preset: 'uniform', jitter: 0, seed: 1});
const uniformB = core.schedule(uniformEvents, {fps: 30, preset: 'uniform', jitter: 1, seed: 999});
assert.strictEqual(JSON.stringify(uniformA), JSON.stringify(uniformB), 'uniform preset must ignore jitter and seed');
const uniformGaps = uniformA.slice(1).map((event, index) => Math.round((event.time - uniformA[index].time) * 30));
assert.strictEqual(new Set(uniformGaps).size, 1, 'uniform preset must use one interval for every event');
const syllableUniformEvents = core.buildEvents('안녕?');
const syllableUniform = core.schedule(syllableUniformEvents, {fps: 30, preset: 'uniform', speed: 1});
assert.strictEqual(syllableUniformEvents.length, 7, '안녕? must produce seven individual input events');
assert.strictEqual(new Set(syllableUniform.slice(1).map((event, index) => Math.round((event.time - syllableUniform[index].time) * 30))).size, 1, 'uniform preset must keep consonant, vowel, and punctuation gaps equal');

const standardEvents = core.buildEvents('가 나 다 라');
const standard = core.schedule(standardEvents, {fps: 30, preset: 'standard', jitter: 0, seed: 1});
for (let i = 1; i < standard.length; i += 1) {
  if (standardEvents[i - 1].category === 'space' && i > 1) {
    const gapAfterSpace = standard[i].time - standard[i - 1].time;
    const gapBeforeSpace = standard[i - 1].time - standard[i - 2].time;
    assert.ok(gapAfterSpace > gapBeforeSpace, 'standard preset must pause after every space');
  }
}

const naturalEvents = core.buildEvents('가 나 다 라 마 바 사 아');
const natural = core.schedule(naturalEvents, {fps: 30, preset: 'natural', jitter: 0, seed: 42});
const naturalSpaceGaps = [];
for (let i = 1; i < natural.length; i += 1) {
  if (naturalEvents[i - 1].category === 'space') {
    naturalSpaceGaps.push(Math.round((natural[i].time - natural[i - 1].time) * 30));
  }
}
assert.ok(new Set(naturalSpaceGaps).size > 1, 'natural preset must mix short and long pauses after spaces');

const presetNames = ['uniform', 'standard', 'natural', 'deliberate', 'hunt', 'fast'];
for (const presetName of presetNames) {
  assert.ok(core.presets[presetName], `missing preset ${presetName}`);
}

// Grapheme clustering tests (emoji skin tones, flags, ZWJ sequences, keycaps, combining marks)
assert.deepStrictEqual(states('😀👍🏻'), ['😀', '😀👍🏻']);
assert.deepStrictEqual(states('🇰🇷🇺🇸'), ['🇰🇷', '🇰🇷🇺🇸']);
assert.deepStrictEqual(states('👨‍👩‍👧‍👦'), ['👨‍👩‍👧‍👦']);
assert.deepStrictEqual(states('1️⃣'), ['1️⃣']);
assert.deepStrictEqual(states('e\u0301'), ['e\u0301']);

// Null / empty input handling
assert.strictEqual(core.buildEvents(null).length, 0);
assert.strictEqual(core.buildEvents(undefined).length, 0);
assert.strictEqual(core.buildEvents('').length, 0);

// Long text exact frame alignment and zero floating-point drift on 23.976fps and 29.97fps
const longText = '동해물과 백두산이 마르고 닳도록 하느님이 보우하사 우리나라 만세. '.repeat(4);
const longEvents = core.buildEvents(longText);
assert.ok(longEvents.length > 200);
for (const fps of [23.976, 29.97]) {
  const scheduledLong = core.schedule(longEvents, {fps, preset: 'natural', speed: 1.3, jitter: 0.2, seed: 77, startTime: 1.25});
  for (let i = 0; i < scheduledLong.length; i += 1) {
    const exactFrame = scheduledLong[i].time * fps;
    assert.ok(Math.abs(exactFrame - Math.round(exactFrame)) < 1e-8, `drift at ${fps}fps index ${i}`);
    if (i > 0) {
      assert.ok(scheduledLong[i].time > scheduledLong[i - 1].time, 'long schedule must strictly increase');
    }
  }
}

// Edge / invalid schedule options sanitization
const sanitized = core.schedule(core.buildEvents('한글'), {fps: 0, speed: -5, jitter: NaN, startTime: -2});
assert.strictEqual(sanitized.length, 6);
assert.strictEqual(sanitized[0].time, 0);
for (let i = 1; i < sanitized.length; i += 1) {
  assert.ok(Number.isFinite(sanitized[i].time) && sanitized[i].time > sanitized[i - 1].time);
}

// Safe ES3 JSON parse & stringify roundtrip
const samplePreset = {
  presetVersion: 2,
  presetIndex: 2,
  speed: '1.25',
  jitter: '15',
  seed: '42',
  cursorStyleIndex: 4,
  customCursor: '_\n\t"\\',
  soundEnabled: true,
  volumeDb: '-6',
  pitchCents: 12.5,
  negative: -0.5e2,
  nullable: null,
  keySounds: ['C:\\Sounds\\key1.wav', '/Users/test/키2.wav', '']
};
const serialized = core.stringifyJson(samplePreset);
const parsed = core.parseJson(serialized);
assert.deepStrictEqual(JSON.parse(JSON.stringify(parsed)), samplePreset);
assert.strictEqual(core.stringifyJson(parsed), serialized);

for (const badJson of [
  '(function(){return 1})()',
  '{"a":1} trailing',
  '"{unterminated',
  '[1, 2,]',
  '{"a": 01}',
  ''
]) {
  assert.throws(() => core.parseJson(badJson), /Invalid JSON/);
}

// Composing state tracking for IME invert block cursor
assert.deepStrictEqual(
  Array.from(core.buildEvents('한글'), (e) => e.composing),
  [true, true, true, true, true, true]
);
assert.deepStrictEqual(
  Array.from(core.buildEvents('한 글'), (e) => e.composing),
  [true, true, true, false, true, true, true]
);
assert.deepStrictEqual(
  Array.from(core.buildEvents('한A'), (e) => e.composing),
  [true, true, true, false]
);
assert.deepStrictEqual(
  Array.from(core.buildEvents('한\n글'), (e) => e.composing),
  [true, true, true, false, true, true, true]
);
const scheduledComposing = core.schedule(core.buildEvents('한 글'), { fps: 30, preset: 'uniform' });
assert.deepStrictEqual(
  Array.from(scheduledComposing, (e) => e.composing),
  [true, true, true, false, true, true, true]
);

console.log('hangul-engine: representative cases, 11,172 syllables, transitions, grapheme clusters, frame alignment, composing state, and JSON passed');
