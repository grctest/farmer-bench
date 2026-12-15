import type { GameActionGroup } from './action-catalog';
import type { GameActionView, GameVerb } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Action intents]]
/**
 * Player intents: what the player is trying to accomplish, as opposed to the
 * engine's verb taxonomy. The verb stays visible as a sub-label so the screen
 * never hides what the engine actually did.
 */
export type ActionIntentId =
  | 'field'
  | 'herd'
  | 'business'
  | 'people'
  | 'time';

export interface ActionIntent {
  readonly id: ActionIntentId;
  readonly label: string;
  /** One line under the group title, in player voice. */
  readonly blurb: string;
}

export const ACTION_INTENTS: readonly ActionIntent[] = [
  {
    id: 'field',
    label: 'This field',
    blurb: 'Plant, tend, scout and harvest the land.',
  },
  {
    id: 'herd',
    label: 'This herd',
    blurb: 'Feed, water, treat and breed the animals.',
  },
  {
    id: 'business',
    label: 'Run the business',
    blurb: 'Buy, sell, store, contract and finance.',
  },
  {
    id: 'people',
    label: 'People and machines',
    blurb: 'Crew, training, repairs and equipment.',
  },
  {
    id: 'time',
    label: 'Move the clock',
    blurb: 'Finish the phase or skip ahead.',
  },
];

const INTENT_BY_VERB: Readonly<Record<GameVerb, ActionIntentId>> = {
  crops: 'field',
  forage: 'field',
  animals: 'herd',
  market: 'business',
  people: 'people',
  advance: 'time',
  specialist: 'business',
};

export function intentOfVerb(verb: string): ActionIntentId {
  return INTENT_BY_VERB[verb as GameVerb] ?? 'business';
}

const BUSINESS_INTENT: ActionIntent = {
  id: 'business',
  label: 'Run the business',
  blurb: 'Buy, sell, store, contract and finance.',
};

export function intentById(id: ActionIntentId): ActionIntent {
  return ACTION_INTENTS.find((entry) => entry.id === id) ?? BUSINESS_INTENT;
}

export interface IntentGroup {
  readonly intent: ActionIntent;
  readonly actions: readonly GameActionView[];
}

/**
 * Regroups verb groups under intents. Groups keep their original order inside
 * an intent, so the engine's verb ordering is never lost, only nested.
 */
export function groupActionsByIntent(
  groups: readonly GameActionGroup[],
): IntentGroup[] {
  const byIntent = new Map<ActionIntentId, GameActionView[]>();
  for (const group of groups) {
    const intent = intentOfVerb(group.verb);
    const list = byIntent.get(intent) ?? [];
    list.push(...group.actions);
    byIntent.set(intent, list);
  }
  return ACTION_INTENTS.filter((intent) => byIntent.has(intent.id)).map(
    (intent) => ({ intent, actions: byIntent.get(intent.id) ?? [] }),
  );
}

/** First sentence of a description, bounded, for a chip's consequence line. */
export function consequenceLine(description: string): string {
  const text = description.trim();
  if (text.length === 0) return '';
  const stop = text.search(/[.!?](\s|$)/);
  const sentence = stop === -1 ? text : text.slice(0, stop + 1);
  return sentence.length > 110 ? `${sentence.slice(0, 107)}...` : sentence;
}

/**
 * The cost line a chip can honestly show. The engine publishes no flat cash
 * price per action, so the chip names the round cost and, when the action has
 * priced inputs, says the price arrives in the preview instead of inventing it.
 */
export function costLine(action: GameActionView): string {
  const priced = action.inputs.some(
    (input) =>
      input.kind === 'number' &&
      /cents|price|cost|money|amount|budget/i.test(input.key),
  );
  return priced ? '1 round · priced in preview' : '1 round';
}

/** Short verb tag for a chip, e.g. `Crops`. */
export function verbTag(verb: string): string {
  return verb.charAt(0).toUpperCase() + verb.slice(1);
}

export const DEFAULT_ACTION_CAP = 8;

/**
 * Stages a long chore list: the first `cap` entries by default, everything
 * once expanded. The hidden count is returned so the UI can say how much more
 * there is instead of quietly dropping it.
 */
export function capActions<T>(
  actions: readonly T[],
  expanded: boolean,
  cap = DEFAULT_ACTION_CAP,
): { readonly shown: readonly T[]; readonly hidden: number } {
  if (expanded || actions.length <= cap) {
    return { shown: actions, hidden: 0 };
  }
  return { shown: actions.slice(0, cap), hidden: actions.length - cap };
}
