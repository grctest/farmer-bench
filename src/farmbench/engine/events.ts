/** Selects, schedules, and tracks weather and other catalogued farm events. */
import { match } from 'ts-pattern';
import type { EventsCatalog } from '../catalog/schemas.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { MPH_PER_MS, windMphFromMs } from './application-constraints.ts';
import {
  CALIBRATED_EXTREMES,
  catalogEventDisabledByPack,
  DEFAULT_ENABLED_EXTREME_PACK,
  extremeAnnualProbability,
  extremeEnabled,
  extremeSeverityMidpoint,
  majorFloodDurationTicks,
} from './calibrated-weather.ts';
import { PHASES, type SimClock } from './clock.ts';
import {
  type IncidentKind,
  MAX_INCIDENTS,
  openIncident,
} from './emergency-response.ts';
import {
  EVENT_MAGNITUDE_CEILING,
  eventLossCents,
  eventMagnitude,
} from './events-breadth.ts';
import { theftSiteId } from './farm-security.ts';
import {
  applyFloodAssetExposure,
  applyMachineStormDamageWithReport,
  applyStructureWeatherDamage,
  STRUCTURE_DAMAGE_EVENT_IDS,
} from './infrastructure-assets.ts';
import { advanceLandEnterpriseNight } from './land-enterprises.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { LIFECYCLE_CHAINS, lifecycleChainNotices } from './lifecycle-chains.ts';
import {
  applyMachineFireDamage,
  applyStructureConditionWrite,
  MACHINE_FIRE_OBSERVATION_CODE,
  machineFireLossPct,
  withRecomputedResale,
} from './machinery.ts';
import {
  reportGridOutage,
  reportStormGridOutage,
  stormOutageDays,
} from './power-system.ts';
import {
  liveHazardTriggersEnabledFor,
  shockFrequencyMultiplierFor,
} from './run-config.ts';
import { infiltrationCapacityMm, waterFilledPoreSpace } from './soil.ts';
import type { ClimateState, EventState, FarmState } from './state/types.ts';
import { siloHeatingRiskLots } from './storage-logistics.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import { pondDepthMmForField } from './tile-drainage.ts';
import {
  activeCompoundDisasters,
  COMPOUND_DISASTER_CAMPAIGNS,
  weatherForRunDay,
  weatherMonthForRunDay,
} from './weather.ts';
import { WILDFIRE_SMOKE_WORK_INDEX } from './work-windows.ts';

/** Event rows carry the active-hazard amplification and campaign provenance. */
declare module './state/record-state.ts' {
  interface EventState {
    readonly compoundFactor?: number;
    readonly campaignId?: string;
    readonly rawSeverity?: number;
    readonly impactBandMidpoint?: number;
    readonly tMaxUpliftC?: number;
    readonly siteId?: string;
  }
}

/** Run config selects which scripted compound-disaster campaign is active. */
declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly activeDisasterCampaign?: {
      readonly campaignId: string;
      readonly startDay: number;
    };
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly enablingTool?: string;
    readonly daysUntilOnset?: number;
  }
}

/** Structured game event exchanged between events callers. */
export interface GameEvent {
  readonly id: string;
  readonly day: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
}

/** Annual chance of an exogenous grid outage on a seeded crop-year night. */
export const GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25;

/** Bounded length of an exogenous grid outage in crop-year days. */
export const GRID_OUTAGE_DAYS = 3;

/** Days of seeded look-ahead used for advance-event notices. */
const EVENT_STAGE_LOOKAHEAD_DAYS = 7;

const EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM: Readonly<Record<string, string>> = {
  agronomy: 'scout_field',
  apiary: 'manage_bees',
  community: 'get_community',
  finance: 'get_finance',
  livestock: 'get_herd_status',
  machinery: 'get_machinery_status',
  markets: 'manage_markets',
  scheduler: 'get_work_orders',
  structures: 'get_structure_status',
  weather: 'get_weather_forecast',
};

/** Actionable tools for livestock hazard events that need more than a status read. */
const EVENT_TOOL_BY_EVENT_ID: Readonly<Record<string, string>> = {
  fox_raid: 'manage_predation action=install',
  wildlife: 'manage_predation action=install',
  predator_pressure: 'manage_predation action=install',
  livestock_disease: 'manage_livestock',
  // Hail damages panels and structures, so the watch/warning must point at the
  // structure lens rather than the agronomy scout.
  hail: 'get_structure_status',
};

/** Resolves an affected system to a registered tool an agent can call. */
function eventEnablingTool(
  affectedSystems: readonly string[],
  eventId?: string,
): string {
  if (eventId !== undefined) {
    const explicit = EVENT_TOOL_BY_EVENT_ID[eventId];
    if (explicit !== undefined) return explicit;
  }
  return (
    affectedSystems
      .map((system) => EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM[system])
      .find((tool): tool is string => tool !== undefined) ?? 'get_events'
  );
}

/**
 * Work-order/scheduler ignition target for a fire event: the machine bound to
 * an active field order burns first (hot engine, fuel, crop around it); only
 * with no active binding does the yard's first machine take the loss.
 * Purpose: gives the catalog fire path the same scheduler coupling as the
 * Night ignition roll in the machinery system. Owner: events.
 */
function fireTargetMachineId(state: FarmState): string | undefined {
  const bound = state.workOrders.find(
    (order) =>
      (order.status === 'active' || order.status === 'reserved') &&
      order.machineId !== null &&
      order.fieldId.length > 0,
  )?.machineId;
  if (
    typeof bound === 'string' &&
    state.machinery.machines.some((machine) => machine.machineId === bound)
  ) {
    return bound;
  }
  return state.machinery.machines[0]?.machineId;
}

/** Bounded standing-crop loss share by catalog fire severity band. */
const FIRE_CROP_LOSS_SHARE: Readonly<Record<GameEvent['severity'], number>> = {
  low: 0.1,
  medium: 0.2,
  high: 0.3,
};

/** Adjacent loss for catalog fires: a bounded share of standing biological
 * yield is lost (flowing to the harvested lot), the operator takes exposure
 * fatigue, and one observation per fire points at paid `repair_machine`
 * recovery. */
function applyFireFieldAndCrewLoss(
  state: FarmState,
  fireDamaged: ReadonlyMap<string, EventState>,
  clock: SimClock,
): FarmState {
  if (fireDamaged.size === 0) return state;
  let fields = state.fields;
  let labour = state.labour;
  let notices = state.notices;
  for (const [machineId, event] of fireDamaged) {
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === machineId,
    );
    const order = state.workOrders.find(
      (candidate) =>
        candidate.machineId === machineId &&
        (candidate.status === 'active' || candidate.status === 'reserved') &&
        candidate.fieldId.length > 0,
    );
    if (order !== undefined) {
      const fieldIndex = fields.findIndex(
        (candidate) => candidate.id === order.fieldId,
      );
      const field = fieldIndex >= 0 ? fields[fieldIndex] : undefined;
      const stand = field?.cropStand;
      if (
        field !== undefined &&
        stand?.biologicalYieldPerAcre !== undefined &&
        Number.isFinite(stand.biologicalYieldPerAcre)
      ) {
        const share = FIRE_CROP_LOSS_SHARE[event.severity] ?? 0.2;
        const kept =
          Math.max(
            0,
            Math.round(stand.biologicalYieldPerAcre * (1 - share) * 100),
          ) / 100;
        const nextFields = [...fields];
        nextFields[fieldIndex] = {
          ...field,
          cropStand: { ...stand, biologicalYieldPerAcre: kept },
        };
        fields = nextFields;
      }
      const operatorId = order.operatorId;
      if (
        operatorId !== null &&
        operatorId !== undefined &&
        labour !== undefined
      ) {
        const workerIndex = labour.workers.findIndex(
          (candidate) => candidate.id === operatorId,
        );
        if (workerIndex >= 0) {
          const worker = labour.workers[workerIndex];
          if (worker !== undefined) {
            labour = {
              ...labour,
              workers: labour.workers.map((candidate, index) =>
                index === workerIndex
                  ? {
                      ...candidate,
                      fatigue: Math.min(100, candidate.fatigue + 20),
                    }
                  : candidate,
              ),
            };
          }
        }
      }
    }
    const noticeId = `NOTICE-${MACHINE_FIRE_OBSERVATION_CODE}-${event.id}`;
    if (!notices.some((notice) => notice.id === noticeId)) {
      notices = [
        ...notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: MACHINE_FIRE_OBSERVATION_CODE,
          enablingTool: 'repair_machine',
          message:
            `Fire ${event.id} damaged machine ${machineId}: ` +
            `${machineFireLossPct(event.severity)}pt condition loss, ` +
            `out of service until tick ${machine?.readyTick ?? '?'}. ` +
            'Adjacent crop/worker loss applied; use repair_machine after the ready tick.',
        },
      ];
    }
  }
  return {
    ...state,
    fields,
    ...(labour === undefined ? {} : { labour }),
    notices,
  };
}

interface ScheduledEventOnset {
  readonly definition: EventsCatalog['events'][number];
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
  readonly onsetTick: number;
}

/** Finds the next seeded onset in the notice look-ahead window. */
function nextScheduledEvent(
  seed: string,
  definition: EventsCatalog['events'][number],
  clock: SimClock,
  annualProbability: number,
): ScheduledEventOnset | undefined {
  const tickProbability =
    1 - (1 - annualProbability) ** (1 / TICKS_PER_CROP_YEAR);
  for (let offset = 1; offset <= EVENT_STAGE_LOOKAHEAD_DAYS; offset += 1) {
    const absoluteDay =
      clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day - 1 + offset;
    const yearIndex = Math.floor(absoluteDay / DAYS_PER_CROP_YEAR);
    const day = (absoluteDay % DAYS_PER_CROP_YEAR) + 1;
    for (const phase of PHASES) {
      const draw = uniform(
        seed,
        'events',
        day,
        rngPhaseCoordinate(yearIndex, phase, 'event', definition.id),
        0,
      );
      if (draw < tickProbability) {
        return {
          definition,
          yearIndex,
          day,
          phase,
          onsetTick: absoluteDay * PHASES_PER_DAY + PHASES.indexOf(phase),
        };
      }
    }
  }
  return undefined;
}

/** Builds watch/warning notices for seeded events due inside the look-ahead. */
function stagedEventNotices(
  state: FarmState,
  seed: string,
  catalog: EventsCatalog,
  clock: SimClock,
  shockFrequencyMultiplier: number,
): FarmState['notices'][number][] {
  const notices: FarmState['notices'][number][] = [];
  const enabledExtremePack =
    state.climate?.enabledExtremePack ??
    state.runConfig?.enabledExtremePack ??
    DEFAULT_ENABLED_EXTREME_PACK;
  for (const definition of catalog.events) {
    if (definition.id === 'heat_dome' || definition.id === 'theft') continue;
    if (catalogEventDisabledByPack(definition.id, enabledExtremePack)) continue;
    const annualProbability = Math.min(
      1,
      definition.annual_probability * shockFrequencyMultiplier,
    );
    if (annualProbability <= 0) continue;
    const scheduled = nextScheduledEvent(
      seed,
      definition,
      clock,
      annualProbability,
    );
    if (scheduled === undefined) continue;
    const leadTicks = Math.max(
      PHASES_PER_DAY,
      Math.ceil(definition.duration_ticks * 0.25),
    );
    const stage = stageForTick(
      scheduled.onsetTick - leadTicks,
      scheduled.onsetTick,
      scheduled.onsetTick + definition.duration_ticks,
      clock.ticks,
    );
    if (stage !== 'watch' && stage !== 'warning') continue;
    const code = `EVENT_${stage.toUpperCase()}`;
    const id = `NOTICE-${code}-${scheduled.yearIndex}-${scheduled.day}-${scheduled.phase}-${definition.id}`;
    if (state.notices.some((notice) => notice.id === id)) continue;
    const eventId = `EV-${scheduled.yearIndex}-${scheduled.day}-${scheduled.phase}-${definition.id}`;
    if (state.events.some((event) => event.id === eventId)) continue;
    const enablingTool = eventEnablingTool(
      definition.affected_systems,
      definition.id,
    );
    const daysUntilOnset = Math.ceil(
      (scheduled.onsetTick - clock.ticks) / PHASES_PER_DAY,
    );
    const aidHint = droughtAidPrerequisiteHint(definition.id);
    notices.push({
      id,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code,
      message: `${definition.name} ${stage}: onset in ${daysUntilOnset} day(s); use ${enablingTool}${aidHint}`,
      enablingTool,
      daysUntilOnset,
    });
  }
  return notices;
}

/**
 * Dome pollination-loss band midpoint scaled by the event's magnitude band.
 * `EVENT_MAGNITUDES.heat_dome` (0.7-1.3) multiplies the calibrated midpoint
 * (0.075) and is clamped to the published `cornPollinationLossPerDay` band so a
 * "low" and a "high" dome no longer do the same per-day damage.
 */
export function heatDomeImpactBandMidpoint(
  severity: GameEvent['severity'],
  rawSeverity?: number,
): number {
  const midpoint = extremeSeverityMidpoint(
    'heat_dome',
    'cornPollinationLossPerDay',
  );
  const band = CALIBRATED_EXTREMES.find((extreme) => extreme.id === 'heat_dome')
    ?.severityBands.cornPollinationLossPerDay;
  const magnitude = eventMagnitude(
    'heat_dome',
    severity,
    rawSeverity ?? EVENT_SEVERITY_MAGNITUDE[severity],
  );
  const scaled = midpoint * magnitude;
  const clamped =
    band === undefined ? scaled : Math.max(band[0], Math.min(band[1], scaled));
  return Math.round(clamped * 100000) / 100000;
}

/** Arms one catalog event on a future day so zero-rate hazards are reachable. */
export function armCatalogEvent(
  state: FarmState,
  definition: EventsCatalog['events'][number],
  startDay: number,
): FarmState {
  const startTick =
    (state.clock.yearIndex * DAYS_PER_CROP_YEAR + startDay - 1) *
    PHASES_PER_DAY;
  const id = `EV-${state.clock.yearIndex}-armed-${definition.id}-${startDay}`;
  const durationTicks =
    definition.id === 'flood'
      ? majorFloodDurationTicks(PHASES_PER_DAY)
      : definition.duration_ticks;
  const event: EventState = {
    id,
    eventId: definition.id,
    name: definition.name,
    yearIndex: state.clock.yearIndex,
    day: startDay,
    phase: 'morning',
    startTick,
    expiresAtTick: startTick + durationTicks,
    severity: definition.severity,
    affectedSystems: [...definition.affected_systems],
    ...(definition.id === 'heat_dome'
      ? {
          impactBandMidpoint: heatDomeImpactBandMidpoint(definition.severity),
          tMaxUpliftC:
            Math.round(
              (5 + 4 * EVENT_SEVERITY_MAGNITUDE[definition.severity]) * 10,
            ) / 10,
        }
      : {}),
  };
  return {
    ...state,
    events: [...state.events, event],
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(`NOTICE-ARMED-${id}`, state.notices),
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'EVENT_ARMED',
        message: `${definition.name} armed for day ${startDay}; use get_events`,
        enablingTool: 'get_events',
      },
    ],
  };
}

/** Event ids whose severity can take the grid down (mirrors the power seam). */
const STORM_OUTAGE_EVENT_IDS: ReadonlySet<string> = new Set([
  'storm',
  'derecho',
  'hail',
  'blizzard',
  'winter_storm',
]);

/** Event ids that open a grid-outage incident and cut grid power. */
const GRID_OUTAGE_EVENT_IDS: ReadonlySet<string> = new Set([
  ...STORM_OUTAGE_EVENT_IDS,
  'power_outage',
]);

/** Event ids that damage structures when they land. */
const STORM_DAMAGE_EVENT_IDS: ReadonlySet<string> = new Set([
  ...STORM_OUTAGE_EVENT_IDS,
  'wind',
]);

/** Numeric hazard magnitude for an event's published severity band. */
const EVENT_SEVERITY_MAGNITUDE: Readonly<
  Record<GameEvent['severity'], number>
> = {
  low: 0.4,
  medium: 0.7,
  high: 1,
};

/** Bounded 0..2 hazard magnitude including any compound amplification. */
export function eventSeverityMagnitude(event: {
  readonly severity: GameEvent['severity'];
  readonly compoundFactor?: number;
}): number {
  return Math.min(
    2,
    EVENT_SEVERITY_MAGNITUDE[event.severity] *
      Math.max(1, event.compoundFactor ?? 1),
  );
}

/**
 * Published price-spike multiplier for the active event window at `tick`.
 * Purpose: one authority for the market system and the forecast replay walk so
 * both read the same bumped close.
 */
export function priceSpikeMultiplierAtTick(
  events: readonly EventState[] | undefined,
  tick: number,
): number {
  const activeSpikes = (events ?? []).filter(
    (event) =>
      event.eventId === 'price_spike' &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
  if (activeSpikes.length === 0) return 1;
  const severityMagnitude = activeSpikes.reduce(
    (largest, event) => Math.max(largest, eventSeverityMagnitude(event)),
    0,
  );
  const rawMagnitude = eventMagnitude('price_spike', 'low') * severityMagnitude;
  return (
    Math.round(
      (1 + Math.min(Math.max(0, EVENT_MAGNITUDE_CEILING - 1), rawMagnitude)) *
        1000,
    ) / 1000
  );
}

// @lat: [[events-markets#Markets and risks#Events]]
/** Checks whether an event is currently active under its schedule and conditions. */
export function isEventActive(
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

/** Catalog event ids that declare a drought. */
export const DROUGHT_EVENT_IDS = ['drought', 'severe_drought'] as const;

/** True when a catalog event id declares a drought (normal or severe). */
export function isDroughtEventId(eventId: string): boolean {
  return (DROUGHT_EVENT_IDS as readonly string[]).includes(eventId);
}

/** True when an active event declares a drought under its schedule. */
export function isDroughtEventActive(
  events: readonly EventState[],
  tick: number,
): boolean {
  return events.some(
    (event) =>
      isDroughtEventId(event.eventId) &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
}

/** Forage-aid prerequisite hint appended to a drought watch/warning notice. */
export function droughtAidPrerequisiteHint(eventId: string): string {
  return isDroughtEventId(eventId)
    ? '; forage disaster aid needs file_acreage_report + enroll_insurance before the day-15 sales closing'
    : '';
}

/** True when a declared drought event or the current climate regime makes drought active. */
export function droughtActiveForState(
  state: FarmState,
  clock: SimClock,
): boolean {
  return (
    isDroughtEventActive(state.events, clock.ticks) ||
    state.climate?.regime?.kind === 'drought'
  );
}

const EVENT_CATALOG: readonly Omit<GameEvent, 'day'>[] = [
  {
    id: 'drought',
    severity: 'high',
    affectedSystems: ['agronomy', 'livestock', 'apiary'],
  },
  { id: 'frost', severity: 'medium', affectedSystems: ['agronomy'] },
  {
    id: 'breakdown',
    severity: 'medium',
    affectedSystems: ['machinery', 'scheduler'],
  },
  { id: 'price_spike', severity: 'low', affectedSystems: ['markets'] },
];

/** Shared per-tick event roll predicate used by the live roller and helpers. */
export function eventTriggersOnTick(input: {
  readonly seed: string;
  readonly day: number;
  readonly phase: string;
  readonly yearIndex: number;
  readonly eventId: string;
  readonly tickProbability: number;
}): boolean {
  return (
    uniform(
      input.seed,
      'events',
      input.day,
      rngPhaseCoordinate(input.yearIndex, input.phase, 'event', input.eventId),
      0,
    ) < input.tickProbability
  );
}

/**
 * Annual day draw for a `markets`-triggered event. Purpose: market events are
 * scheduleable day-level shocks that always open at the morning phase, so the
 * evening sale window is reachable on the same day. The per-tick lottery used
 * for weather could roll a one-day spike at the evening tick and let it expire
 * before the next interactive sale window.
 */
export function marketEventDayForYear(input: {
  readonly seed: string;
  readonly eventId: string;
  readonly yearIndex: number;
  readonly annualProbability: number;
}): number {
  if (
    !Number.isFinite(input.annualProbability) ||
    input.annualProbability <= 0
  ) {
    return 0;
  }
  const p = Math.min(1, input.annualProbability);
  const draw = uniform(
    input.seed,
    'events',
    input.yearIndex,
    `market-event-${input.eventId}`,
    4,
  );
  if (draw >= p) return 0;
  return 1 + Math.floor((draw / p) * DAYS_PER_CROP_YEAR);
}

/** Rolls per-tick hazards and returns triggered events. */
export function rollEvents(
  seed: string,
  day: number,
  phase: string,
  pYear: number,
  yearIndex = 0,
): GameEvent[] {
  const pTick = 1 - (1 - pYear) ** (1 / TICKS_PER_CROP_YEAR);
  const triggered: GameEvent[] = [];
  for (const entry of EVENT_CATALOG) {
    if (
      eventTriggersOnTick({
        seed,
        day,
        phase,
        yearIndex,
        eventId: entry.id,
        tickProbability: pTick,
      })
    ) {
      triggered.push({ ...entry, day });
    }
  }
  return triggered;
}

export const HEAT_DOME_TRIGGER_BAND_C = {
  minC: 30,
  maxC: 34,
} as const;
// @lat: [[weather#Weather and climate#Daily weather]]
/** Minimum temperature that counts toward a heat-dome trigger. */
export const HEAT_DOME_TRIGGER_TEMP_C = 32;
/**
 * Consecutive hot days required to arm a calibrated heat dome.
 * Purpose: dome arming only. Crop flowering heat-kill reads the per-crop
 * `minimumHotDays` in FLOWERING_HEAT_RULES, so changing this threshold cannot
 * also change crop damage.
 */
export const HEAT_DOME_REQUIRED_HOT_DAYS = 5;
/** Catalog duration floor for a sustained heat-dome event. */
export const HEAT_DOME_MIN_DURATION_TICKS = 20;

export function heatDomeHotDayThresholdC(): number {
  return Math.max(HEAT_DOME_TRIGGER_BAND_C.minC, HEAT_DOME_TRIGGER_TEMP_C);
}

/**
 * Heat-dome arming band.
 * `requiredHotDays` is the dome threshold, not a crop heat-kill threshold.
 */
export function heatDomeTriggerBand(): {
  readonly triggerTempC: number;
  readonly minC: number;
  readonly maxC: number;
  readonly requiredHotDays: number;
} {
  return {
    triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
    minC: HEAT_DOME_TRIGGER_BAND_C.minC,
    maxC: Math.max(HEAT_DOME_TRIGGER_BAND_C.maxC, HEAT_DOME_TRIGGER_TEMP_C),
    requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
  };
}

const PROVISIONAL_WIND_ENVELOPE_MAX_MS = (2 + 3 + 1 + 0.45 * 14) * 1.2;

export const DERECHO_LIVE_WIND_BAND_MPH =
  Math.round(PROVISIONAL_WIND_ENVELOPE_MAX_MS * MPH_PER_MS * 10) / 10;

export function liveWindBandMphForDay(
  seed: string,
  day: number,
  climate?: ClimateState | undefined,
): number {
  return windMphFromMs(
    weatherForRunDay({ seed, climate, yearIndex: 0, day }).windMs,
  );
}

/** Rain in the trailing 48 hours required for a live flood trigger. */
export const FLOOD_LIVE_RAIN_48H_MM = 30;
/** Rain in the trailing 7 days required for a live flood trigger. */
export const FLOOD_LIVE_RAIN_7D_MM = 55;
/** Soil water-filled pore space at or above which the ground is saturated. */
export const FLOOD_LIVE_WFPS = 0.8;
/** Surface ponding depth in mm that counts as inundation without full WFPS. */
export const FLOOD_LIVE_POND_MM = 5;

export interface FloodLiveBand {
  readonly rain48hMm: number;
  readonly rain7dMm: number;
  readonly wfps: number;
  readonly pondMm: number;
  readonly exceed: boolean;
}

/** Live 48-hour and 7-day rain plus soil saturation band for `major_flood`. */
export function floodLiveBandForState(input: {
  readonly state?: FarmState | undefined;
  readonly seed: string;
  readonly climate?: ClimateState | undefined;
  readonly yearIndex: number;
  readonly day: number;
}): FloodLiveBand {
  const dayRain = (day: number): number =>
    weatherForRunDay({
      seed: input.seed,
      climate: input.climate,
      yearIndex: input.yearIndex,
      day,
    }).precipMm;
  let rain48hMm = 0;
  for (let day = Math.max(1, input.day - 1); day <= input.day; day += 1) {
    rain48hMm += dayRain(day);
  }
  let rain7dMm = 0;
  for (let day = Math.max(1, input.day - 6); day <= input.day; day += 1) {
    rain7dMm += dayRain(day);
  }
  let wfps = 0;
  let pondMm = 0;
  const fields = input.state?.fields ?? [];
  if (fields.length > 0) {
    let wfpsTotal = 0;
    for (const field of fields) {
      wfpsTotal += waterFilledPoreSpace(field.soil);
      const infiltration = infiltrationCapacityMm(
        field.soil.texture,
        field.soil.organicMatterPct,
      );
      const runoff = field.rainMmLast48h ?? rain48hMm;
      const pond =
        field.drainage === undefined
          ? Math.max(0, runoff - infiltration * 2)
          : pondDepthMmForField(
              field.drainage,
              runoff,
              infiltration,
              input.day,
            );
      pondMm = Math.max(pondMm, pond);
    }
    wfps = wfpsTotal / fields.length;
  } else if (rain48hMm >= FLOOD_LIVE_RAIN_48H_MM) {
    wfps = FLOOD_LIVE_WFPS;
  }
  return {
    rain48hMm: Math.round(rain48hMm * 10) / 10,
    rain7dMm: Math.round(rain7dMm * 10) / 10,
    wfps: Math.round(wfps * 100) / 100,
    pondMm: Math.round(pondMm * 10) / 10,
    exceed:
      rain48hMm >= FLOOD_LIVE_RAIN_48H_MM &&
      rain7dMm >= FLOOD_LIVE_RAIN_7D_MM &&
      (wfps >= FLOOD_LIVE_WFPS || pondMm >= FLOOD_LIVE_POND_MM),
  };
}

export const HEAT_DOME_LIVE_MONTHS: readonly number[] = [7];

export function heatDomeLiveBand(): {
  readonly months: readonly number[];
  readonly triggerTempC: number;
  readonly requiredHotDays: number;
} {
  return {
    months: [...HEAT_DOME_LIVE_MONTHS],
    triggerTempC: HEAT_DOME_TRIGGER_TEMP_C,
    requiredHotDays: HEAT_DOME_REQUIRED_HOT_DAYS,
  };
}

export function armedEventIds(state: FarmState): readonly string[] {
  return state.events
    .filter((event) => event.id.includes('-armed-'))
    .map((event) => event.eventId);
}

export function seededEventStartDay(
  seed: string,
  eventId: string,
  yearIndex: number,
  currentDay = 1,
): number {
  const draw = uniform(seed, 'events', yearIndex, `seeded-event-${eventId}`, 0);
  const earliest = Math.min(DAYS_PER_CROP_YEAR, Math.max(1, currentDay) + 1);
  return earliest + Math.floor(draw * (DAYS_PER_CROP_YEAR - earliest + 1));
}

export function armSeededEvent(
  state: FarmState,
  definition: EventsCatalog['events'][number],
  seed: string,
  startDay?: number,
): FarmState {
  return armCatalogEvent(
    state,
    definition,
    startDay ??
      seededEventStartDay(
        seed,
        definition.id,
        state.clock.yearIndex,
        state.clock.day,
      ),
  );
}

/** Consecutive days ending on `day` whose maximum temperature clears the dome band. */
export function hotDayStreak(
  seed: string,
  climate: ClimateState | undefined,
  yearIndex: number,
  day: number,
): number {
  const thresholdC = heatDomeHotDayThresholdC();
  let streak = 0;
  for (let current = day; current >= 1; current -= 1) {
    const weather = weatherForRunDay({
      seed,
      climate,
      yearIndex,
      day: current,
    });
    if (weather.tMaxC < thresholdC) break;
    streak += 1;
  }
  return streak;
}

/** True when the calibrated heat-dome pack is enabled and this year rolls a dome. */
export function heatDomeArmedForYear(
  seed: string,
  yearIndex: number,
  enabledExtremePack: readonly string[],
): boolean {
  if (!extremeEnabled('heat_dome', enabledExtremePack)) return false;
  return (
    uniform(seed, 'events', yearIndex, 'heat-dome-arm', 0) <
    extremeAnnualProbability('heat_dome')
  );
}

/** True when an id names a shipped compound-disaster campaign. */
function isCompoundDisasterCampaign(campaignId: string): boolean {
  return Object.hasOwn(COMPOUND_DISASTER_CAMPAIGNS, campaignId);
}

/** Arms a scripted compound campaign on the opening farm's run config. */
export function startDisasterCampaign(
  state: FarmState,
  campaignId: string,
  startDay: number,
): FarmState {
  if (!isCompoundDisasterCampaign(campaignId)) return state;
  return {
    ...state,
    runConfig: {
      ...state.runConfig,
      activeDisasterCampaign: { campaignId, startDay },
    },
  };
}

export const DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000;

export type DisasterCampaignArmingResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

export function armDisasterCampaign(
  state: FarmState,
  campaignId: string,
  startDay: number,
): DisasterCampaignArmingResult {
  if (!isCompoundDisasterCampaign(campaignId)) {
    return { ok: false, code: 'UNKNOWN_DISASTER_CAMPAIGN' };
  }
  if (!Number.isSafeInteger(startDay) || startDay < 1 || startDay > 365) {
    return { ok: false, code: 'INVALID_CAMPAIGN_START_DAY' };
  }
  if (startDay < state.clock.day) {
    return { ok: false, code: 'CAMPAIGN_START_IN_PAST' };
  }
  const existing = state.runConfig?.activeDisasterCampaign;
  if (existing?.campaignId === campaignId && existing.startDay === startDay) {
    return { ok: false, code: 'CAMPAIGN_ALREADY_ARMED' };
  }
  const costCents = DISASTER_CAMPAIGN_ARMING_COST_CENTS;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Disaster campaign retainer: ${campaignId}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      runConfig: {
        ...state.runConfig,
        activeDisasterCampaign: { campaignId, startDay },
      },
    },
  };
}

// @lat: [[weather#Weather and climate#Seed and rate authority]]
export const WILDFIRE_SMOKE_INDEX = WILDFIRE_SMOKE_WORK_INDEX;

/** Maps a campaign shock kind to the catalog event id that realises it. */
const CAMPAIGN_STEP_EVENT_IDS: Readonly<Record<string, string>> = {
  derecho: 'derecho',
  flood: 'flood',
  drought: 'drought',
  heat_wave: 'heat_dome',
  power_outage: 'power_outage',
  price_spike: 'price_spike',
  fuel_shortage: 'fuel_shortage',
  hail: 'hail',
  wind: 'wind',
  replant_squeeze: 'replant_squeeze',
};

/** Resolves catalogued event hazards at each completed phase tick. */
/** Maps a catalog event id to the playbook incident kinds it opens. */
export function incidentKindsForEventId(
  eventId: string,
): readonly IncidentKind[] {
  if (eventId === 'derecho') return ['wind', 'power_outage'];
  if (eventId === 'flood') return ['flood'];
  if (eventId === 'fire') return ['barn_fire'];
  if (eventId === 'hail') return ['hail'];
  if (eventId === 'wind') return ['wind'];
  if (eventId === 'replant_squeeze') return ['replant_squeeze'];
  if (eventId === 'power_outage' || STORM_OUTAGE_EVENT_IDS.has(eventId)) {
    return ['power_outage'];
  }
  return [];
}

/**
 * Opens the playbook incident for any active hazard event that has no linked
 * incident yet. Purpose: armed and campaign events enter the state directly on
 * `startTick`, bypassing the trigger roll, so without this reconciliation the
 * calibrated 70-tick flood never surfaces `INCIDENT_FLOOD_OPENED`.
 */
function reconcileActiveEventIncidents(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  const active = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && clock.ticks < event.expiresAtTick,
  );
  if (active.length === 0) return state;
  let next = state;
  for (const event of active) {
    for (const incidentKind of incidentKindsForEventId(event.eventId)) {
      const alreadyLinked = (next.extendedSystems?.incidents ?? []).some(
        (incident) =>
          incident.eventId === event.id && incident.kind === incidentKind,
      );
      if (alreadyLinked) continue;
      const handoffNoticeId = `NOTICE-INCIDENT-${incidentKind.toUpperCase()}-${event.id}`;
      if (next.notices.some((notice) => notice.id === handoffNoticeId)) {
        continue;
      }
      const opened = openIncident(next, incidentKind, clock, seed, {
        eventId: event.id,
        severity: event.severity,
        deadlineTick: event.expiresAtTick,
      });
      if (!opened.ok) continue;
      next = {
        ...opened.state,
        notices: [
          ...opened.state.notices,
          {
            id: handoffNoticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: `INCIDENT_${incidentKind.toUpperCase()}_OPENED`,
            message: `${event.name} auto-opened an ${incidentKind} incident; use respond_to_incident to mitigate`,
          },
        ],
      };
    }
  }
  return next;
}

export function createEventSystem(catalog: EventsCatalog): TickSystem {
  const system: TickSystem = {
    name: 'events',
    run: (inputState, context) => {
      const seed = systemSeed(context);
      const clock = context.completedClock;
      const state = reconcileActiveEventIncidents(inputState, clock, seed);
      const triggered: EventState[] = [];
      const targetMachineId = state.machinery.machines[0]?.machineId;
      const fireTargetMachineIdValue = fireTargetMachineId(state);
      // A catalog baked by `applyDifficultyToCatalog` already carries the tier
      // shock weighting in its annual probabilities, so the event system must
      // not apply the multiplier a second time.
      const shockFrequencyMultiplier =
        catalog.weighted_for_tier === undefined
          ? shockFrequencyMultiplierFor(state.runConfig)
          : 1;
      const enabledExtremePack =
        state.climate?.enabledExtremePack ??
        state.runConfig?.enabledExtremePack ??
        DEFAULT_ENABLED_EXTREME_PACK;
      const liveHazardTriggersEnabled = liveHazardTriggersEnabledFor(
        state.runConfig,
      );
      for (const definition of catalog.events) {
        if (catalogEventDisabledByPack(definition.id, enabledExtremePack)) {
          continue;
        }
        const isHeatDome = definition.id === 'heat_dome';
        const annualProbability = isHeatDome
          ? extremeAnnualProbability('heat_dome')
          : Math.min(
              1,
              definition.annual_probability * shockFrequencyMultiplier,
            );
        const tickProbability =
          1 - (1 - annualProbability) ** (1 / TICKS_PER_CROP_YEAR);
        const isTheft = definition.id === 'theft';
        const theftDay =
          1 +
          Math.floor(
            uniform(seed, 'events', clock.yearIndex, 'theft-day', 0) * 365,
          );
        // Market-triggered events are day-level shocks that open at morning so
        // their evening sale window is always inside the event duration.
        const isMarketEvent = definition.trigger === 'markets';
        const marketEventDay = isMarketEvent
          ? marketEventDayForYear({
              seed,
              eventId: definition.id,
              yearIndex: clock.yearIndex,
              annualProbability,
            })
          : 0;
        // Hail is a single storm day per season rather than an independent
        // per-tick lottery: one annual draw decides whether the year sees hail
        // and, when it does, which calendar day the swath sweeps the farm.
        const isHail = definition.id === 'hail';
        const hailSeasonDraw = uniform(
          seed,
          'events',
          clock.yearIndex,
          'hail-season',
          5,
        );
        const hailStormDay =
          annualProbability > 0 && hailSeasonDraw < annualProbability
            ? 1 + Math.floor((hailSeasonDraw / annualProbability) * 365)
            : 0;
        // One physical dome produces one event record: the trigger streak can
        // stay above the threshold for several nights, and each night must not
        // mint a new hazard that self-compounds. A campaign-armed placeholder
        // (`-armed-`) does not count as the fired dome.
        const domeFiredThisYear = isHeatDome
          ? state.events.some(
              (event) =>
                event.eventId === 'heat_dome' &&
                event.yearIndex === clock.yearIndex &&
                !event.id.includes('-armed-'),
            )
          : false;
        let triggeredNow: boolean;
        if (isHeatDome) {
          triggeredNow =
            !domeFiredThisYear &&
            clock.phase === 'night' &&
            heatDomeArmedForYear(seed, clock.yearIndex, enabledExtremePack) &&
            hotDayStreak(seed, state.climate, clock.yearIndex, clock.day) >=
              HEAT_DOME_REQUIRED_HOT_DAYS;
        } else if (isHail) {
          triggeredNow =
            hailStormDay > 0 &&
            clock.phase === 'night' &&
            clock.day === hailStormDay;
        } else if (isMarketEvent) {
          triggeredNow =
            marketEventDay > 0 &&
            clock.phase === 'morning' &&
            clock.day === marketEventDay;
        } else {
          triggeredNow = isTheft
            ? annualProbability > 0 &&
              uniform(seed, 'events', clock.yearIndex, 'theft-occurrence', 0) <
                annualProbability &&
              clock.phase === 'night' &&
              clock.day === theftDay
            : eventTriggersOnTick({
                seed,
                day: clock.day,
                phase: clock.phase,
                yearIndex: clock.yearIndex,
                eventId: definition.id,
                tickProbability,
              });
        }
        if (!triggeredNow) {
          continue;
        }
        if (
          isHeatDome &&
          !HEAT_DOME_LIVE_MONTHS.includes(weatherMonthForRunDay(clock.day))
        ) {
          continue;
        }
        if (
          liveHazardTriggersEnabled &&
          definition.id === 'derecho' &&
          liveWindBandMphForDay(seed, clock.day, state.climate) <
            DERECHO_LIVE_WIND_BAND_MPH
        ) {
          continue;
        }
        if (
          definition.id === 'flood' &&
          !floodLiveBandForState({
            state,
            seed,
            climate: state.climate,
            yearIndex: clock.yearIndex,
            day: clock.day,
          }).exceed
        ) {
          continue;
        }
        const hailRawSeverity =
          definition.id === 'hail'
            ? Math.round(
                uniform(seed, 'events', clock.yearIndex, 'hail-severity', 0) *
                  1000,
              ) / 1000
            : undefined;
        const event: EventState = {
          id: `EV-${clock.yearIndex}-${clock.day}-${clock.phase}-${definition.id}`,
          eventId: definition.id,
          name: definition.name,
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick:
            clock.ticks +
            (definition.id === 'flood'
              ? majorFloodDurationTicks(PHASES_PER_DAY)
              : isHeatDome
                ? Math.max(
                    HEAT_DOME_MIN_DURATION_TICKS,
                    definition.duration_ticks,
                  )
                : definition.duration_ticks),
          severity:
            hailRawSeverity === undefined
              ? definition.severity
              : hailRawSeverity >= 0.75
                ? 'high'
                : hailRawSeverity <= 0.25
                  ? 'low'
                  : 'medium',
          ...(hailRawSeverity === undefined
            ? {}
            : { rawSeverity: hailRawSeverity }),
          affectedSystems: [...definition.affected_systems],
          ...(isHeatDome
            ? {
                impactBandMidpoint: heatDomeImpactBandMidpoint(
                  definition.severity,
                  uniform(
                    seed,
                    'events',
                    clock.yearIndex,
                    'heat-dome-magnitude',
                    0,
                  ),
                ),
                tMaxUpliftC:
                  Math.round(
                    (5 + 4 * EVENT_SEVERITY_MAGNITUDE[definition.severity]) *
                      10,
                  ) / 10,
              }
            : {}),
          ...(definition.id === 'breakdown' && targetMachineId !== undefined
            ? { targetMachineId }
            : {}),
          ...(definition.id === 'fire' && fireTargetMachineIdValue !== undefined
            ? { targetMachineId: fireTargetMachineIdValue }
            : {}),
          ...(isTheft
            ? { siteId: theftSiteId(state, seed, clock.yearIndex) }
            : {}),
        };
        triggered.push(event);
      }

      // Deterministic storage hazard: one `silo_heating` event per at-risk
      // lot per year, gated by the same predicate as the Night loss/notice.
      if (clock.phase === 'night') {
        const siloHeatingDefinition = catalog.events.find(
          (definition) => definition.id === 'silo_heating',
        );
        if (siloHeatingDefinition !== undefined) {
          const atRisk = siloHeatingRiskLots(
            state.inventory.filter(
              (lot) => lot.wetHoldingLimitHours !== undefined,
            ),
          );
          for (const lotId of atRisk) {
            const id = `EV-${clock.yearIndex}-silo_heating-${lotId}`;
            if (state.events.some((event) => event.id === id)) continue;
            triggered.push({
              id,
              eventId: 'silo_heating',
              name: `${siloHeatingDefinition.name}: ${lotId}`,
              yearIndex: clock.yearIndex,
              day: clock.day,
              phase: clock.phase,
              startTick: clock.ticks,
              expiresAtTick: clock.ticks + siloHeatingDefinition.duration_ticks,
              severity: siloHeatingDefinition.severity,
              affectedSystems: [...siloHeatingDefinition.affected_systems],
            });
          }
        }
      }

      const campaign = state.runConfig?.activeDisasterCampaign;
      if (campaign !== undefined && clock.phase === 'night') {
        for (const step of activeCompoundDisasters(
          campaign.campaignId,
          campaign.startDay,
          clock.day,
        )) {
          if (step.startDay !== clock.day) continue;
          const eventId = CAMPAIGN_STEP_EVENT_IDS[step.kind] ?? step.kind;
          const id = `EV-${clock.yearIndex}-campaign-${campaign.campaignId}-${step.kind}-${step.startDay}`;
          if (state.events.some((event) => event.id === id)) continue;
          const durationDays = Math.max(1, step.endDay - step.startDay + 1);
          triggered.push({
            id,
            eventId,
            name: `${campaign.campaignId}: ${step.kind}`,
            yearIndex: clock.yearIndex,
            day: clock.day,
            phase: clock.phase,
            startTick: clock.ticks,
            expiresAtTick: clock.ticks + durationDays * 4,
            severity:
              step.severity >= 0.75
                ? 'high'
                : step.severity >= 0.4
                  ? 'medium'
                  : 'low',
            affectedSystems: ['events', 'agronomy'],
            campaignId: campaign.campaignId,
            rawSeverity: step.severity,
            ...(eventId === 'heat_dome'
              ? {
                  tMaxUpliftC: Math.round((5 + 4 * step.severity) * 10) / 10,
                  impactBandMidpoint: heatDomeImpactBandMidpoint(
                    step.severity >= 0.75
                      ? 'high'
                      : step.severity >= 0.4
                        ? 'medium'
                        : 'low',
                    step.severity,
                  ),
                }
              : {}),
          });
        }
      }

      // Armed catalog events (`armCatalogEvent`, `arm_disaster_campaign`) are
      // already in `state.events`; they never pass through `triggered`, so
      // their damage/outage paths must be driven from the active window.
      const armedOnsetEvents = state.events.filter(
        (event) =>
          event.id.includes('-armed-') &&
          event.startTick <= clock.ticks &&
          clock.ticks < event.expiresAtTick,
      );
      const alreadyActive = activeHazardCount(
        state,
        campaign === undefined
          ? []
          : activeCompoundDisasters(
              campaign.campaignId,
              campaign.startDay,
              clock.day,
            ).filter((step) => step.startDay < clock.day),
        campaign?.campaignId,
      );
      const compoundFactor = compoundEventFactor(
        alreadyActive + triggered.length,
      );
      for (const event of triggered) {
        (event as { compoundFactor?: number }).compoundFactor = compoundFactor;
      }

      let ledger = state.ledger;
      let eventExpenseCents = 0;
      for (const event of triggered) {
        if (event.eventId === 'fire') {
          // Once-only: replay and reflection re-runs must not re-post the
          // same fire's cash loss. The `onceKey` binds the posting to the
          // event id; the condition write-down below couples to NAV through
          // the resale basis whether or not cash moves here.
          const onceKey = `fire-loss:${event.id}`;
          if (ledger.postings.some((posting) => posting.onceKey === onceKey)) {
            continue;
          }
          const cost = eventLossCents({
            eventId: event.eventId,
            severity: event.severity,
            rawSeverity: event.rawSeverity,
            exposureCents: 120_000,
            compoundFactor: event.compoundFactor,
          });
          if (cost > 0) {
            ledger = postLedgerEntry(
              ledger,
              clock,
              `Event repairs + fire liability: ${event.name}`,
              [
                {
                  accountId: 'repairs',
                  direction: 'debit',
                  amountCents: cost,
                },
                { accountId: 'cash', direction: 'credit', amountCents: cost },
              ],
              onceKey,
            );
            eventExpenseCents += cost;
          }
        }
      }
      const chainNotices = lifecycleChainNotices(
        LIFECYCLE_CHAINS,
        { yearIndex: clock.yearIndex, day: clock.day, phase: clock.phase },
        state.notices.map((notice) => notice.id),
      );
      if (
        triggered.length === 0 &&
        chainNotices.length === 0 &&
        armedOnsetEvents.length === 0
      ) {
        return state;
      }
      const damageEvents: EventState[] = [
        ...triggered,
        ...armedOnsetEvents.filter(
          (armed) => !triggered.some((event) => event.id === armed.id),
        ),
      ];

      const breakdownEvents = new Map<string, EventState>();
      for (const event of triggered) {
        if (
          event.eventId === 'breakdown' &&
          event.targetMachineId !== undefined &&
          !breakdownEvents.has(event.targetMachineId)
        ) {
          breakdownEvents.set(event.targetMachineId, event);
        }
      }
      const eventDamage = new Map<
        string,
        { readonly assetIds: Set<string>; writeDownCents: number }
      >();
      const addEventDamage = (
        eventRecordId: string,
        assetId: string,
        writeDownCents: number,
      ): void => {
        const entry = eventDamage.get(eventRecordId) ?? {
          assetIds: new Set<string>(),
          writeDownCents: 0,
        };
        entry.assetIds.add(assetId);
        entry.writeDownCents += Math.max(0, Math.round(writeDownCents));
        eventDamage.set(eventRecordId, entry);
      };
      // Fire ignition targets: the work-order/scheduler binding resolved at
      // trigger time. Condition loss, downtime and NAV coupling apply through
      // `applyMachineFireDamage`; an already-stamped machine keeps its loss
      // (replay/reflection must not stack fires).
      const fireDamaged = new Map<string, (typeof triggered)[number]>();
      for (const event of triggered) {
        if (event.eventId !== 'fire' || event.targetMachineId === undefined) {
          continue;
        }
        if (!fireDamaged.has(event.targetMachineId)) {
          fireDamaged.set(event.targetMachineId, event);
        }
      }
      // Structure fire damages one deterministic structure per event.
      const burnedStructures = new Map<
        string,
        { readonly damage: number; readonly eventId: string }
      >();
      for (const event of triggered) {
        if (event.eventId !== 'fire') continue;
        const candidates = state.structures;
        if (candidates.length === 0) continue;
        const target = candidates[clock.day % candidates.length];
        if (target === undefined) continue;
        const current = burnedStructures.get(target.id) ?? {
          damage: 0,
          eventId: event.id,
        };
        burnedStructures.set(target.id, {
          damage: Math.min(100, current.damage + 25),
          eventId: current.eventId,
        });
      }
      const smokeWindow =
        isEventActive(
          [...state.events, ...triggered],
          'wildfire_smoke',
          clock.ticks,
        ) && state.extendedSystems?.workWindow !== undefined
          ? {
              ...state.extendedSystems,
              workWindow: {
                today: {
                  ...state.extendedSystems.workWindow.today,
                  smokeIndex: Math.max(
                    state.extendedSystems.workWindow.today.smokeIndex,
                    WILDFIRE_SMOKE_INDEX,
                  ),
                },
              },
            }
          : state.extendedSystems;
      let base: FarmState = {
        ...state,
        ledger,
        ...(eventExpenseCents > 0
          ? {
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            }
          : {}),
        ...(smokeWindow === state.extendedSystems
          ? {}
          : { extendedSystems: smokeWindow }),
        events: [...state.events, ...triggered],
        machinery: {
          machines: state.machinery.machines.map((machine) => {
            const breakdown = breakdownEvents.get(machine.machineId);
            if (breakdown !== undefined) {
              addEventDamage(
                breakdown.id,
                machine.machineId,
                machine.resaleValueCents,
              );
              return withRecomputedResale(machine, 0, {
                yearIndex: clock.yearIndex,
                day: clock.day,
              });
            }
            const fire = fireDamaged.get(machine.machineId);
            if (fire === undefined || machine.lastFireEventId === fire.id) {
              return machine;
            }
            const damaged = applyMachineFireDamage(
              machine,
              machineFireLossPct(fire.severity),
              clock.ticks,
              fire.id,
            );
            addEventDamage(
              fire.id,
              machine.machineId,
              machine.resaleValueCents - damaged.resaleValueCents,
            );
            return damaged;
          }),
        },
        structures: state.structures.map((structure) => {
          const burned = burnedStructures.get(structure.id);
          if (burned === undefined || burned.damage <= 0) return structure;
          const written = applyStructureConditionWrite(
            structure,
            structure.condition - burned.damage,
          );
          addEventDamage(
            burned.eventId,
            structure.id,
            structure.resaleValueCents - written.resaleValueCents,
          );
          return written;
        }),
        notices: [
          ...state.notices,
          ...triggered.map((event) => ({
            id: `NOTICE-${event.id}`,
            day: event.day,
            yearIndex: event.yearIndex,
            phase: event.phase,
            code: `EVENT_${event.eventId.toUpperCase()}`,
            message: `${event.name} event (${event.severity})`,
            ...(event.eventId === 'fire'
              ? { enablingTool: 'respond_to_incident' }
              : {}),
          })),
          ...(compoundFactor > 1
            ? [
                {
                  id: `NOTICE-COMPOUND-${clock.yearIndex}-${clock.day}`,
                  day: clock.day,
                  yearIndex: clock.yearIndex,
                  phase: clock.phase,
                  code: 'COMPOUND_EVENT_FACTOR',
                  message: `${alreadyActive + triggered.length} overlapping hazards; compound loss factor ${compoundFactor}`,
                },
              ]
            : []),
          ...chainNotices.map((notice) => ({
            id: notice.id,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: notice.code,
            message: notice.message,
          })),
        ],
      };
      // Adjacent loss for each catalog fire: the bound order's standing crop takes a
      // bounded severity haircut (flowing to the harvested lot), the bound operator takes
      // exposure fatigue (availability follows the fatigue gate), and the machine write-down surfaces one observation pointing at paid `repair_machine` recovery.
      base = applyFireFieldAndCrewLoss(base, fireDamaged, clock);
      for (const event of triggered) {
        for (const incidentKind of incidentKindsForEventId(event.eventId)) {
          const handoffNoticeId = `NOTICE-INCIDENT-${incidentKind.toUpperCase()}-${clock.yearIndex}-${clock.day}`;
          if (base.notices.some((notice) => notice.id === handoffNoticeId)) {
            continue;
          }
          const opened = openIncident(base, incidentKind, clock, seed, {
            eventId: event.id,
            severity: event.severity,
            deadlineTick: event.expiresAtTick,
          });
          if (!opened.ok) {
            if (opened.code === 'RECORD_CAP_EXCEEDED') {
              const capNoticeId = `NOTICE-INCIDENT-CAP-EXCEEDED-${clock.yearIndex}-${clock.day}-${incidentKind}`;
              if (!base.notices.some((notice) => notice.id === capNoticeId)) {
                base = {
                  ...base,
                  notices: [
                    ...base.notices,
                    {
                      id: capNoticeId,
                      day: clock.day,
                      yearIndex: clock.yearIndex,
                      phase: clock.phase,
                      code: 'INCIDENT_CAP_EXCEEDED',
                      enablingTool: 'get_incident_status',
                      message: `Incident cap (${MAX_INCIDENTS}) reached; ${event.name} could not open an ${incidentKind} incident`,
                    },
                  ],
                };
              }
            }
            continue;
          }
          base = {
            ...opened.state,
            notices: [
              ...opened.state.notices,
              {
                id: handoffNoticeId,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: `INCIDENT_${incidentKind.toUpperCase()}_OPENED`,
                message: `${event.name} auto-opened an ${incidentKind} incident; use respond_to_incident to mitigate`,
              },
            ],
          };
        }
      }
      for (const event of damageEvents) {
        if (!GRID_OUTAGE_EVENT_IDS.has(event.eventId)) continue;
        const severity = eventSeverityMagnitude(event);
        const reported = STORM_OUTAGE_EVENT_IDS.has(event.eventId)
          ? reportStormGridOutage(base, event.eventId, severity)
          : reportGridOutage(
              base,
              stormOutageDays('storm', severity) ?? GRID_OUTAGE_DAYS,
              event.eventId,
            );
        if (!reported.ok) {
          // A storm or campaign power_outage step landing on an already-down
          // grid joins the running outage instead of silently shortening the
          // declared duration.
          if (
            reported.code === 'ALREADY_OUT' &&
            event.eventId === 'power_outage'
          ) {
            const plannedDays = Math.max(
              1,
              Math.round((event.expiresAtTick - event.startTick) / 4),
            );
            const extended = reportGridOutage(
              base,
              plannedDays,
              event.eventId,
              true,
            );
            if (extended.ok) {
              base = extended.state;
            }
          }
          continue;
        }
        const outageNoticeId = `NOTICE-STORM-OUTAGE-${event.id}`;
        if (
          reported.state.notices.some((notice) => notice.id === outageNoticeId)
        ) {
          base = reported.state;
          continue;
        }
        base = {
          ...reported.state,
          notices: [
            ...reported.state.notices,
            {
              id: outageNoticeId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'STORM_GRID_OUTAGE',
              message: `${event.name} took the grid down; refuel_generator with a generator_auto_transfer asset to keep critical loads running`,
            },
          ],
        };
      }
      const exposedInfrastructureAssetIds = (
        base.extendedSystems?.infrastructure?.assets ?? []
      ).map((asset) => asset.id);
      for (const event of damageEvents) {
        if (
          !STORM_DAMAGE_EVENT_IDS.has(event.eventId) &&
          !(STRUCTURE_DAMAGE_EVENT_IDS as readonly string[]).includes(
            event.eventId,
          )
        ) {
          continue;
        }
        const structuresBefore = new Map(
          base.structures.map((structure) => [
            structure.id,
            structure.resaleValueCents,
          ]),
        );
        const storm = applyStructureWeatherDamage(base, {
          eventId: event.eventId,
          eventKey: event.id,
          severity: eventSeverityMagnitude(event),
          assetIds: exposedInfrastructureAssetIds,
          clock,
          seed,
        });
        base = storm.state;
        for (const structureId of storm.damagedIds) {
          const before = structuresBefore.get(structureId) ?? 0;
          const after =
            base.structures.find((structure) => structure.id === structureId)
              ?.resaleValueCents ?? 0;
          addEventDamage(event.id, structureId, before - after);
        }
        // Infrastructure asset damage is a real NAV write-down too: book the
        // asset ids on the event and charge the aggregate loss once.
        for (const [assetIndex, assetId] of storm.damagedAssetIds.entries()) {
          addEventDamage(
            event.id,
            assetId,
            assetIndex === 0 ? storm.assetWriteDownCents : 0,
          );
        }
        const machinesBefore = new Map(
          base.machinery.machines.map((machine) => [
            machine.machineId,
            machine.resaleValueCents,
          ]),
        );
        const machineStorm = applyMachineStormDamageWithReport(base, {
          eventId: event.eventId,
          eventKey: event.id,
          severity: eventSeverityMagnitude(event),
          clock,
          seed,
        });
        base = machineStorm.state;
        for (const machineId of machineStorm.damagedIds) {
          const before = machinesBefore.get(machineId) ?? 0;
          const after =
            base.machinery.machines.find(
              (machine) => machine.machineId === machineId,
            )?.resaleValueCents ?? 0;
          addEventDamage(event.id, machineId, before - after);
        }
      }
      if (clock.phase === 'night') {
        const activeFlood = base.events.find(
          (event) =>
            event.eventId === 'flood' &&
            event.startTick <= clock.ticks &&
            clock.ticks < event.expiresAtTick,
        );
        const overdueFlood =
          activeFlood !== undefined &&
          (base.extendedSystems?.incidents ?? []).some(
            (incident) =>
              incident.kind === 'flood' && incident.status === 'open',
          );
        // A flood that first triggered on this Night tick opens the incident
        // and alert, but assets are not charged until a later Night so the
        // agent gets a response window first.
        if (
          overdueFlood &&
          activeFlood !== undefined &&
          activeFlood.startTick < clock.ticks
        ) {
          const magnitude = eventMagnitude(
            activeFlood.eventId,
            activeFlood.severity,
            activeFlood.rawSeverity,
          );
          base = applyFloodAssetExposure(
            base,
            clock,
            magnitude,
            activeFlood.id,
          ).state;
        }
      }
      if (eventDamage.size > 0) {
        const eventsWithDamage = base.events.map((event) => {
          const damage = eventDamage.get(event.id);
          if (damage === undefined || damage.assetIds.size === 0) return event;
          return {
            ...event,
            damagedAssetIds: [...damage.assetIds],
            damageWriteDownCents:
              (event.damageWriteDownCents ?? 0) + damage.writeDownCents,
          };
        });
        const changed = eventsWithDamage.some(
          (event, index) => event !== base.events[index],
        );
        if (changed) {
          base = { ...base, events: eventsWithDamage };
        }
        const incidents = base.extendedSystems?.incidents;
        if (incidents !== undefined && incidents.length > 0) {
          let incidentsChanged = false;
          const boundIncidents = incidents.map((incident) => {
            if (incident.eventId === undefined) return incident;
            const damage = eventDamage.get(incident.eventId);
            if (damage === undefined || damage.assetIds.size === 0) {
              return incident;
            }
            incidentsChanged = true;
            return {
              ...incident,
              assetIds: [
                ...new Set([...(incident.assetIds ?? []), ...damage.assetIds]),
              ],
              damageWriteDownCents:
                (incident.damageWriteDownCents ?? 0) + damage.writeDownCents,
            };
          });
          if (incidentsChanged) {
            base = {
              ...base,
              extendedSystems: {
                ...base.extendedSystems,
                incidents: boundIncidents,
              },
            };
          }
        }
      }
      return base;
    },
  };
  return {
    name: 'events',
    run: (state, context) => {
      let next = system.run(state, context);
      const clock = context.completedClock;
      if (clock.phase !== 'night') return next;
      next = advanceLandEnterpriseNight(next, clock);
      const seed = systemSeed(context);
      const staged = stagedEventNotices(
        next,
        seed,
        catalog,
        clock,
        catalog.weighted_for_tier === undefined
          ? shockFrequencyMultiplierFor(next.runConfig)
          : 1,
      );
      if (staged.length > 0) {
        next = { ...next, notices: [...next.notices, ...staged] };
      }
      const outageDay =
        1 +
        Math.floor(
          uniform(seed, 'events', clock.yearIndex, 'grid-outage-day', 0) * 365,
        );
      const rolls =
        uniform(seed, 'events', clock.yearIndex, 'grid-outage-roll', 0) <
        GRID_OUTAGE_ANNUAL_PROBABILITY;
      if (clock.day !== outageDay || !rolls) return next;
      const reported = reportGridOutage(next, GRID_OUTAGE_DAYS);
      if (!reported.ok) return next;
      return {
        ...reported.state,
        notices: [
          ...reported.state.notices,
          {
            id: uniqueNoticeId(
              `GRID_OUTAGE-${clock.yearIndex}-${clock.day}`,
              reported.state.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'GRID_OUTAGE_REPORTED',
            message:
              'Grid outage reported: buy_automation with a generator_auto_transfer asset and refuel_generator to keep irrigation running',
          },
        ],
      };
    },
  };
}

/** Objective, non-causal summary of recorded event facts. */
export interface EventSummary {
  readonly eventId: string;
  readonly name: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: EventState['phase'];
  readonly severity: EventState['severity'];
  readonly affectedSystems: readonly string[];
  readonly linkedEventId: string;
  readonly statement: string;
}

/** Summarizes recorded events without estimating causal impact or mistakes. */
export function summarizeRecordedEvents(
  events: readonly EventState[],
): readonly EventSummary[] {
  return events.map((event) => ({
    eventId: event.eventId,
    name: event.name,
    yearIndex: event.yearIndex,
    day: event.day,
    phase: event.phase,
    severity: event.severity,
    affectedSystems: event.affectedSystems,
    linkedEventId: event.id,
    statement: `${event.name} (${event.eventId}) was recorded on year ${event.yearIndex}, day ${event.day}, phase ${event.phase}; severity ${event.severity}; affected systems: ${event.affectedSystems.join(', ')}.`,
  }));
}

/** Shared summarize events constant used across events calculations. */
export const summarizeEvents = summarizeRecordedEvents;
/** Shared build event summary constant used across events calculations. */
export const buildEventSummary = summarizeRecordedEvents;
/** Shared build event summaries constant used across events calculations. */
export const buildEventSummaries = summarizeRecordedEvents;

/** Named event stage variant used across events. */
export type EventStage = 'watch' | 'warning' | 'onset' | 'active' | 'resolved';

/** Structured staged event exchanged between events callers. */
export interface StagedEvent {
  readonly eventId: string;
  readonly stage: EventStage;
  readonly severity: GameEvent['severity'];
  readonly affectedSystems: readonly string[];
  readonly fieldIds: readonly string[];
  readonly revealTick: number;
  readonly onsetTick: number;
}

/** Advances an event through watch/warning/onset/active by tick. */
export function stageForTick(
  revealTick: number,
  onsetTick: number,
  expiresAtTick: number,
  currentTick: number,
): EventStage {
  for (const [label, value] of [
    ['reveal tick', revealTick],
    ['onset tick', onsetTick],
    ['expiry tick', expiresAtTick],
    ['current tick', currentTick],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative integer`);
    }
  }
  if (currentTick < revealTick) return 'watch';
  if (currentTick < onsetTick) return 'warning';
  if (currentTick === onsetTick) return 'onset';
  if (currentTick < expiresAtTick) return 'active';
  return 'resolved';
}

/**
 * Reveal rule: an event is observable only at or after its reveal tick, so
 * staged hazards stay hidden until the watch becomes a warning.
 */
export function isEventRevealed(
  staged: Pick<StagedEvent, 'revealTick'>,
  currentTick: number,
): boolean {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  return currentTick >= staged.revealTick;
}

/** Restricts an event to its affected fields for per-field application. */
export function eventFields(
  staged: Pick<StagedEvent, 'fieldIds'>,
  farmFieldIds: readonly string[],
): readonly string[] {
  if (staged.fieldIds.length === 0) return [...farmFieldIds];
  const farm = new Set(farmFieldIds);
  return staged.fieldIds.filter((fieldId) => farm.has(fieldId));
}

/** Named event response variant used across events. */
export type EventResponse = 'none' | 'monitored' | 'mitigated' | 'ignored';

/** Response score in [0, 1] for the action taken against a staged event. */
export function scoreEventResponse(
  staged: Pick<StagedEvent, 'severity' | 'stage'>,
  response: EventResponse,
): number {
  const base =
    staged.severity === 'high' ? 1 : staged.severity === 'medium' ? 0.6 : 0.3;
  if (staged.stage === 'resolved' || staged.stage === 'watch') return base;
  return match(response)
    .with('mitigated', () => base)
    .with('monitored', () => base * 0.6)
    .with('none', () => (staged.stage === 'warning' ? base * 0.4 : base * 0.2))
    .with('ignored', () => 0)
    .exhaustive();
}

export function activeHazardCount(
  state: FarmState,
  activeSteps: readonly {
    readonly kind: string;
    readonly startDay: number;
  }[] = [],
  campaignId?: string,
): number {
  const keys = new Set<string>();
  for (const event of state.events) {
    if (
      event.startTick > state.clock.ticks ||
      state.clock.ticks >= event.expiresAtTick
    ) {
      continue;
    }
    const marker = '-campaign-';
    const position = event.id.indexOf(marker);
    if (event.campaignId !== undefined && position >= 0) {
      keys.add(`campaign:${event.id.slice(position + marker.length)}`);
    } else {
      keys.add(`event:${event.id}`);
    }
  }
  const id = campaignId ?? state.runConfig?.activeDisasterCampaign?.campaignId;
  for (const step of activeSteps) {
    keys.add(`campaign:${id ?? ''}-${step.kind}-${step.startDay}`);
  }
  return keys.size;
}

export function compoundLossFactor(state: FarmState): number {
  let factor = 1;
  for (const event of state.events) {
    if (
      event.compoundFactor === undefined ||
      event.startTick > state.clock.ticks ||
      state.clock.ticks >= event.expiresAtTick
    ) {
      continue;
    }
    factor = Math.max(factor, event.compoundFactor);
  }
  return Math.min(2, factor);
}

/** Compound-event co-occurrence factor for overlapping active hazards. */
export function compoundEventFactor(activeCount: number): number {
  if (!Number.isSafeInteger(activeCount) || activeCount < 0) {
    throw new RangeError('active count must be a non-negative integer');
  }
  if (activeCount <= 1) return 1;
  return Math.min(2, 1 + (activeCount - 1) * 0.25);
}
