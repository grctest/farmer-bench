/**
 * Work windows: smoke and lightning day flags plus a consolidated read.
 *
 * Flags are derived from the isolated `weather.ops` stream and cached in an
 * optional seam by the Night pass. With no seam every read is neutral.
 */
// @lat: [[weather#Work windows]]
import { bernoulli, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { FarmState } from './state/types.ts';

/** Smoke index band: values >= 55 restrict outdoor work. */
export const SMOKE_RESTRICT_INDEX = 55;
/** Probability of a lightning window on a warm summer day. */
export const LIGHTNING_BASE_PROBABILITY = 0.06;

/** One day's operational weather flags. */
export interface WorkWindowDay {
  readonly yearIndex: number;
  readonly day: number;
  readonly smokeIndex: number;
  readonly lightningWindow: boolean;
  readonly restartDelayHours: number;
}

/** Optional work-window seam. */
export interface WorkWindowState {
  readonly today: WorkWindowDay;
}

/** Augmentation: work windows are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly workWindow?: WorkWindowState;
  }
}

/** One window assessment. */
export interface WindowAssessment {
  readonly status: 'open' | 'marginal' | 'closed';
  readonly reasons: readonly string[];
}

/** Derives one day's flags from seed and calendar on `weather.ops`. */
export function workWindowForDay(
  seed: string,
  yearIndex: number,
  day: number,
): WorkWindowDay {
  const smoke = uniform(seed, 'weather.ops', day, 'smoke', 0);
  const lightning = bernoulli(
    LIGHTNING_BASE_PROBABILITY * (day >= 120 && day <= 260 ? 2 : 0.4),
    seed,
    'weather.ops',
    day,
    'lightning',
    0,
  );
  return {
    yearIndex,
    day,
    smokeIndex: Math.round(smoke * 100),
    lightningWindow: lightning,
    restartDelayHours: lightning ? 2 : 0,
  };
}

/** Enables work-window tracking; absent seams stay legacy-identical. */
export function enableWorkWindows(state: FarmState): FarmState {
  if (state.extendedSystems?.workWindow !== undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      workWindow: {
        today: workWindowForDay(
          'farmbench',
          state.clock.yearIndex,
          state.clock.day,
        ),
      },
    },
  };
}

/** Night pass: refresh flags only for farms that opted in. */
export function advanceWorkWindowNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (state.extendedSystems?.workWindow === undefined) return state;
  const today = workWindowForDay(seed, clock.yearIndex, clock.day);
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, workWindow: { today } },
  };
}

/** Assesses outdoor work from cached flags plus field trafficability. */
export function assessWorkWindow(
  state: FarmState,
  trafficable = true,
): Record<'spray' | 'harvest' | 'outdoor', WindowAssessment> {
  const today = state.extendedSystems?.workWindow?.today;
  const smoke = today?.smokeIndex ?? 0;
  const lightning = today?.lightningWindow ?? false;
  const smokeStatus: WindowAssessment['status'] =
    smoke >= SMOKE_RESTRICT_INDEX
      ? 'closed'
      : smoke >= 35
        ? 'marginal'
        : 'open';
  const smokeReasons = smoke >= 35 ? [`smoke:${smoke}`] : [];
  return {
    spray: {
      status: lightning ? 'closed' : smokeStatus,
      reasons: lightning ? ['lightning', ...smokeReasons] : smokeReasons,
    },
    harvest: {
      status: lightning ? 'closed' : smokeStatus,
      reasons: lightning ? ['lightning', ...smokeReasons] : smokeReasons,
    },
    outdoor: {
      status:
        lightning || !trafficable
          ? 'closed'
          : smokeStatus === 'open'
            ? 'open'
            : smokeStatus,
      reasons: [
        ...(lightning ? ['lightning'] : []),
        ...(!trafficable ? ['trafficability'] : []),
        ...smokeReasons,
      ],
    },
  };
}

/** Smoke/lightning notices for the agent. */
export function workWindowAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const today = state.extendedSystems?.workWindow?.today;
  if (today === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  if (today.smokeIndex >= SMOKE_RESTRICT_INDEX) {
    alerts.push({
      id: 'workwindow:smoke',
      kind: 'event',
      message: `Air quality index ${today.smokeIndex} restricts outdoor work`,
      severity: 'high',
    });
  }
  if (today.lightningWindow) {
    alerts.push({
      id: 'workwindow:lightning',
      kind: 'event',
      message: 'Lightning window: outdoor crews must pause',
      severity: 'high',
    });
  }
  return alerts;
}
