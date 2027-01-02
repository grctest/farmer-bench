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
/** Smoke index at which bee flight starts to be curtailed. */
export const SMOKE_MARGINAL_INDEX = 35;
/**
 * Calibrated baseline share of days with restricting smoke (>= 55). A flat
 * 0–100 draw closed half the year; this band matches a realistic regional
 * smoke season while the catalogued `wildfire_smoke` event supplies the acute
 * 80-index episode.
 */
export const SMOKE_RESTRICTED_DAY_SHARE = 0.05;
/** Calibrated baseline share of marginal smoke days (35–54). */
export const SMOKE_MARGINAL_DAY_SHARE = 0.2;
/** Probability of a lightning window on a warm summer day. */
export const LIGHTNING_BASE_PROBABILITY = 0.06;
/** Canonical rejection code for a closed spray or harvest window. */
export const WORK_WINDOW_CLOSED = 'WORK_WINDOW_CLOSED';

/** Smoke index the catalogued wildfire-smoke event imposes on an active day. */
export const WILDFIRE_SMOKE_WORK_INDEX = 80;

/**
 * Maps a uniform `weather.ops` draw to a calibrated smoke index. The same
 * stream coordinate is preserved so replays stay stable; only the band
 * boundaries change, keeping clean air common, marginal smoke occasional and
 * restricted smoke rare.
 */
function calibratedSmokeIndex(draw: number): number {
  const restrictedStart = 1 - SMOKE_RESTRICTED_DAY_SHARE;
  const marginalStart = restrictedStart - SMOKE_MARGINAL_DAY_SHARE;
  if (draw >= restrictedStart) {
    return Math.min(
      100,
      SMOKE_RESTRICT_INDEX +
        Math.round(
          ((draw - restrictedStart) / SMOKE_RESTRICTED_DAY_SHARE) *
            (100 - SMOKE_RESTRICT_INDEX),
        ),
    );
  }
  if (draw >= marginalStart) {
    return (
      SMOKE_MARGINAL_INDEX +
      Math.round(
        ((draw - marginalStart) / SMOKE_MARGINAL_DAY_SHARE) *
          (SMOKE_RESTRICT_INDEX - SMOKE_MARGINAL_INDEX - 1),
      )
    );
  }
  return Math.round(
    (Math.max(0, draw) / marginalStart) * (SMOKE_MARGINAL_INDEX - 1),
  );
}

/** Optional assessment inputs for spray trafficability and event smoke. */
export interface WorkWindowOptions {
  readonly sprayTrafficable?: boolean;
  readonly activeEvents?: readonly EventState[];
  readonly completedTick?: number;
  /**
   * Enabling tool a trafficability refusal should name. Gates that know the
   * field pass the field-aware tool (e.g. `repair_tile`, `manage_water_ops` or
   * `end_day`); an untiled field keeps the default `install_tile`.
   */
  readonly trafficEnablingTool?: string;
}

/**
 * Field-aware follow-up tool for a trafficability refusal: an untiled field
 * needs `install_tile`, a blown-out tile needs `repair_tile`, a blocked outlet
 * needs `manage_water_ops`, and a merely wet tiled field just needs to wait.
 */
export function trafficabilityEnablingTool(
  field:
    | {
        readonly drainage?: {
          readonly tileInstalled?: boolean;
          readonly tileBlowout?: boolean;
          readonly outletBlocked?: boolean;
        };
      }
    | undefined,
): string {
  const drainage = field?.drainage;
  if (drainage?.tileInstalled !== true) return 'install_tile';
  if (drainage.tileBlowout === true) return 'repair_tile';
  if (drainage.outletBlocked === true) return 'manage_water_ops';
  return 'end_day';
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
  /** Hours an outdoor crew must wait after a lightning window closes work. */
  readonly restartDelayHours: number;
  /**
   * Named cause when the trafficability leg blocks work, so a flood refusal
   * does not point the agent at `install_tile`.
   */
  readonly blockingCause?: 'flood' | 'trafficability';
}

/** Lightning window probability for one calendar day (summer-weighted). */
export function lightningWindowProbabilityForDay(day: number): number {
  return LIGHTNING_BASE_PROBABILITY * (day >= 120 && day <= 260 ? 2 : 0.4);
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
    lightningWindowProbabilityForDay(day),
    seed,
    'weather.ops',
    day,
    coordinate,
    0,
  );
  return {
    yearIndex,
    day,
    smokeIndex: calibratedSmokeIndex(smoke),
    lightningWindow: lightning,
    restartDelayHours: lightning ? 2 : 0,
  };
}

/**
 * Per-future-day work-window verdicts from the same seeded work-window draw
 * the Night pass uses. Purpose: lets an agent time a spray booking instead of
 * burning attempts on closed days. Owner: work-windows; Sync: reads
 * `workWindowForDay` and `assessWorkWindow`.
 */
export function forecastWorkWindowDays(
  state: FarmState,
  seed: string,
  days: number,
): readonly {
  readonly dayOffset: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly smokeIndex: number;
  readonly lightningWindow: boolean;
  readonly spray: WindowAssessment;
  readonly harvest: WindowAssessment;
  readonly outdoor: WindowAssessment;
}[] {
  const safeDays = Math.max(0, Math.min(14, Math.floor(days)));
  const anyTrafficable = state.fields.some((field) => field.trafficable);
  const rows: {
    dayOffset: number;
    yearIndex: number;
    day: number;
    smokeIndex: number;
    lightningWindow: boolean;
    spray: WindowAssessment;
    harvest: WindowAssessment;
    outdoor: WindowAssessment;
  }[] = [];
  for (let offset = 1; offset <= safeDays; offset += 1) {
    const absolute =
      state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day + offset;
    const yearIndex = Math.floor((absolute - 1) / DAYS_PER_CROP_YEAR);
    const day = ((absolute - 1) % DAYS_PER_CROP_YEAR) + 1;
    const today = workWindowForDay(seed, yearIndex, day);
    const assess = assessWorkWindow(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          workWindow: { today },
        },
      },
      anyTrafficable,
    );
    rows.push({
      dayOffset: offset,
      yearIndex,
      day,
      smokeIndex: today.smokeIndex,
      lightningWindow: today.lightningWindow,
      spray: assess.spray,
      harvest: assess.harvest,
      outdoor: assess.outdoor,
    });
  }
  return rows;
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
        smokeIndex: Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX),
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
  const sprayTrafficable = resolvedOptions.sprayTrafficable ?? trafficable;
  const activeEvents = resolvedOptions.activeEvents ?? state.events ?? [];
  const completedTick =
    resolvedOptions.completedTick ?? state.clock?.ticks ?? 0;
  const restartDelayHours = today?.restartDelayHours ?? 0;
  const eventSmoke = isEventActive(
    activeEvents,
    'wildfire_smoke',
    completedTick,
  )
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
      : smoke >= SMOKE_MARGINAL_INDEX
        ? 'marginal'
        : 'open';
  const smokeReasons = smoke >= SMOKE_MARGINAL_INDEX ? [`smoke:${smoke}`] : [];
  const floodActive = isEventActive(activeEvents, 'flood', completedTick);
  const trafficBlockingCause = (
    blocked: boolean,
  ): 'flood' | 'trafficability' | undefined =>
    blocked ? (floodActive ? 'flood' : 'trafficability') : undefined;
  const trafficEnablingTool = (blocked: boolean): string =>
    !blocked
      ? 'manage_work_windows'
      : floodActive
        ? 'respond_to_incident'
        : (resolvedOptions.trafficEnablingTool ?? 'install_tile');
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
    enablingTool: trafficEnablingTool(sprayCode === 'TRAFFICABILITY'),
    restartDelayHours,
    ...(() => {
      const cause = trafficBlockingCause(sprayCode === 'TRAFFICABILITY');
      return cause === undefined ? {} : { blockingCause: cause };
    })(),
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
      enablingTool: trafficEnablingTool(harvestCode === 'TRAFFICABILITY'),
      restartDelayHours,
      ...(() => {
        const cause = trafficBlockingCause(harvestCode === 'TRAFFICABILITY');
        return cause === undefined ? {} : { blockingCause: cause };
      })(),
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
      enablingTool: trafficEnablingTool(outdoorCode === 'TRAFFICABILITY'),
      restartDelayHours,
      ...(() => {
        const cause = trafficBlockingCause(outdoorCode === 'TRAFFICABILITY');
        return cause === undefined ? {} : { blockingCause: cause };
      })(),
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

/**
 * Whether the farm has working lights for night work, read from the installed
 * `lighting` security control; a control worn to zero condition gives no light.
 */
export function nightLightsForState(state: FarmState): boolean {
  const controls = state.extendedSystems?.security?.controls ?? [];
  return controls.some(
    (control) => control.controlId === 'lighting' && control.conditionPct > 0,
  );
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
  const normalised = (operation ?? '').trim().toLowerCase();
  // Night stock chores need installed, working lights; smoke/lightning still
  // apply on top once the farm is lit.
  if (normalised === 'night_work' && !nightLightsForState(state)) {
    const today = state.extendedSystems?.workWindow?.today;
    return {
      code: 'NIGHT_LIGHTS_REQUIRED',
      enablingTool: 'install_security_control',
      day: today?.day ?? state.clock.day,
      restartDelayHours: 0,
    };
  }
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

/**
 * Effective smoke index for readouts: the cached seam value overlaid with an
 * active `wildfire_smoke` event. Returns null when the seam is absent so a
 * fresh session can distinguish an unenabled seam from clean air.
 */
export function effectiveWorkWindowSmokeIndex(
  state: FarmState,
  completedTick = state.clock.ticks,
): number | null {
  const cached = state.extendedSystems?.workWindow?.today;
  if (cached === undefined) return null;
  const eventSmoke = isEventActive(
    state.events,
    'wildfire_smoke',
    completedTick,
  )
    ? WILDFIRE_SMOKE_WORK_INDEX
    : 0;
  return Math.max(cached.smokeIndex, eventSmoke);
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
  const smokeIndex = effectiveWorkWindowSmokeIndex(state) ?? today.smokeIndex;
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
  }[] = [];
  if (smokeIndex >= SMOKE_RESTRICT_INDEX) {
    alerts.push({
      id: 'workwindow:smoke',
      kind: 'event',
      message: `Air quality index ${smokeIndex} restricts outdoor work`,
      severity: 'high',
      enablingTool: 'manage_work_windows',
    });
  } else if (smokeIndex >= SMOKE_MARGINAL_INDEX) {
    alerts.push({
      id: 'workwindow:smoke_advisory',
      kind: 'event',
      message: `Air quality index ${smokeIndex} is marginal for outdoor work`,
      severity: 'low',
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
