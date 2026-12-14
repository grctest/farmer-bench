import type { Achievement } from './achievements';

export interface CosmeticReward {
  readonly achievementId: string;
  /** What the player sees change; never a mechanical benefit. */
  readonly reward: string;
  readonly title?: string;
}

/** Prestige order, lowest first; the highest earned title is shown. */
const TITLE_LADDER: readonly string[] = [
  'first-step',
  'plant',
  'harvest',
  'sale',
  'livestock',
  'diligent',
  'hire',
  'contractor',
  'hedge',
  'week',
];

const REWARDS: Readonly<Record<string, CosmeticReward>> = {
  'first-step': {
    achievementId: 'first-step',
    reward: 'Farmhand boots by the door',
    title: 'Hired Hand',
  },
  plant: {
    achievementId: 'plant',
    reward: 'A field sign for your first field',
    title: 'Seed Sower',
  },
  harvest: {
    achievementId: 'harvest',
    reward: 'A golden sheaf on the barn wall',
    title: 'Harvester',
  },
  sale: {
    achievementId: 'sale',
    reward: 'A brass till at the market stall',
    title: 'Market Hand',
  },
  livestock: {
    achievementId: 'livestock',
    reward: 'A halter hanging in the barn',
    title: 'Stockkeeper',
  },
  hire: {
    achievementId: 'hire',
    reward: 'A spare crew hat',
    title: 'Crew Boss',
  },
  contractor: {
    achievementId: 'contractor',
    reward: 'A contractor ledger on the shelf',
    title: 'Dealmaker',
  },
  hedge: {
    achievementId: 'hedge',
    reward: 'A futures slate in the office',
    title: 'Hedger',
  },
  diligent: {
    achievementId: 'diligent',
    reward: 'A diligence ribbon on the gate',
    title: 'Diligent',
  },
  week: {
    achievementId: 'week',
    reward: 'A week stone by the path',
    title: 'Steadfast',
  },
};

export const STARTING_TITLE = 'Greenhorn';

export function cosmeticFor(achievementId: string): CosmeticReward | undefined {
  return REWARDS[achievementId];
}

export function earnedCosmetics(
  achievements: readonly Achievement[],
): CosmeticReward[] {
  return achievements
    .filter((entry) => entry.earned)
    .map((entry) => REWARDS[entry.id])
    .filter((entry): entry is CosmeticReward => entry !== undefined);
}

/** The highest title earned so far, or the starting title. */
export function currentTitle(achievements: readonly Achievement[]): string {
  const earned = new Set(
    achievements.filter((entry) => entry.earned).map((entry) => entry.id),
  );
  let title = STARTING_TITLE;
  for (const id of TITLE_LADDER) {
    const reward = REWARDS[id];
    if (earned.has(id) && reward?.title !== undefined) title = reward.title;
  }
  return title;
}

/** Barn paint is cosmetic and theme-aware; more deeds, warmer colour. */
export function barnTint(achievements: readonly Achievement[]): string {
  const earned = new Set(
    achievements.filter((entry) => entry.earned).map((entry) => entry.id),
  );
  if (earned.has('week')) return 'fill-chart-2';
  if (earned.has('sale')) return 'fill-chart-5';
  return 'fill-chart-4';
}
