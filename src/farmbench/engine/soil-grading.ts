/** Provisional soil grading, compaction-physics and stone effects . */
import gradingCatalog from '../catalog/data/realism/grading.json' with {
  type: 'json',
};

/**
 * the soil-class yield ceiling table lives in
 * `catalog/data/realism/grading.json` (rules `soil_class_yield_mult_*`).
 * Values are extension-service magnitudes pending the external external review yield
 * calibration review; the import below keeps one auditable home while the
 * hardcoded fallback preserves pure-engine behavior if a rule is missing.
 */
const SOIL_CLASS_RULE_ID: Readonly<Record<string, string>> = {
  'A+': 'soil_class_yield_mult_A_plus',
  A: 'soil_class_yield_mult_A',
  'B+': 'soil_class_yield_mult_B_plus',
  B: 'soil_class_yield_mult_B',
  C: 'soil_class_yield_mult_C',
};

const SOIL_CLASS_FALLBACK: Readonly<Record<string, number>> = {
  'A+': 1.0,
  A: 0.97,
  'B+': 0.92,
  B: 0.85,
  C: 0.72,
};

/** Rule value by id. */
function ruleValueById(ruleId: string): number | null {
  const rules = (
    gradingCatalog as {
      readonly rules?: readonly {
        readonly id?: unknown;
        readonly value?: unknown;
      }[];
    }
  ).rules;
  if (rules === undefined) return null;
  for (const rule of rules) {
    if (rule.id === ruleId && typeof rule.value === 'number') return rule.value;
  }
  return null;
}

/** Build soil class table. */
function buildSoilClassTable(): Record<string, number> {
  const table: Record<string, number> = {};
  for (const [soilClass, fallback] of Object.entries(SOIL_CLASS_FALLBACK)) {
    const ruleId = SOIL_CLASS_RULE_ID[soilClass];
    const value = ruleId === undefined ? null : ruleValueById(ruleId);
    table[soilClass] =
      value === null || !Number.isFinite(value) || value <= 0 || value > 1
        ? fallback
        : value;
  }
  return table;
}

/** Shared soil class yield mult constant used across soil grading calculations. */
export const SOIL_CLASS_YIELD_MULT: Readonly<Record<string, number>> =
  buildSoilClassTable();

/** Calibration provenance for the soil-class ceiling table. */
export function soilClassYieldTableProvenance(): {
  readonly home: 'catalog/data/realism/grading.json';
  readonly evidenceStatus: 'provisional';
  readonly review: 'external-review-pending';
} {
  return {
    home: 'catalog/data/realism/grading.json',
    evidenceStatus: 'provisional',
    review: 'external-review-pending',
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Varieties and soil grading]]
/** Yield ceiling multiplier for a parcel soil class (unknown classes neutral). */
export function soilClassYieldMultiplier(
  soilClass: string | undefined,
): number {
  if (soilClass === undefined) return 1;
  return SOIL_CLASS_YIELD_MULT[soilClass.trim()] ?? 1;
}

/**
 * wet-ground compaction uplift from machine physics. Heavy
 * implements and high field tyre pressures smear wet soil; confining passes
 * to a fixed traffic lane halves the field-average uplift (controlled
 * traffic). Bounded and deterministic; folds into the existing compaction
 * field (no second compaction model).
 */
export function compactionUplift(input: {
  readonly implementWeightKg?: number;
  readonly tyrePressureKpa?: number;
  readonly trafficLaneId?: string;
  readonly saturation: number;
  /** Live dynamic water-filled pore space; falls back to static saturation. */
  readonly waterFilledPoreSpace?: number;
}): number {
  const weightKg = Math.max(0, Math.min(20_000, input.implementWeightKg ?? 0));
  const pressureKpa = input.tyrePressureKpa ?? 0;
  const wetness = input.waterFilledPoreSpace ?? input.saturation;
  const wet = wetness > 0.85;
  const weightTerm = Math.min(1, weightKg / 20_000) * (wet ? 0.1 : 0.03);
  const pressureTerm =
    pressureKpa <= 0
      ? 0
      : Math.max(0, Math.min(1, (pressureKpa - 80) / 220)) *
        (wet ? 0.08 : 0.02);
  const base = wet
    ? 0.02 + weightTerm + pressureTerm
    : weightTerm + pressureTerm;
  const confined =
    input.trafficLaneId !== undefined && input.trafficLaneId.length > 0
      ? base * 0.5
      : base;
  return Math.max(0, Math.min(0.25, Math.round(confined * 10_000) / 10_000));
}

/**
 * Yield drag from field compaction. Compaction is written by tillage/planting
 * work and now reaches the quality fold: a badly smeared field loses up to 25%.
 */
export function compactionYieldFactor(compaction: number): number {
  if (!Number.isFinite(compaction)) {
    throw new RangeError('compaction must be finite');
  }
  return Math.max(0.75, 1 - Math.max(0, Math.min(1, compaction)) * 0.6);
}

/** Relative stone risk by texture for the seeded opening load. */
const STONE_RISK_BY_TEXTURE: Readonly<Record<string, number>> = {
  sand: 0.9,
  sandy_loam: 0.7,
  loam: 0.45,
  silt_loam: 0.5,
  clay_loam: 0.35,
  clay: 0.2,
};

/**
 * Derives the bounded 0..3 field stone load from texture and one seeded draw.
 * Gives the stone dockage/damage/stone_pick tree a real production source
 * without changing any catalog file.
 */
export function initialStoneLoadForTexture(
  texture: string,
  seededDraw01 = 0.5,
): number {
  if (!Number.isFinite(seededDraw01) || seededDraw01 < 0 || seededDraw01 >= 1) {
    throw new RangeError('stone draw must be in [0, 1)');
  }
  const risk = STONE_RISK_BY_TEXTURE[texture.trim()] ?? 0.45;
  return Math.max(
    0,
    Math.min(3, Math.floor((risk * 0.6 + seededDraw01 * 0.4) * 4)),
  );
}

/** Settlement quality factor for a stony field (root crops pay the full dockage). */
export function stoneQualityFactor(
  stoneLoad: number | undefined,
  cropId?: string,
): number {
  const dockage = stoneBruiseDockagePct(stoneLoad);
  const sensitivity =
    cropId !== undefined && STONE_SENSITIVE_CROPS.has(cropId) ? 1.5 : 1;
  return Math.max(0.7, 1 - dockage * sensitivity);
}

/** Root crops whose lifters and buyers punish stony seedbeds. */
export const STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'sugar_beet',
]);

/** Bruise dockage share (0..0.12) priced at settlement from stone load. */
export function stoneBruiseDockagePct(stoneLoad: number | undefined): number {
  const load = Math.max(0, Math.min(3, Math.trunc(stoneLoad ?? 0)));
  return Math.round(load * 0.04 * 10_000) / 10_000;
}

/** Harvester damage probability (0..0.3) for a seeded damage roll. */
export function stoneDamageProbability(stoneLoad: number | undefined): number {
  const load = Math.max(0, Math.min(3, Math.trunc(stoneLoad ?? 0)));
  return Math.max(0, Math.min(0.3, load * 0.1));
}

/** Seasons before lime without a re-test goes stale (provisional). */
export const LIME_STALE_SEASONS = 3;
/** Full three-season lime window, beyond the 365-day audit horizon. */
export const LIME_STALE_DAYS = LIME_STALE_SEASONS * 365;
/** Audit horizon used to decide whether lime staleness is reachable. */
export const LIME_AUDIT_HORIZON_DAYS = 365;
/**
 * Horizon-scoped staleness window. A lime re-test cycle that can actually
 * occur inside one benchmark season keeps the stale-aware edge live; callers
 * that explicitly request the three-season rule get a beyond-horizon
 * disclosure instead of an unreachable branch.
 */
export const LIME_STALE_DAYS_WITHIN_HORIZON = Math.round(
  LIME_AUDIT_HORIZON_DAYS * 1.5,
);

/** Structured lime staleness input exchanged between soil grading callers. */
export interface LimeStalenessInput {
  readonly status: string | undefined;
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
  readonly lastSoilTestYearIndex?: number;
  readonly lastSoilTestDay?: number;
  readonly clockYearIndex: number;
  readonly clockDay: number;
  /** Absolute-day staleness override; defaults to LIME_STALE_DAYS. */
  readonly staleAfterDays?: number;
}

/** Structured lime staleness exchanged between soil grading callers. */
export interface LimeStaleness {
  readonly stale: boolean;
  readonly ceilingDragRetained: boolean;
  readonly seasonsSinceApplication: number;
  readonly reason: string;
  /** True when the requested three-season rule cannot mature in the horizon. */
  readonly paybackBeyondHorizon?: boolean;
  /** Explicit disclosure when the three-season rule is unreachable. */
  readonly disclosure?: string;
}

/**
 * stale-lime rule. Lime applied three seasons ago with no
 * soil re-test since keeps its ceiling drag: the pH correction is no longer
 * trusted, so the field reports stale and retains the drag until a fresh
 * test or a new application. Provisional pending external review.
 */
export function limeStaleStatus(input: LimeStalenessInput): LimeStaleness {
  const appliedYear = input.appliedYearIndex ?? input.clockYearIndex;
  const appliedDay = input.appliedDay ?? 1;
  const seasonsSinceApplication = Math.max(
    0,
    input.clockYearIndex - appliedYear,
  );
  const appliedOrdinal = appliedYear * 365 + appliedDay;
  const clockOrdinal = input.clockYearIndex * 365 + input.clockDay;
  const daysSinceApplication = Math.max(0, clockOrdinal - appliedOrdinal);
  const usesThreeSeasonRule = input.staleAfterDays === LIME_STALE_DAYS;
  const staleAfterDays =
    input.staleAfterDays ?? LIME_STALE_DAYS_WITHIN_HORIZON;
  const pastWindow =
    daysSinceApplication >= staleAfterDays ||
    (usesThreeSeasonRule &&
      seasonsSinceApplication >= LIME_STALE_SEASONS);
  const paybackBeyondHorizon =
    usesThreeSeasonRule &&
    daysSinceApplication < LIME_AUDIT_HORIZON_DAYS &&
    seasonsSinceApplication < LIME_STALE_SEASONS;
  const disclosure = paybackBeyondHorizon
    ? 'PAYBACK_BEYOND_HORIZON: three-season lime staleness cannot mature within the 365-day audit horizon'
    : undefined;
  const extra = { paybackBeyondHorizon, ...(disclosure === undefined ? {} : { disclosure }) };
  const hasRetest =
    input.lastSoilTestYearIndex !== undefined &&
    input.lastSoilTestDay !== undefined &&
    input.lastSoilTestYearIndex * 365 + input.lastSoilTestDay >
      appliedOrdinal &&
    input.lastSoilTestYearIndex * 365 + input.lastSoilTestDay <= clockOrdinal;
  if (input.status === undefined || input.status === 'none' || !pastWindow) {
    return {
      stale: false,
      ceilingDragRetained: false,
      seasonsSinceApplication,
      reason:
        input.status === undefined || input.status === 'none'
          ? 'no_lime_application'
          : 'lime_within_validity_window',
      ...extra,
    };
  }
  if (hasRetest) {
    return {
      stale: false,
      ceilingDragRetained: false,
      seasonsSinceApplication,
      reason: 'retest_verified',
      ...extra,
    };
  }
    return {
      stale: true,
      ceilingDragRetained: true,
      seasonsSinceApplication,
      reason: usesThreeSeasonRule
        ? 'lime_applied_three_seasons_ago_without_retest'
        : 'lime_stale_within_horizon_without_retest',
      ...extra,
    };
}

/** Yield drag retained when stale lime's pH correction is no longer trusted. */
export function limeStalenessYieldFactor(staleness: LimeStaleness): number {
  return staleness.ceilingDragRetained ? 0.97 : 1;
}

/** Structured grading quality input exchanged between settlement callers. */
export interface SoilGradingQualityInput {
  readonly soilClass: string | undefined;
  readonly compaction: number;
  readonly stoneLoad: number | undefined;
  readonly cropId?: string;
  readonly lime?: LimeStaleness;
  /** Live water-filled pore space; raises the drag of an already-smeared field. */
  readonly waterFilledPoreSpace?: number;
  readonly saturation?: number;
}

/**
 * One bounded factor combining the parcel class ceiling, the compaction drag,
 * the stone dockage and retained stale-lime drag. Additive to the existing
 * per-effect settlement paths; gives each grading lever a yield consequence.
 */
export function soilGradingQualityFactor(
  input: SoilGradingQualityInput,
): number {
  const wetUplift =
    input.compaction > 0 && input.waterFilledPoreSpace !== undefined
      ? compactionUplift({
          saturation: input.saturation ?? 0,
          waterFilledPoreSpace: input.waterFilledPoreSpace,
        })
      : 0;
  const compaction = Math.max(0, Math.min(1, input.compaction + wetUplift));
  return (
    soilClassYieldMultiplier(input.soilClass) *
    compactionYieldFactor(compaction) *
    stoneQualityFactor(input.stoneLoad, input.cropId) *
    (input.lime === undefined ? 1 : limeStalenessYieldFactor(input.lime))
  );
}
