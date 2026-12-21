// @lat: [[web-client#Web client#Game logic#Onboarding card]]
export interface OnboardingCard {
  readonly title: string;
  readonly body: string;
  readonly bullets: readonly string[];
}

/**
 * One short welcome card instead of a tour. The rest is taught in context by
 * the coach mark, the quest ladder and the recommended chore.
 */
export const ONBOARDING_CARD: OnboardingCard = {
  title: 'You run the farm',
  body: 'Pick one chore at a time and the farm crew does the heavy lifting. There is no wrong first move - the farm tells you what it needs.',
  bullets: [
    'Day 1 starts in the morning - press Next phase to begin when you are ready.',
    'Start with the recommended chore in the action dock.',
    'Each chore uses one round; the pips in the top bar show what is left.',
    'Press Next phase when the work is done, or Rest to skip ahead.',
    'Sound is off by default - turn it on in Settings.',
  ],
};

const KEY_PREFIX = 'farmbench:game:onboarded:';

export function hasSeenOnboarding(sessionId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(`${KEY_PREFIX}${sessionId}`) === '1';
  } catch {
    return true;
  }
}

export function markOnboardingSeen(sessionId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${KEY_PREFIX}${sessionId}`, '1');
  } catch {
    // onboarding memory is a convenience; storage failure is non-fatal
  }
}
