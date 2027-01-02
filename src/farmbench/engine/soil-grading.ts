/** Provisional soil grading, compaction-physics and stone effects . */
import gradingCatalog from '../catalog/data/realism/grading.json' with {
  type: 'json',
};
import {
  type EvidenceStatus,
  evidenceStatusFor,
} from '../catalog/evidence-status.ts';
import { DEEP_TILL_REACH_BAND } from './state/foundation-seams.ts';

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
  readonly evidenceStatus: EvidenceStatus;
  readonly review: 'external-review-pending';
} {
  return {
    home: 'catalog/data/realism/grading.json',
    evidenceStatus: evidenceStatusFor('soil_class_yield_mult_A'),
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
  const wet = wetness >= 0.85;
  const weightTerm = Math.min(1, weightKg / 6_000) * (wet ? 0.12 : 0.04);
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

// @lat: [[environmental-systems#Environmental systems#Waste handling#Night-bound inspection and advisory separation]]
/**
 * `compactionUplift` is advisory and not read by settlement; planting persists
 * its bounded value into field compaction, which settles through
 * `soilGradingQualityFactor`. Distinct ids: advisory projection vs persisted carryover.
 */
export const COMPACTION_PROJECTION_ID = 'soil:compaction_projection';
export const DEEP_COMPACTION_CARRYOVER_ID = 'soil:deep_compaction_carryover';
/** Enabling read tool that discloses the carried deep-compaction factor. */
export const DEEP_COMPACTION_ENABLING_TOOL = 'get_soil_report';

/**
 * Provisional annual persistence of deep compaction across the 365-day
 * boundary (estimate/low, pending calibration). A deep-ripped-free subsoil
 * keeps 90% of its compaction per crop year; the carry is clamped to [0,1]
 * and disclosed with absolute ordinals so a Day 365 → Day 1 crossing never
 * invents or drops compaction.
 */
export const DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9;

/**
 * Published deep-compaction layer readout. Purpose: disclose whether a field
 * actually carries a subsoil layer and the shank working-depth band that
 * relieves it, instead of collapsing an absent layer to a `0` compaction
 * reading. Owner: soil-grading. Sync: shared by get_soil_report, field status
 * and observation so all readouts agree.
 */
export function deepCompactionLayerView(field: {
  readonly deepCompaction?: number;
  readonly rootingDepthCm?: number;
}): {
  readonly status: 'present' | 'no-deep-compaction-layer';
  readonly deepCompaction: number | null;
  readonly rootingDepthCm: number | null;
  readonly reachBandCm: {
    readonly min: number;
    readonly fullAt: number;
  };
} {
  const reachBandCm = {
    min: DEEP_TILL_REACH_BAND.reachStartCm,
    fullAt: DEEP_TILL_REACH_BAND.reachFullCm,
  };
  if (field.deepCompaction === undefined) {
    return {
      status: 'no-deep-compaction-layer',
      deepCompaction: null,
      rootingDepthCm: field.rootingDepthCm ?? null,
      reachBandCm,
    };
  }
  return {
    status: 'present',
    deepCompaction: field.deepCompaction,
    rootingDepthCm: field.rootingDepthCm ?? null,
    reachBandCm,
  };
}

/**
 * Clamped deep-compaction carryover across the 365-day boundary on absolute
 * ordinals, so the year wrap is exact; the factor stays in [0,1] and feeds
 * `soilGradingQualityFactor`, never the advisory projection.
 */
export function deepCompactionCarryover(input: {
  readonly deepCompaction: number;
  readonly fromYearIndex: number;
  readonly fromDay: number;
  readonly toYearIndex: number;
  readonly toDay: number;
}): {
  readonly carried: number;
  readonly daysElapsed: number;
  readonly yearsElapsed: number;
  readonly id: string;
  readonly enablingTool: string;
  readonly disclosure: string;
} {
  const current = Number.isFinite(input.deepCompaction)
    ? Math.max(0, Math.min(1, input.deepCompaction))
    : 0;
  for (const [name, value] of [
    ['fromYearIndex', input.fromYearIndex],
    ['fromDay', input.fromDay],
    ['toYearIndex', input.toYearIndex],
    ['toDay', input.toDay],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${name} must be a non-negative safe integer`);
    }
  }
  if (
    input.fromDay < 1 ||
    input.fromDay > 365 ||
    input.toDay < 1 ||
    input.toDay > 365
  ) {
    throw new RangeError('carryover days must be within 1..365');
  }
  const fromOrdinal = input.fromYearIndex * 365 + input.fromDay;
  const toOrdinal = input.toYearIndex * 365 + input.toDay;
  const daysElapsed = Math.max(0, toOrdinal - fromOrdinal);
  const yearsElapsed = Math.min(10, Math.floor(daysElapsed / 365));
  const carried =
    Math.round(
      Math.max(
        0,
        Math.min(
          1,
          current * DEEP_COMPACTION_ANNUAL_PERSISTENCE ** yearsElapsed,
        ),
      ) * 10_000,
    ) / 10_000;
  return {
    carried,
    daysElapsed,
    yearsElapsed,
    id: DEEP_COMPACTION_CARRYOVER_ID,
    enablingTool: DEEP_COMPACTION_ENABLING_TOOL,
    disclosure: `persisted deep compaction ${current} carried ${yearsElapsed} crop-year boundary(ies) (${daysElapsed}d by absolute ordinals) to ${carried}; advisory compactionUplift projections are excluded from settlement`,
  };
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

/**
 * Wet-ground settlement uplift applied on top of persisted compaction by
 * `soilGradingQualityFactor`. Published so the field read can disclose the
 * exact term the harvest settlement uses instead of hiding it.
 */
export function compactionSettlementUplift(input: {
  readonly compaction: number;
  readonly waterFilledPoreSpace?: number;
  readonly saturation?: number;
}): number {
  if (!(input.compaction > 0) || input.waterFilledPoreSpace === undefined) {
    return 0;
  }
  return compactionUplift({
    saturation: input.saturation ?? 0,
    waterFilledPoreSpace: input.waterFilledPoreSpace,
  });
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
  return Math.max(0.7, 1 - dockage * stoneDockageSensitivityForCrop(cropId));
}

/**
 * Crops whose lifters and buyers punish stony seedbeds. Dry beans join the root
 * crops on the published stone-ceiling concern: stones split the seed coat and
 * raise foreign matter, so they pay the full dock rather than the gentler
 * small-grain band.
 */
export const STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'sugar_beet',
  'dry_bean',
]);

/** Small grains that pay a grain-appropriate stone dockage, not root bruise. */
export const SMALL_GRAIN_STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'oats',
  'barley',
  'winter_wheat',
]);

/**
 * Hand-picked fruit that still bruises on stony ground. Provisional: the
 * pumpkin prompt names stony ground as a worst case, but no calibrated fruit
 * bruise curve is published, so the dock uses a gentler multiplier than root
 * lifters. Owner: soil grading; Sync: keep the multiplier distinct from the
 * root and small-grain curves below.
 */
export const FRUIT_STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'pumpkin',
]);

/**
 * Oilseeds whose small hard seed is bruised and dockaged by stones in the
 * seedbed. Provisional gentler curve than root lifters (estimate/low).
 */
export const OILSEED_STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'sunflower',
  // Tiny canola seed cracks on stones; the same oilseed bruise curve applies.
  'canola',
]);

/**
 * Forage stands whose cut hay carries stones into the bale and docks buyer
 * quality. Provisional: a gentler curve than root lifters.
 */
export const FORAGE_STONE_SENSITIVE_CROPS: ReadonlySet<string> = new Set([
  'alfalfa',
]);

/** True when a crop's settlement or harvester is exposed to field stones. */
export function isStoneSensitiveCrop(cropId: string): boolean {
  return (
    STONE_SENSITIVE_CROPS.has(cropId) ||
    SMALL_GRAIN_STONE_SENSITIVE_CROPS.has(cropId) ||
    FRUIT_STONE_SENSITIVE_CROPS.has(cropId) ||
    OILSEED_STONE_SENSITIVE_CROPS.has(cropId) ||
    FORAGE_STONE_SENSITIVE_CROPS.has(cropId)
  );
}

/**
 * Crop-specific multiplier on base stone bruise dockage: root 1.5x, small grain
 * 0.5x, hand-picked fruit 0.6x, oilseed 0.7x. Update with all four crop sets.
 */
export function stoneDockageSensitivityForCrop(
  cropId: string | undefined,
): number {
  if (cropId === undefined) return 1;
  if (STONE_SENSITIVE_CROPS.has(cropId)) return 1.5;
  if (SMALL_GRAIN_STONE_SENSITIVE_CROPS.has(cropId)) return 0.5;
  if (FRUIT_STONE_SENSITIVE_CROPS.has(cropId)) return 0.6;
  if (OILSEED_STONE_SENSITIVE_CROPS.has(cropId)) return 0.7;
  if (FORAGE_STONE_SENSITIVE_CROPS.has(cropId)) return 0.6;
  return 1;
}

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

/**
 * Published stone-load ceiling by crop: the load at or below which a stone-pick
 * pass is not economically justified. Purpose: gives observation and the
 * work-order gate one crop-specific threshold instead of a binary sensitive set.
 * Owner: soil grading. Sync: keys come from the catalog crop ids in the stone
 * sensitivity sets above; the fallback covers tolerant or unmapped crops.
 */
export const STONE_CEILING_BY_CROP: Readonly<Record<string, number>> = {
  potato: 0,
  sugar_beet: 0,
  dry_bean: 0,
  oats: 1,
  barley: 1,
  winter_wheat: 1,
  pumpkin: 1,
  sunflower: 2,
  canola: 2,
  alfalfa: 1,
};

/** Ceiling for a bare or unmapped seedbed: light stone loads need no pass. */
export const DEFAULT_STONE_CEILING = 1;

/** Crop-specific stone-load ceiling used by observation and the order gate. */
export function stoneCeilingByCrop(cropId: string | undefined): number {
  if (cropId === undefined) return DEFAULT_STONE_CEILING;
  const ceiling = STONE_CEILING_BY_CROP[cropId];
  return typeof ceiling === 'number' ? ceiling : DEFAULT_STONE_CEILING;
}

/**
 * Projected stone-bruise settlement loss as a percentage (0..100).
 * Purpose: an agent compares the before/after percentage against the crop's
 * ceiling before committing a pass. Owner: soil grading. Sync: derived from
 * `stoneBruiseDockagePct` and the crop sensitivity curve, never from caller
 * economics; keep percent and fraction units distinct at every call site.
 */
export function stoneBruiseRiskPct(
  stoneLoad: number | undefined,
  cropId?: string,
): number {
  return (
    Math.round(
      stoneBruiseDockagePct(stoneLoad) *
        stoneDockageSensitivityForCrop(cropId) *
        10_000,
    ) / 100
  );
}

// @lat: [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]]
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
  LIME_AUDIT_HORIZON_DAYS * 0.75,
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
  /** Absolute days since the lime application day. */
  readonly daysSinceApplication: number;
  /** Days until the within-horizon staleness window opens (0 once stale). */
  readonly daysUntilStale: number;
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
  const staleAfterDays = input.staleAfterDays ?? LIME_STALE_DAYS_WITHIN_HORIZON;
  const pastWindow =
    daysSinceApplication >= staleAfterDays ||
    (usesThreeSeasonRule && seasonsSinceApplication >= LIME_STALE_SEASONS);
  const paybackBeyondHorizon =
    usesThreeSeasonRule &&
    daysSinceApplication < LIME_AUDIT_HORIZON_DAYS &&
    seasonsSinceApplication < LIME_STALE_SEASONS;
  const disclosure = paybackBeyondHorizon
    ? 'PAYBACK_BEYOND_HORIZON: three-season lime staleness cannot mature within the 365-day audit horizon'
    : undefined;
  const extra = {
    paybackBeyondHorizon,
    ...(disclosure === undefined ? {} : { disclosure }),
  };
  const hasRetest =
    input.lastSoilTestYearIndex !== undefined &&
    input.lastSoilTestDay !== undefined &&
    input.lastSoilTestYearIndex * 365 + input.lastSoilTestDay >
      appliedOrdinal &&
    input.lastSoilTestYearIndex * 365 + input.lastSoilTestDay <= clockOrdinal;
  const daysUntilStale = Math.max(0, staleAfterDays - daysSinceApplication);
  const windowFields = { daysSinceApplication, daysUntilStale };
  if (input.status === undefined || input.status === 'none' || !pastWindow) {
    return {
      stale: false,
      ceilingDragRetained: false,
      seasonsSinceApplication,
      ...windowFields,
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
      ...windowFields,
      reason: 'retest_verified',
      ...extra,
    };
  }
  return {
    stale: true,
    ceilingDragRetained: true,
    seasonsSinceApplication,
    ...windowFields,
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
  /** Subsoil compaction left by past traffic; deep ripping lowers it. */
  readonly deepCompaction?: number;
  /** Effective rooting depth in cm; only extends after a deep pass. */
  readonly rootingDepthCm?: number;
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/**
 * One bounded factor combining the parcel class ceiling, the compaction drag,
 * the stone dockage and retained stale-lime drag. Additive to the existing
 * per-effect settlement paths; gives each grading lever a yield consequence.
 */
export function soilGradingQualityFactor(
  input: SoilGradingQualityInput,
): number {
  const wetUplift = compactionSettlementUplift({
    compaction: input.compaction,
    ...(input.waterFilledPoreSpace === undefined
      ? {}
      : { waterFilledPoreSpace: input.waterFilledPoreSpace }),
    ...(input.saturation === undefined ? {} : { saturation: input.saturation }),
  });
  const compaction = Math.max(0, Math.min(1, input.compaction + wetUplift));
  // Deep compaction and rooting depth are state-derived: a compacted subsoil
  // layer drags uptake even when the surface reads loose, and a deep rip that
  // extends rooting depth recovers part of it. Fields without the seam keep
  // the prior factor (both terms neutral at zero / absent).
  const deepCompaction = Math.max(0, Math.min(1, input.deepCompaction ?? 0));
  const rootingDepthCm = Math.max(0, Math.min(200, input.rootingDepthCm ?? 60));
  const rootingFactor =
    1 - deepCompaction * 0.08 + (rootingDepthCm - 60) * 0.0005;
  return (
    soilClassYieldMultiplier(input.soilClass) *
    compactionYieldFactor(compaction) *
    stoneQualityFactor(input.stoneLoad, input.cropId) *
    Math.max(0.85, Math.min(1.05, rootingFactor)) *
    (input.lime === undefined ? 1 : limeStalenessYieldFactor(input.lime))
  );
}
