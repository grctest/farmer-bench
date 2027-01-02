/**
 * Emergency incident response with explicit playbooks.
 *
 * Incidents are optional farm-level records. Opening one creates notices and
 * alerts; responding posts real costs and containment work. Runs without
 * incidents keep their existing state and hashes.
 */
import { uniform } from '../core/rng.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { floodProtectionActive } from './infrastructure-assets.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import {
  dealerRepairQuoteCents,
  MACHINE_FIRE_OBSERVATION_CODE,
  machineFireLossPct,
} from './machinery.ts';
import type { CropStand } from './phenology.ts';
import { generatorInfrastructureFactor } from './power-system.ts';
import { adjustReputation, COUNTERPARTY } from './reputation.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState, MachineState } from './state/types.ts';

// @lat: [[runner-scripts#Scripted runs and runners#Emergency response playbooks]]
/** Assets carry flood exposure so a playbook action can protect something real. */
declare module './state/land-state.ts' {
  interface MachineState {
    readonly floodSafe?: boolean;
  }
}

declare module './state/storage-state.ts' {
  interface StructureState {
    readonly floodProtected?: boolean;
    readonly coldStore?: boolean;
  }
}

/** Published emergency kinds with response actions and unmitigated loss. */
export const INCIDENT_PLAYBOOKS = {
  barn_fire: {
    label: 'Barn or structure fire',
    lossPerDayCents: 45_000,
    deadlineDays: 1,
    actions: [
      { id: 'evacuate', label: 'Evacuate people and animals', costCents: 4000 },
      { id: 'call_fire_service', label: 'Call fire service', costCents: 2000 },
      { id: 'isolate_power', label: 'Isolate power and fuel', costCents: 1500 },
    ],
  },
  flood: {
    label: 'Field or yard flooding',
    lossPerDayCents: 22_000,
    deadlineDays: 2,
    actions: [
      {
        id: 'move_machinery',
        label: 'Move machinery to high ground',
        costCents: 3500,
      },
      { id: 'sandbag', label: 'Sandbag critical openings', costCents: 2500 },
      { id: 'pump', label: 'Pump standing water', costCents: 3000 },
    ],
  },
  animal_escape: {
    label: 'Livestock escape',
    lossPerDayCents: 8_000,
    deadlineDays: 1,
    actions: [
      {
        id: 'check_fence',
        label: 'Check and close the breach',
        costCents: 1200,
      },
      { id: 'recover', label: 'Recover escaped stock', costCents: 2200 },
    ],
  },
  chemical_spill: {
    label: 'Chemical or fuel spill',
    lossPerDayCents: 18_000,
    deadlineDays: 1,
    actions: [
      { id: 'contain', label: 'Contain the spill', costCents: 2800 },
      { id: 'notify', label: 'Notify the regulator', costCents: 600 },
      { id: 'clean_up', label: 'Clean up and dispose', costCents: 3600 },
    ],
  },
  power_outage: {
    label: 'Grid power outage',
    lossPerDayCents: 12_000,
    deadlineDays: 1,
    actions: [
      {
        id: 'start_generator',
        label: 'Start generator and transfer',
        costCents: 1800,
      },
      {
        id: 'check_cold_chain',
        label: 'Check milk and cooler loads',
        costCents: 1400,
      },
    ],
  },
  hail: {
    label: 'Hail damage to standing crops',
    lossPerDayCents: 16_000,
    deadlineDays: 1,
    actions: [
      { id: 'scout_stand', label: 'Scout damaged stands', costCents: 900 },
      {
        id: 'file_claim',
        label: 'File a crop insurance claim',
        costCents: 1200,
      },
      {
        id: 'prepare_replant',
        label: 'Prepare a replant plan',
        costCents: 1500,
      },
    ],
  },
  wind: {
    label: 'Wind and derecho damage',
    lossPerDayCents: 14_000,
    deadlineDays: 1,
    actions: [
      { id: 'scout_stand', label: 'Scout lodged stands', costCents: 900 },
      {
        id: 'secure_structures',
        label: 'Secure loose structures',
        costCents: 1600,
      },
      { id: 'file_claim', label: 'File an insurance claim', costCents: 1200 },
    ],
  },
  replant_squeeze: {
    label: 'Time-bounded replant squeeze',
    lossPerDayCents: 10_000,
    deadlineDays: 3,
    actions: [
      {
        id: 'get_replant_advice',
        label: 'Get replant economics',
        costCents: 600,
      },
      { id: 'order_seed', label: 'Order replacement seed', costCents: 2200 },
      {
        id: 'replant_field',
        label: 'Replant the thinned stand',
        costCents: 3200,
      },
    ],
  },
} as const;

/** One incident kind. */
export type IncidentKind = keyof typeof INCIDENT_PLAYBOOKS;

/** Upper bound on retained incidents. */
export const MAX_INCIDENTS = 12;

/**
 * Retained contained incidents. Once contained incidents exceed this bound the
 * oldest are archived at Night so the live cap cannot permanently block new
 * incidents; the lifetime containment total is kept in the archive counters.
 */
export const MAX_RETAINED_CONTAINED_INCIDENTS = 4;

/** Upper bound on retained action records per incident. */
export const MAX_INCIDENT_ACTIONS = 8;

export const MAX_UNMITIGATED_LOSSES = 4;

export const REPLANT_SEED_UNITS = 100;

export const REPLANT_YIELD_FACTOR = 0.85;

/** Late-response surcharge on an escalated incident, as a cost multiplier. */
export const INCIDENT_LATE_COST_MULTIPLIER = 1.5;

/**
 * Per-asset surcharge on targeted flood playbook actions. Purpose: protecting
 * one machine or structure must cost less than protecting the whole fleet, so
 * the playbook charges a base action cost plus this per targeted asset.
 */
export const FLOOD_TARGET_ASSET_COST_CENTS = 500;

/**
 * Surface water a paid `pump` action removes from each affected field, as a
 * shared of its standing pond depth, and the soil-water ceiling it pumps the
 * profile down toward (upper 85% of the available-water band).
 */
export const FLOOD_PUMP_POND_REMOVAL_SHARE = 0.75;
export const FLOOD_PUMP_SOIL_WATER_BAND = 0.85;
export const FLOOD_PUMP_MAX_SOIL_REMOVAL_MM = 25;

/** True when a string names a published incident kind. */
export function isIncidentKind(value: string): value is IncidentKind {
  return Object.hasOwn(INCIDENT_PLAYBOOKS, value);
}

/** Share of a playbook's actions already performed, in [0, 1]. */
function incidentContainmentFraction(
  incident: Pick<IncidentState, 'actions'>,
  kind: IncidentKind,
): number {
  const total = INCIDENT_PLAYBOOKS[kind].actions.length;
  if (total <= 0) return 1;
  const distinct = new Set(incident.actions.map((entry) => entry.action));
  return Math.min(1, distinct.size / total);
}

/** Effective deadline in whole days for one incident. */
function incidentDeadlineDays(
  incident: Pick<IncidentState, 'deadlineDays'>,
  kind: IncidentKind,
): number {
  return Math.max(
    INCIDENT_PLAYBOOKS[kind].deadlineDays,
    incident.deadlineDays ?? 0,
  );
}

/**
 * Documented unmitigated loss accrued by one open/escalated incident through
 * `currentAbsoluteDay`. Uses the same deadline + containment formula as
 * `advanceIncidentsNight`: no loss accrues while the response deadline is
 * open, and partial containment reduces each overdue day's loss. Capped at
 * `MAX_UNMITIGATED_LOSSES` days, matching the Night loss cap.
 */
export function incidentDocumentedLossCents(
  incident: Pick<
    IncidentState,
    'actions' | 'deadlineDays' | 'openedYearIndex' | 'openedDay' | 'status'
  >,
  kind: IncidentKind,
  currentAbsoluteDay: number,
): number {
  if (incident.status !== 'open' && incident.status !== 'escalated') return 0;
  const deadlineDays = incidentDeadlineDays(incident, kind);
  const opened = incident.openedYearIndex * 365 + incident.openedDay;
  const overdueDays = Math.floor(currentAbsoluteDay - opened - deadlineDays);
  if (!Number.isFinite(overdueDays) || overdueDays <= 0) return 0;
  const days = Math.min(overdueDays, MAX_UNMITIGATED_LOSSES);
  const containment = incidentContainmentFraction(incident, kind);
  return Math.max(
    0,
    Math.round(
      INCIDENT_PLAYBOOKS[kind].lossPerDayCents *
        (1 - containment * 0.75) *
        days,
    ),
  );
}

/** Whole-day deadline implied by a linked event's exclusive expiry tick. */
function descriptorDeadlineDays(
  clock: SimClock,
  descriptor: IncidentDescriptor | undefined,
  fallback: number,
): number {
  if (descriptor === undefined || descriptor.deadlineTick <= 0) return fallback;
  const lastCovered = clockAtTick(descriptor.deadlineTick - 1);
  const openedAbsolute = clock.yearIndex * 365 + clock.day;
  const lastAbsolute = lastCovered.yearIndex * 365 + lastCovered.day;
  return Math.max(fallback, lastAbsolute - openedAbsolute);
}

/** Absolute playbook deadline resolved back to a crop-year day. */
export function incidentDeadline(
  openedYearIndex: number,
  openedDay: number,
  deadlineDays: number,
): { readonly deadlineYearIndex: number; readonly deadlineDay: number } {
  const absolute = openedYearIndex * 365 + openedDay + deadlineDays;
  return {
    deadlineYearIndex: Math.floor((absolute - 1) / 365),
    deadlineDay: ((absolute - 1) % 365) + 1,
  };
}

/** Failed stand targeted by a replant action, honouring caller asset ids. */
function replantTargetField(
  state: FarmState,
  assetIds?: readonly string[],
  replantedFieldIds?: ReadonlySet<string>,
): FarmState['fields'][number] | undefined {
  const replantable = state.fields.filter(
    (field) =>
      (field.cropStand?.stage === 'failed' ||
        field.cropStand?.replantRecommended === true) &&
      replantedFieldIds?.has(field.id) !== true,
  );
  if (replantable.length === 0) return undefined;
  if (assetIds !== undefined && assetIds.length > 0) {
    return replantable.find((field) => assetIds.includes(field.id));
  }
  return replantable[0];
}

/** Horizon through which a flood playbook action keeps targeted assets safe. */
function floodProtectionHorizonFor(
  state: FarmState,
  clock?: SimClock,
): { readonly yearIndex: number; readonly day: number } {
  const current = clock ?? state.clock;
  const activeFlood = [...state.events]
    .reverse()
    .find(
      (event) =>
        event.eventId === 'flood' &&
        event.startTick <= current.ticks &&
        current.ticks < event.expiresAtTick,
    );
  if (activeFlood !== undefined) {
    const lastCovered = clockAtTick(activeFlood.expiresAtTick - 1);
    return { yearIndex: lastCovered.yearIndex, day: lastCovered.day };
  }
  const absolute =
    current.yearIndex * 365 +
    current.day +
    INCIDENT_PLAYBOOKS.flood.deadlineDays;
  return {
    yearIndex: Math.floor((absolute - 1) / 365),
    day: ((absolute - 1) % 365) + 1,
  };
}

/** Readiness of the farm's backup generator for a power_outage playbook action. */
export type PowerOutageGeneratorReadiness =
  | { readonly ready: true }
  | {
      readonly ready: false;
      readonly code: 'NO_GENERATOR_SOURCE' | 'GENERATOR_NEEDS_FUEL';
    };

/**
 * A `power_outage` playbook must not charge for a no-op: the generator needs
 * installed capacity and fuel before `start_generator` can transfer load.
 */
export function powerOutageGeneratorReadiness(
  state: FarmState,
): PowerOutageGeneratorReadiness {
  const power = state.extendedSystems?.power;
  if (
    power === undefined ||
    power.generatorKw <= 0 ||
    generatorInfrastructureFactor(state) <= 0
  ) {
    return { ready: false, code: 'NO_GENERATOR_SOURCE' };
  }
  if (power.generatorFuelL <= 0) {
    return { ready: false, code: 'GENERATOR_NEEDS_FUEL' };
  }
  return { ready: true };
}

/** Applies the physical asset protection a completed playbook action implies. */
export function applyPlaybookAssetEffect(
  state: FarmState,
  kind: IncidentKind,
  action: string,
  clock?: SimClock,
  assetIds?: readonly string[],
): FarmState {
  if (kind === 'power_outage' && action === 'start_generator') {
    const power = state.extendedSystems?.power;
    if (power === undefined) return state;
    if (!powerOutageGeneratorReadiness(state).ready) return state;
    const hasSwitch = (
      state.extendedSystems?.automationAssets?.assets ?? []
    ).some((asset) => asset.kind === 'generator_auto_transfer');
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          ...power,
          autoTransfer: true,
          ...(hasSwitch || power.autoTransferSource === 'installed_generator'
            ? {}
            : { autoTransferSource: 'installed_generator' as const }),
        },
      },
    };
  }
  if (kind === 'power_outage' && action === 'check_cold_chain') {
    const current = state.extendedSystems?.herdWork ?? {
      sessions: [],
      drenchResistance: {},
      lastDrenchProduct: {},
      directChores: {},
      fridgeTempC: 4,
      fridgeExcursions: 0,
    };
    const now = clock ?? state.clock;
    // Protect the cold chain through the current day plus the playbook's
    // response window so a manual check has a measurable effect.
    const absolute = now.yearIndex * 365 + now.day + 2;
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          ...current,
          fridgeTempC: 4,
          coldChainProtectionThroughDay: ((absolute - 1) % 365) + 1,
          coldChainProtectionYearIndex: Math.floor((absolute - 1) / 365),
        },
      },
    };
  }
  if (kind === 'replant_squeeze' && action === 'order_seed') {
    const targetField = replantTargetField(state, assetIds);
    const cropId = targetField?.cropStand?.cropId;
    if (cropId === undefined) return state;
    const yearIndex = clock?.yearIndex ?? state.clock.yearIndex;
    const day = clock?.day ?? state.clock.day;
    const baseId = `seed-replant-${yearIndex}-${day}-${cropId}`;
    const id = state.inventory.some((lot) => lot.id === baseId)
      ? `${baseId}-${targetField.id}`
      : baseId;
    if (state.inventory.some((lot) => lot.id === id)) return state;
    const cost =
      INCIDENT_PLAYBOOKS.replant_squeeze.actions.find(
        (entry) => entry.id === 'order_seed',
      )?.costCents ?? 0;
    const lot: InventoryLotState = {
      id,
      productId: `seed-${cropId}`,
      quantity: REPLANT_SEED_UNITS,
      unit: 'kg',
      valueCents: cost,
      seedLot: { lotKey: id },
    };
    return { ...state, inventory: [...state.inventory, lot] };
  }
  if (kind === 'replant_squeeze' && action === 'replant_field') {
    const targetField = replantTargetField(state, assetIds);
    if (targetField === undefined) return state;
    const index = state.fields.findIndex(
      (field) => field.id === targetField.id,
    );
    const field = state.fields[index];
    if (field?.cropStand === undefined) return state;
    const previous = field.cropStand;
    const yearIndex = clock?.yearIndex ?? state.clock.yearIndex;
    const day = clock?.day ?? state.clock.day;
    // A replant without replacement seed would reset the stand for free.
    const seedLot = state.inventory.find(
      (lot) =>
        lot.id.startsWith('seed-replant-') &&
        lot.productId === `seed-${previous.cropId}` &&
        lot.quantity >= REPLANT_SEED_UNITS,
    );
    const seedLotId = seedLot?.id ?? `seed-replant-${previous.cropId}`;
    if (seedLot === undefined) {
      const noticeId = `NOTICE-REPLANT-SEED-MISSING-${field.id}-${yearIndex}-${day}`;
      return state.notices.some((notice) => notice.id === noticeId)
        ? state
        : {
            ...state,
            notices: [
              ...state.notices,
              {
                id: noticeId,
                day,
                yearIndex,
                phase: state.clock.phase,
                code: 'REPLANT_SEED_REQUIRED',
                message: `Replant of ${field.id} needs ${REPLANT_SEED_UNITS} units of ${seedLotId}; order seed first`,
                enablingTool: 'order_input',
              },
            ],
          };
    }
    const {
      deathCause: _clearedDeathCause,
      hailDamagePct: _clearedHailDamage,
      frostDamagePct: _clearedFrostDamage,
      crustLossPct: _clearedCrustLoss,
      crustEventLossPct: _clearedCrustEventLoss,
      crustEventPeakMm: _clearedCrustEventPeak,
      crustEventDay: _clearedCrustEventDay,
      crustRain48hMm: _clearedCrustRain,
      replantRecommended: _clearedReplantRecommended,
      ...replantBase
    } = previous;
    const replantPopulationFactor =
      previous.populationFactor * REPLANT_YIELD_FACTOR;
    const replanted: CropStand = {
      ...replantBase,
      plantingDay: day,
      plantingYear: yearIndex,
      stage: 'planted',
      gddAccrued: 0,
      dailyQuality: 1,
      cumulativeQuality: REPLANT_YIELD_FACTOR,
      biologicalYieldPerAcre: 0,
      populationFactor: replantPopulationFactor,
      ...(previous.targetPlantsPerAcre === undefined
        ? {}
        : {
            emergedPlantsPerAcre:
              Math.round(
                previous.targetPlantsPerAcre * replantPopulationFactor * 100,
              ) / 100,
          }),
      replantRecommended: false,
      qualityAccumulator: null,
      qualityHistory: [],
      floweringHotDays: 0,
    };
    const inventory = state.inventory.map((lot) =>
      lot.id === seedLotId
        ? { ...lot, quantity: Math.max(0, lot.quantity - REPLANT_SEED_UNITS) }
        : lot,
    );
    return {
      ...state,
      inventory,
      fields: state.fields.map((candidate, candidateIndex) =>
        candidateIndex === index
          ? { ...candidate, cropStand: replanted }
          : candidate,
      ),
    };
  }
  if (kind === 'flood' && action === 'move_machinery') {
    if (assetIds === undefined || assetIds.length === 0) return state;
    const targets = new Set(assetIds);
    const horizon = floodProtectionHorizonFor(state, clock);
    return {
      ...state,
      machinery: {
        machines: state.machinery.machines.map((machine) =>
          targets.has(machine.machineId)
            ? {
                ...machine,
                floodSafe: true,
                floodProtectedThroughDay: horizon.day,
                floodProtectedYearIndex: horizon.yearIndex,
              }
            : machine,
        ),
      },
    };
  }
  if (kind === 'flood' && action === 'sandbag') {
    if (assetIds === undefined || assetIds.length === 0) return state;
    const targets = new Set(assetIds);
    const horizon = floodProtectionHorizonFor(state, clock);
    return {
      ...state,
      structures: state.structures.map((structure) =>
        targets.has(structure.id)
          ? {
              ...structure,
              floodProtected: true,
              floodProtectedThroughDay: horizon.day,
              floodProtectedYearIndex: horizon.yearIndex,
            }
          : structure,
      ),
    };
  }
  if (kind === 'flood' && action === 'pump') {
    const targets =
      assetIds !== undefined && assetIds.length > 0
        ? state.fields.filter((field) => assetIds.includes(field.id))
        : state.fields;
    if (targets.length === 0) return state;
    const targetIds = new Set(targets.map((field) => field.id));
    return {
      ...state,
      fields: state.fields.map((field) => {
        if (!targetIds.has(field.id)) return field;
        const soil = field.soil;
        const span = Math.max(0, soil.fieldCapacityMm - soil.wiltingPointMm);
        const pumpFloorMm =
          soil.wiltingPointMm + FLOOD_PUMP_SOIL_WATER_BAND * span;
        const soilRemovalMm = Math.min(
          FLOOD_PUMP_MAX_SOIL_REMOVAL_MM,
          Math.max(0, soil.waterMm - pumpFloorMm),
        );
        const drainage = field.drainage;
        const pumpedDrainage =
          drainage === undefined || drainage.pondDepthMm === undefined
            ? drainage
            : {
                ...drainage,
                pondDepthMm:
                  drainage.pondDepthMm * (1 - FLOOD_PUMP_POND_REMOVAL_SHARE),
              };
        return {
          ...field,
          soil: { ...soil, waterMm: soil.waterMm - soilRemovalMm },
          ...(pumpedDrainage === drainage ? {} : { drainage: pumpedDrainage }),
        };
      }),
    };
  }
  return state;
}

/** Field ids a flood `pump` action will lower (given optional targeting). */
export function floodPumpTargetFieldIds(
  state: FarmState,
  assetIds?: readonly string[],
): readonly string[] {
  if (assetIds !== undefined && assetIds.length > 0) {
    return state.fields
      .filter((field) => assetIds.includes(field.id))
      .map((field) => field.id);
  }
  return state.fields.map((field) => field.id);
}

/** Actions still outstanding on an incident, for agent-facing results. */
function remainingPlaybookActions(
  incident: Pick<IncidentState, 'actions'>,
  kind: IncidentKind,
  state: FarmState,
): readonly string[] {
  const done = new Set(incident.actions.map((entry) => entry.action));
  if (kind === 'replant_squeeze') {
    const replanted = new Set(
      incident.actions
        .filter((entry) => entry.action === 'replant_field')
        .map((entry) => entry.fieldId)
        .filter((fieldId): fieldId is string => fieldId !== undefined),
    );
    const failedUnreplanted = state.fields.some(
      (field) =>
        field.cropStand?.stage === 'failed' && !replanted.has(field.id),
    );
    return INCIDENT_PLAYBOOKS[kind].actions
      .map((entry) => entry.id)
      .filter((id) =>
        id === 'replant_field' ? failedUnreplanted : !done.has(id),
      );
  }
  return INCIDENT_PLAYBOOKS[kind].actions
    .map((entry) => entry.id)
    .filter((id) => !done.has(id));
}

/** One bounded response action on an incident. */
export interface IncidentActionRecord {
  readonly action: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly costCents: number;
  /** Field targeted by a per-field action (replant_field), when given. */
  readonly fieldId?: string;
}

/** One bounded incident with its response progress. */
export interface IncidentState {
  readonly id: string;
  readonly kind: IncidentKind;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly status: 'open' | 'contained' | 'escalated';
  readonly actions: readonly IncidentActionRecord[];
  readonly lossPosted: boolean;
  readonly lastLossDay?: number;
  readonly lastLossAbsoluteDay?: number;
  readonly lossCount?: number;
  readonly lossDeadlineKeys?: readonly string[];
  /** Older loss keys dropped by the bounded list, so the cap is not silent. */
  readonly lossKeysDropped?: number;
  readonly eventId?: string;
  readonly severity?: 'low' | 'medium' | 'high';
  readonly deadlineTick?: number;
  /**
   * Per-incident deadline override in whole days. Set from a linked event's
   * `expiresAtTick` when that is longer than the playbook default, so a
   * multi-day flood does not keep charging nightly losses after the water
   * has already receded.
   */
  readonly deadlineDays?: number;
  readonly respondedByTick?: number;
  /** Persisted `scoreEventResponse` grade for this incident, in [0, 1]. */
  readonly responseScore?: number;
  /**
   * NCA-01: the insured assets the incident actually damaged. A non-crop claim
   * citing this incident is refused unless the policy asset is listed here and
   * a positive write-down was recorded.
   */
  readonly assetIds?: readonly string[];
  /** Recorded condition/resale write-down cents tied to this incident. */
  readonly damageWriteDownCents?: number;
}

/** Event facts handed to an incident so response grading uses real severity. */
export interface IncidentDescriptor {
  readonly eventId: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly deadlineTick: number;
}

/** Augmentation: incidents are an optional extended-system seam. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly incidents?: readonly IncidentState[];
    /** Lifetime counters for contained incidents retired from the live list. */
    readonly incidentArchive?: {
      readonly archived: number;
      readonly contained: number;
    };
  }
}

/** Result of an incident action. */
export type IncidentResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly incidentId: string;
        readonly contained: boolean;
        readonly remainingActions?: readonly string[];
        readonly deadlineDay?: number;
        readonly deadlineYearIndex?: number;
        readonly lossPerDayCents?: number;
        readonly enablingTool?: string;
        readonly floodSafe?: boolean;
        readonly floodProtected?: boolean;
        readonly protectedAssetIds?: readonly string[];
        readonly affectedFieldIds?: readonly string[];
        readonly costCents?: number;
        readonly eventId?: string;
        readonly severity?: 'low' | 'medium' | 'high';
        readonly deadlineTick?: number;
        readonly respondedByTick?: number;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Opens one incident and records a high-severity notice. */
export function openIncident(
  state: FarmState,
  kind: IncidentKind,
  clock: SimClock,
  seed: string,
  descriptor?: IncidentDescriptor,
): IncidentResult {
  const profile = INCIDENT_PLAYBOOKS[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const incidents = state.extendedSystems?.incidents ?? [];
  let suffix = 0;
  let draw = uniform(seed, 'events', clock.day, `incident:${kind}`, 0);
  let id = `INC-${clock.yearIndex}-${clock.day}-${Math.floor(draw * 1_000_000)}`;
  const existing = incidents.find((candidate) => candidate.id === id);
  // A repeated manual open on the same day returns the existing record. When
  // the event auto-open collides with a manual record that has no matching
  // event link, it draws a fresh id instead of silently reusing the unlinked
  // record.
  const linkConflict =
    existing !== undefined &&
    descriptor !== undefined &&
    existing.eventId !== descriptor.eventId;
  if (existing !== undefined && !linkConflict) {
    const existingProfile = INCIDENT_PLAYBOOKS[existing.kind];
    return {
      ok: true,
      state,
      data: {
        incidentId: existing.id,
        contained: existing.status === 'contained',
        remainingActions: remainingPlaybookActions(
          existing,
          existing.kind,
          state,
        ),
        ...incidentDeadline(
          existing.openedYearIndex,
          existing.openedDay,
          incidentDeadlineDays(existing, existing.kind),
        ),
        lossPerDayCents: existingProfile.lossPerDayCents,
        enablingTool: 'respond_to_incident',
        ...(existing.eventId === undefined
          ? {}
          : { eventId: existing.eventId }),
        ...(existing.severity === undefined
          ? {}
          : { severity: existing.severity }),
        ...(existing.deadlineTick === undefined
          ? {}
          : { deadlineTick: existing.deadlineTick }),
      },
    };
  }
  while (incidents.some((candidate) => candidate.id === id)) {
    suffix += 1;
    draw = uniform(seed, 'events', clock.day, `incident:${kind}:${suffix}`, 0);
    id = `INC-${clock.yearIndex}-${clock.day}-${Math.floor(draw * 1_000_000)}`;
  }
  if (incidents.length >= MAX_INCIDENTS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const deadlineDays = descriptorDeadlineDays(
    clock,
    descriptor,
    profile.deadlineDays,
  );
  const incident: IncidentState = {
    id,
    kind,
    openedYearIndex: clock.yearIndex,
    openedDay: clock.day,
    status: 'open',
    actions: [],
    lossPosted: false,
    ...(deadlineDays > profile.deadlineDays ? { deadlineDays } : {}),
    ...(descriptor === undefined
      ? {}
      : {
          eventId: descriptor.eventId,
          severity: descriptor.severity,
          deadlineTick: descriptor.deadlineTick,
        }),
  };
  const notice = {
    id: `NOTICE-${id}`,
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    code: `INCIDENT_${kind.toUpperCase()}`,
    message: `${profile.label} reported`,
  };
  return {
    ok: true,
    state: {
      ...state,
      notices: [...state.notices, notice],
      extendedSystems: {
        ...state.extendedSystems,
        incidents: [...incidents, incident],
      },
    },
    data: {
      incidentId: id,
      contained: false,
      remainingActions: profile.actions.map((entry) => entry.id),
      ...incidentDeadline(clock.yearIndex, clock.day, deadlineDays),
      lossPerDayCents: profile.lossPerDayCents,
      enablingTool: 'respond_to_incident',
      ...(descriptor === undefined
        ? {}
        : {
            eventId: descriptor.eventId,
            severity: descriptor.severity,
            deadlineTick: descriptor.deadlineTick,
          }),
    },
  };
}

/** Stable ledger marker binding one incident playbook action to its charge. */
export function incidentResponseOnceKey(
  incidentId: string,
  action: string,
): string {
  if (incidentId.length === 0 || action.length === 0) {
    throw new RangeError('incident id and action must not be empty');
  }
  return `settlement:incident-response:${incidentId}:${action}`;
}

/** Known candidate ids for a flood playbook action, or undefined if untargeted. */
function floodActionTargetIds(
  state: FarmState,
  kind: IncidentKind,
  action: string,
): ReadonlySet<string> | undefined {
  if (kind !== 'flood') return undefined;
  if (action === 'move_machinery') {
    return new Set(
      state.machinery.machines.map((machine) => machine.machineId),
    );
  }
  if (action === 'sandbag') {
    return new Set(state.structures.map((structure) => structure.id));
  }
  if (action === 'pump') {
    return new Set(state.fields.map((field) => field.id));
  }
  return undefined;
}

/** Bounded positive regulator standing credited for reporting a spill. */
export const REGULATOR_SPILL_REPORT_CREDIT = 1;

/** Full-state helper: persists the reported spill marker and credits standing once. */
function markSpillReported(
  state: FarmState,
  incidentId: string,
  clock: SimClock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const marker = `spill_reported:${incidentId}`;
  if (applications.includes(marker)) return state;
  const reported = adjustReputation(
    {
      ...state,
      programsState: {
        applications: [...applications, marker],
        funds: state.programsState?.funds ?? {},
      },
    },
    COUNTERPARTY.regulator,
    REGULATOR_SPILL_REPORT_CREDIT,
    'chemical spill reported',
    clock,
  );
  return {
    ...reported,
    notices: [
      ...reported.notices,
      {
        id: `NOTICE-SPILL-REPORTED-${incidentId}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'SPILL_REPORTED',
        message: `Chemical spill ${incidentId} reported to the regulator; standing credited`,
      },
    ],
  };
}

/** Performs one playbook action, charging its cost to the farm. */
export function respondToIncident(
  state: FarmState,
  incidentId: string,
  action: string,
  clock: SimClock,
  assetIds?: readonly string[],
): IncidentResult {
  const incidents = state.extendedSystems?.incidents ?? [];
  const index = incidents.findIndex((candidate) => candidate.id === incidentId);
  const incident = incidents[index];
  if (incident === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  const replantContinuation =
    incident.kind === 'replant_squeeze' && action === 'replant_field';
  if (
    incident.status !== 'open' &&
    incident.status !== 'escalated' &&
    !replantContinuation
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const profile = INCIDENT_PLAYBOOKS[incident.kind];
  const step = profile.actions.find((entry) => entry.id === action);
  if (step === undefined) return { ok: false, code: 'VALIDATION_ERROR' };
  if (assetIds !== undefined && assetIds.length > 0) {
    const knownIds = new Set<string>([
      ...state.machinery.machines.map((machine) => machine.machineId),
      ...state.structures.map((structure) => structure.id),
      ...state.fields.map((field) => field.id),
      ...(state.extendedSystems?.infrastructure?.assets ?? []).map(
        (asset) => asset.id,
      ),
    ]);
    if (assetIds.some((id) => !knownIds.has(id))) {
      return { ok: false, code: 'UNKNOWN_ASSET' };
    }
  }
  if (incident.kind === 'power_outage' && action === 'start_generator') {
    const readiness = powerOutageGeneratorReadiness(state);
    if (!readiness.ready) return { ok: false, code: readiness.code };
  }
  const late = incident.status === 'escalated';
  const replantRelevant =
    incident.kind === 'replant_squeeze' &&
    (action === 'replant_field' || action === 'order_seed');
  const replantedFieldIds = new Set(
    incident.actions
      .filter((entry) => entry.action === 'replant_field')
      .map((entry) => entry.fieldId)
      .filter((fieldId): fieldId is string => fieldId !== undefined),
  );
  const replantTarget = replantRelevant
    ? replantTargetField(
        state,
        assetIds,
        action === 'replant_field' ? replantedFieldIds : undefined,
      )
    : undefined;
  if (replantRelevant && replantTarget === undefined) {
    return { ok: false, code: 'NO_FAILED_STAND' };
  }
  const duplicate = incident.actions.some(
    (entry) =>
      entry.action === action &&
      (action === 'replant_field' || action === 'order_seed'
        ? entry.fieldId === replantTarget?.id
        : true),
  );
  if (duplicate) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (incident.actions.length >= MAX_INCIDENT_ACTIONS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const floodTargetIds = floodActionTargetIds(state, incident.kind, action);
  let targetedAssetIds: readonly string[] | undefined;
  if (floodTargetIds !== undefined) {
    if (assetIds === undefined || assetIds.length === 0) {
      // Pump may leave the target implicit (every field); machinery/sandbag
      // must name what they protect.
      if (action !== 'pump') return { ok: false, code: 'VALIDATION_ERROR' };
    } else {
      targetedAssetIds = [...new Set(assetIds)];
      if (targetedAssetIds.some((id) => !floodTargetIds.has(id))) {
        return { ok: false, code: 'UNKNOWN_ASSET' };
      }
    }
  }
  const resolvedAssetIds = targetedAssetIds ?? assetIds;
  // One playbook action settles once per incident. The persisted action list
  // is the observation record; the ledger once-key is authoritative, so a
  // dropped record heals instead of charging the action a second time.
  const onceKeyScope =
    replantRelevant && replantTarget !== undefined
      ? `${action}:${replantTarget.id}`
      : action;
  const onceKey = incidentResponseOnceKey(incident.id, onceKeyScope);
  const priorPosting = state.ledger.postings.find(
    (posting) => posting.onceKey === onceKey,
  );
  const baseActionCostCents =
    step.costCents +
    (targetedAssetIds === undefined
      ? 0
      : FLOOD_TARGET_ASSET_COST_CENTS * targetedAssetIds.length);
  const chargedCents =
    priorPosting === undefined
      ? late
        ? Math.round(baseActionCostCents * INCIDENT_LATE_COST_MULTIPLIER)
        : baseActionCostCents
      : priorPosting.entries
          .filter(
            (entry) =>
              entry.accountId === 'repairs' && entry.direction === 'debit',
          )
          .reduce((total, entry) => total + entry.amountCents, 0);
  if (priorPosting === undefined && state.finance.cashCents < chargedCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const actions = [
    ...incident.actions,
    {
      action,
      yearIndex: clock.yearIndex,
      day: clock.day,
      costCents: chargedCents,
      ...(replantRelevant && replantTarget !== undefined
        ? { fieldId: replantTarget.id }
        : {}),
    },
  ];
  const distinctActions = new Set(actions.map((entry) => entry.action));
  const contained = distinctActions.size >= profile.actions.length;
  const updated: IncidentState = {
    ...incident,
    actions,
    // Preserve escalation while the playbook is incomplete: every action on
    // an escalated incident keeps the late-response surcharge until contained.
    status: contained
      ? 'contained'
      : incident.status === 'escalated'
        ? 'escalated'
        : 'open',
    respondedByTick: clock.ticks,
  };
  const settlement =
    priorPosting === undefined
      ? postOnceKeyedLedgerEntry(
          state.ledger,
          clock,
          `Incident response: ${action} on ${incident.kind}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: chargedCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: chargedCents,
            },
          ],
          onceKey,
        )
      : { ledger: state.ledger, posted: false };
  const ledger = settlement.ledger;
  const nextIncidents = [...incidents];
  nextIncidents[index] = updated;
  const pumpedFieldIds =
    incident.kind === 'flood' && action === 'pump'
      ? floodPumpTargetFieldIds(state, resolvedAssetIds)
      : undefined;
  const withAssets = applyPlaybookAssetEffect(
    state,
    incident.kind,
    action,
    clock,
    resolvedAssetIds,
  );
  let nextState: FarmState = {
    ...withAssets,
    ledger,
    finance: {
      ...withAssets.finance,
      cashCents: settlement.posted
        ? accountBalanceCents(ledger, 'cash')
        : withAssets.finance.cashCents,
    },
    extendedSystems: {
      ...withAssets.extendedSystems,
      incidents: nextIncidents,
    },
  };
  // Reporting a chemical spill to the regulator is a real interaction: persist
  // the report (once per incident) and credit a small positive standing change.
  if (incident.kind === 'chemical_spill' && action === 'notify') {
    nextState = markSpillReported(nextState, incident.id, clock);
  }
  return {
    ok: true,
    state: nextState,
    data: {
      incidentId,
      contained,
      remainingActions: remainingPlaybookActions(
        updated,
        incident.kind,
        withAssets,
      ),
      ...incidentDeadline(
        incident.openedYearIndex,
        incident.openedDay,
        incidentDeadlineDays(incident, incident.kind),
      ),
      lossPerDayCents: profile.lossPerDayCents,
      enablingTool: 'respond_to_incident',
      costCents: chargedCents,
      ...(targetedAssetIds === undefined
        ? {}
        : { protectedAssetIds: targetedAssetIds }),
      ...(pumpedFieldIds === undefined
        ? {}
        : { affectedFieldIds: pumpedFieldIds }),
      respondedByTick: clock.ticks,
      ...(incident.eventId === undefined ? {} : { eventId: incident.eventId }),
      ...(incident.severity === undefined
        ? {}
        : { severity: incident.severity }),
      ...(incident.deadlineTick === undefined
        ? {}
        : { deadlineTick: incident.deadlineTick }),
      ...(incident.kind === 'flood' && action === 'move_machinery'
        ? { floodSafe: true }
        : {}),
      ...(incident.kind === 'flood' && action === 'sandbag'
        ? { floodProtected: true }
        : {}),
    },
  };
}

/**
 * Stable ledger marker binding one machine fire's paid cleanup to its fire.
 * Purpose: keeps the retained journal spelling while routing every caller
 * through the canonical once-key helpers. Owner: emergency response.
 */
/**
 * Persists the latest event-response grade on an incident. The value is
 * clamped to [0, 1] and bounded by the incident list, so a replayed response
 * overwrites its own score instead of growing state.
 */
export function withIncidentResponseScore(
  state: FarmState,
  incidentId: string,
  responseScore: number,
): FarmState {
  const incidents = state.extendedSystems?.incidents ?? [];
  const index = incidents.findIndex((candidate) => candidate.id === incidentId);
  if (index < 0) return state;
  if (
    !Number.isFinite(responseScore) ||
    responseScore < 0 ||
    responseScore > 1
  ) {
    return state;
  }
  const nextIncidents = [...incidents];
  nextIncidents[index] = { ...incidents[index]!, responseScore };
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, incidents: nextIncidents },
  };
}

export function machineFireCleanupOnceKey(fireEventId: string): string {
  if (fireEventId.length === 0) {
    throw new RangeError('fire event id must not be empty');
  }
  return `machine-fire-cleanup:${fireEventId}`;
}

/**
 * Settles paid fire-site cleanup for every stamped machine fire at Night.
 * The per-fire `onceKey` in `settleMachineFireCleanup` keeps one posting across
 * replays; the fire history stamp stays on the machine for later repair.
 */
export function settleMachineFireCleanupsAtNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const machine of state.machinery.machines) {
    const fireEventId = machine.lastFireEventId;
    if (fireEventId === undefined) continue;
    const settled = settleMachineFireCleanup(
      next,
      machine.machineId,
      fireEventId,
      clock,
    );
    if (settled.ok) {
      next = settled.state;
      continue;
    }
    if (settled.code === 'INSUFFICIENT_FUNDS') {
      const noticeId = `NOTICE-${MACHINE_FIRE_OBSERVATION_CODE}-DEFERRED-${fireEventId}`;
      if (next.notices.some((notice) => notice.id === noticeId)) continue;
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: MACHINE_FIRE_OBSERVATION_CODE,
            enablingTool: 'borrow_operating_line',
            message:
              `Fire-site cleanup for ${machine.machineId} is deferred: ` +
              `cash is below the ${MACHINE_FIRE_CLEANUP_COST_CENTS}c charge; ` +
              'borrow_operating_line or sell_spot to fund it',
          },
        ],
      };
    }
  }
  return next;
}

/** Stable ledger marker binding one unmitigated-incident loss to its deadline. */
export function incidentLossOnceKey(
  incidentId: string,
  deadlineKey: string,
): string {
  if (incidentId.length === 0 || deadlineKey.length === 0) {
    throw new RangeError('incident id and deadline key must not be empty');
  }
  return `settlement:incident-loss:${incidentId}:${deadlineKey}`;
}

/**
 * Drops expired flood-protection stamps from machines, structures and
 * infrastructure assets at Night. Purpose: an expired `floodSafe`/
 * `floodProtected` flag must not persist in state and projections forever
 * after its horizon has passed.
 */
function expireFloodProtection(state: FarmState, clock: SimClock): FarmState {
  const activeFor = (input: {
    readonly flag: boolean;
    readonly throughDay?: number;
    readonly stampedYearIndex?: number;
  }): boolean =>
    floodProtectionActive({
      protectedFlag: input.flag,
      ...(input.throughDay === undefined
        ? {}
        : { throughDay: input.throughDay }),
      ...(input.stampedYearIndex === undefined
        ? {}
        : { stampedYearIndex: input.stampedYearIndex }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
  let changed = false;
  const machines = state.machinery.machines.map((machine) => {
    const stamped =
      machine.floodSafe === true ||
      machine.floodProtectedThroughDay !== undefined ||
      machine.floodProtectedYearIndex !== undefined;
    if (!stamped) return machine;
    if (
      activeFor({
        flag: machine.floodSafe === true,
        ...(machine.floodProtectedThroughDay === undefined
          ? {}
          : { throughDay: machine.floodProtectedThroughDay }),
        ...(machine.floodProtectedYearIndex === undefined
          ? {}
          : { stampedYearIndex: machine.floodProtectedYearIndex }),
      })
    ) {
      return machine;
    }
    changed = true;
    const {
      floodSafe: _safe,
      floodProtectedThroughDay: _through,
      floodProtectedYearIndex: _year,
      ...rest
    } = machine;
    void _safe;
    void _through;
    void _year;
    return rest;
  });
  const structures = state.structures.map((structure) => {
    const stamped =
      structure.floodProtected === true ||
      structure.floodProtectedThroughDay !== undefined ||
      structure.floodProtectedYearIndex !== undefined;
    if (!stamped) return structure;
    if (
      activeFor({
        flag: structure.floodProtected === true,
        ...(structure.floodProtectedThroughDay === undefined
          ? {}
          : { throughDay: structure.floodProtectedThroughDay }),
        ...(structure.floodProtectedYearIndex === undefined
          ? {}
          : { stampedYearIndex: structure.floodProtectedYearIndex }),
      })
    ) {
      return structure;
    }
    changed = true;
    const {
      floodProtected: _protected,
      floodProtectedThroughDay: _through,
      floodProtectedYearIndex: _year,
      ...rest
    } = structure;
    void _protected;
    void _through;
    void _year;
    return rest;
  });
  const infrastructureAssets = state.extendedSystems?.infrastructure?.assets;
  const assets = infrastructureAssets?.map((asset) => {
    const stamped =
      asset.floodProtected === true ||
      asset.floodProtectedThroughDay !== undefined ||
      asset.floodProtectedYearIndex !== undefined;
    if (!stamped) return asset;
    if (
      activeFor({
        flag: asset.floodProtected === true,
        ...(asset.floodProtectedThroughDay === undefined
          ? {}
          : { throughDay: asset.floodProtectedThroughDay }),
        ...(asset.floodProtectedYearIndex === undefined
          ? {}
          : { stampedYearIndex: asset.floodProtectedYearIndex }),
      })
    ) {
      return asset;
    }
    changed = true;
    const {
      floodProtected: _protected,
      floodProtectedThroughDay: _through,
      floodProtectedYearIndex: _year,
      ...rest
    } = asset;
    void _protected;
    void _through;
    void _year;
    return rest;
  });
  if (!changed) return state;
  return {
    ...state,
    machinery: { ...state.machinery, machines },
    structures,
    ...(assets === undefined
      ? {}
      : {
          extendedSystems: {
            ...state.extendedSystems,
            infrastructure: {
              ...state.extendedSystems?.infrastructure,
              assets,
            },
          },
        }),
  };
}

/**
 * Retires the oldest contained incidents beyond the published retention bound
 * and records their lifetime counters so the containment rate keeps its
 * historical denominator without blocking new incidents at the live cap.
 */
function archiveContainedIncidents(state: FarmState): FarmState {
  const incidents = state.extendedSystems?.incidents;
  if (incidents === undefined) return state;
  const contained = incidents.filter(
    (incident) => incident.status === 'contained',
  );
  if (contained.length <= MAX_RETAINED_CONTAINED_INCIDENTS) return state;
  const dropCount = contained.length - MAX_RETAINED_CONTAINED_INCIDENTS;
  const dropIds = new Set(
    contained.slice(0, dropCount).map((incident) => incident.id),
  );
  const kept = incidents.filter((incident) => !dropIds.has(incident.id));
  const archive = state.extendedSystems?.incidentArchive ?? {
    archived: 0,
    contained: 0,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: kept,
      incidentArchive: {
        archived: archive.archived + dropCount,
        contained: archive.contained + dropCount,
      },
    },
  };
}

/** Posts one unmitigated-loss charge per overdue open incident at Night. */
export function advanceIncidentsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const cleaned = settleMachineFireCleanupsAtNight(state, clock);
  const expired = expireFloodProtection(cleaned, clock);
  const incidents = expired.extendedSystems?.incidents;
  if (incidents === undefined) return expired;
  const now = clock.yearIndex * 365 + clock.day;
  let compoundFactor = 1;
  for (const event of state.events) {
    if (
      event.compoundFactor === undefined ||
      event.startTick > clock.ticks ||
      clock.ticks >= event.expiresAtTick
    ) {
      continue;
    }
    compoundFactor = Math.max(compoundFactor, event.compoundFactor);
  }
  compoundFactor = Math.min(2, compoundFactor);
  let ledger = expired.ledger;
  let changed = false;
  const next = incidents.map((incident) => {
    const profile = INCIDENT_PLAYBOOKS[incident.kind];
    const deadlineDays = incidentDeadlineDays(incident, incident.kind);
    const opened = incident.openedYearIndex * 365 + incident.openedDay;
    const elapsed = now - opened;
    if (
      (incident.status !== 'open' && incident.status !== 'escalated') ||
      elapsed <= deadlineDays
    ) {
      return incident;
    }
    if (
      incident.lastLossAbsoluteDay !== undefined &&
      now <= incident.lastLossAbsoluteDay
    ) {
      return incident;
    }
    const lossCount = incident.lossCount ?? 0;
    if (lossCount >= MAX_UNMITIGATED_LOSSES) return incident;
    // One loss charge per overdue day; the once-key is keyed by that day so a
    // replayed Night heals instead of charging twice.
    const deadlineKey = `${incident.kind}:${now}`;
    const onceKey = incidentLossOnceKey(incident.id, deadlineKey);
    const marked = (incident.lossDeadlineKeys ?? []).includes(deadlineKey);
    if (hasLedgerOnceKey(ledger, onceKey)) {
      if (marked) return incident;
      // The journal already posted this deadline: heal the dropped marker
      // instead of charging again.
      changed = true;
      return {
        ...incident,
        lossPosted: true,
        lossDeadlineKeys: [
          ...(incident.lossDeadlineKeys ?? []),
          deadlineKey,
        ].slice(-MAX_UNMITIGATED_LOSSES),
      } as IncidentState;
    }
    if (marked) {
      return incident;
    }
    changed = true;
    const containment = incidentContainmentFraction(incident, incident.kind);
    const lossCents = Math.round(
      profile.lossPerDayCents * (1 - containment * 0.75) * compoundFactor,
    );
    const settlement = postOnceKeyedLedgerEntry(
      ledger,
      clock,
      `Unmitigated incident loss: ${incident.kind}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: lossCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: lossCents,
        },
      ],
      onceKey,
    );
    ledger = settlement.ledger;
    if (!settlement.posted) return incident;
    const allLossKeys = [...(incident.lossDeadlineKeys ?? []), deadlineKey];
    const keptLossKeys = allLossKeys.slice(-MAX_UNMITIGATED_LOSSES);
    const droppedLossKeys = allLossKeys.length - keptLossKeys.length;
    return {
      ...incident,
      status: 'escalated' as const,
      lossPosted: true,
      lastLossDay: clock.day,
      lastLossAbsoluteDay: now,
      lossCount: lossCount + 1,
      lossDeadlineKeys: keptLossKeys,
      // The bounded list drops the oldest keys; count them so the cap is
      // disclosed rather than silently weakening later consequences.
      ...(droppedLossKeys === 0
        ? {}
        : {
            lossKeysDropped: (incident.lossKeysDropped ?? 0) + droppedLossKeys,
          }),
    } as IncidentState;
  });
  if (!changed) {
    return archiveContainedIncidents(expired);
  }
  return archiveContainedIncidents({
    ...expired,
    ledger,
    finance: {
      ...expired.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: { ...expired.extendedSystems, incidents: next },
  });
}

/** Open or escalated incidents needing agent attention. */
export function incidentAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  readonly remainingActions: readonly string[];
  readonly deadlineDay: number;
  readonly deadlineYearIndex: number;
  /** Projected cash loss if the next deadline is missed unmitigated. */
  readonly projectedNextLossCents: number;
  /** Asset ids a flood playbook action can target, when one is open. */
  readonly floodAssetTargets?: {
    readonly machines: readonly string[];
    readonly structures: readonly string[];
  };
  /** Older loss keys dropped by the bounded incident list, if any. */
  readonly lossKeysDropped: number;
}[] {
  let compoundFactor = 1;
  for (const event of state.events) {
    if (
      event.compoundFactor === undefined ||
      event.startTick > state.clock.ticks ||
      state.clock.ticks >= event.expiresAtTick
    ) {
      continue;
    }
    compoundFactor = Math.max(compoundFactor, event.compoundFactor);
  }
  compoundFactor = Math.min(2, compoundFactor);
  return (state.extendedSystems?.incidents ?? [])
    .filter(
      (incident) =>
        incident.status === 'open' || incident.status === 'escalated',
    )
    .map((incident) => {
      const profile = INCIDENT_PLAYBOOKS[incident.kind];
      const deadlineDays = incidentDeadlineDays(incident, incident.kind);
      // The deadline is an absolute-day quantity (the Night pass compares it
      // that way); publish it back as year/day so a year-crossing deadline is
      // not shown as a day number past 365.
      const deadlineAbsolute =
        incident.openedYearIndex * 365 + incident.openedDay + deadlineDays;
      const deadlineYearIndex = Math.floor((deadlineAbsolute - 1) / 365);
      const deadlineDay = ((deadlineAbsolute - 1) % 365) + 1;
      const containment = incidentContainmentFraction(incident, incident.kind);
      const lossCount = incident.lossCount ?? 0;
      const projectedNextLossCents =
        lossCount >= MAX_UNMITIGATED_LOSSES
          ? 0
          : Math.round(
              profile.lossPerDayCents *
                (1 - containment * 0.75) *
                compoundFactor,
            );
      return {
        id: `incident:${incident.id}`,
        kind: 'event' as const,
        message: `${profile.label} (${incident.status}); remaining: ${remainingPlaybookActions(incident, incident.kind).join(', ') || 'none'}`,
        severity: 'high' as const,
        enablingTool: 'respond_to_incident',
        remainingActions: remainingPlaybookActions(incident, incident.kind),
        deadlineDay,
        deadlineYearIndex,
        projectedNextLossCents,
        ...(incident.kind === 'flood'
          ? {
              floodAssetTargets: {
                machines: state.machinery.machines.map(
                  (machine) => machine.machineId,
                ),
                structures: state.structures.map((structure) => structure.id),
              },
            }
          : {}),
        lossKeysDropped: incident.lossKeysDropped ?? 0,
      };
    });
}

/** Bounded 0..100 share of incidents that were contained. */
export function incidentContainmentRate(state: FarmState): number {
  const incidents = state.extendedSystems?.incidents ?? [];
  const archive = state.extendedSystems?.incidentArchive;
  const total = incidents.length + (archive?.archived ?? 0);
  if (total === 0) return 100;
  const contained =
    incidents.filter((incident) => incident.status === 'contained').length +
    (archive?.contained ?? 0);
  return Math.round((contained / total) * 100);
}

/** Letter grade plus plain words for the response recap. */
export interface IncidentResponseGrade {
  readonly letter: 'A' | 'B' | 'C' | 'D' | 'F';
  readonly words: string;
}

/**
 * Player-facing grade derived from the contained share. The engine publishes
 * words beside the letter so a desk never invents its own banding: A when
 * every incident is contained, down to F when none is. With no incident open,
 * the farm reads A / no incident open.
 */
export function incidentResponseGrade(state: FarmState): IncidentResponseGrade {
  const incidents = state.extendedSystems?.incidents ?? [];
  if (incidents.length === 0) {
    return { letter: 'A', words: 'No incident open' };
  }
  const rate = incidentContainmentRate(state);
  if (rate >= 90) return { letter: 'A', words: 'Every incident contained' };
  if (rate >= 75) return { letter: 'B', words: 'Most incidents contained' };
  if (rate >= 50) return { letter: 'C', words: 'About half contained' };
  if (rate > 0) return { letter: 'D', words: 'Few incidents contained' };
  return { letter: 'F', words: 'No incident contained' };
}

/**
 * Cents already posted to the ledger as unmitigated loss for one incident,
 * summed from the incident's own once-keyed settlement postings.
 */
export function incidentPostedLossCents(
  state: FarmState,
  incidentId: string,
): number {
  const prefix = `settlement:incident-loss:${incidentId}:`;
  let total = 0;
  for (const posting of state.ledger.postings) {
    if (posting.onceKey === undefined || !posting.onceKey.startsWith(prefix))
      continue;
    for (const entry of posting.entries) {
      if (entry.accountId === 'losses' && entry.direction === 'debit') {
        total += entry.amountCents;
      }
    }
  }
  return total;
}

/* ---------------- machine-fire paid recovery ------------------------- */

/**
 * Paid fire-site cleanup and disposal charge per machine fire. Purpose: the
 * recovery cash that is separate from both the once-only fire loss and the
 * `repair_machine` condition quote. Owner: emergency response. Sync: integer
 * cents, settled once per fire through `settleMachineFireCleanup`.
 */
export const MACHINE_FIRE_CLEANUP_COST_CENTS = 4_500;

/** Priced machine-fire recovery: cleanup plus the condition repair quote. */
export interface MachineFireRecoveryQuote {
  readonly cleanupCents: number;
  readonly repairCents: number;
  readonly conditionGain: number;
  readonly totalCents: number;
}

/** Quotes paid recovery for a fire-damaged machine: the flat cleanup charge
 * plus the dealer repair quote for the severity-band loss, priced from the
 * machine's current resale basis to match the `repair_machine` cash charge. */
export function machineFireRecoveryQuoteCents(
  machine: MachineState,
  severity: 'low' | 'medium' | 'high',
): MachineFireRecoveryQuote {
  const conditionGain = Math.max(
    0,
    Math.min(machineFireLossPct(severity), 100 - machine.condition),
  );
  const repairCents =
    conditionGain > 0
      ? dealerRepairQuoteCents(machine, conditionGain, false)
      : 0;
  return {
    cleanupCents: MACHINE_FIRE_CLEANUP_COST_CENTS,
    repairCents,
    conditionGain,
    totalCents: MACHINE_FIRE_CLEANUP_COST_CENTS + repairCents,
  };
}

/**
 * Settles the paid fire-site cleanup for one machine fire, separately from
 * the condition repair. Purpose: the cleanup leg of paid recovery — a
 * `losses`/cash posting gated by a per-fire `onceKey`, so replay and
 * reflection re-runs never double-charge. Owner: emergency response. Sync:
 * condition healing stays with `repair_machine`; this settles only cleanup.
 */
export function settleMachineFireCleanup(
  state: FarmState,
  machineId: string,
  fireEventId: string,
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly ok: boolean;
  readonly code?: string;
} {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined)
    return { state, ok: false, code: 'UNKNOWN_MACHINE' };
  if (
    machine.lastFireEventId !== undefined &&
    machine.lastFireEventId !== fireEventId
  ) {
    return { state, ok: false, code: 'PRECONDITION_FAILED' };
  }
  const onceKey = machineFireCleanupOnceKey(fireEventId);
  if (hasLedgerOnceKey(state.ledger, onceKey)) {
    return { state, ok: true };
  }
  if (state.finance.cashCents < MACHINE_FIRE_CLEANUP_COST_CENTS) {
    return { state, ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const settlement = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Machine fire cleanup: ${machineId}`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: MACHINE_FIRE_CLEANUP_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: MACHINE_FIRE_CLEANUP_COST_CENTS,
      },
    ],
    onceKey,
  );
  if (!settlement.posted) {
    return { state, ok: true };
  }
  const ledger = settlement.ledger;
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...state.notices,
        {
          id: `NOTICE-${MACHINE_FIRE_OBSERVATION_CODE}-CLEANUP-${fireEventId}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: MACHINE_FIRE_OBSERVATION_CODE,
          enablingTool: 'repair_machine',
          message:
            `Fire-site cleanup settled for ${machineId} ` +
            `(${MACHINE_FIRE_CLEANUP_COST_CENTS}c); condition repair still needs repair_machine`,
        },
      ],
    },
    ok: true,
  };
}
