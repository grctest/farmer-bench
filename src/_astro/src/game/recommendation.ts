import type { GameSuggestion } from './suggestions';
import type { GameObjective } from './tutorial';
import type { GameActionView } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Recommended chore]]
export interface Recommendation {
  readonly action: GameActionView;
  readonly reason: string;
}

/** Most rewarding first when no suggestion or quest points anywhere. */
const PREFERRED_TOOLS: readonly RegExp[] = [
  /^harvest_/,
  /^plant_/,
  /^manage_livestock/,
  /^feed_/,
  /^water_/,
  /^collect_/,
  /^sell_/,
  /^scout_/,
];

function firstAvailable(
  actions: readonly GameActionView[],
): GameActionView | undefined {
  const open = actions.filter(
    (action) => action.available && action.verb !== 'advance',
  );
  for (const pattern of PREFERRED_TOOLS) {
    const match = open.find((action) => pattern.test(action.toolName));
    if (match !== undefined) return match;
  }
  return open[0];
}

/**
 * One chore to lead with, always if the farm can do anything at all. The
 * chain is suggestion -> next quest -> a sensible first action -> moving the
 * clock, so the hero never silently disappears.
 */
export function pickRecommendation(input: {
  readonly suggestions: readonly GameSuggestion[];
  readonly actions: readonly GameActionView[];
  readonly nextObjective?: GameObjective;
}): Recommendation | undefined {
  for (const suggestion of input.suggestions) {
    if (suggestion.actionId === undefined) continue;
    const action = input.actions.find(
      (entry) => entry.id === suggestion.actionId,
    );
    if (action !== undefined && action.available) {
      return { action, reason: suggestion.reason };
    }
  }
  const next = input.nextObjective;
  if (next?.actionId !== undefined) {
    const action = input.actions.find((entry) => entry.id === next.actionId);
    if (action !== undefined && action.available) {
      return {
        action,
        reason: `Next quest: ${next.label}. ${next.hint}`,
      };
    }
  }
  const fallback = firstAvailable(input.actions);
  if (fallback !== undefined) {
    return {
      action: fallback,
      reason: 'A good next step while nothing urgent is waiting.',
    };
  }
  const advance = input.actions.find(
    (action) => action.verb === 'advance' && action.available,
  );
  if (advance !== undefined) {
    return {
      action: advance,
      reason: 'Nothing is waiting on you - move the clock.',
    };
  }
  return undefined;
}
