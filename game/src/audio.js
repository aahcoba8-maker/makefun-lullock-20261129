// audio.js — Lullock's whole soundtrack, synthesized in the browser: a soft pad
// that hums under the night, a chime when a moon settles, a swell for breathing.
// No audio files, no network. Everything is guarded: in a silent browser (a
// headless screenshot run) every call is a quiet no-op.

import { VOLUME_START, VOLUME_END } from './config.js';

export function createAudio() {
  const state = {
    context: null,
    master: null,
    padNodes: null,
    muted: false,
    settledCount: 0,
    started: false,
  };

  function ensureContext() {
    if (state.context) return state.context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    try {
      state.context = new AudioContext();
      state.master = state.context.createGain();
      state.master.gain.value = 0;
      state.master.connect(state.context.destination);
    } catch (err) {
      state.context = null;
    }
    return state.context;
  }

  function masterVolume() {
    if (state.muted) return 0;
    const progress = state.settledCount / 8;
    return VOLUME_START + (VOLUME_END - VOLUME_START) * progress;
  }

  function applyMasterVolume() {
    if (!state.context || !state.master) return;
    const target = masterVolume();
    state.master.gain.setTargetAtTime(target, state.context.currentTime, 0.8);
  }

  // The pad: two detuned sines through a low pass, started once on first input.
  function startPad() {
    const ctx = ensureContext();
    if (!ctx || state.started) return;
    state.started = true;
    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.5;
      filter.connect(padGain);
      padGain.connect(state.master);
      const voices = [110.0, 164.81, 220.0];
      state.padNodes = voices.map((frequency, index) => {
        const osc = ctx.createOscillator();
        osc.type = index === 2 ? 'triangle' : 'sine';
        osc.frequency.value = frequency;
        osc.detune.value = index === 1 ? 4 : -3;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = index === 2 ? 0.12 : 0.22;
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        return osc;
      });
      applyMasterVolume();
    } catch (err) {
      state.started = false;
    }
  }

  function chime() {
    const ctx = ensureContext();
    if (!ctx || !state.started) return;
    try {
      const now = ctx.currentTime;
      [660.0, 990.0].forEach((frequency, index) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now + index * 0.08);
        gain.gain.linearRampToValueAtTime(0.22, now + index * 0.08 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.08 + 1.6);
        osc.connect(gain);
        gain.connect(state.master);
        osc.start(now + index * 0.08);
        osc.stop(now + index * 0.08 + 1.8);
      });
    } catch (err) {
      // A missed chime is never worth breaking the game over.
    }
  }

  // A slow swell that follows the breathing orb: up while breathing in, down out.
  function breathSwell(rising) {
    const ctx = ensureContext();
    if (!ctx || !state.started) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 220.0;
      const gain = ctx.createGain();
      const duration = rising ? 4 : 6;
      gain.gain.setValueAtTime(rising ? 0.02 : 0.16, now);
      gain.gain.linearRampToValueAtTime(rising ? 0.16 : 0.02, now + duration);
      osc.connect(gain);
      gain.connect(state.master);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    } catch (err) {
      // Silence is acceptable; the visuals carry the cue alone.
    }
  }

  return {
    // Call on the first pointer or key interaction (browsers require a gesture).
    unlock() {
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      startPad();
    },
    setSettled(count) {
      state.settledCount = count;
      applyMasterVolume();
    },
    chime,
    breathSwell,
    toggleMute() {
      state.muted = !state.muted;
      applyMasterVolume();
      return state.muted;
    },
    get muted() {
      return state.muted;
    },
  };
}
