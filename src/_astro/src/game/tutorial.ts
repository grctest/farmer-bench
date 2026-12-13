import type { TurnContext } from '@/api/types.ts';

export interface ObjectiveProgress {
  readonly planted: boolean;
  readonly tended: boolean;
  readonly harvested: boolean;
  readonly sold: boolean;
  /** A species chore such as an egg collection or a guardian-dog walk. */
  readonly chored: boolean;
  /** A beneficial release planned and submitted from the Pest desk. */
  readonly released: boolean;
}

export interface GameObjective {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly done: boolean;
}

const EMPTY_PROGRESS: ObjectiveProgress = {
  planted: false,
  tended: false,
  harvested: false,
  sold: false,
  chored: false,
  released: false,
};

function storageKey(sessionId: string): string {
  return `farmbench:game:progress:${sessionId}`;
}

export function readProgress(sessionId: string): ObjectiveProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    if (raw === null) return EMPTY_PROGRESS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_PROGRESS;
    const record = parsed as Record<string, unknown>;
    return {
      planted: record['planted'] === true,
      tended: record['tended'] === true,
      harvested: record['harvested'] === true,
      sold: record['sold'] === true,
      chored: record['chored'] === true,
      released: record['released'] === true,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordProgress(
  sessionId: string,
  actionId: string,
): ObjectiveProgress {
  const current = readProgress(sessionId);
  const next: ObjectiveProgress = {
    planted: current.planted || actionId === 'plant',
    tended:
      current.tended ||
      ['feed', 'water', 'treat', 'collect'].includes(actionId),
    harvested: current.harvested || actionId === 'harvest',
    sold: current.sold || actionId === 'sell',
    chored: current.chored || actionId === 'species-chore',
    released: current.released || actionId === 'release-beneficials',
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(sessionId), JSON.stringify(next));
    } catch {
      // objectives are a convenience; storage failure is non-fatal
    }
  }
  return next;
}

export function buildObjectives(
  context: TurnContext | undefined,
  progress: ObjectiveProgress,
): GameObjective[] {
  const day = context?.session.day ?? 0;
  return [
    {
      id: 'plant',
      label: 'Plant a crop',
      hint: 'Choose a field, then Plant a crop.',
      done: progress.planted,
    },
    {
      id: 'tend',
      label: 'Tend an animal',
      hint: 'Feed, water, treat, or collect from a herd.',
      done: progress.tended,
    },
    {
      id: 'chore',
      label: 'Run a species chore',
      hint: 'Collect eggs, walk the dogs or check a brooder from the Animals desk.',
      done: progress.chored,
    },
    {
      id: 'release',
      label: 'Release a beneficial',
      hint: 'Plan a release from the Pest desk while a pest is present.',
      done: progress.released,
    },
    {
      id: 'harvest',
      label: 'Harvest a crop',
      hint: 'Harvest a mature field.',
      done: progress.harvested,
    },
    {
      id: 'sell',
      label: 'Sell something',
      hint: 'Turn a harvest into cash.',
      done: progress.sold,
    },
    {
      id: 'day7',
      label: 'Reach day 7',
      hint: 'Keep the farm running for a week.',
      done: day >= 7,
    },
  ];
}
