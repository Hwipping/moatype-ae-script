#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const OUT_ROOT = path.join(__dirname, '..', 'assets', 'sounds');

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBuffer(durationMs) {
  return new Float64Array(Math.max(64, Math.round((durationMs / 1000) * SAMPLE_RATE)));
}

function addBandpassNoise(buf, startMs, durMs, centerHz, q, amp, rng) {
  const start = Math.max(0, Math.round((startMs / 1000) * SAMPLE_RATE));
  const len = Math.max(1, Math.round((durMs / 1000) * SAMPLE_RATE));
  const end = Math.min(buf.length, start + len);
  const w0 = (2 * Math.PI * centerHz) / SAMPLE_RATE;
  const alpha = Math.sin(w0) / (2 * q);
  const cosW0 = Math.cos(w0);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const b2 = -alpha / a0;
  const a1 = (-2 * cosW0) / a0;
  const a2 = (1 - alpha) / a0;

  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const decayTau = Math.max(8, len * 0.28);
  for (let i = start; i < end; i += 1) {
    const n = i - start;
    const white = rng() * 2 - 1;
    const y0 = b0 * white + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = white;
    y2 = y1; y1 = y0;
    const env = Math.exp(-n / decayTau);
    buf[i] += y0 * env * amp;
  }
}

function addToneBurst(buf, startMs, durMs, fStart, fEnd, decayMs, amp, phaseOffset) {
  const start = Math.max(0, Math.round((startMs / 1000) * SAMPLE_RATE));
  const len = Math.max(1, Math.round((durMs / 1000) * SAMPLE_RATE));
  const end = Math.min(buf.length, start + len);
  const decaySamples = Math.max(1, (decayMs / 1000) * SAMPLE_RATE);
  let phase = phaseOffset || 0;
  for (let i = start; i < end; i += 1) {
    const n = i - start;
    const progress = n / len;
    const freq = fStart + (fEnd - fStart) * Math.min(1, progress * 2.2);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-n / decaySamples);
    buf[i] += Math.sin(phase) * env * amp;
  }
}

function finalizeAndWriteWav(filePath, buf) {
  const fadeOutSamples = Math.min(buf.length, Math.round(0.0015 * SAMPLE_RATE));
  for (let i = 0; i < fadeOutSamples; i += 1) {
    const idx = buf.length - 1 - i;
    buf[idx] *= i / fadeOutSamples;
  }

  let peak = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const a = Math.abs(buf[i]);
    if (a > peak) { peak = a; }
  }
  const scale = peak > 1e-6 ? 0.79 / peak : 1;

  const dataBytes = buf.length * 2;
  const out = Buffer.alloc(44 + dataBytes);
  out.write('RIFF', 0, 'ascii');
  out.writeUInt32LE(36 + dataBytes, 4);
  out.write('WAVE', 8, 'ascii');
  out.write('fmt ', 12, 'ascii');
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(SAMPLE_RATE, 24);
  out.writeUInt32LE(SAMPLE_RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36, 'ascii');
  out.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < buf.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, buf[i] * scale));
    out.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, out);
}

function synthTypewriter(kind, idx) {
  const rng = makeRng(1000 + idx * 97);
  if (kind === 'space') {
    const buf = makeBuffer(110);
    addBandpassNoise(buf, 0, 26, 2200, 1.3, 0.9, rng);
    addToneBurst(buf, 0, 55, 220, 140, 16, 0.75);
    addToneBurst(buf, 1.5, 65, 640, 580, 14, 0.45);
    addBandpassNoise(buf, 28, 30, 1400, 1.8, 0.35, rng);
    return buf;
  }
  if (kind === 'enter') {
    const buf = makeBuffer(380);
    addBandpassNoise(buf, 0, 32, 2400, 1.4, 0.85, rng);
    addToneBurst(buf, 0, 60, 205, 130, 18, 0.7);
    // Classic typewriter carriage-return bell
    addToneBurst(buf, 28, 350, 2793, 2790, 95, 0.55);
    addToneBurst(buf, 28, 280, 5587, 5580, 65, 0.25);
    return buf;
  }
  const buf = makeBuffer(85);
  const bright = 3900 + idx * 380;
  const body = 1100 + idx * 90;
  addBandpassNoise(buf, 0, 18, bright, 1.6, 1.0, rng);
  addToneBurst(buf, 0, 30, body, body * 0.92, 7, 0.55);
  addToneBurst(buf, 0, 35, 250 - idx * 15, 165, 10, 0.65);
  addToneBurst(buf, 0, 20, 3100 + idx * 160, 2950, 5, 0.35);
  // Subtle mechanical lever rebound
  addBandpassNoise(buf, 36, 14, 2900, 2.0, 0.28, rng);
  return buf;
}

function synthMechanical(kind, idx) {
  const rng = makeRng(2000 + idx * 131);
  if (kind === 'space') {
    const buf = makeBuffer(95);
    addBandpassNoise(buf, 0, 16, 2600, 1.5, 0.75, rng);
    addToneBurst(buf, 0, 55, 210, 145, 15, 0.85);
    addToneBurst(buf, 0, 40, 420, 360, 11, 0.55);
    addBandpassNoise(buf, 24, 22, 1600, 2.1, 0.24, rng);
    return buf;
  }
  if (kind === 'enter') {
    const buf = makeBuffer(92);
    addBandpassNoise(buf, 0, 16, 3000, 1.6, 0.8, rng);
    addToneBurst(buf, 0, 52, 245, 165, 14, 0.85);
    addToneBurst(buf, 0, 36, 490, 410, 10, 0.48);
    addBandpassNoise(buf, 26, 18, 2000, 2.0, 0.22, rng);
    return buf;
  }
  const buf = makeBuffer(72);
  const thock = 360 + idx * 45;
  addBandpassNoise(buf, 0, 12, 3550 + idx * 240, 1.8, 0.8, rng);
  addToneBurst(buf, 0, 38, thock, thock * 0.74, 10, 0.75);
  addToneBurst(buf, 0, 42, 165 - idx * 8, 120, 11, 0.55);
  // Soft keycap return tick
  addBandpassNoise(buf, 30, 12, 2400, 2.2, 0.22, rng);
  return buf;
}

function synthIphone(kind, idx) {
  const rng = makeRng(3000 + idx * 173);
  if (kind === 'space') {
    const buf = makeBuffer(40);
    addToneBurst(buf, 0, 26, 720, 380, 6.5, 0.85);
    addBandpassNoise(buf, 0, 10, 1150, 2.0, 0.35, rng);
    return buf;
  }
  if (kind === 'enter') {
    const buf = makeBuffer(46);
    addToneBurst(buf, 0, 28, 1050, 600, 7.5, 0.85);
    addBandpassNoise(buf, 0, 10, 1550, 2.1, 0.38, rng);
    return buf;
  }
  const buf = makeBuffer(34);
  const startF = 920 + idx * 45;
  const endF = 490 + idx * 25;
  addToneBurst(buf, 0, 22, startF, endF, 5.2, 0.88);
  addBandpassNoise(buf, 0, 8, 1350 + idx * 90, 2.2, 0.32, rng);
  return buf;
}

function synthLaptop(kind, idx) {
  const rng = makeRng(4000 + idx * 211);
  if (kind === 'space') {
    const buf = makeBuffer(55);
    addBandpassNoise(buf, 0, 12, 2700, 1.5, 0.75, rng);
    addToneBurst(buf, 0, 30, 340, 230, 8, 0.75);
    addToneBurst(buf, 0, 20, 760, 620, 5.5, 0.38);
    return buf;
  }
  if (kind === 'enter') {
    const buf = makeBuffer(58);
    addBandpassNoise(buf, 0, 12, 3200, 1.6, 0.8, rng);
    addToneBurst(buf, 0, 32, 430, 280, 8.5, 0.78);
    addToneBurst(buf, 0, 22, 920, 760, 6, 0.42);
    return buf;
  }
  const buf = makeBuffer(44);
  addBandpassNoise(buf, 0, 10, 3600 + idx * 320, 1.7, 0.85, rng);
  addToneBurst(buf, 0, 24, 670 + idx * 55, 440, 6.2, 0.68);
  addToneBurst(buf, 0, 16, 1500 + idx * 90, 1200, 4.5, 0.3);
  return buf;
}

const PACKS = {
  typewriter: synthTypewriter,
  mechanical: synthMechanical,
  iphone: synthIphone,
  laptop: synthLaptop
};

const FILES = [
  { name: 'key1.wav', kind: 'key', idx: 0 },
  { name: 'key2.wav', kind: 'key', idx: 1 },
  { name: 'key3.wav', kind: 'key', idx: 2 },
  { name: 'space.wav', kind: 'space', idx: 3 },
  { name: 'enter.wav', kind: 'enter', idx: 4 }
];

let count = 0;
for (const [packName, synth] of Object.entries(PACKS)) {
  for (const spec of FILES) {
    const buf = synth(spec.kind, spec.idx);
    finalizeAndWriteWav(path.join(OUT_ROOT, packName, spec.name), buf);
    count += 1;
  }
}

console.log(`Generated ${count} WAV files in ${OUT_ROOT}`);
