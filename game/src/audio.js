// All sounds are synthesized here with the Web Audio API. Nothing is loaded from a file
// or the network. Audio stays silent until the first click or key, which unlocks the context.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;
  let pad = null;
  let night = 0;
  let padGain = null;

  function unlock() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(context.destination);
    startPad();
  }

  function tone(frequency, duration, type, gainValue, attack, when) {
    if (!context || muted) return;
    const start = when ?? context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(gainValue, start + (attack ?? 0.02));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function startPad() {
    if (!context || pad) return;
    padGain = context.createGain();
    padGain.gain.value = 0.04;
    padGain.connect(master);
    const make = (frequency, type, detune) => {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      oscillator.connect(padGain);
      oscillator.start();
      return oscillator;
    };
    pad = [make(110, 'sine', 0), make(165, 'sine', 8), make(220, 'triangle', -6)];
  }

  function setNight(amount) {
    night = amount;
    if (!context || !padGain) return;
    const now = context.currentTime;
    padGain.gain.cancelScheduledValues(now);
    padGain.gain.linearRampToValueAtTime(0.03 + amount * 0.05, now + 0.4);
    if (pad) {
      pad[0].frequency.linearRampToValueAtTime(110 - amount * 24, now + 0.6);
      pad[2].frequency.linearRampToValueAtTime(220 - amount * 40, now + 0.6);
    }
  }

  return {
    unlock,
    muted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.22;
      return muted;
    },
    setNight,
    gather() {
      unlock();
      tone(660, 0.16, 'sine', 0.16, 0.01);
      tone(880, 0.22, 'triangle', 0.08, 0.02, context ? context.currentTime + 0.05 : 0);
    },
    build() {
      unlock();
      tone(180, 0.35, 'sawtooth', 0.1, 0.04);
      tone(420, 0.4, 'triangle', 0.12, 0.05, context ? context.currentTime + 0.08 : 0);
      tone(840, 0.5, 'sine', 0.08, 0.08, context ? context.currentTime + 0.16 : 0);
    },
    eat() {
      unlock();
      tone(392, 0.14, 'sine', 0.1, 0.01);
      tone(523, 0.18, 'sine', 0.08, 0.02, context ? context.currentTime + 0.08 : 0);
    },
    hurt() {
      unlock();
      tone(140, 0.28, 'sawtooth', 0.14, 0.005);
      tone(90, 0.32, 'square', 0.06, 0.005);
    },
    over() {
      unlock();
      tone(196, 0.6, 'sine', 0.12, 0.02);
      tone(146, 0.8, 'triangle', 0.1, 0.05, context ? context.currentTime + 0.15 : 0);
      tone(98, 1.1, 'sine', 0.1, 0.08, context ? context.currentTime + 0.3 : 0);
    },
    nightfall() {
      unlock();
      tone(246, 0.5, 'sine', 0.07, 0.1);
      tone(185, 0.7, 'triangle', 0.06, 0.12, context ? context.currentTime + 0.1 : 0);
    },
    dawn() {
      unlock();
      tone(523, 0.4, 'sine', 0.06, 0.1);
      tone(784, 0.55, 'triangle', 0.05, 0.12, context ? context.currentTime + 0.12 : 0);
    },
  };
}
