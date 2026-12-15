// @lat: [[operator-dashboard#Web client#Game logic#Phase styling]]
const PHASE_GRADIENTS: Readonly<Record<string, string>> = {
  morning:
    'from-amber-200/70 to-sky-200/50 dark:from-amber-900/30 dark:to-sky-900/20',
  afternoon:
    'from-amber-300/60 to-orange-200/40 dark:from-amber-800/30 dark:to-orange-900/20',
  evening:
    'from-orange-300/60 to-rose-300/40 dark:from-orange-900/30 dark:to-rose-900/20',
  night:
    'from-indigo-300/40 to-slate-400/30 dark:from-indigo-900/30 dark:to-slate-800/30',
  reflection:
    'from-violet-300/40 to-indigo-300/30 dark:from-violet-900/30 dark:to-indigo-900/20',
};

export const DAY_PHASES = [
  'morning',
  'afternoon',
  'evening',
  'night',
] as const;

export function phaseGradient(phase: string): string {
  return PHASE_GRADIENTS[phase] ?? 'from-muted to-background';
}

const PHASE_GLYPHS: Readonly<Record<string, string>> = {
  morning: '☀',
  afternoon: '☀',
  evening: '☾',
  night: '☾',
};

export function phaseGlyph(phase: string): string {
  return PHASE_GLYPHS[phase] ?? '·';
}

const SEASON_WORDS: Readonly<Record<string, string>> = {
  MAM: 'Spring',
  JJA: 'Summer',
  SON: 'Fall',
  DJF: 'Winter',
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  autumn: 'Fall',
  winter: 'Winter',
};

/**
 * Words for a season, whether the engine sends a season name or its
 * meteorological code (`MAM`). Unknown text passes through unchanged.
 */
export function seasonLabel(season: string | undefined): string | undefined {
  if (season === undefined) return undefined;
  return (
    SEASON_WORDS[season] ?? SEASON_WORDS[season.toLowerCase()] ?? season
  );
}
