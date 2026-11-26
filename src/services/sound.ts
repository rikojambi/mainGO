let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, duration: number, gain: number, type: OscillatorType = 'sine') {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const vol = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.55, ac.currentTime + duration);
  vol.gain.setValueAtTime(gain, ac.currentTime);
  vol.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(vol).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration);
}

export function playStone(color: 1 | 2): void {
  tone(color === 1 ? 420 : 520, 0.09, 0.09, 'triangle');
}

export function playCapture(count: number): void {
  tone(220, 0.14, 0.07, 'square');
  if (count > 2) tone(330, 0.12, 0.05, 'square');
}

export function playUi(): void {
  tone(660, 0.05, 0.035);
}

export function playEnd(): void {
  tone(523, 0.18, 0.06);
  setTimeout(() => tone(784, 0.22, 0.06), 140);
}
