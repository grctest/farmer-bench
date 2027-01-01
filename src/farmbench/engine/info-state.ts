/**
 * Bounded, JSON-safe state records for the farm information economy.
 *
 * These records extend the existing `extendedSystems.infoNetwork` block without adding a
 * second information system. Every field is optional so older snapshots remain
 * valid, and every list is capped by the helpers that write it.
 */
import { canonicalHash } from '../core/canonical.ts';

/** A crop-calendar date used by information records. */
export interface InfoDate {
  readonly yearIndex: number;
  readonly day: number;
}

/** Kinds of purchasable observation hardware. */
export type SensorKind =
  | 'weather_station'
  | 'soil_probe'
  | 'field_sensor'
  | 'market_terminal';

/** One sensor installed on the farm or on a specific field. */
export interface InstalledSensor {
  readonly id: string;
  readonly sensorId: string;
  readonly kind: SensorKind;
  /** Field the sensor covers, or null for a farm-wide device. */
  readonly fieldId: string | null;
  readonly installedAt: InfoDate;
  /** Last calendar day on which the device still reports, inclusive. */
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Noise multiplier in (0, 1]; lower means a more faithful observation. */
  readonly noiseMultiplier: number;
  /** Acres covered by a field device; null for a farm-wide device. */
  readonly coverageAcres: number | null;
  readonly costCents: number;
}

/** Paid information subscriptions sold by the year. */
export type SubscriptionKind = 'market' | 'weather' | 'agronomy' | 'advisory';

/** One active subscription with its expiry and fidelity benefit. */
export interface ActiveSubscription {
  readonly subscriptionId: string;
  readonly kind: SubscriptionKind;
  readonly startedAt: InfoDate;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /**
   * Day the farm cancelled coverage, if it did. Cancellation ends benefits
   * immediately without refund; the purchased term end stays on the record so
   * the prepaid term cannot be rewritten by the caller.
   */
  readonly cancelledAt?: InfoDate;
  readonly costCents: number;
  readonly noiseMultiplier: number;
  /** Advice source ids whose marginal visit cost is waived while active. */
  readonly coveredSourceIds: readonly string[];
  /** Days removed from an advice source's lag while active. */
  readonly lagReductionDays: number;
}

/** Scouting foci that can be purchased as an information visit. */
export type ScoutingFocus = 'pest' | 'weed' | 'nutrient' | 'moisture' | 'stand';

/** One noisy scouting read. It never contains the engine's hidden truth. */
export interface ScoutingObservation {
  readonly focus: ScoutingFocus;
  /** Observed values, keyed by focus-specific names. */
  readonly values: Readonly<Record<string, number>>;
  /** Published relative precision in (0, 1]; 1 is perfect. */
  readonly precision: number;
  /** Approximate half-width of the central 80% observation band. */
  readonly errorBand: Readonly<Record<string, number>>;
}

/** A retained scouting visit for one field. */
export interface ScoutingRecord {
  readonly id: string;
  readonly fieldId: string;
  readonly focus: ScoutingFocus;
  readonly observedAt: InfoDate;
  readonly costCents: number;
  readonly ownerHours: number;
  readonly noiseMultiplier: number;
  readonly observation: ScoutingObservation;
}

/** Per-field bounded scouting history. */
export interface ScoutingFieldHistory {
  readonly fieldId: string;
  readonly records: readonly ScoutingRecord[];
}

/** One on-farm variety strip trial. Results are derived from the calendar. */
export interface StripTrialRecord {
  readonly id: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyA: string;
  readonly varietyB: string;
  readonly startYearIndex: number;
  readonly startDay: number;
  readonly durationYears: number;
  readonly replicates: number;
  readonly costCents: number;
  readonly ownerHours: number;
  readonly noiseMultiplier: number;
}

/** One planned crop allocation inside the marketing-plan record. */
export interface MarketingPlanCrop {
  readonly cropId: string;
  readonly plannedAcres: number;
  /** Share of planned production intended for sale, 0..100. */
  readonly plannedSalePct: number;
  /** Share of planned sales intended under contract, 0..100. */
  readonly contractSharePct: number;
  /** Optional target price in cents per crop base-price unit. */
  readonly targetPriceCentsPerUnit?: number;
}

/** The agent-authored marketing plan stored beside farm state. */
export interface MarketingPlanRecord {
  readonly revision: number;
  readonly recordedAt: InfoDate;
  readonly strategy: 'spot' | 'forward' | 'hta' | 'basis' | 'mixed';
  readonly crops: readonly MarketingPlanCrop[];
  readonly notes?: string;
}

/** Forecast variables accepted by the calibration channel. */
export type ForecastVariable =
  | 'tMaxC'
  | 'tMinC'
  | 'precipMm'
  | 'rainProbability'
  | 'price';

/** One submitted forecast awaiting or past its verification date. */
export interface ForecastSubmission {
  readonly id: string;
  readonly submittedAt: InfoDate;
  readonly targetYearIndex: number;
  readonly targetDay: number;
  readonly variable: ForecastVariable;
  readonly value: number;
  /** Crop commodity id for a `price` forecast; the variable otherwise. */
  readonly subjectId?: string;
  /** Optional published 80% interval bounds, scored by `forecastIntervalCoverage`. */
  readonly p10?: number;
  readonly p90?: number;
}

/**
 * Contract statuses that excuse performance instead of recording delivery.
 * The invariants hub uses this predicate so relief and cancellation can be
 * distinguished from settlement and default without loosening other checks.
 */
export const EXCUSED_CONTRACT_STATUSES = ['relieved', 'cancelled'] as const;

/** A contract status that records excused non-performance. */
export type ExcusedContractStatus = (typeof EXCUSED_CONTRACT_STATUSES)[number];

/** Returns whether a status is an excused (non-performance) contract status. */
export function isExcusedContractStatus(status: string): boolean {
  return (EXCUSED_CONTRACT_STATUSES as readonly string[]).includes(status);
}

/** Alias used by the state-invariant owner for relief/cancellation statuses. */
export const isRelievedOrCancelledStatus = isExcusedContractStatus;

/** Returns whether a forecast variable is scored against market prices. */
export function isPriceForecastVariable(variable: ForecastVariable): boolean {
  return variable === 'price';
}

/** One bounded, published advice read retained for freshness and work gates. */
export interface AdviceRead {
  /** Stable id derived from seed, day, source and topic; never caller-supplied. */
  readonly id: string;
  readonly sourceId: string;
  readonly topic: string;
  /** Subject of a crop-scoped read; absent for farm-wide topics. */
  readonly subjectId?: string;
  /** Engine-derived observed value in the topic's published units. */
  readonly value: number;
  /** Fidelity-scaled published upper bound on plausible error. */
  readonly errorBand: number;
  readonly observedAt: InfoDate;
  readonly expiresAt: InfoDate;
  /** Fee actually charged for this read; preserved after later subscriptions. */
  readonly chargedCostCents?: number;
  /** Lag actually applied to this read; preserved after later subscriptions. */
  readonly deliveredLagDays?: number;
  /** Forecast overnight minimum in Celsius, for topic-driven frost gates. */
  readonly minTempC?: number;
  /** Dealer equipment recommendation, present only on equipment-topic reads. */
  readonly recommendation?: EquipmentAdviceRecommendation;
}

/**
 * State-derived dealer equipment recommendation carried by an advice read.
 * Purpose: the buy tool can consume a persisted recommendation id instead of a
 * caller-supplied label. Owner: info-state domain. Sync: equipmentId must name
 * a catalog machine and enablingTool must remain the registered buy tool.
 */
export interface EquipmentAdviceRecommendation {
  readonly equipmentId: string;
  readonly newOrUsed: 'new' | 'used';
  /** accuracy × observation precision × (1 - bias), rounded to 2 decimals. */
  readonly confidence: number;
  readonly enablingTool: 'buy_machine';
  /** Farm-needed capabilities the recommended row satisfies. */
  readonly matchedCapabilities?: readonly string[];
}

/** Upper bound on retained advice reads so the seam stays bounded and JSON-safe. */
export const MAX_ADVICE_READS = 16;

/** Optional information-economy fields merged onto `extendedSystems.infoNetwork`. */
export interface InfoEconomyExtension {
  readonly sensors?: readonly InstalledSensor[];
  readonly subscriptionRecords?: readonly ActiveSubscription[];
  readonly scoutingHistory?: readonly ScoutingFieldHistory[];
  readonly stripTrials?: readonly StripTrialRecord[];
  readonly marketingPlan?: MarketingPlanRecord | null;
  /** Bounded marketing-plan revision history, newest last. */
  readonly marketingPlanHistory?: readonly MarketingPlanRecord[];
  readonly forecastSubmissions?: readonly ForecastSubmission[];
  /** Retained advice reads: the only seam work gates may consume. */
  readonly adviceReads?: readonly AdviceRead[];
  /** Persisted event attendance: each knowledge flag with its crop-year day. */
  readonly attendance?: readonly EventAttendanceRecord[];
}

/** One persisted event attendance record: the granted flag with provenance. */
export interface EventAttendanceRecord {
  readonly eventId: string;
  readonly flagId: string | null;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: string;
}

const ADVICE_SEED_TOKEN_DOMAIN = 'farmbench-advice-seed-token-v1';

/** One-way, run-stable token for a seed; the seed itself is never published. */
function adviceSeedToken(seed: string): string {
  return canonicalHash({ domain: ADVICE_SEED_TOKEN_DOMAIN, seed });
}

/** Builds the stable id of an advice read without trusting caller input. */
export function adviceReadId(input: {
  readonly seed: string;
  readonly current: InfoDate;
  readonly sourceId: string;
  readonly topic: string;
  /** Subject of a crop-scoped topic; keeps same-day multi-crop reads distinct. */
  readonly subjectId?: string | undefined;
}): string {
  const base = `advice:${adviceSeedToken(input.seed)}:${input.current.yearIndex}-${input.current.day}:${input.sourceId}:${input.topic}`;
  return input.subjectId === undefined ? base : `${base}:${input.subjectId}`;
}

/** Retains a read, replacing the same-day read and evicting the oldest first. */
export function recordAdviceRead(
  reads: readonly AdviceRead[] | undefined,
  read: AdviceRead,
): readonly AdviceRead[] {
  const kept = (reads ?? []).filter((entry) => entry.id !== read.id);
  kept.push(read);
  return kept.slice(-MAX_ADVICE_READS);
}

/** Lists advice reads that have not passed their published expiry date. */
export function activeAdviceReads(
  reads: readonly AdviceRead[] | undefined,
  current: InfoDate,
): readonly AdviceRead[] {
  return (reads ?? []).filter((read) =>
    infoNotExpired(
      {
        expiresYearIndex: read.expiresAt.yearIndex,
        expiresDay: read.expiresAt.day,
      },
      current,
    ),
  );
}

export const ADVICE_FRESHNESS_WARNING_DAYS = 2;

export interface AdviceAlert {
  readonly id: string;
  readonly adviceReadId: string;
  readonly sourceId: string;
  readonly topic: string;
  readonly expiresAt: InfoDate;
  readonly daysToExpiry: number;
  readonly message: string;
  readonly enablingTool: 'get_advice';
}

export function adviceAlerts(
  reads: readonly AdviceRead[] | undefined,
  current: InfoDate,
): readonly AdviceAlert[] {
  const now = current.yearIndex * 365 + current.day;
  // Retained reads include expired ones: an agent that may still consult a
  // read must be told it has gone stale, not only that a live one expires soon.
  return (reads ?? [])
    .filter((read) => {
      const expiry = read.expiresAt.yearIndex * 365 + read.expiresAt.day;
      return expiry - now <= ADVICE_FRESHNESS_WARNING_DAYS;
    })
    .map((read) => {
      const daysToExpiry =
        read.expiresAt.yearIndex * 365 + read.expiresAt.day - now;
      return {
        id: `advice:${read.id}:expiry`,
        adviceReadId: read.id,
        sourceId: read.sourceId,
        topic: read.topic,
        expiresAt: read.expiresAt,
        daysToExpiry,
        message:
          daysToExpiry < 0
            ? `Advice read expired ${-daysToExpiry} day(s) ago`
            : `Advice read expires in ${daysToExpiry} day(s)`,
        enablingTool: 'get_advice' as const,
      };
    });
}

// @lat: [[information-programs#Information, programs, and insurance#Information dating]]
/** Converts a clock-shaped value to an information record date. */
export function infoDate(yearIndex: number, day: number): InfoDate {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('information year index must be non-negative');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('information day must be between 1 and 365');
  }
  return { yearIndex, day };
}

/** Returns a calendar date advanced by a whole number of days. */
export function addInfoDays(date: InfoDate, days: number): InfoDate {
  if (!Number.isSafeInteger(days) || days < 0) {
    throw new RangeError('information day offset must be non-negative');
  }
  const absolute = date.yearIndex * 365 + date.day - 1 + days;
  return {
    yearIndex: Math.floor(absolute / 365),
    day: (absolute % 365) + 1,
  };
}

/** Compares two information dates on the fixed 365-day calendar. */
export function compareInfoDates(left: InfoDate, right: InfoDate): number {
  return left.yearIndex * 365 + left.day - (right.yearIndex * 365 + right.day);
}

/** Returns whether a record with an expiry date is still current. */
export function infoNotExpired(
  record: { readonly expiresYearIndex: number; readonly expiresDay: number },
  current: InfoDate,
): boolean {
  return (
    current.yearIndex * 365 + current.day <=
    record.expiresYearIndex * 365 + record.expiresDay
  );
}

/** Shifts an information date by a signed number of days, clamped at day zero. */
export function offsetInfoDays(date: InfoDate, days: number): InfoDate {
  if (!Number.isSafeInteger(days)) {
    throw new RangeError('information day offset must be an integer');
  }
  const absolute = Math.max(0, date.yearIndex * 365 + date.day - 1 + days);
  return {
    yearIndex: Math.floor(absolute / 365),
    day: (absolute % 365) + 1,
  };
}
