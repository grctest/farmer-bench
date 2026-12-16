import { match } from 'ts-pattern';

// @lat: [[web-client#Web client#Game logic#Feedback juice]]
export type JuiceMode = 'guided' | 'manual' | 'ai';
export type JuiceLevel = 0 | 1 | 2 | 3;

/**
 * Feedback intensity policy: Guided Farm defaults to 2, milestones reach 3,
 * Manual is a quiet expert mode at 1, and the AI cockpit stays at 0-1.
 */
export function juiceLevel(mode: JuiceMode, milestone = false): JuiceLevel {
  return match(mode)
    .with('ai', () => (milestone ? 1 : 0))
    .with('manual', () => (milestone ? 2 : 1))
    .otherwise(() => (milestone ? 3 : 2));
}

export function juiceClass(
  level: JuiceLevel,
  kind: 'enter' | 'attention' | 'celebrate',
): string | undefined {
  return match({ level, kind })
    .when(
      ({ level: current }) => current <= 0,
      () => undefined,
    )
    .with({ kind: 'celebrate' }, ({ level: current }) =>
      current >= 3 ? 'fb-rise' : undefined,
    )
    .with({ kind: 'attention' }, ({ level: current }) =>
      current >= 2 ? 'fb-pulse-dot' : undefined,
    )
    .otherwise(() => 'fb-rise');
}
