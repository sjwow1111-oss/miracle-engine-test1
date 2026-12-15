// Optional soundscape made entirely in Web Audio. Created on a user gesture
// to preserve silent startup on phones, and independent of the render rate.
export class Ambience {
  private context?: AudioContext;
  private enabled = false;
  private paused = true;
  private noise!: AudioBuffer;
  private master!: GainNode;
  private wind!: BiquadFilterNode;
  private nextCall = 0;
  private outside = false;

  private setup() {
    const c = (this.context = new AudioContext());
    this.master = c.createGain();
    this.master.gain.value = 0.33;
    this.master.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = c.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    this.wind = c.createBiquadFilter();
    this.wind.type = "lowpass";
    this.wind.frequency.value = 117;
    this.wind.Q.value = -4;
    const swell = c.createOscillator();
    swell.frequency.value = 0.093;
    const depth = c.createGain();
    depth.gain.value = 36;
    swell.connect(depth).connect(this.wind.frequency);
    swell.start();
    source.connect(this.wind).connect(this.master);
    source.start();
  }

  setEnabled(value: boolean) {
    if (value && !this.context) this.setup();
    this.enabled = value;
    this.pause(this.paused);
  }

  pause(value: boolean) {
    this.paused = value;
    const c = this.context;
    if (!c) return;
    if (this.enabled && !value) {
      void c.resume();
      this.nextCall = c.currentTime + 1.2;
    } else void c.suspend();
  }

  private note(
    time: number,
    hz: number,
    end: number,
    volume: number,
    length: number,
  ) {
    const c = this.context!;
    const wave = c.createOscillator();
    const gain = c.createGain();
    wave.frequency.setValueAtTime(hz, time);
    wave.frequency.exponentialRampToValueAtTime(end, time + length);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    wave.connect(gain).connect(this.master);
    wave.start(time);
    wave.stop(time + length + 0.01);
  }

  step = (outside: boolean) => {
    const c = this.context;
    if (!c || !this.enabled || this.paused) return;
    const t = c.currentTime;
    const source = c.createBufferSource();
    source.buffer = this.noise;
    const ground = c.createBiquadFilter();
    ground.type = "lowpass";
    ground.frequency.value = (outside ? 1420 : 630) * (1 + 0.4 * Math.random());
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.36, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    source.connect(ground).connect(gain).connect(this.master);
    source.start(t, Math.random() * 3, 0.25);
    this.note(t, 125 + Math.random() * 25, 48, 0.112, 0.173);
    if (!outside) this.note(t + 0.109, 91, 52, 0.034, 0.385);
  };

  update(x: number, z: number) {
    const c = this.context;
    if (!c || !this.enabled || this.paused) return;
    const outside = z < -24 || Math.abs(x) > 11 || z > 16;
    const t = c.currentTime;
    if (this.outside !== outside) {
      this.wind.frequency.setTargetAtTime(outside ? 620 : 117, t, 0.57);
      this.outside = outside;
      this.nextCall = t + 0.82;
    }
    if (t < this.nextCall) return;
    if (outside) {
      const f = 2350 + Math.random() * 960;
      for (let i = 0; i < 3; i++) {
        this.note(t + i * 0.157, f, f * (i === 1 ? 0.67 : 1.48), 0.043, 0.137);
      }
      this.nextCall = t + 2.1 + Math.random() * 6;
    } else {
      const f = 615 + Math.random() * 680;
      // A drop and two subdued returns from the opposite wall.
      for (let i = 0; i < 3; i++) {
        this.note(
          t + i * 0.127,
          f,
          f * 1.56,
          0.067 * 0.37 ** i,
          0.129 + i * 0.117,
        );
      }
      this.nextCall = t + 4.5 + Math.random() * 7;
    }
  }
  dispose() {
    void this.context?.close();
  }
}
