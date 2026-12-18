// Tiny WebAudio voice: card snaps, hits and a win flourish, all
// synthesised so the game ships no audio files.

let context = null;

function ctx() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context?.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", gain = 0.08) {
  const audio = ctx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  const at = audio.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length);
}

export const sfx = {
  play() { tone(520, 0, 0.12, "triangle"); tone(780, 0.05, 0.14, "triangle"); },
  hit() { tone(140, 0, 0.18, "square", 0.05); tone(90, 0.02, 0.22, "sine", 0.1); },
  spell() { tone(880, 0, 0.2, "sine"); tone(1320, 0.08, 0.24, "sine", 0.06); },
  turn() { tone(392, 0, 0.14, "triangle"); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, "triangle", 0.09)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.36, "sine", 0.09)); },
};
