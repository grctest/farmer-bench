import { persistentAtom } from '@nanostores/persistent';
import { isString } from 'remeda';
import type { JsonValue } from 'type-fest';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Persisted UI preferences]]
type Theme = 'light' | 'dark' | 'system';
export type LaunchMode = 'none' | 'human' | 'ai' | 'game';
type Density = 'comfortable' | 'compact';

function booleanCodec(initial: boolean) {
  return {
    encode: (value: boolean) => (value ? '1' : '0'),
    decode: (value: string) => (value === '' ? initial : value === '1'),
  };
}

function stringArrayCodec() {
  return {
    encode: (value: readonly string[]) => JSON.stringify(value),
    decode: (value: string) => {
      try {
        const parsed: JsonValue = JSON.parse(value);
        return Array.isArray(parsed) ? parsed.filter(isString) : [];
      } catch {
        return [];
      }
    },
  };
}

function enumCodec<T extends string>(initial: T, allowed: readonly T[]) {
  return {
    encode: (value: T) => value,
    decode: (value: string) =>
      allowed.includes(value as T) ? (value as T) : initial,
  };
}

export const themeStore = persistentAtom<Theme>('farmbench:theme', 'system', {
  ...enumCodec<Theme>('system', ['light', 'dark', 'system']),
});

export const densityStore = persistentAtom<Density>(
  'farmbench:density',
  'comfortable',
  { ...enumCodec<Density>('comfortable', ['comfortable', 'compact']) },
);

export const eventRailStore = persistentAtom<boolean>(
  'farmbench:event-rail',
  true,
  booleanCodec(true),
);

// Hidden by default: a withheld seed is only withheld if the header does not
// print it, and the Settings toggle can still opt in.
export const seedVisibilityStore = persistentAtom<boolean>(
  'farmbench:seed-visible',
  false,
  booleanCodec(false),
);

export const lastModeStore = persistentAtom<LaunchMode>(
  'farmbench:last-mode',
  'none',
  { ...enumCodec<LaunchMode>('none', ['none', 'human', 'ai', 'game']) },
);

export const devModeStore = persistentAtom<boolean>(
  'farmbench:dev-mode',
  false,
  booleanCodec(false),
);

export const favoriteToolsStore = persistentAtom<string[]>(
  'farmbench:favorite-tools',
  [],
  stringArrayCodec(),
);

export const recentToolsStore = persistentAtom<string[]>(
  'farmbench:recent-tools',
  [],
  stringArrayCodec(),
);

export const soundStore = persistentAtom<boolean>(
  'farmbench:sound',
  false,
  booleanCodec(false),
);

export const reduceMotionStore = persistentAtom<boolean>(
  'farmbench:reduce-motion',
  false,
  booleanCodec(false),
);
