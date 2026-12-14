// "Past Curfew" — 16 bars at 112 BPM. Render once so the beat never depends
// on a JavaScript timer, even while scrolling through the screenshots.
function soundtrack(context) {
  const rate = 24000;
  const eighth = 60 / 112 / 2;
  const buffer = context.createBuffer(1, Math.round(rate * eighth * 128), rate);
  const mix = buffer.getChannelData(0);
  const tau = Math.PI * 2;

  // Root, third, fifth and colour tone in MIDI pitches.
  const chords = [
    [38, 41, 45, 48], [34, 38, 41, 45], [41, 45, 48, 52], [36, 40, 43, 50],
    [38, 41, 45, 48], [34, 38, 41, 45], [31, 34, 38, 41], [33, 37, 40, 43],
  ];
  const melody = [
    [69, 0, 72, 74, 0, 77, 76, 72], [74, 0, 0, 69, 0, 65, 0, 0],
    [69, 0, 72, 76, 0, 77, 76, 72], [67, 0, 0, 64, 0, 67, 0, 0],
    [69, 0, 72, 74, 0, 77, 0, 81], [79, 0, 77, 74, 0, 69, 0, 0],
    [70, 0, 74, 77, 0, 76, 74, 70], [73, 0, 0, 69, 0, 0, 0, 0],
  ];

  const voices = new Map();
  function synth(key, beats, lead) {
    const id = [key, beats, lead].join('/');
    if (voices.has(id)) return voices.get(id);
    const length = Math.round(beats * eighth * rate);
    const frequency = 440 * 2 ** ((key - 69) / 12);
    const samples = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const phase = tau * frequency * i / rate;
      const envelope = Math.min(1, i / 135) * (1 - i / length) ** 2;
      const wave = Math.sin(phase) + 0.29 * Math.sin(3 * phase)
        + (lead ? 0.5 * Math.sin(phase * 1.004) : 0.35 * Math.sin(2 * phase));
      samples[i] = wave * envelope;
    }
    voices.set(id, samples);
    return samples;
  }

  function note(step, key, beats, volume, lead = false) {
    const samples = synth(key, beats, lead);
    const start = Math.round(step * eighth * rate);
    const echo = Math.round(1.5 * eighth * rate);
    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i] * volume;
      mix[(start + i) % mix.length] += sample;
      if (lead) mix[(start + i + echo) % mix.length] += sample * 0.23;
    }
  }

  function drums(step) {
    const start = Math.round(step * eighth * rate);
    const snare = step % 4 === 2;
    let last = 0;
    for (let i = 0; i < 0.19 * rate; i++) {
      const t = i / rate;
      const noise = Math.random() * 2 - 1;
      const hat = (noise - last) * Math.exp(-t * 82) * (step % 2 ? 0.016 : 0.008);
      last = noise;
      const kick = Math.sin(tau * (54 * t + 2.1 * (1 - Math.exp(-t * 55))));
      const drum = snare ? noise * 0.045 + Math.sin(tau * 180 * t) * 0.05 : kick * 0.14;
      mix[start + i] += hat + (step % 2 ? 0 : drum * Math.exp(-t * 24));
    }
  }

  for (let step = 0; step < 128; step++) {
    const bar = Math.floor(step / 8) % 8;
    const beat = step % 8;
    const chord = chords[bar];
    const bass = [0, 12, 0, 7, 0, 0, 12, 7][beat];
    const arp = [0, 2, 1, 3, 2, 1, 3, 2][beat];
    const hook = melody[bar][beat];
    note(step, chord[0] + bass, 0.92, beat % 2 ? 0.044 : 0.091);
    note(step, chord[arp] + 24, 1.1, beat % 2 ? 0.033 : 0.018);
    if (hook) note(step, hook, melody[bar][beat + 1] === 0 ? 2.1 : 1.25, 0.045, true);
    if (step >= 64 && hook && beat === 0) note(step, hook + 12, 1.5, 0.017);
    drums(step);
  }
  return buffer;
}

let context;
let track;
let playing;
let musicLevel = 1;

export function duckMusic(speaking) {
  musicLevel = speaking ? 0.18 : 1;
  if (playing) {
    playing.gain.gain.setTargetAtTime(musicLevel, context.currentTime, speaking ? 0.04 : 0.16);
  }
}

function stop() {
  if (!playing) return;
  const { source, gain } = playing;
  playing = undefined;
  if (context.state !== 'running') {
    source.stop();
    gain.disconnect();
    return;
  }
  const end = context.currentTime + 0.025;
  gain.gain.cancelScheduledValues(context.currentTime);
  gain.gain.setValueAtTime(gain.gain.value, context.currentTime);
  gain.gain.linearRampToValueAtTime(0, end);
  source.onended = () => {
    gain.disconnect();
    if (!playing) context.suspend().catch(() => {});
  };
  source.stop(end);
}

export async function setMusic(enabled) {
  if (!enabled) return stop();
  if (playing) return;
  context ??= new AudioContext();
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = musicLevel;
  track ??= soundtrack(context);
  source.buffer = track;
  source.loop = true;
  source.connect(gain);
  gain.connect(context.destination);
  source.start();
  playing = { source, gain };
  let timeout;
  try {
    if (document.hidden) return await context.suspend();
    // Some autoplay policies leave resume() pending instead of rejecting.
    await Promise.race([
      context.resume(),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Audio unavailable')), 2500);
      }),
    ]);
  } catch (error) {
    if (playing?.source !== source) return;
    stop();
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

document.addEventListener('visibilitychange', () => {
  if (playing) {
    const change = document.hidden ? context.suspend() : context.resume();
    change.catch(() => {});
  }
});
