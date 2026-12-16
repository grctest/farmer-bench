/**
 * Work windows: smoke and lightning day flags plus a consolidated read.
 *
 * Flags are derived from the isolated `weather.ops` stream and cached in an
 * optional seam by the Night pass. With no seam every read is neutral.
 */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { bernoulli, rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import type { EventState, FarmState } from './state/types.ts';

// @lat: [[weather#Weather and climate#Work windows]]
/** Smoke index band: values >= 55 restrict outdoor work. */
export const SMOKE_RESTRICT_INDEX = 55;
/** Probability of a lightning window on a warm summer day. */
export const LIGHTNING_BASE_PROBABILITY = 0.06;
/** Canonical rejection code for a closed spray or harvest window. */
export const WORK_WINDOW_CLOSED = 'WORK_WINDOW_CLOSED';

const WILDFIRE_SMOKE_WORK_INDEX = 80;

/** Optional assessment inputs for spray trafficability and event smoke. */
export interface WorkWindowOptions {
  readonly sprayTrafficable?: boolean;
  readonly activeEvents?: readonly EventState[];
  readonly completedTick?: number;
}

function isEventList(
  value: WorkWindowOptions | readonly EventState[],
): value is readonly EventState[] {
  return Array.isArray(value);
}

function resolveWorkWindowOptions(
  options: WorkWindowOptions | boolean | readonly EventState[] | undefined,
  completedTick?: number,
): WorkWindowOptions {
  if (typeof options === 'boolean') return { sprayTrafficable: options };
  if (options !== undefined && isEventList(options)) {
    return {
      ...(completedTick === undefined ? {} : { completedTick }),
      activeEvents: options,
    };
  }
  return options ?? {};
}

function isEventActive(
  events: readonly EventState[],
  eventId: string,
  tick: number,
): boolean {
  return events.some(
    (event) =>
      event.eventId === eventId &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
}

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
  /** Canonical rejection code when a closed verdict blocks work. */
  readonly code: string;
  /** Tool that an agent can call to resolve or re-check this verdict. */
  readonly enablingTool: string;
}

/** Derives one day's flags from seed, year and calendar on `weather.ops`. */
export function workWindowForDay(
  seed: string,
  yearIndex: number,
  day: number,
): WorkWindowDay {
  const coordinate = rngPhaseCoordinate(
    yearIndex,
    'work-window',
    'day',
    String(day),
  );
  const smoke = uniform(seed, 'weather.ops', day, coordinate, 0);
  const lightning = bernoulli(
    LIGHTNING_BASE_PROBABILITY * (day >= 120 && day <= 260 ? 2 : 0.4),
    seed,
    'weather.ops',
    day,
    coordinate,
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

/**
 * Enables work-window tracking. Callers running a seeded session should pass
 * the run seed so the first cached day matches subsequent nightly refreshes.
 */
export function enableWorkWindows(
  state: FarmState,
  seed = 'farmbench',
): FarmState {
  if (state.extendedSystems?.workWindow !== undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      workWindow: {
        today: workWindowForDay(seed, state.clock.yearIndex, state.clock.day),
      },
    },
  };
}

/**
 * Night pass: cache the *upcoming* day's flags. `context.completedClock` is the
 * day that just finished and `runTick` advances the clock before systems run,
 * so morning reads must see day+1 rather than the day just closed.
 */
export function advanceWorkWindowNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
  options?: WorkWindowOptions | readonly EventState[],
  positionalCompletedTick?: number,
): FarmState {
  if (state.extendedSystems?.workWindow === undefined) return state;
  const upcoming =
    clock.day >= DAYS_PER_CROP_YEAR
      ? { yearIndex: clock.yearIndex + 1, day: 1 }
      : { yearIndex: clock.yearIndex, day: clock.day + 1 };
  const previous = state.extendedSystems.workWindow.today;
  const today = workWindowForDay(seed, upcoming.yearIndex, upcoming.day);
  const resolvedOptions = resolveWorkWindowOptions(
    options,
    positionalCompletedTick,
  );
  const smokeActive =
    resolvedOptions.activeEvents !== undefined &&
    isEventActive(
      resolvedOptions.activeEvents,
      'wildfire_smoke',
      resolvedOptions.completedTick ?? clock.ticks,
    );
  const cachedToday = smokeActive
    ? {
        ...today,
        smokeIndex: Math.max(today.smokeIndex, previous.smokeIndex),
      }
    : today;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      workWindow: { today: cachedToday },
    },
  };
}

/** Assesses outdoor work from cached flags plus field trafficability. */
export function assessWorkWindow(
  state: FarmState,
  trafficable = true,
  options?: WorkWindowOptions | boolean | readonly EventState[],
  positionalCompletedTick?: number,
): Record<'spray' | 'harvest' | 'outdoor', WindowAssessment> {
  const today = state.extendedSystems?.workWindow?.today;
  const resolvedOptions = resolveWorkWindowOptions(
    options,
    positionalCompletedTick,
  );
  const sprayTrafficable = resolvedOptions.sprayTrafficable ?? true;
  const activeEvents = resolvedOptions.activeEvents;
  const completedTick = resolvedOptions.completedTick;
  const eventSmoke =
    activeEvents !== undefined &&
    completedTick !== undefined &&
    isEventActive(activeEvents, 'wildfire_smoke', completedTick)
      ? WILDFIRE_SMOKE_WORK_INDEX
      : 0;
  const smoke =
    eventSmoke === 0
      ? (today?.smokeIndex ?? 0)
      : Math.max(today?.smokeIndex ?? 0, eventSmoke);
  const lightning = today?.lightningWindow ?? false;
  const smokeStatus: WindowAssessment['status'] =
    smoke >= SMOKE_RESTRICT_INDEX
      ? 'closed'
      : smoke >= 35
        ? 'marginal'
        : 'open';
  const smokeReasons = smoke >= 35 ? [`smoke:${smoke}`] : [];
  const sprayCode = lightning
    ? 'LIGHTNING_WINDOW'
    : !sprayTrafficable
      ? 'TRAFFICABILITY'
      : smokeStatus === 'closed'
        ? 'SMOKE_RESTRICTED'
        : 'OK';
  const outdoorCode = lightning
    ? 'LIGHTNING_WINDOW'
    : !trafficable
      ? 'TRAFFICABILITY'
      : smokeStatus === 'closed'
        ? 'SMOKE_RESTRICTED'
        : 'OK';
  const sprayAssessment: WindowAssessment = {
    status:
      lightning || !sprayTrafficable
        ? 'closed'
        : smokeStatus === 'open'
          ? 'open'
          : smokeStatus,
    reasons: [
      ...(lightning ? ['lightning'] : []),
      ...(!sprayTrafficable ? ['trafficability'] : []),
      ...smokeReasons,
    ],
    code: sprayCode,
    enablingTool:
      sprayCode === 'TRAFFICABILITY' ? 'install_tile' : 'manage_work_windows',
  };
  const harvestCode = lightning
    ? 'LIGHTNING_WINDOW'
    : !trafficable
      ? 'TRAFFICABILITY'
      : smokeStatus === 'closed'
        ? 'SMOKE_RESTRICTED'
        : 'OK';
  return {
    spray: sprayAssessment,
    harvest: {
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
      code: harvestCode,
      enablingTool:
        harvestCode === 'TRAFFICABILITY'
          ? 'install_tile'
          : 'manage_work_windows',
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
      code: outdoorCode,
      enablingTool:
        outdoorCode === 'TRAFFICABILITY'
          ? 'install_tile'
          : 'manage_work_windows',
    },
  };
}

/**
 * Structured gate for work-order owners. Returns a non-null canonical code
 * when the operation must be refused, with the cached day and enabling tool so
 * the rejection can be surfaced through observations and agent decisions.
 */
export function workWindowGate(
  state: FarmState,
  operation: 'spray' | 'harvest' | 'outdoor',
  trafficable = true,
  options?: WorkWindowOptions | boolean | readonly EventState[],
  positionalCompletedTick?: number,
): {
  readonly code: string;
  readonly enablingTool: string;
  readonly day: number;
  readonly restartDelayHours: number;
} {
  const verdict = assessWorkWindow(
    state,
    trafficable,
    options,
    positionalCompletedTick,
  )[operation];
  const today = state.extendedSystems?.workWindow?.today;
  return {
    code: verdict.code,
    enablingTool: verdict.enablingTool,
    day: today?.day ?? state.clock.day,
    restartDelayHours: today?.restartDelayHours ?? 0,
  };
}

export function workWindowOperationForOrder(
  operation: string | undefined,
): 'spray' | 'harvest' | 'outdoor' {
  const normalised = (operation ?? '').trim().toLowerCase();
  if (normalised === 'spray') return 'spray';
  if (normalised === 'harvest') return 'harvest';
  return 'outdoor';
}

export function workWindowGateForOrder(
  state: FarmState,
  operation: string | undefined,
  trafficable = true,
  options?: WorkWindowOptions | boolean | readonly EventState[],
  positionalCompletedTick?: number,
): ReturnType<typeof workWindowGate> {
  return workWindowGate(
    state,
    workWindowOperationForOrder(operation),
    trafficable,
    options,
    positionalCompletedTick,
  );
}

/** Cached-seam smoke/lightning values used by resume gates. */
export interface WorkWindowObservation {
  readonly smokeIndex: number;
  readonly lightningWindow: boolean;
  readonly restartDelayHours: number;
}

/** Reads smoke/lightning from the cached seam, neutral when it is absent. */
export function observedWorkWindow(state: FarmState): WorkWindowObservation {
  const today = state.extendedSystems?.workWindow?.today;
  return {
    smokeIndex: today?.smokeIndex ?? 0,
    lightningWindow: today?.lightningWindow ?? false,
    restartDelayHours: today?.restartDelayHours ?? 0,
  };
}

/** Smoke/lightning notices for the agent. */
export function workWindowAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
}[] {
  const today = state.extendedSystems?.workWindow?.today;
  if (today === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
  }[] = [];
  if (today.smokeIndex >= SMOKE_RESTRICT_INDEX) {
    alerts.push({
      id: 'workwindow:smoke',
      kind: 'event',
      message: `Air quality index ${today.smokeIndex} restricts outdoor work`,
      severity: 'high',
      enablingTool: 'manage_work_windows',
    });
  }
  if (today.lightningWindow) {
    alerts.push({
      id: 'workwindow:lightning',
      kind: 'event',
      message: 'Lightning window: outdoor crews must pause',
      severity: 'high',
      enablingTool: 'manage_work_windows',
    });
  }
  return alerts;
}
