/** Builds compact agent-visible observations and deltas from internal farm state. */
import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  daylightHoursForRunDay,
  type Season,
  seasonForRunDay,
  type Weekday,
  weekdayForRunDay,
} from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { activeDomains, domainCapabilityMap } from './active-domains.ts';
import { fishPondStatus } from './animal-enterprises.ts';
import { careStatus } from './care.ts';
import { clockAtTick, type Phase } from './clock.ts';
import { competitorArenaSummary } from './competitor-arena.ts';
import { complianceFiledDay } from './compliance.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from './compliance-system.ts';
import { shouldDryOff, tankDumpNotice } from './dairy-operations.ts';
import { ORG_OWNER_ID, orgChart } from './delegation.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import { RMA_INSURANCE_DEADLINES } from './insurance-engine.ts';
import { LABOUR_FILING_REQUIREMENTS } from './labour-compliance.ts';
import { crewStrategyHint, externalLaborAllowed } from './labour-management.ts';
import { BREEDING_WINDOWS } from './livestock-breeding.ts';
import { withdrawalTicksRemaining } from './livestock-health.ts';
import {
  decodeNonCropPolicy,
  nonCropReEnrolledDay,
  policyActive,
} from './non-crop-insurance.ts';
import { visibleProfitOpportunities } from './profit-opportunities.ts';
import {
  PERENNIAL_PROFILES,
  perennialBlockValueCents,
} from './perennial-blocks.ts';
import { reputationBand } from './reputation.ts';
import { capacityResourcesForState } from './scheduler/capacity.ts';
import { operatorQualifiedForOperation } from './scheduler/index.ts';

/** Maximum notice records exposed to an agent; older notices stay in state. */
const MAX_OBSERVED_NOTICES = 100;

/** Maximum richer profit opportunities projected into one observation. */
const MAX_OBSERVED_OPPORTUNITIES = 8;

/** Payable wall horizon: obligations and scheduled items stay payables-only. */
const NEAR_TERM_DEADLINE_DAYS = 3;

/** Wider horizon for named deadlines that already carry a due date in state. */
const NAMED_DEADLINE_HORIZON_DAYS = 60;

/** Per-state observation cache; state identity changes on every mutation. */
const OBSERVATION_CACHE = new WeakMap<FarmState, Map<string, Observation>>();
const OBSERVATION_CACHE_LIMIT = 16;

/** Builds a stable cache key from the observation options that change output. */
function observationCacheKey(options: ObservationOptions): string {
  const transcript = options.transcript;
  // Include every entry (not just the tail): the session transcript is
  // append-only, but a caller may pass an arbitrary array and a length-only
  // key could return a view built from different content.
  const transcriptKey =
    transcript === undefined
      ? 'tx:none'
      : `tx:${transcript
          .map(
            (entry) =>
              `${entry.tick}:${entry.round}:${entry.errorCode ?? ''}:${entry.toolCalls.join(',')}`,
          )
          .join('|')}`;
  const rounds = options.rounds;
  return [
    options.includeYesterday === false ? 'yesterday:off' : 'yesterday:on',
    options.navCents === undefined ? 'nav:auto' : `nav:${options.navCents}`,
    rounds === undefined
      ? 'rounds:none'
      : `rounds:${rounds.used}:${rounds.left}:${rounds.max}:${rounds.phase}`,
    transcriptKey,
  ].join('|');
}

/**
 * Returns a cached observation for one state/options pair.
 *
 * The cache is identity-keyed: a new state object (any mutation) gets a new
 * entry, so a cached view can never mix two states. Eviction is bounded FIFO.
 */
export function cachedObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  let cache = OBSERVATION_CACHE.get(state);
  if (cache === undefined) {
    cache = new Map();
    OBSERVATION_CACHE.set(state, cache);
  }
  const key = observationCacheKey(options);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const observation = buildObservation(state, options);
  if (cache.size >= OBSERVATION_CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(key, observation);
  return observation;
}

import { advancedReproductionAlerts } from './advanced-reproduction.ts';
import { apiaryAlerts, apiaryBloomActive } from './bees.ts';
import { consultationAlerts } from './consultation.ts';
import { incidentAlerts } from './emergency-response.ts';
import { securityAlerts } from './farm-security.ts';
import { buildFinancialReport } from './financial-report.ts';
import { forageAlerts } from './forage.ts';
import { greenhouseAlerts } from './greenhouse-climate.ts';
import { harvestLogisticsAlerts } from './harvest-logistics.ts';
import { herdHealthAlerts } from './herd-health-programme.ts';
import { herdWorkAlerts } from './herd-work.ts';
import { imageryAlerts } from './imagery.ts';
import { coverTerminationReady, intercropAlerts } from './intercropping.ts';
import { landEnterpriseAlerts } from './land-enterprises.ts';
import { lettersAlerts } from './letters.ts';
import { manureAlerts } from './manure-storage.ts';
import { marketRhythmAlerts } from './market-rhythm.ts';
import { operationsLogAlerts } from './operations-log.ts';
import { perennialBlockAlerts } from './perennial-blocks.ts';
import { poultryAlerts } from './poultry.ts';
import { predationAlerts } from './predation.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from './realism/zone-observation.ts';
import {
  WORK_ORDER_OPERATIONS,
  type WorkOrderOperation,
  type WorkOrderState,
} from './scheduler/work-orders.ts';
import { isBankrupt } from './scoring.ts';
import { shopAlerts } from './shop.ts';
import { speciesChoreAlerts } from './species-husbandry.ts';
import { sprayerHygieneAlerts } from './sprayer-hygiene.ts';
import { terminalNavCents } from './state/nav.ts';
import type {
  EventState,
  FarmState,
  HerdState,
  ObligationState,
  ScheduledItemState,
} from './state/types.ts';
import { TASK_KIND_SPECS } from './task-assignments.ts';
import type { ValueAddedState } from './value-added-processing.ts';
import { waterOpsAlerts } from './water-operations.ts';
import { ownerRecoveryGuidance } from './wellbeing-system.ts';
import { wildlifeAlerts } from './wildlife.ts';
import { workWindowAlerts } from './work-windows.ts';
import {
  type PerformanceTier,
  workerPerformanceReport,
} from './worker-performance.ts';
import { standingDutyAlerts } from './workforce.ts';
import { SAFETY_INSPECTION_INTERVAL_DAYS } from './safety.ts';
import { stateDerivedTaxPosition } from './tax.ts';

const TERMINAL_WORK_ORDER_STATUSES = new Set([
  'complete',
  'cancelled',
  'failed',
]);

/** Structured field observation exchanged between observe callers. */
export interface FieldObservation {
  readonly id: string;
  readonly acres: number;
  readonly trafficable: boolean;
  readonly soilWaterMm: number;
  readonly soilTemperatureC: number;
  readonly gddAccrued: number;
  readonly crop?: {
    readonly id: string;
    readonly stage: string;
  };
  readonly tillageSystem?: string;
  readonly compaction?: number;
  readonly soilNitrateKgHa?: number;
  readonly residueKgHa?: number;
  readonly amendmentCount?: number;
  readonly intercropCompanion?: string;
}

/** Named herd observation variant used across observe. */
export type HerdObservation = Pick<HerdState, 'id' | 'speciesId' | 'head'> &
  Partial<
    Pick<
      HerdState,
      | 'feedReserveKg'
      | 'healthPct'
      | 'waterReserveL'
      | 'productUnits'
      | 'avgWeightKg'
      | 'lactationDay'
    >
  > & {
    readonly breeding?: HerdState['breeding'];
    readonly calvingDue?: {
      readonly dueDay: number;
      readonly dueYearIndex?: number;
    } | null;
  };

/** Compact colony-condition view for apiary-only decision making. */
export interface ApiaryObservation {
  readonly colonyId: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
  readonly queenStatus: string | null;
  readonly feedEtaTicks: number | null;
  readonly withdrawalActive: boolean;
  readonly buyerStanding: string | null;
  readonly placement: string | null;
  readonly inBloom: boolean;
}

/** Compact fish-pond view for aquaculture-only decisions. */
export interface PondObservation {
  readonly id: string;
  readonly fieldId: string;
  readonly acres: number;
  readonly fingerlings: number;
  readonly daysGrowing: number;
  readonly daysRemaining: number;
  readonly harvestReady: boolean;
  readonly healthPct: number;
}

/** Compact hired-crew capability view used to plan delegated work. */
export interface CrewReadinessObservation {
  readonly workerId: string;
  readonly role: string;
  readonly skill: number;
  readonly fatigue: number;
  readonly certifications: readonly string[];
  readonly spendLimitCents: number | null;
  readonly qualifiedOperations: readonly WorkOrderOperation[];
  /** Standing manager from the org tree; the owner supervises by default. */
  readonly managerId: string;
  /** Current morale band input and rolling performance record. */
  readonly morale: number;
  readonly performance: {
    readonly score: number;
    readonly tier: PerformanceTier;
  } | null;
}

/** Compact per-herd care-due view derived from the same ledger as welfare. */
export interface HerdCareObservation {
  readonly herdId: string;
  readonly due: readonly string[];
  readonly neglected: boolean;
  readonly withdrawalTicks: number;
  readonly disease?: {
    readonly pathogen: string;
    readonly severity: number;
    readonly quarantined: boolean;
  };
  readonly housingHeadroom: number | null;
}

/** Named work order observation variant used across observe. */
export type WorkOrderObservation = Pick<
  WorkOrderState,
  | 'id'
  | 'operation'
  | 'fieldId'
  | 'status'
  | 'progressPct'
  | 'pausedReason'
  | 'priority'
  | 'dueDay'
  | 'machineId'
  | 'operatorId'
  | 'acres'
  | 'domain'
  | 'enterpriseId'
> & {
  /** Additive zone truth, absent in standard; populated by zoneWorkOrderSlice. */
  readonly zoneId?: string;
  readonly zoneProgress?: Readonly<Record<string, number>>;
  readonly doneAcres?: number;
};

/** Structured alert observation exchanged between observe callers. */
export interface AlertObservation {
  readonly id: string;
  readonly kind: 'event' | 'work_order' | 'finance';
  readonly message: string;
  readonly severity?: EventState['severity'];
  readonly status?: WorkOrderState['status'];
  readonly expiresAtTick?: number;
  /** Reduction or lever that resolves this alert, when one applies. */
  readonly requires?: string;
}

/** Structured notice observation exchanged between observe callers. */
export interface NoticeObservation {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  /** Crop year the notice was recorded in; lets agents place cross-year notices. */
  readonly yearIndex: number;
  readonly phase: Phase;
  /** Calendar date resolved from the run clock for this notice. */
  readonly date?: DateObservation;
  /** Read tool that explains this notice, when one applies. */
  readonly enablingTool?: string;
}

/** Resolved crop-year date fields safe to show to an agent. */
export interface DateObservation {
  readonly yearIndex: number;
  readonly runDay: number;
  readonly month: number;
  readonly calendarDay: number;
  readonly iso: string;
  readonly weekday: Weekday;
  readonly season: Season;
  readonly phase: Phase;
  readonly daylightHours: number;
}

/** Structured deadline observation exchanged between observe callers. */
export interface DeadlineObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
  /** Tool that can act on this deadline, when one applies. */
  readonly enablingTool?: string;
}

/** Structured day posting observation exchanged between observe callers. */
export interface DayPostingObservation {
  readonly id: string;
  readonly memo: string;
  readonly phase: Phase;
  readonly tick: number;
  readonly entries: FarmState['ledger']['postings'][number]['entries'];
}

/** Named day event observation variant used across observe. */
export type DayEventObservation = Pick<
  EventState,
  'id' | 'eventId' | 'name' | 'phase' | 'severity'
>;

/** One current-day provider/tool interaction summary, never future data. */
export interface TranscriptObservation {
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly toolCalls: readonly string[];
  readonly errorCode: string | null;
  readonly promptFingerprint?: string;
}

/** Structured settled-settlement line for obligations due on the previous day. */
export interface DueYesterdayObservation {
  readonly id: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly amountCents: number | null;
}

/** Structured harvest line recorded on the previous day. */
export interface HarvestYesterdayObservation {
  readonly cropId: string;
  readonly bushels: number;
  readonly acres: number;
}

/** Structured day result observation exchanged between observe callers. */
export interface DayResultObservation {
  readonly yearIndex: number;
  readonly day: number;
  readonly postingCount: number;
  readonly revenueCents: number;
  readonly expensesCents: number;
  readonly netCents: number;
  readonly events: readonly DayEventObservation[];
  readonly notices: readonly NoticeObservation[];
  readonly completedWorkOrders: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly acres: number;
  }[];
  /** Non-complete order outcomes from the previous day, when any occurred. */
  readonly failedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly cancelledWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly reason: string | null;
  }[];
  readonly pausedWorkOrders?: readonly {
    readonly id: string;
    readonly operation: WorkOrderState['operation'];
    readonly fieldId: string;
    readonly status: WorkOrderState['status'];
    readonly reason: string | null;
  }[];
  /**
   * Obligations and scheduled settlements that came due on the previous day
   * (non-order outcomes beyond postings and P&L). Day-only obligation
   * coordinates match the previous run-day; scheduled items additionally
   * match the previous crop year.
   */
  readonly dueYesterday?: readonly DueYesterdayObservation[];
  /** Harvest log lines recorded on the previous day. */
  readonly harvestsYesterday?: readonly HarvestYesterdayObservation[];
}

/** One publicly visible profit lever projected into an observation. */
export interface OpportunityObservation {
  readonly id: string;
  readonly tool: string;
  readonly label: string;
  readonly requires: string;
}

// @lat: [[tools#Agent tools#Observations]]
/** Structured observation exchanged between observe callers. */
export interface Observation {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly tick: number;
  readonly date: DateObservation;
  readonly cashCents: number;
  /** Publicly visible revenue/cost-saving levers with labels and prerequisites. */
  readonly opportunities?: readonly OpportunityObservation[];
  /** Active enterprise domains derived from state presence. */
  readonly domains: readonly string[];
  /** Live scheduler slots and queue depth derived from the same capacity model. */
  readonly capacity: {
    readonly active: number;
    readonly queued: number;
    readonly paused: number;
    readonly machineSlots: number;
    readonly crewSlots: number;
  };
  /** Whether the run permits hiring or delegating to outside labour. */
  readonly allowExternalLabor: boolean;
  /** Remaining tool rounds in the current (or reflection) phase. */
  readonly rounds?: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
    readonly phase: Phase;
  };
  readonly crewHired?: number;
  readonly crewHint?: string;
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly noticeCount: number;
  readonly notices: readonly NoticeObservation[];
  readonly workOrderIds: readonly string[];
  /** Near-term payable wall computed from the same items as `get_upcoming_obligations`. */
  readonly cashFlow?: {
    readonly horizonDays: number;
    readonly payableCents: number;
    readonly overdueCents: number;
    readonly runwayDays: number | null;
    readonly critical: boolean;
  };
  /** Input orders paid for but not yet delivered into inventory. */
  readonly pendingInputs: readonly {
    readonly productId: string;
    readonly quantity: number;
    readonly dueDay: number;
    readonly dueYearIndex: number;
  }[];
  readonly finance: {
    readonly cashCents: number;
    readonly debtCents: number;
    readonly operatingLineCents: number;
    /**
     * Operator-visible per-run NAV snapshot for telemetry dashboards.
     * Optional so hand-built observations (delegation paths) keep compiling;
     * buildObservation always populates it.
     */
    readonly navCents?: number;
  };
  readonly fields: readonly FieldObservation[];
  readonly herds: readonly HerdObservation[];
  /** Colony-condition slices; present only when an apiary exists. */
  readonly apiary?: readonly ApiaryObservation[];
  /** Fish-pond grow-out slices; present only when a pond exists. */
  readonly ponds?: readonly PondObservation[];
  /** Co-op equity/terms view; present only when a co-op seam exists. */
  readonly coop?: {
    readonly equityCents: number;
    readonly membershipShares: number;
    readonly capitalCallCents: number;
    readonly cashPatronageCents?: number;
  };
  /** Counterparty reputation scores and bands; present only with a seam. */
  readonly reputation?: readonly {
    readonly counterpartyId: string;
    readonly score: number;
    readonly band: string;
  }[];
  /** Market-report opt-in state; present only when the seam is enabled. */
  readonly marketReport?: {
    readonly enabled: boolean;
    readonly appliedReports: number;
  };
  /** Diversified-enterprise counts; present only when the seam exists. */
  readonly diversified?: {
    readonly events: number;
    readonly energySites: number;
    readonly digesters: number;
  };
  /** Contractor bookings and shared NPC capacity. */
  readonly contractor: {
    readonly bookings: readonly {
      readonly id: string;
      readonly kind: string;
      readonly dueDay: number;
      readonly dueYearIndex: number;
      readonly amountCents: number | null;
    }[];
    readonly npcContractorCapacityPct: number;
  };
  /** Compact crew and herd-care readiness for delegation and daily chores. */
  readonly readiness: {
    readonly crew: readonly CrewReadinessObservation[];
    readonly herdCare: readonly HerdCareObservation[];
  };
  /** Critical delegated work still awaiting a manager review. */
  readonly reviewBacklog?: {
    readonly criticalUnreviewed: number;
    readonly taskIds: readonly string[];
  };
  /** Present when an owner-injury seam records blocked work capabilities. */
  readonly owner?: {
    readonly status: string;
    readonly unavailable: boolean;
    readonly recoveryDaysRemaining: number;
    readonly laborFactor: number;
    readonly coverageHint?: string;
    readonly blockedCapabilities: readonly string[];
    readonly alternatives: readonly string[];
    readonly condition?: string;
    readonly capacityMultiplier?: number;
    readonly expectedRecoveryDay?: number;
  };
  /** Present when value-added processing state exists; never synthesized. */
  readonly valueAdded?: {
    readonly hasLines: boolean;
    readonly lineCount: number;
    readonly batchCount: number;
    readonly batchesInFlight: number;
    readonly spoiledBatches: number;
  };
  readonly tax?: {
    readonly incomeCents: number;
    readonly taxDueCents: number;
    readonly prepaidCents: number;
    readonly balanceDueCents: number;
    readonly filedThisYear: boolean;
    readonly extensionThisYear: boolean;
  };
  readonly protected?: {
    readonly structureCount: number;
    readonly coveredFieldIds: readonly string[];
  };
  readonly postharvest?: {
    readonly lineCount: number;
    readonly processedKgToday: number;
  };
  readonly transplants?: {
    readonly batchCount: number;
    readonly readyBatches: number;
  };
  readonly workOrders: readonly WorkOrderObservation[];
  readonly alerts: readonly AlertObservation[];
  readonly deadlines: readonly DeadlineObservation[];
  readonly yesterday?: DayResultObservation;
  readonly activity: {
    readonly postings: readonly DayPostingObservation[];
    readonly events: readonly DayEventObservation[];
    /** Recorded interactions from the current day only, when supplied. */
    readonly transcript?: readonly TranscriptObservation[];
  };
  /** Present when a partial-observability level transformed this view. */
  readonly observability?: {
    readonly level: string;
    readonly notes: readonly string[];
  };
}

/** Structured observation options exchanged between observe callers. */
export interface ObservationOptions {
  readonly includeYesterday?: boolean;
  /** Session transcript entries; only entries for the current day are exposed. */
  readonly transcript?: readonly TranscriptObservation[];
  /** Precomputed run NAV from the session snapshot; avoids a full rescore. */
  readonly navCents?: number;
  /** Tool-round budget from the session, projected into the observation. */
  readonly rounds?: {
    readonly used: number;
    readonly left: number;
    readonly max: number;
    readonly phase: Phase;
  };
}

/** Structured record changes exchanged between observe callers. */
export interface RecordChanges<T> {
  readonly added: readonly T[];
  readonly changed: readonly T[];
  readonly removedIds: readonly string[];
}

/** Structured observation delta exchanged between observe callers. */
export interface ObservationDelta {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: Phase;
  readonly date: DateObservation;
  readonly fromTick: number;
  readonly toTick: number;
  readonly workOrderCountDelta?: number;
  readonly noticeCountDelta?: number;
  readonly financeDelta?: {
    readonly cashCents?: number;
    readonly debtCents?: number;
    readonly operatingLineCents?: number;
    readonly navCents?: number;
  };
  readonly changes?: {
    readonly fields?: RecordChanges<FieldObservation>;
    readonly herds?: RecordChanges<HerdObservation>;
    readonly workOrders?: RecordChanges<WorkOrderObservation>;
    readonly alerts?: RecordChanges<AlertObservation>;
    readonly notices?: RecordChanges<NoticeObservation>;
    readonly deadlines?: RecordChanges<DeadlineObservation>;
    readonly postings?: RecordChanges<DayPostingObservation>;
    readonly events?: RecordChanges<DayEventObservation>;
  };
}

// @lat: [[design-decisions#Design decisions#Hash order]]
/** Builds an agent-visible summary without exposing internal or operator-only state. */
export function buildObservation(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  const { clock } = state;
  const fields = state.fields
    .map((field) => ({
      id: field.id,
      acres: field.acres,
      trafficable: field.trafficable,
      soilWaterMm: field.soil.waterMm,
      soilTemperatureC: field.soil.temperatureC,
      gddAccrued: field.gddAccrued,
      ...(field.cropStand === undefined
        ? {}
        : {
            crop: {
              id: field.cropStand.cropId,
              stage: field.cropStand.stage,
            },
          }),
      ...(field.tillageSystem === undefined
        ? {}
        : { tillageSystem: field.tillageSystem }),
      ...(field.compaction === undefined
        ? {}
        : { compaction: field.compaction }),
      ...(field.soil.nitrateNitrogenKgHa === undefined
        ? {}
        : { soilNitrateKgHa: field.soil.nitrateNitrogenKgHa }),
      ...(field.residueKgHa === undefined
        ? {}
        : { residueKgHa: field.residueKgHa }),
      ...(field.amendments === undefined
        ? {}
        : { amendmentCount: field.amendments.length }),
      ...(field.intercrop === undefined
        ? {}
        : { intercropCompanion: field.intercrop.companionId }),
    }))
    .sort(byId);
  const herds = state.livestock
    .map((herd) => ({
      id: herd.id,
      speciesId: herd.speciesId,
      head: herd.head,
      ...(herd.feedReserveKg === undefined
        ? {}
        : { feedReserveKg: herd.feedReserveKg }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
      ...(herd.waterReserveL === undefined
        ? {}
        : { waterReserveL: herd.waterReserveL }),
      ...(herd.productUnits === undefined
        ? {}
        : { productUnits: herd.productUnits }),
      ...(herd.avgWeightKg === undefined
        ? {}
        : { avgWeightKg: herd.avgWeightKg }),
      ...(herd.lactationDay === undefined
        ? {}
        : { lactationDay: herd.lactationDay }),
      ...(herd.breeding === undefined ? {} : { breeding: herd.breeding }),
      ...(() => {
        const parturition = state.scheduled.find(
          (item) =>
            item.kind === 'parturition' &&
            item.id.startsWith(`BREED-${herd.id}-`),
        );
        return parturition === undefined
          ? {}
          : {
              calvingDue: {
                dueDay: parturition.dueDay,
                ...(parturition.dueYearIndex === undefined
                  ? {}
                  : { dueYearIndex: parturition.dueYearIndex }),
              },
            };
      })(),
    }))
    .sort(byId);
  const apiary: readonly ApiaryObservation[] = state.apiary.map((entry) => ({
    colonyId: entry.colony.id,
    healthPct: entry.colony.healthPct,
    population: entry.colony.population,
    honeyKg: entry.colony.honeyKg,
    miteLevel: entry.colony.miteLevel,
    queenStatus: entry.queenStatus ?? null,
    feedEtaTicks: entry.beeFeedTicksRemaining ?? null,
    withdrawalActive:
      entry.honeyWithdrawalUntilTick !== undefined &&
      entry.honeyWithdrawalUntilTick > clock.ticks,
    buyerStanding: entry.buyerStanding?.band ?? null,
    placement: entry.placement ?? null,
    inBloom: apiaryBloomActive(clock.day),
  }));
  const pendingInputs = state.scheduled
    .filter(
      (item) =>
        item.kind === 'input_delivery' &&
        typeof item.productId === 'string' &&
        (item.quantity ?? 0) > 0,
    )
    .map((item) => ({
      productId: item.productId ?? '',
      quantity: item.quantity ?? 0,
      dueDay: item.dueDay,
      dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
    }))
    .sort(
      (left, right) =>
        left.dueYearIndex - right.dueYearIndex ||
        left.dueDay - right.dueDay ||
        compareCodeUnits(left.productId, right.productId),
    );
  const managerById = new Map(
    orgChart(state).map((node) => [node.workerId, node.managerId]),
  );
  const criticalUnreviewed = (state.taskAssignments ?? []).filter(
    (task) =>
      task.status === 'accepted' &&
      task.reviewState === undefined &&
      TASK_KIND_SPECS[task.kind]?.critical === true,
  );
  const crewReadiness = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map(
      (worker): CrewReadinessObservation => ({
        workerId: worker.id,
        role: worker.role,
        skill: worker.skill,
        fatigue: worker.fatigue,
        managerId: managerById.get(worker.id) ?? ORG_OWNER_ID,
        morale: worker.morale ?? 75,
        performance: workerPerformanceReport(state, worker.id),
        certifications: [...(worker.certifications ?? [])],
        spendLimitCents:
          state.workerSeams?.find((seam) => seam.workerId === worker.id)
            ?.spendLimitCents ?? null,
        qualifiedOperations: WORK_ORDER_OPERATIONS.filter((operation) =>
          operatorQualifiedForOperation(state, worker.id, operation),
        ),
      }),
    )
    .sort((left, right) => compareCodeUnits(left.workerId, right.workerId));
  const herdCare = state.livestock
    .filter(
      (herd) =>
        careStatus(herd, clock).reasons.length > 0 ||
        (herd.healthPct ?? 100) < 70 ||
        (herd.feedReserveKg ?? 0) <= 0 ||
        (herd.waterReserveL ?? 0) <= 0 ||
        herd.disease !== undefined ||
        (herd.treatments?.length ?? 0) > 0,
    )
    .map((herd): HerdCareObservation => {
      const status = careStatus(herd, clock);
      const housing =
        herd.housingId === undefined
          ? undefined
          : (state.housings ?? []).find(
              (candidate) => candidate.id === herd.housingId,
            );
      const assignedHead = state.livestock
        .filter((candidate) => candidate.housingId === herd.housingId)
        .reduce((total, candidate) => total + candidate.head, 0);
      return {
        herdId: herd.id,
        due: [...status.reasons],
        neglected: status.neglected,
        withdrawalTicks: Math.max(
          0,
          ...(herd.treatments ?? []).map((treatment) =>
            withdrawalTicksRemaining(treatment, clock.ticks),
          ),
        ),
        ...(herd.disease === undefined
          ? {}
          : {
              disease: {
                pathogen: herd.disease.pathogen,
                severity: herd.disease.severity,
                quarantined: herd.disease.quarantined,
              },
            }),
        housingHeadroom:
          housing === undefined ? null : housing.capacityHead - assignedHead,
      };
    })
    .sort((left, right) => compareCodeUnits(left.herdId, right.herdId));
  const workOrders = state.workOrders
    .filter((order) => !TERMINAL_WORK_ORDER_STATUSES.has(order.status))
    .map(
      (order): WorkOrderObservation => ({
        id: order.id,
        operation: order.operation,
        fieldId: order.fieldId,
        status: order.status,
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
        priority: order.priority,
        dueDay: order.dueDay,
        machineId: order.machineId,
        operatorId: order.operatorId,
        acres: order.acres,
        ...(order.domain === undefined ? {} : { domain: order.domain }),
        ...(order.enterpriseId === undefined
          ? {}
          : { enterpriseId: order.enterpriseId }),
        ...zoneWorkOrderSlice(order),
      }),
    )
    .sort(byId);
  const activeEvents = state.events.filter(
    (event) =>
      event.startTick <= clock.ticks && event.expiresAtTick >= clock.ticks,
  );
  const alerts: AlertObservation[] = [
    ...activeEvents.map((event) => ({
      id: `event:${event.id}`,
      kind: 'event' as const,
      message: event.name,
      severity: event.severity,
      expiresAtTick: event.expiresAtTick,
    })),
    ...workOrders
      .filter(
        (order) =>
          order.status === 'paused_weather' ||
          order.status === 'paused_operator' ||
          order.status === 'paused_zone_blocked' ||
          order.status === 'queued' ||
          order.status === 'proposed',
      )
      .map((order) => ({
        id: `work_order:${order.id}`,
        kind: 'work_order' as const,
        message:
          order.status === 'proposed'
            ? `${order.operation} order ${order.id} is proposed, not scheduled — call activate_work_order with machine_id and operator to run it`
            : order.status === 'paused_operator' &&
                order.pausedReason === 'machine breakdown'
              ? `${order.operation} order ${order.id} is paused by a machine breakdown — call repair_machine, then activate_work_order with machine_id and operator to resume`
              : order.status === 'paused_zone_blocked'
                ? `${order.operation} order ${order.id} is paused by a zone block — call get_zone_status and resume_work_order to continue`
                : order.status === 'queued'
                  ? `${order.operation} order ${order.id} is queued (priority ${order.priority}, due ${order.dueDay ?? 'unscheduled'}) — free a machine/operator slot or call get_action_capacity`
                  : order.status === 'paused_weather'
                    ? `${order.operation} order ${order.id} is paused by weather — check conditions and call activate_work_order to resume`
                    : (order.pausedReason ?? order.status),
        status: order.status,
      })),
  ].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  const reviewBacklogAlert: AlertObservation[] =
    criticalUnreviewed.length > 0
      ? [
          {
            id: 'crew:review_backlog',
            kind: 'work_order',
            severity: 'medium',
            message: `${criticalUnreviewed.length} critical delegated task(s) unreviewed; call get_task_queue and verify_task before Night`,
          },
        ]
      : [];
  const zoneAlerts = zoneBriefingAlerts(state);
  const allAlerts = [
    ...alerts,
    ...reviewBacklogAlert,
    ...zoneAlerts,
    ...wildlifeAlerts(state),
    ...operationsLogAlerts(state),
    ...herdHealthAlerts(state),
    ...incidentAlerts(state),
    ...perennialBlockAlerts(state),
    ...perennialPaybackAlerts(state),
    ...securityAlerts(state),
    ...intercropAlerts(state),
    ...speciesChoreAlerts(state),
    ...imageryAlerts(state),
    ...advancedReproductionAlerts(state),
    ...landEnterpriseAlerts(state),
    ...lettersAlerts(state),
    ...sprayerHygieneAlerts(state),
    ...standingDutyAlerts(state),
    ...forageAlerts(state),
    ...consultationAlerts(state),
    ...manureAlerts(state),
    ...poultryAlerts(state),
    ...apiaryAlerts(state),
    ...predationAlerts(state),
    ...workWindowAlerts(state),
    ...greenhouseAlerts(state),
    ...waterOpsAlerts(state),
    ...shopAlerts(state),
    ...marketRhythmAlerts(state),
    ...harvestLogisticsAlerts(state),
    ...herdWorkAlerts(state),
    ...valueAddedAlerts(state),
    ...enterpriseAlerts(state),
  ].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  );
  const dec10CutoffDay = RMA_INSURANCE_DEADLINES.dec10CutoffDay;
  const deadlines = [
    ...[
      ...state.obligations.map((obligation) =>
        obligationDeadline(obligation, clock.yearIndex, clock.day),
      ),
      ...state.scheduled.map((item) =>
        scheduledDeadline(item, clock.yearIndex, clock.day),
      ),
    ].filter((deadline) => deadline.daysUntil <= NEAR_TERM_DEADLINE_DAYS),
    ...namedDeadlines(state, clock.yearIndex, clock.day).filter(
      (deadline) =>
        deadline.daysUntil >= -7 &&
        deadline.daysUntil <= NAMED_DEADLINE_HORIZON_DAYS,
    ),
    {
      id: 'insurance:rma:dec10_cutoff',
      kind: 'insurance_claim_cutoff',
      dueYearIndex: clock.yearIndex,
      dueDay: dec10CutoffDay,
      daysUntil: daysUntilYearDay(
        clock.yearIndex,
        dec10CutoffDay,
        clock.yearIndex,
        clock.day,
      ),
      amountCents: null,
      enablingTool: 'report_crop_loss',
    },
  ].sort(
    (left, right) => left.daysUntil - right.daysUntil || byId(left, right),
  );
  const notices = state.notices
    .slice(-MAX_OBSERVED_NOTICES)
    .map((notice): NoticeObservation => {
      const enablingTool = noticeEnablingTool(notice.code);
      return {
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? state.clock.yearIndex,
        phase: notice.phase,
        date: resolveDate(state.clock.yearIndex, notice.day, notice.phase),
        ...(enablingTool === undefined ? {} : { enablingTool }),
      };
    })
    .sort(byId);

  const dayEvents = state.events
    .filter(
      (event) =>
        event.startTick <= clock.ticks &&
        event.yearIndex === clock.yearIndex &&
        event.day === clock.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const postings = state.ledger.postings
    .filter((posting) => {
      const postingClock = clockAtTick(posting.tick);
      return (
        posting.tick <= clock.ticks &&
        postingClock.yearIndex === clock.yearIndex &&
        postingClock.day === clock.day
      );
    })
    .map(
      (posting): DayPostingObservation => ({
        id: posting.id,
        memo: posting.memo,
        phase: posting.phase,
        tick: posting.tick,
        entries: posting.entries,
      }),
    );
  const yesterday =
    options.includeYesterday === false ? undefined : previousDayResult(state);
  const transcript =
    options.transcript === undefined
      ? undefined
      : options.transcript
          .filter(
            (entry) =>
              entry.tick <= clock.ticks &&
              clockAtTick(entry.tick).yearIndex === clock.yearIndex &&
              clockAtTick(entry.tick).day === clock.day,
          )
          .map((entry) => ({ ...entry, toolCalls: [...entry.toolCalls] }));

  const obligations = upcomingObligationItems(state, 14);
  let cumulativePayables = 0;
  let runwayDays: number | null = null;
  const orderedItems = [...obligations.items].sort(
    (left, right) =>
      left.dueYearIndex * 365 +
      left.dueDay -
      (right.dueYearIndex * 365 + right.dueDay),
  );
  for (const item of orderedItems) {
    cumulativePayables += item.amountCents;
    if (cumulativePayables > state.finance.cashCents) {
      runwayDays = Math.max(
        0,
        (item.dueYearIndex - clock.yearIndex) * 365 + item.dueDay - clock.day,
      );
      break;
    }
  }
  const cashFlow = {
    horizonDays: 14,
    payableCents: obligations.totalCents,
    overdueCents: obligations.overdueCents,
    runwayDays: state.finance.cashCents < 0 ? 0 : runwayDays,
    critical: obligations.totalCents > state.finance.cashCents,
  };
  const cashFlowAlerts: AlertObservation[] = cashFlow.critical
    ? [
        {
          id: 'cash_flow:payable_wall',
          kind: 'finance' as const,
          severity: 'high' as const,
          message: `Projected cash shortfall: ${obligations.totalCents - state.finance.cashCents} cents of payables due within 14 days exceed cash on hand; call project_cash_flow to plan cover`,
        },
      ]
    : [];

  const crewHired =
    state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
  const capacityResources = capacityResourcesForState(state);
  const capacity = {
    active: workOrders.filter((order) => order.status === 'active').length,
    queued: workOrders.filter((order) => order.status === 'queued').length,
    paused: workOrders.filter((order) => order.status.startsWith('paused_'))
      .length,
    machineSlots: capacityResources.machines,
    crewSlots: capacityResources.crew,
  };
  const visibleOpportunities = visibleProfitOpportunities(state);
  const ponds =
    state.extendedSystems?.aquaculture === undefined
      ? undefined
      : state.extendedSystems.aquaculture.ponds.map((pond) => {
          const status = fishPondStatus(pond, clock);
          return {
            id: status.id,
            fieldId: status.fieldId,
            acres: status.acres,
            fingerlings: status.fingerlings,
            daysGrowing: status.daysGrowing,
            daysRemaining: status.daysRemaining,
            harvestReady: status.harvestReady,
            healthPct: status.healthPct,
          };
        });
  const coop = state.extendedSystems?.coop;
  const reputation =
    state.reputation === undefined
      ? undefined
      : Object.entries(state.reputation.counterparties)
          .sort(([left], [right]) => compareCodeUnits(left, right))
          .map(([counterpartyId, record]) => ({
            counterpartyId,
            score: record.score,
            band: reputationBand(record.score),
          }));
  const marketRhythm = state.extendedSystems?.marketRhythm;
  const diversified = state.extendedSystems?.diversified;
  const contractor = {
    bookings: state.scheduled
      .filter((item) => item.kind === 'contractor_booking')
      .map((item) => ({
        id: item.id,
        kind: item.kind,
        dueDay: item.dueDay,
        dueYearIndex: item.dueYearIndex ?? clock.yearIndex,
        amountCents: item.amountCents,
      })),
    npcContractorCapacityPct: competitorArenaSummary(state.competitors)
      .npcContractorCapacityPct,
  };
  const taxForm = stateDerivedTaxPosition(state);
  const tax = {
    incomeCents: taxForm.incomeCents,
    taxDueCents: taxForm.taxDueCents,
    prepaidCents: taxForm.prepaidCents,
    balanceDueCents: taxForm.balanceDueCents,
    filedThisYear: state.finance.taxLastFiled?.yearIndex === clock.yearIndex,
    extensionThisYear: (state.programsState?.applications ?? []).includes(
      `tax_extension:${clock.yearIndex}`,
    ),
  };
  const installedStructures = state.extendedSystems?.protectedStructures;
  const protectedView =
    installedStructures === undefined
      ? undefined
      : {
          structureCount: installedStructures.length,
          coveredFieldIds: [
            ...new Set(installedStructures.map((item) => item.fieldId)),
          ].sort(compareCodeUnits),
        };
  const postharvestSeam = state.extendedSystems?.postharvest;
  const postharvestView =
    postharvestSeam === undefined
      ? undefined
      : {
          lineCount: postharvestSeam.lines.length,
          processedKgToday: Object.values(
            postharvestSeam.processedKg?.[`${clock.yearIndex}:${clock.day}`] ??
              {},
          ).reduce((total, value) => total + (value || 0), 0),
        };
  const transplantSeam = state.extendedSystems?.transplants;
  const transplantView =
    transplantSeam === undefined
      ? undefined
      : {
          batchCount: transplantSeam.batches.length,
          readyBatches: transplantSeam.batches.filter(
            (batch) =>
              batch.readyYearIndex < clock.yearIndex ||
              (batch.readyYearIndex === clock.yearIndex &&
                batch.readyDay <= clock.day),
          ).length,
        };
  return {
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    tick: clock.ticks,
    date: resolveDate(clock.yearIndex, clock.day, clock.phase),
    cashCents: state.finance.cashCents,
    opportunities: visibleOpportunities
      .slice(0, MAX_OBSERVED_OPPORTUNITIES)
      .map((item) => ({
        id: item.id,
        tool: item.tool,
        label: item.label,
        requires: item.requires,
      })),
    domains: activeDomains(state),
    capacity,
    allowExternalLabor: externalLaborAllowed(state),
    ...(options.rounds === undefined ? {} : { rounds: options.rounds }),
    crewHired,
    crewHint: crewStrategyHint(state),
    fieldCount: state.fields.length,
    workOrderCount: workOrders.length,
    noticeCount: state.notices.length,
    notices,
    workOrderIds: workOrders.map((order) => order.id),
    cashFlow,
    pendingInputs,
    finance: {
      cashCents: state.finance.cashCents,
      debtCents: state.finance.debtCents,
      operatingLineCents: state.finance.operatingLineCents,
      /** Operator-visible per-run NAV snapshot for telemetry dashboards.
       * Follows the same terminal-basis rule as scoring: forced when bankrupt.
       */
      navCents:
        options.navCents ??
        terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed'),
    },
    fields,
    herds,
    ...(state.apiary.length > 0 ? { apiary } : {}),
    ...(ponds === undefined ? {} : { ponds }),
    ...(coop === undefined
      ? {}
      : {
          coop: {
            equityCents: coop.equityCents,
            membershipShares: coop.membershipShares ?? 0,
            capitalCallCents: coop.capitalCallCents ?? 0,
            ...(coop.cashPatronageCents === undefined
              ? {}
              : { cashPatronageCents: coop.cashPatronageCents }),
          },
        }),
    ...(reputation === undefined ? {} : { reputation }),
    ...(marketRhythm === undefined
      ? {}
      : {
          marketReport: {
            enabled: true,
            appliedReports: marketRhythm.appliedReports.length,
          },
        }),
    ...(diversified === undefined
      ? {}
      : {
          diversified: {
            events: diversified.events.length,
            energySites: diversified.energySites.length,
            digesters: diversified.digesters.length,
          },
        }),
    contractor,
    readiness: { crew: crewReadiness, herdCare },
    ...(criticalUnreviewed.length === 0
      ? {}
      : {
          reviewBacklog: {
            criticalUnreviewed: criticalUnreviewed.length,
            taskIds: criticalUnreviewed.map((task) => task.id),
          },
        }),
    ...(state.extendedSystems?.ownerInjury === undefined &&
    state.extendedSystems?.ownerLifecycle === undefined
      ? {}
      : (() => {
          const injury = state.extendedSystems.ownerInjury;
          const lifecycle = state.extendedSystems.ownerLifecycle;
          const blocked = injury?.blockedCapabilities ?? [];
          const status = lifecycle?.status ?? 'active';
          const unavailable = injury?.unavailable === true || status === 'ill';
          const laborFactor =
            unavailable || status === 'retired' || status === 'deceased'
              ? 0
              : 1;
          const coverage = 1 - laborFactor;
          const guidance = ownerRecoveryGuidance(state);
          return {
            owner: {
              status,
              unavailable,
              recoveryDaysRemaining: injury?.recoveryDaysRemaining ?? 0,
              laborFactor,
              ...(coverage > 0
                ? {
                    coverageHint: `owner labor reduced; cover ${Math.round(coverage * 100)}% with hired hands`,
                  }
                : {}),
              blockedCapabilities: [...blocked],
              alternatives:
                blocked.length > 0 ? [...guidance.alternatives] : [],
              condition: guidance.owner.condition,
              capacityMultiplier: guidance.owner.capacityMultiplier,
              expectedRecoveryDay: guidance.expectedRecoveryDay,
            },
          };
        })()),
    ...(state.extendedSystems?.valueAdded === undefined
      ? {}
      : {
          valueAdded: valueAddedObservation(state.extendedSystems.valueAdded),
        }),
    tax,
    ...(protectedView === undefined ? {} : { protected: protectedView }),
    ...(postharvestView === undefined
      ? {}
      : { postharvest: postharvestView }),
    ...(transplantView === undefined ? {} : { transplants: transplantView }),
    workOrders,
    alerts: [...allAlerts, ...cashFlowAlerts],
    deadlines,
    ...(yesterday === undefined ? {} : { yesterday }),
    activity: {
      postings,
      events: dayEvents,
      ...(transcript === undefined ? {} : { transcript }),
    },
  };
}

/** Resolves a run-day coordinate into the published crop-year calendar. */
export function resolveDate(
  yearIndex: number,
  runDay: number,
  phase: Phase,
): DateObservation {
  const calendar = calendarDateFromRunDay(runDay);
  return {
    yearIndex,
    runDay,
    month: calendar.month,
    calendarDay: calendar.day,
    iso: `${2026 + yearIndex}-${String(calendar.month).padStart(2, '0')}-${String(
      calendar.day,
    ).padStart(2, '0')}`,
    weekday: weekdayForRunDay(runDay, yearIndex),
    season: seasonForRunDay(runDay),
    phase,
    daylightHours: Math.round(daylightHoursForRunDay(runDay) * 10) / 10,
  };
}

/**
 * Builds a date-resolved Morning-style briefing. Notices keep their original
 * run-day coordinate plus the resolved calendar date, so no history is hidden.
 */
export function buildBriefing(
  state: FarmState,
  options: ObservationOptions = {},
): Observation {
  return buildObservation(state, options);
}

/** Returns the full observation for a new day, otherwise only changed records. */
export function observationDelta(
  previous: Observation | null,
  current: Observation,
): Observation | ObservationDelta {
  if (
    previous === null ||
    previous.yearIndex !== current.yearIndex ||
    previous.day !== current.day
  ) {
    return current;
  }

  const financeDelta = {
    ...(previous.finance.cashCents === current.finance.cashCents
      ? {}
      : {
          cashCents: current.finance.cashCents - previous.finance.cashCents,
        }),
    ...(previous.finance.debtCents === current.finance.debtCents
      ? {}
      : {
          debtCents: current.finance.debtCents - previous.finance.debtCents,
        }),
    ...(previous.finance.operatingLineCents ===
    current.finance.operatingLineCents
      ? {}
      : {
          operatingLineCents:
            current.finance.operatingLineCents -
            previous.finance.operatingLineCents,
        }),
    ...(previous.finance.navCents === current.finance.navCents
      ? {}
      : {
          navCents:
            (current.finance.navCents ?? 0) - (previous.finance.navCents ?? 0),
        }),
  };
  const changes = {
    ...optionalChanges('fields', previous.fields, current.fields),
    ...optionalChanges('herds', previous.herds, current.herds),
    ...optionalChanges('workOrders', previous.workOrders, current.workOrders),
    ...optionalChanges('alerts', previous.alerts, current.alerts),
    ...optionalChanges('notices', previous.notices, current.notices),
    ...optionalChanges('deadlines', previous.deadlines, current.deadlines),
    ...optionalChanges(
      'postings',
      previous.activity.postings,
      current.activity.postings,
    ),
    ...optionalChanges(
      'events',
      previous.activity.events,
      current.activity.events,
    ),
  };

  return {
    yearIndex: current.yearIndex,
    day: current.day,
    phase: current.phase,
    date: current.date,
    fromTick: previous.tick,
    toTick: current.tick,
    ...(previous.workOrderCount === current.workOrderCount
      ? {}
      : {
          workOrderCountDelta: current.workOrderCount - previous.workOrderCount,
        }),
    ...(previous.noticeCount === current.noticeCount
      ? {}
      : { noticeCountDelta: current.noticeCount - previous.noticeCount }),
    ...(Object.keys(financeDelta).length === 0 ? {} : { financeDelta }),
    ...(Object.keys(changes).length === 0 ? {} : { changes }),
  };
}

/** Obligation deadline. */
function obligationDeadline(
  obligation: ObligationState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  return {
    id: `obligation:${obligation.id}`,
    kind: obligation.kind,
    dueYearIndex: yearIndex,
    dueDay: obligation.dueDay,
    daysUntil: obligation.dueDay - day,
    amountCents: obligation.amountCents,
  };
}

/** Previous day result. */
function previousDayResult(state: FarmState): DayResultObservation | undefined {
  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  if (state.clock.phase !== 'morning' || currentAbsoluteDay === 0) {
    return undefined;
  }
  const previousAbsoluteDay = currentAbsoluteDay - 1;
  const previousDate = {
    yearIndex: Math.floor(previousAbsoluteDay / DAYS_PER_CROP_YEAR),
    day: (previousAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
  };
  const previousPostings = state.ledger.postings.filter((posting) => {
    const postingClock = clockAtTick(posting.tick);
    return (
      postingClock.yearIndex === previousDate.yearIndex &&
      postingClock.day === previousDate.day
    );
  });
  const events = state.events
    .filter(
      (event) =>
        event.yearIndex === previousDate.yearIndex &&
        event.day === previousDate.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const completedWorkOrders = state.workOrders
    .filter((order) => {
      if (order.status !== 'complete' || order.lastProgressTick === null) {
        return false;
      }
      const completedClock = clockAtTick(order.lastProgressTick);
      return (
        completedClock.yearIndex === previousDate.yearIndex &&
        completedClock.day === previousDate.day
      );
    })
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      acres: order.acres,
    }))
    .sort(byId);
  const notices = state.notices
    .filter(
      (notice) =>
        notice.day === previousDate.day &&
        (notice.yearIndex ?? previousDate.yearIndex) === previousDate.yearIndex,
    )
    .map(
      (notice): NoticeObservation => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? previousDate.yearIndex,
        phase: notice.phase,
        date: resolveDate(previousDate.yearIndex, notice.day, notice.phase),
      }),
    )
    .sort(byId);
  const workOrderOnPreviousDay = (order: WorkOrderState) => {
    const tick = order.lastProgressTick ?? order.createdTick;
    const orderClock = clockAtTick(tick);
    return (
      orderClock.yearIndex === previousDate.yearIndex &&
      orderClock.day === previousDate.day
    );
  };
  const failedWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'failed' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const cancelledWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'cancelled' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const pausedWorkOrders = state.workOrders
    .filter(
      (order) =>
        (order.status === 'paused_weather' ||
          order.status === 'paused_operator') &&
        order.pausedDay === previousDate.day &&
        (order.pausedYearIndex ?? previousDate.yearIndex) ===
          previousDate.yearIndex,
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      status: order.status,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const financials = buildFinancialReport(state, {
    fromAbsoluteDay: previousAbsoluteDay,
    toAbsoluteDay: previousAbsoluteDay,
  });
  const dueYesterday = [
    ...state.obligations
      .filter((obligation) => obligation.dueDay === previousDate.day)
      .map(
        (obligation): DueYesterdayObservation => ({
          id: `obligation:${obligation.id}`,
          kind: obligation.kind,
          dueDay: obligation.dueDay,
          amountCents: obligation.amountCents,
        }),
      ),
    ...state.scheduled
      .filter(
        (item) =>
          (item.dueYearIndex ?? state.clock.yearIndex) ===
            previousDate.yearIndex && item.dueDay === previousDate.day,
      )
      .map(
        (item): DueYesterdayObservation => ({
          id: `scheduled:${item.id}`,
          kind: item.kind,
          dueDay: item.dueDay,
          amountCents: item.amountCents,
        }),
      ),
  ].sort(byId);
  const harvestsYesterday = (state.harvestLog ?? [])
    .filter(
      (entry) =>
        entry.yearIndex === previousDate.yearIndex &&
        entry.day === previousDate.day,
    )
    .map(
      (entry): HarvestYesterdayObservation => ({
        cropId: entry.cropId,
        bushels: entry.bushels,
        acres: entry.acres,
      }),
    )
    .sort((left, right) => compareCodeUnits(left.cropId, right.cropId));
  return {
    ...previousDate,
    postingCount: previousPostings.length,
    revenueCents: financials.revenueCents,
    expensesCents: financials.expensesCents,
    netCents: financials.netCents,
    events,
    notices,
    completedWorkOrders,
    ...(failedWorkOrders.length === 0 ? {} : { failedWorkOrders }),
    ...(cancelledWorkOrders.length === 0 ? {} : { cancelledWorkOrders }),
    ...(pausedWorkOrders.length === 0 ? {} : { pausedWorkOrders }),
    ...(dueYesterday.length === 0 ? {} : { dueYesterday }),
    ...(harvestsYesterday.length === 0 ? {} : { harvestsYesterday }),
  };
}

/** Scheduled deadline. */
function scheduledDeadline(
  item: ScheduledItemState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  const dueYearIndex = item.dueYearIndex ?? yearIndex;
  return {
    id: `scheduled:${item.id}`,
    kind: item.kind,
    dueYearIndex,
    dueDay: item.dueDay,
    daysUntil:
      (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + item.dueDay - day,
    amountCents: item.amountCents,
  };
}

/** Crop-year distance to a named due date, never read from hidden data. */
function daysUntilYearDay(
  dueYearIndex: number,
  dueDay: number,
  yearIndex: number,
  day: number,
): number {
  return (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + dueDay - day;
}

/**
 * Named deadlines already carried by optional state seams. Unlike payables,
 * these use a wider horizon because contracts and filings are booked ahead.
 */
function namedDeadlines(
  state: FarmState,
  yearIndex: number,
  day: number,
): DeadlineObservation[] {
  const deadlines: DeadlineObservation[] = [];
  const push = (
    id: string,
    kind: string,
    dueYearIndex: number,
    dueDay: number,
    amountCents: number | null,
    enablingTool?: string,
  ) => {
    deadlines.push({
      id,
      kind,
      dueYearIndex,
      dueDay,
      daysUntil: daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day),
      amountCents,
      ...(enablingTool === undefined ? {} : { enablingTool }),
    });
  };
  for (const contract of state.market?.contracts ?? []) {
    if (contract.status !== 'open' && contract.status !== 'pending_payment') {
      continue;
    }
    if (contract.quantity - contract.deliveredQuantity > 0) {
      push(
        `contract:delivery:${contract.id}`,
        'contract_delivery',
        contract.deliveryYearIndex,
        contract.deliveryDay,
        null,
      );
    }
    if (
      contract.status === 'pending_payment' &&
      contract.paymentYearIndex !== undefined &&
      contract.paymentDay !== undefined
    ) {
      push(
        `contract:payment:${contract.id}`,
        'contract_payment',
        contract.paymentYearIndex,
        contract.paymentDay,
        contract.receivableCents ?? null,
      );
    }
  }
  for (const policy of state.insurance?.policies ?? []) {
    push(
      `insurance:${policy.policyId}:sales_closing`,
      'insurance_sales_closing',
      yearIndex,
      policy.salesClosingDay,
      null,
    );
    push(
      `insurance:${policy.policyId}:acreage_report`,
      'insurance_acreage_report',
      yearIndex,
      policy.acreageReportDay,
      null,
    );
    push(
      `insurance:${policy.policyId}:premium_due`,
      'insurance_premium_due',
      yearIndex,
      policy.premiumDueDay,
      policy.premiumCents,
    );
  }
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (application.status === 'expired') continue;
    const expiresAt = application.expiresAt;
    if (expiresAt !== undefined) {
      push(
        `certification:${application.id}:expiry`,
        'certification_expiry',
        expiresAt.yearIndex,
        expiresAt.day,
        null,
      );
    }
    if (application.suspendedUntilDay !== undefined) {
      push(
        `certification:${application.id}:reinstatement`,
        'certification_reinstatement',
        application.suspendedUntilYearIndex ?? yearIndex,
        application.suspendedUntilDay,
        null,
      );
    }
  }
  for (const lease of state.leases?.agreements ?? []) {
    if (lease.terminated) continue;
    push(
      `lease:${lease.leaseId}:notice`,
      'lease_notice',
      yearIndex,
      lease.noticeDay,
      null,
    );
    push(
      `lease:${lease.leaseId}:renewal`,
      'lease_renewal',
      yearIndex,
      lease.renewalDay,
      null,
    );
  }
  for (const item of upcomingObligationItems(state, NAMED_DEADLINE_HORIZON_DAYS)
    .items) {
    if (item.kind !== 'lease_rent') continue;
    push(
      `lease_rent:${item.id}`,
      'lease_rent',
      item.dueYearIndex,
      item.dueDay,
      item.amountCents,
      'get_upcoming_obligations',
    );
  }
  const applications = state.programsState?.applications ?? [];
  for (const application of applications) {
    const policy = decodeNonCropPolicy(application);
    if (policy === null) continue;
    const reEnrolled = nonCropReEnrolledDay(applications, policy.policyId);
    if (!policyActive(policy.renewalDay, day, reEnrolled)) continue;
    push(
      `insurance:${policy.policyId}:non_crop_renewal`,
      'insurance_non_crop_renewal',
      yearIndex,
      policy.renewalDay,
      null,
      'enroll_non_crop_policy',
    );
  }
  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (requirement.dueDay === undefined) continue;
    if (complianceFiledDay(applications, requirement.id) !== null) continue;
    push(
      `filing:${requirement.id}`,
      'compliance_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_report',
    );
  }
  const labourFilings =
    state.extendedSystems?.labourCompliance?.filings ?? [];
  for (const requirement of LABOUR_FILING_REQUIREMENTS) {
    if (
      labourFilings.some(
        (filing) =>
          filing.filingId === requirement.id && filing.yearIndex === yearIndex,
      )
    ) {
      continue;
    }
    push(
      `labour_filing:${requirement.id}:${yearIndex}`,
      'labour_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_labour_compliance',
    );
  }
  if ((state.labour?.workers.length ?? 0) > 0) {
    push(
      `payroll:${yearIndex}`,
      'payroll',
      yearIndex,
      state.labour?.payrollDueDay ?? 7,
      state.labour?.wagesPayableCents ?? 0,
      'pay_payroll',
    );
  }
  const safetyDone = (state.programsState?.applications ?? []).some((entry) =>
    entry.startsWith(`safety_inspection_done:${yearIndex}`),
  );
  if (!safetyDone && day >= SAFETY_INSPECTION_INTERVAL_DAYS - NAMED_DEADLINE_HORIZON_DAYS) {
    push(
      `safety:inspection:${yearIndex}`,
      'safety_inspection',
      yearIndex,
      SAFETY_INSPECTION_INTERVAL_DAYS,
      null,
      'get_safety_status',
    );
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined) {
    if (!power.gridUp) {
      const endDay = Math.max(
        1,
        Math.min(365, day + Math.max(0, power.outageDaysRemaining)),
      );
      push(
        `power:outage_end:${yearIndex}:${endDay}`,
        'power_outage_end',
        yearIndex,
        endDay,
        null,
        'get_power_status',
      );
    }
    if (power.generatorFuelL <= 0) {
      push(
        `fuel:generator:${yearIndex}:${day}`,
        'generator_refuel',
        yearIndex,
        day,
        null,
        'refuel',
      );
    }
  }
  const taxForm = stateDerivedTaxPosition(state);
  for (const dueDay of [90, 180, 270, 360]) {
    push(
      `tax:estimated:${yearIndex}:${dueDay}`,
      'estimated_tax_payment',
      yearIndex,
      dueDay,
      Math.round(taxForm.taxDueCents / 4),
      'pay_estimated_tax',
    );
  }
  push(
    `tax:annual:${yearIndex}`,
    'tax_return',
    yearIndex,
    365,
    taxForm.balanceDueCents,
    'file_tax_return',
  );
  return deadlines;
}

function perennialPaybackAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    const block = field.perennialBlock;
    if (block === undefined) continue;
    const profile = Object.hasOwn(PERENNIAL_PROFILES, block.cropId)
      ? PERENNIAL_PROFILES[block.cropId as keyof typeof PERENNIAL_PROFILES]
      : undefined;
    if (profile === undefined) continue;
    const ageYears = state.clock.yearIndex - block.establishedYearIndex + 1;
    const yearsToBearing = Math.max(0, profile.bearingAgeYears - ageYears);
    const establishmentCents = perennialBlockValueCents(
      field,
      block.cropId as keyof typeof PERENNIAL_PROFILES,
      block.trainingSystem as never,
    );
    const realizableCents = Math.round(
      field.acres *
        profile.yieldLbPerAcreAtBearing *
        profile.priceCentsPerLb,
    );
    if (yearsToBearing <= 0 && realizableCents > establishmentCents) continue;
    alerts.push({
      id: `perennial:${field.id}:payback`,
      kind: 'event',
      severity: yearsToBearing > 0 ? 'medium' : 'low',
      message: `Perennial block on ${field.id} cannot repay within the 365-day horizon: ${yearsToBearing} year(s) to bearing, realizable ${realizableCents}c against ${establishmentCents}c establishment cost`,
    });
  }
  return alerts;
}

/** Enterprise alerts derived only from live domain state, never hidden truth. */
function enterpriseAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  const ownerInjury = state.extendedSystems?.ownerInjury;
  const ownerStatus = state.extendedSystems?.ownerLifecycle?.status;
  if (
    ownerInjury?.unavailable === true ||
    ownerStatus === 'ill' ||
    ownerStatus === 'retired' ||
    ownerStatus === 'deceased'
  ) {
    const guidance = ownerRecoveryGuidance(state);
    alerts.push({
      id: 'owner:recovery',
      kind: 'event',
      severity: 'medium',
      message: `Owner labour unavailable; recovery guidance: ${guidance.alternatives.join(', ')}`,
      ...(guidance.alternatives[0] === undefined
        ? {}
        : { requires: guidance.alternatives[0] }),
    });
  }
  for (const capability of domainCapabilityMap(state)) {
    if (!capability.enabled || capability.present) continue;
    alerts.push({
      id: `domain:${capability.domain}`,
      kind: 'event',
      severity: 'high',
      message: `active domain ${capability.domain} is not configured: ${capability.note}`,
    });
  }
  for (const herd of state.livestock) {
    if (herd.speciesId === 'dairy_cow') {
      const coolerFailure = state.notices.some(
        (notice) =>
          notice.code === 'COOLER_FAILURE' && notice.day === clock.day,
      );
      const dump = tankDumpNotice({
        herdId: herd.id,
        isDairy: true,
        night: true,
        coolerFailure,
        dumpShare: 0,
        productUnits: herd.productUnits ?? 0,
        tankTempC: herd.tankTempC ?? 3,
      });
      if (dump !== null && ((herd.tankTempC ?? 3) > 3 || coolerFailure)) {
        alerts.push({
          id: `dairy:${herd.id}:${dump.idSuffix}`,
          kind: 'finance',
          severity: 'high',
          message: dump.message,
        });
      }
      if (herd.lactationDay !== undefined && shouldDryOff(herd.lactationDay)) {
        alerts.push({
          id: `dairy:${herd.id}:dry_off`,
          kind: 'event',
          severity: 'medium',
          message: `${herd.id} is due for dry-off at ${herd.lactationDay} days in milk; call manage_livestock to dry off`,
        });
      }
    }
    const breeding = herd.breeding;
    if (breeding?.status === 'bred') {
      const gestationDays =
        BREEDING_WINDOWS[breeding.species]?.gestationDays ?? 0;
      const daysRemaining = gestationDays - breeding.daysBred;
      if (daysRemaining <= 14) {
        alerts.push({
          id: `calving:${herd.id}:due`,
          kind: 'event',
          severity: daysRemaining <= 0 ? 'high' : 'medium',
          message: `${herd.id} is ${daysRemaining} day(s) from calving; check colostrum and housing`,
        });
      }
    }
    if (
      herd.head > 0 &&
      (herd.disease !== undefined || (herd.healthPct ?? 100) < 40)
    ) {
      alerts.push({
        id: `herd:${herd.id}:attrition_risk`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} has active disease or critical health; call get_herd_status and treat to avoid attrition`,
      });
    }
  }
  for (const item of state.scheduled) {
    if (item.kind !== 'parturition') continue;
    const dueDay = (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
    const now = clock.yearIndex * 365 + clock.day;
    if (dueDay - now > 14 || dueDay - now < 0) continue;
    alerts.push({
      id: `calving:${item.id}:scheduled`,
      kind: 'event',
      severity: 'medium',
      message: `Scheduled calving ${item.id} is due in ${dueDay - now} day(s)`,
    });
  }
  for (const pond of state.extendedSystems?.aquaculture?.ponds ?? []) {
    const status = fishPondStatus(pond, clock);
    if (status.harvestReady) {
      alerts.push({
        id: `pond:${pond.id}:harvest_ready`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} is harvest-ready; call harvest_fish_pond`,
        requires: 'harvest_fish_pond',
      });
    } else if (
      status.fingerlings > 0 &&
      (pond.fingerlings !== undefined ? status.healthPct : 100) < 60
    ) {
      alerts.push({
        id: `pond:${pond.id}:health`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} health is ${status.healthPct}%; call care_for_fish_pond`,
      });
    }
  }
  for (const field of state.fields) {
    if (!coverTerminationReady(field, clock)) continue;
    const intercrop = field.intercrop;
    if (intercrop === undefined) continue;
    alerts.push({
      id: `field:${field.id}:cover_ready`,
      kind: 'work_order',
      severity: 'medium',
      message: `Cover crop ${intercrop.companionId} is standing on ${field.id}; terminate to bank nitrogen or graze a ruminant herd`,
      requires: 'terminate_intercrop',
    });
  }
  return alerts;
}

/** Spoilage alert sourced only from an existing value-added seam. */
function valueAddedAlerts(state: FarmState): AlertObservation[] {
  const valueAdded = state.extendedSystems?.valueAdded;
  if (valueAdded === undefined) return [];
  const spoiled = valueAdded.batches.filter((batch) => batch.spoiled).length;
  if (spoiled === 0) return [];
  return [
    {
      id: 'value_added:spoilage',
      kind: 'finance',
      severity: 'medium',
      message: `${spoiled} value-added batch(es) spoiled; call get_value_added_status to review finished lots`,
    },
  ];
}

/** Compact value-added state for observation, derived without invented fields. */
function valueAddedObservation(valueAdded: ValueAddedState) {
  const spoiledBatches = valueAdded.batches.filter(
    (batch) => batch.spoiled,
  ).length;
  return {
    hasLines: valueAdded.lines.length > 0,
    lineCount: valueAdded.lines.length,
    batchCount: valueAdded.batches.length,
    batchesInFlight: valueAdded.batches.length - spoiledBatches,
    spoiledBatches,
  };
}

function optionalChanges<
  K extends keyof NonNullable<ObservationDelta['changes']>,
  T extends { readonly id: string },
>(key: K, previous: readonly T[], current: readonly T[]) {
  const changes = recordChanges(previous, current);
  return changes === undefined ? {} : { [key]: changes };
}

function recordChanges<T extends { readonly id: string }>(
  previous: readonly T[],
  current: readonly T[],
): RecordChanges<T> | undefined {
  const previousById = new Map(previous.map((record) => [record.id, record]));
  const currentById = new Map(current.map((record) => [record.id, record]));
  const added = current.filter((record) => !previousById.has(record.id));
  const changed = current.filter((record) => {
    const oldRecord = previousById.get(record.id);
    return (
      oldRecord !== undefined &&
      JSON.stringify(oldRecord) !== JSON.stringify(record)
    );
  });
  const removedIds = previous
    .filter((record) => !currentById.has(record.id))
    .map((record) => record.id);
  if (added.length === 0 && changed.length === 0 && removedIds.length === 0) {
    return undefined;
  }
  return { added, changed, removedIds };
}

/** Read tool that explains a notice code, when one is published. */
function noticeEnablingTool(code: string): string | undefined {
  switch (code) {
    case 'AUTOMATION_EXECUTED':
      return 'get_action_capacity';
    case 'OVERDUE_ORDER':
    case 'CROP_SETTLEMENT_FAILED':
      return 'get_work_order_resume';
    case 'MACHINE_BREAKDOWN':
      return 'repair_machine';
    case 'ELEVATOR_REJECTED':
      return 'manage_storage';
    default:
      return undefined;
  }
}

/** Alert priority. */
function alertPriority(alert: AlertObservation): number {
  if (alert.severity === 'high') return 0;
  if (alert.severity === 'medium') return 1;
  if (alert.severity === 'low') return 2;
  return 3;
}

/** Orders records by id with code-unit comparison (never locale-sensitive).
 *
 * This ordering reaches observation JSON, prompts, and transcript hashes, so
 * it must be identical on every ICU/locale configuration.
 */
function byId(left: { readonly id: string }, right: { readonly id: string }) {
  return compareCodeUnits(left.id, right.id);
}

/** Quiet-day wake helpers live in realism/zone-observation.ts.
 *
 * Re-exported here so existing observe.ts importers keep working; new code
 * should import the realism module directly.
 */
export {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
  type WakeInterrupt,
} from './realism/zone-observation.ts';
