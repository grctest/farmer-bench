import { soundStore } from '@/state/ui-state';

// @lat: [[web-client#Web client#API client and state#Shared helpers#Formatting and media helpers]]
export type SfxKind = 'success' | 'failure' | 'milestone' | 'click' | 'phase';

interface Note {
  readonly hz: number;
  readonly atMs: number;
  readonly ms: number;
}

const NOTES: Record<SfxKind, readonly Note[]> = {
  success: [
    { hz: 523.25, atMs: 0, ms: 90 },
    { hz: 783.99, atMs: 90, ms: 150 },
  ],
  failure: [
    { hz: 220, atMs: 0, ms: 150 },
    { hz: 174.61, atMs: 140, ms: 220 },
  ],
  milestone: [
    { hz: 523.25, atMs: 0, ms: 90 },
    { hz: 659.25, atMs: 90, ms: 90 },
    { hz: 783.99, atMs: 180, ms: 90 },
    { hz: 1046.5, atMs: 270, ms: 240 },
  ],
  click: [{ hz: 660, atMs: 0, ms: 40 }],
  phase: [
    { hz: 440, atMs: 0, ms: 70 },
    { hz: 587.33, atMs: 70, ms: 90 },
  ],
};

let audio: AudioContext | undefined;

function audioContext(): AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (Ctor === undefined) return undefined;
  audio ??= new Ctor();
  return audio;
}

/**
 * Plays a short synthesized cue when sound is enabled. Opt-in: the default
 * setting is off, so this is a no-op until the player turns it on. No asset
 * files and no autoplay - a cue only runs after a player action.
 */
export function playSfx(kind: SfxKind): void {
  if (!soundStore.get()) return;
  const context = audioContext();
  if (context === undefined) return;
  if (context.state === 'suspended') void context.resume();
  const start = context.currentTime;
  for (const note of NOTES[kind]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = note.hz;
    const begin = start + note.atMs / 1000;
    const end = begin + note.ms / 1000;
    gain.gain.setValueAtTime(0.0001, begin);
    gain.gain.exponentialRampToValueAtTime(0.07, begin + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(begin);
    oscillator.stop(end + 0.02);
  }
}
