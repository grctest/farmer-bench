export interface OnboardingStep {
  readonly title: string;
  readonly body: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    title: 'This is your farm',
    body: 'The map shows your fields, herds and buildings. Click anything on it to select it, then use the quick actions for that entity. The top bar shows the day, weather, cash, debt and rounds left.',
  },
  {
    title: 'Do a few chores',
    body: 'Pick a chore from the action dock. Each confirmed action (or plan) uses one round, so batch several chores into a plan when you can. Read the preview before you commit.',
  },
  {
    title: 'Read what happened',
    body: 'The journal records every result in plain language. Inbox holds answers from informational tools, and the Alerts and Deadlines tabs show what needs attention.',
  },
  {
    title: 'When you need more',
    body: 'Office is your record book, market board and domain workspace. Shop buys seed, animals and equipment. More tools exposes every remaining tool. Advance the phase when the work is done.',
  },
];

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
