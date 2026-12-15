import type { GameObjective } from './tutorial';

// @lat: [[operator-dashboard#Web client#Game logic#Quest ladder and unlocks]]
/** How many not-yet-done objectives are shown beyond the next one. */
const UPCOMING = 2;

export interface QuestLadder {
  readonly next?: GameObjective;
  readonly upcoming: readonly GameObjective[];
  readonly rest: readonly GameObjective[];
  readonly done: number;
  readonly total: number;
}

/**
 * Splits the objective list into the one thing to do next, a short teaser and
 * the rest. A new player can hold three goals in mind, not ten.
 */
export function questLadder(
  objectives: readonly GameObjective[],
): QuestLadder {
  const remaining = objectives.filter((entry) => !entry.done);
  const [next, ...others] = remaining;
  return {
    ...(next === undefined ? {} : { next }),
    upcoming: others.slice(0, UPCOMING),
    rest: others.slice(UPCOMING),
    done: objectives.length - remaining.length,
    total: objectives.length,
  };
}

export const PLAN_UNLOCK_DAY = 3;
export const PLAN_UNLOCK_ACTIONS = 3;

export interface UnlockInput {
  readonly day: number;
  readonly actions: number;
}

/** The plan tray is an advanced tool; it opens after a few chores or days. */
export function planUnlocked(input: UnlockInput): boolean {
  return input.day >= PLAN_UNLOCK_DAY || input.actions >= PLAN_UNLOCK_ACTIONS;
}

export function planUnlockHint(input: UnlockInput): string {
  if (planUnlocked(input)) return 'Batch several chores into one round.';
  return `Unlocks on day ${PLAN_UNLOCK_DAY} or after ${PLAN_UNLOCK_ACTIONS} chores. One chore at a time is fine until then.`;
}

export interface CoachInput {
  readonly day: number;
  readonly actions: number;
  readonly objectivesDone: number;
  readonly dismissed: boolean;
}

/** The first-day coach mark pointing at the recommended chore. */
export function coachVisible(input: CoachInput): boolean {
  return (
    !input.dismissed &&
    input.day <= 2 &&
    input.objectivesDone < 2 &&
    input.actions < 6
  );
}
