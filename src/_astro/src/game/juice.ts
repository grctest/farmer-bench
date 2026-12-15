// @lat: [[operator-dashboard#Web client#Game logic#Feedback juice]]
export type JuiceMode = 'guided' | 'manual' | 'ai';
export type JuiceLevel = 0 | 1 | 2 | 3;

/**
 * Feedback intensity policy: Guided Farm defaults to 2, milestones reach 3,
 * Manual is a quiet expert mode at 1, and the AI cockpit stays at 0-1.
 */
export function juiceLevel(mode: JuiceMode, milestone = false): JuiceLevel {
  if (mode === 'ai') return milestone ? 1 : 0;
  if (mode === 'manual') return milestone ? 2 : 1;
  return milestone ? 3 : 2;
}

export function juiceClass(
  level: JuiceLevel,
  kind: 'enter' | 'attention' | 'celebrate',
): string | undefined {
  if (level <= 0) return undefined;
  if (kind === 'celebrate') return level >= 3 ? 'fb-rise' : undefined;
  if (kind === 'attention') return level >= 2 ? 'fb-pulse-dot' : undefined;
  return 'fb-rise';
}
