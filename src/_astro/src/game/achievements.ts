import type { JsonValue } from 'type-fest';

// @lat: [[web-client#Web client#Game logic#Achievements]]
export interface Achievement {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly earned: boolean;
}

export interface AchievementInput {
  readonly tools: ReadonlySet<string>;
  readonly actions: number;
  readonly day: number;
}

/** Tool names from the persisted journal; unreadable lines are skipped. */
export function toolsFromJournal(
  journal: readonly { readonly calls?: string }[],
): Set<string> {
  const tools = new Set<string>();
  for (const entry of journal) {
    if (entry.calls === undefined) continue;
    let parsed: JsonValue;
    try {
      parsed = JSON.parse(entry.calls);
    } catch {
      continue;
    }
    if (!Array.isArray(parsed)) continue;
    for (const call of parsed) {
      if (typeof call !== 'object' || call === null) continue;
      const name = (call as Record<string, unknown>)['name'];
      if (typeof name === 'string' && name.length > 0) tools.add(name);
    }
  }
  return tools;
}

export function evaluateAchievements(input: AchievementInput): Achievement[] {
  const has = (pattern: RegExp): boolean =>
    [...input.tools].some((tool) => pattern.test(tool));
  const defs: readonly (readonly [string, string, string, boolean])[] = [
    [
      'first-step',
      'First steps',
      'Complete your first chore.',
      input.actions >= 1,
    ],
    ['plant', 'Seed in the ground', 'Plant a crop.', has(/^plant_/)],
    ['harvest', 'Bring it in', 'Harvest a field.', has(/^harvest_/)],
    [
      'sale',
      'First dollar',
      'Sell something or settle a ticket.',
      has(/^sell_|^settle_elevator/),
    ],
    [
      'livestock',
      'Hands on',
      'Feed, water, treat or collect from a herd.',
      has(/livestock|^buy_livestock|^quarantine|^collect_/),
    ],
    ['hire', 'Growing the crew', 'Hire a worker.', has(/^hire_worker/)],
    ['contractor', 'Crew boss', 'Book a contractor.', has(/^hire_contractor/)],
    [
      'hedge',
      'Hedged',
      'Open a futures, option or limit order.',
      has(/futures|option|limit_order/),
    ],
    ['diligent', 'Diligent', 'Complete ten chores.', input.actions >= 10],
    ['week', 'One week in', 'Reach day 7.', input.day >= 7],
  ];
  return defs.map(([id, label, hint, earned]) => ({
    id,
    label,
    hint,
    earned,
  }));
}

export function newlyEarned(
  current: readonly Achievement[],
  previous: ReadonlySet<string>,
): Achievement[] {
  return current.filter((entry) => entry.earned && !previous.has(entry.id));
}
