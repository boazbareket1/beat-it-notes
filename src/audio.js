// Web Audio engine: "בום" (bass drum on the table), "טאק" (clap), click, rest.

import kickUrl from "../assets/samples/kick.mp3";
import snareUrl from "../assets/samples/snare.mp3";

let ctx = null;
let noiseBuf = null;
const bufs = { kick: null, snare: null }; // decoded recorded samples (synth is the fallback)
let bpm = 100;
let vol = 0.8;
let timers = [];

function loadBuf(url, key) {
  fetch(url)
    .then((r) => r.arrayBuffer())
    .then((ab) => ctx.decodeAudioData(ab))
    .then((b) => { bufs[key] = b; })
    .catch(() => {});
}

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    loadBuf(kickUrl, "kick");
    loadBuf(snareUrl, "snare");
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function getNoise() {
  if (!noiseBuf) {
    const c = getCtx();
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.2), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function playBuf(buf, t, gain) {
  const c = getCtx();
  const src = c.createBufferSource();
  const g = c.createGain();
  src.buffer = buf;
  g.gain.value = gain;
  src.connect(g);
  g.connect(c.destination);
  src.start(t);
}

function boom(t) {
  if (bufs.kick) return playBuf(bufs.kick, t, vol);
  const c = getCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.connect(g);
  g.connect(c.destination);
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(0.01, t + 0.4);
  g.gain.setValueAtTime(vol * 0.8, t);
  g.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
  o.start(t);
  o.stop(t + 0.4);
}

function tak(t) {
  if (bufs.snare) return playBuf(bufs.snare, t, vol);
  const c = getCtx();
  const src = c.createBufferSource();
  src.buffer = getNoise();
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1000;
  const g = c.createGain();
  g.gain.setValueAtTime(vol * 0.8, t);
  g.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
  src.connect(hp);
  hp.connect(g);
  g.connect(c.destination);
  src.start(t);
  src.stop(t + 0.1);
}

function click(t, accent) {
  const c = getCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.connect(g);
  g.connect(c.destination);
  o.frequency.value = accent ? 1200 : 900;
  g.gain.setValueAtTime(vol * 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
  o.start(t);
  o.stop(t + 0.05);
}

// Where each hit falls inside the beat (0 = on the beat, 0.5 = halfway).
const HITS = {
  quarter: [0],
  eighths: [0, 1 / 2],
  triplet: [0, 1 / 3, 2 / 3],
  sixteenths: [0, 1 / 4, 1 / 2, 3 / 4],
  sixteenthsEighth: [0, 1 / 4, 1 / 2],
  eighthSixteenths: [0, 1 / 2, 3 / 4],
};

// Plays the sound of one bar-slot, spread evenly across its beat.
function hitSlot(type, t) {
  const [kind, dir] = type.split("_");
  const offs = HITS[kind];
  if (!offs || dir === undefined) return;
  const beat = 60 / bpm;
  const hit = dir === "down" ? boom : tak;
  offs.forEach((o) => hit(t + o * beat));
}

export function playOnce(type) {
  getCtx();
  stop();
  if (type !== "rest") hitSlot(type, getCtx().currentTime + 0.05);
}

// Count-in (4 clicks) followed by the 4 slots of the bar.
// onTick(index, phase) with phase "count" | "pat". onDone() at the end.
export function playBar(pattern, onTick, onDone) {
  stop();
  const c = getCtx();
  const beat = 60 / bpm;
  const start = c.currentTime + 0.1;
  for (let i = 0; i < 4; i++) click(start + i * beat, i === 0);
  const patStart = start + 4 * beat;
  pattern.forEach((type, i) => {
    click(patStart + i * beat, i === 0);
    hitSlot(type, patStart + i * beat);
  });
  for (let i = 0; i < 4; i++)
    timers.push(setTimeout(() => onTick?.(i, "count"), (i * beat) * 1000 + 80));
  for (let i = 0; i < 4; i++)
    timers.push(setTimeout(() => onTick?.(i, "pat"), ((4 + i) * beat) * 1000 + 80));
  timers.push(setTimeout(() => { timers = []; onDone?.(); }, (8 * beat) * 1000 + 300));
}

// Plays a free sequence of cards, one card per beat (used by the card lab).
// onTick(index) fires as each card sounds. onDone() at the end.
export function playSequence(types, onTick, onDone) {
  stop();
  const c = getCtx();
  const beat = 60 / bpm;
  const start = c.currentTime + 0.1;
  types.forEach((t, i) => hitSlot(t, start + i * beat));
  types.forEach((_, i) => timers.push(setTimeout(() => onTick?.(i), i * beat * 1000)));
  timers.push(setTimeout(() => { timers = []; onDone?.(); }, types.length * beat * 1000 + 250));
}

export function stop() {
  timers.forEach(clearTimeout);
  timers = [];
}

export function setBpm(v) { bpm = v; }
export function setVol(v) { vol = v; }
