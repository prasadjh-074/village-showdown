// Short synthesized cues. No downloads or autoplay and no sample files.
export class Sound {
  constructor() {
    this.on = true;
    try {
      this.on = localStorage.getItem('showdown.sound') !== '0';
    } catch {}
  }
  start() {
    if (!this.on) return;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.32;
        this.bus.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch {}
  }
  toggle() {
    this.on = !this.on;
    try {
      localStorage.setItem('showdown.sound', Number(this.on));
    } catch {}
    if (!this.on) {
      this.stop();
      return;
    }
    this.start();
    this.cue('unmute');
  }
  stop() {
    if (this.bus) {
      this.bus.disconnect();
      this.bus = this.ctx.createGain();
      this.bus.gain.value = 0.32;
      this.bus.connect(this.ctx.destination);
    }
  }
  note(hz, offset, length, type = 'square', power = 0.17, end = hz) {
    const context = this.ctx;
    if (!context || !this.on) return;
    const osc = context.createOscillator(),
      level = context.createGain();
    const at = context.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + length * 0.84);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(power, at + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(level).connect(this.bus);
    osc.start(at);
    osc.stop(at + length + 0.012);
  }
  cue(key) {
    if (!this.ctx || !this.on) return;
    const melody = (tones, spacing, length = 0.22, type = 'square', power = 0.145) =>
      tones.forEach((n, i) => this.note(n, i * spacing, length, type, power));
    switch (key) {
      case 'reset':
        melody([520, 390, 520], 0.05, 0.13, 'triangle', 0.33);
        break;
      case 'unmute':
        melody([440, 659], 0.057);
        break;
      case 0:
      case 1:
      case 2:
        this.note(168 + 38 * key, 0, 0.142, 'triangle', 0.52, 66);
        this.note([330, 392, 494][key], 0.012, 0.108, 'square', 0.135);
        break;
      case 3:
        this.note(143, 0.002, 0.132, 'triangle', 0.43, 390);
        melody([587, 784], 0.042);
        break;
      case 'won':
        melody([523, 659, 784, 1046], 0.064, 0.34);
        this.note(261, 0, 0.46, 'triangle', 0.25);
        break;
      case 'lost':
        melody([330, 294, 220], 0.105, 0.3, 'triangle', 0.42);
        this.note(233, 0.15, 0.35, 'square', 0.12, 148);
        break;
      case 'draw':
        melody([466, 466], 0.115, 0.172, 'triangle', 0.36);
        break;
      case 'champion':
        melody([523, 659, 784, 1046, 784, 1046, 1318, 1568], 0.095, 0.46);
        melody([261, 330, 392, 523], 0.19, 0.37, 'triangle', 0.37);
        break;
      case 'runner':
        melody([392, 330, 294, 261], 0.17, 0.36, 'triangle', 0.4);
        break;
      case 'hmm':
        this.note(198, 0, 0.24, 'triangle', 0.22, 251);
        this.note(237, 0.12, 0.23, 'triangle', 0.18, 155);
        break;
    }
  }
}
