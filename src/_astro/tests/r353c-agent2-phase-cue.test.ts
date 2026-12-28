/** Round-353c agent-2 sweep: advancing the boundary plays the phase cue. */
import { describe, expect, test } from 'bun:test';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['localStorage'] = window.localStorage;

const { soundStore } = await import('../src/state/ui-state.ts');
const { playSfx } = await import('../src/lib/sfx.ts');

describe('phase boundary cue', () => {
  test('plays a two-note phase cue when sound is enabled', () => {
    let oscillators = 0;
    (
      window as unknown as { AudioContext: unknown }
    ).AudioContext = class {
      readonly state = 'running';
      readonly currentTime = 0;
      readonly destination = {};
      createOscillator() {
        oscillators += 1;
        return {
          type: '',
          frequency: { value: 0 },
          connect(node: unknown) {
            return node;
          },
          start() {},
          stop() {},
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
          },
          connect(node: unknown) {
            return node;
          },
        };
      }
    };
    const previous = soundStore.get();
    soundStore.set(true);
    try {
      playSfx('phase');
    } finally {
      soundStore.set(previous);
    }
    expect(oscillators).toBe(2);
  });
});
