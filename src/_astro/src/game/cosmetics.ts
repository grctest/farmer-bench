import type { Achievement } from './achievements';

// @lat: [[operator-dashboard#Web client#Game logic#Cosmetic rewards]]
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

/** Farmstead crest colour is cosmetic and theme-aware; more deeds, warmer colour. */
export function crestTint(achievements: readonly Achievement[]): string {
  const earned = new Set(
    achievements.filter((entry) => entry.earned).map((entry) => entry.id),
  );
  if (earned.has('week')) return 'text-chart-2';
  if (earned.has('sale')) return 'text-chart-5';
  return 'text-chart-4';
}

/**
 * A season-end report card. The grade comes from milestones earned, never
 * from the benchmark score, so it stays cosmetic and comparable.
 */
export interface SeasonRank {
  readonly title: string;
  readonly grade: string;
  readonly earned: number;
  readonly total: number;
}

export function seasonGrade(earned: number, total: number): string {
  if (total <= 0) return 'E';
  const ratio = earned / total;
  if (ratio >= 0.9) return 'A+';
  if (ratio >= 0.75) return 'A';
  if (ratio >= 0.6) return 'B';
  if (ratio >= 0.4) return 'C';
  if (ratio >= 0.2) return 'D';
  return 'E';
}

export function seasonRank(
  achievements: readonly Achievement[],
): SeasonRank {
  const earned = achievements.filter((entry) => entry.earned).length;
  return {
    title: currentTitle(achievements),
    grade: seasonGrade(earned, achievements.length),
    earned,
    total: achievements.length,
  };
}
