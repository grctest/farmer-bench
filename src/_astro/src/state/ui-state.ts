import { persistentAtom } from '@nanostores/persistent';

type Theme = 'light' | 'dark' | 'system';
type Density = 'comfortable' | 'compact';

function booleanCodec(initial: boolean) {
  return {
    encode: (value: boolean) => (value ? '1' : '0'),
    decode: (value: string) => (value === '' ? initial : value === '1'),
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

export const seedVisibilityStore = persistentAtom<boolean>(
  'farmbench:seed-visible',
  true,
  booleanCodec(true),
);
