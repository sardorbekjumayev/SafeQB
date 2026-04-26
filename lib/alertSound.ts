export function playSiren() {
  if (typeof window === "undefined") return;

  const AudioContextClass =
    window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextClass) return;

  const ctx = new AudioContextClass();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sawtooth";
  gain.gain.value = 0.12;

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  osc.frequency.setValueAtTime(650, now);
  osc.frequency.linearRampToValueAtTime(1300, now + 0.4);
  osc.frequency.linearRampToValueAtTime(650, now + 0.8);
  osc.frequency.linearRampToValueAtTime(1300, now + 1.2);

  osc.start();
  osc.stop(now + 1.6);
}
