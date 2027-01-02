/** reporting: paginated zone/grid/herd observability + NAV breakdown helpers.
 *
 * Surface-only: no new agronomy, no RNG, no state mutation. All functions are
 * pure readers over A–G truth (zones, gridRef, cohorts/individuals, lots,
 * work orders, treatments). Standard (no zones / herd detail) paths return
 * legacy-identical totals.
 */

import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { growingCropValueCents } from './crop-valuation.ts';
import { rotationPenaltyForZone } from './crop-zones.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import { isFlowerLot } from './flower-contract.ts';
import {
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from './livestock-breeding.ts';
import { enterpriseDailyOutput } from './livestock-depth.ts';
import type { CropStand } from './phenology.ts';
import { zoneGridQualityFactor } from './realism/zone-nav.ts';
import { nutrientSufficiency, phQualityFactor } from './soil.ts';
import {
  ZONE_STRESS_CRITICAL_LEVEL,
  ZONE_STRESS_WARN_LEVEL,
} from './spatial-nutrients-spray-health.ts';
import type { FarmState } from './state/types.ts';

/** Max items per paginated observability call. */
export const OBS_PAGE_MAX = 25;

// @lat: [[tool-domains#Tool domains#Variable-rate application tool#variable_rate_apply entry]]
/** Error codes surfaced by zone/head paginated tools (additive). */
export const OBS_ERRORS = {
  zoneNotFound: 'ZONE_NOT_FOUND',
  unknownZone: 'UNKNOWN_ZONE',
  animalNotFound: 'ANIMAL_NOT_FOUND',
  withdrawalActive: 'WITHDRAWAL_ACTIVE',
  cohortMixedWithdrawal: 'COHORT_MIXED_WITHDRAWAL',
  batchTooLarge: 'BATCH_TOO_LARGE',
  mixedFieldUseZoneTool: 'MIXED_FIELD_USE_ZONE_TOOL',
} as const;

/** Structured page result exchanged between zone observability callers. */
export interface PageResult<T> {
  readonly rows: readonly T[];
  readonly total: number;
  readonly nextCursor: number | null;
  readonly limit: number;
  /** True when an invalid or out-of-range cursor was reset to the first page. */
  readonly cursorReset?: true;
}

// @lat: [[engine-support#Engine support utilities#Zones and spatial readers]]
// @lat: [[tool-plumbing#Tool plumbing#Grid observability tool#get_grid_status entry]]
/** Cursor pagination over an array; cursor is a numeric offset. */
export function paginate<T>(
  rows: readonly T[],
  cursor = 0,
  limit: number = OBS_PAGE_MAX,
): PageResult<T> {
  const safeCursor = Number.isSafeInteger(cursor) && cursor >= 0 ? cursor : 0;
  const cursorReset =
    !Number.isSafeInteger(cursor) || cursor < 0 || cursor > rows.length;
  const safeLimit =
    Number.isSafeInteger(limit) && limit > 0
      ? Math.min(limit, OBS_PAGE_MAX)
      : OBS_PAGE_MAX;
  const sliced = rows.slice(safeCursor, safeCursor + safeLimit);
  const next =
    safeCursor + sliced.length < rows.length
      ? safeCursor + sliced.length
      : null;
  return {
    rows: sliced,
    total: rows.length,
    nextCursor: next,
    limit: safeLimit,
    ...(cursorReset ? { cursorReset: true as const } : {}),
  };
}

/** Validate pagination args; returns error code or null. */
export function pagingError(cursor: unknown, limit: unknown): string | null {
  if (
    cursor !== undefined &&
    (typeof cursor !== 'number' || !Number.isSafeInteger(cursor) || cursor < 0)
  ) {
    return 'VALIDATION_ERROR';
  }
  if (
    limit !== undefined &&
    (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit <= 0)
  ) {
    return 'VALIDATION_ERROR';
  }
  if (typeof limit === 'number' && limit > OBS_PAGE_MAX) {
    return OBS_ERRORS.batchTooLarge;
  }
  return null;
}

/** Distribute integer cents across weights preserving the total exactly. */
export function distributeCents(
  totalCents: number,
  weights: readonly number[],
): number[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce(
    (runningTotal, weight) => runningTotal + Math.max(0, weight),
    0,
  );
  if (totalWeight <= 0 || !Number.isSafeInteger(totalCents)) {
    return weights.map(() => 0);
  }
  const exactShares = weights.map(
    (weight) => (totalCents * Math.max(0, weight)) / totalWeight,
  );
  const flooredShares = exactShares.map((share) => Math.floor(share));
  let remainder =
    totalCents -
    flooredShares.reduce((runningTotal, share) => runningTotal + share, 0);
  const largestRemainderOrder = exactShares
    .map((share, position) => ({
      position,
      fraction: share - Math.floor(share),
    }))
    .sort((left, right) => right.fraction - left.fraction)
    .map((entry) => entry.position);
  const allocatedCents = [...flooredShares];
  for (const position of largestRemainderOrder) {
    if (remainder <= 0) break;
    const zoneOrderIndex = position as number;
    allocatedCents[zoneOrderIndex] = (allocatedCents[zoneOrderIndex] ?? 0) + 1;
    remainder -= 1;
  }
  return allocatedCents;
}

/** Structured zone nav line exchanged between zone observability callers. */
export interface ZoneNavLine {
  readonly fieldId: string;
  readonly zoneId: string;
  readonly acres: number;
  readonly cropId: string | null;
  readonly progressFraction: number;
  readonly valueCents: number;
  readonly cause: string;
}

/** Values one growing stand, refusing unvalued or malformed marks at zero.
 *
 * Mirrors the whole-field NAV path: a stand without valuation terms (hand-built
 * or legacy state) and a non-finite/negative mark contribute nothing instead of
 * throwing inside a read-only report.
 */
function refusedGrowingValueCents(stand: CropStand, acres: number): number {
  if (stand.valuation === undefined) return 0;
  const value = growingCropValueCents(stand, acres);
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/** Growing value of one zone stand after the settled grid quality factor.
 *
 * Mirrors `zoneCropValues`: a zone stand borrows compatible field valuation
 * terms, and the quality factor is the zone's `qDayByZone` (falling back to
 * the field `qDay`). Perennial stands do not belong to the growing bucket.
 */
function zoneGrowingValueCents(
  state: FarmState,
  field: FarmState['fields'][number],
  zone: {
    readonly id: string;
    readonly acres: number;
    readonly cropStand?: CropStand;
  },
): number {
  const zoneStand = zone.cropStand;
  if (zoneStand === undefined || zoneStand.stage === 'failed') return 0;
  const fieldValuation = field.cropStand?.valuation;
  const valuation =
    zoneStand.valuation ??
    (fieldValuation !== undefined &&
    field.cropStand?.cropId === zoneStand.cropId
      ? fieldValuation
      : undefined);
  if (valuation === undefined || valuation.kind === 'perennial') return 0;
  const priced: CropStand = { ...zoneStand, valuation };
  const base = refusedGrowingValueCents(priced, zone.acres);
  if (base <= 0) return 0;
  return Math.round(base * zoneGridQualityFactor(state, field.id, zone.id));
}

/** Per-zone growing-crop values summing to the field growing total.
 *
 * When a field has no zones, emits one legacy-identical line (zoneId = fieldId).
 * When zones carry per-zone crop truth (per-zone cropping extension with cropStand),
 * values each zone stand directly; otherwise apportions the field stand by
 * acres × yieldPotentialPct so the sum equals the legacy field value.
 */
export function zoneGrowingLines(state: FarmState): {
  readonly lines: readonly ZoneNavLine[];
  readonly totalCents: number;
} {
  const lines: ZoneNavLine[] = [];
  for (const field of state.fields) {
    const stand = field.cropStand;
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly acres: number;
      readonly cropId?: string;
      readonly yieldPotentialPct?: number;
      readonly cropStand?: CropStand;
    }[];
    // Zone stands are the finer truth when present (D): value them directly
    // even if no field-level stand exists, mirroring `zoneCropValues` so the
    // published zone lines reconcile with the scored growth bucket.
    // Stands without valuation terms (never produced by the planting tools)
    // contribute zero rather than throwing inside a read-only report.
    const zoneStands = zones.filter(
      (zone) =>
        zone.cropStand !== undefined && zone.cropStand.stage !== 'failed',
    );
    if (zoneStands.length > 0) {
      for (const zone of zoneStands) {
        const zoneStand = zone.cropStand as CropStand;
        const progress = Math.min(
          1,
          zoneStand.gddAccrued / zoneStand.gddTarget,
        );
        lines.push({
          fieldId: field.id,
          zoneId: zone.id,
          acres: zone.acres,
          cropId: zoneStand.cropId,
          progressFraction: Math.round(progress * 1000) / 1000,
          valueCents: zoneGrowingValueCents(state, field, zone),
          cause: `zone stand ${zoneStand.cropId} ${zoneStand.stage} gdd ${Math.round(zoneStand.gddAccrued)}/${zoneStand.gddTarget} q=${zoneStand.cumulativeQuality.toFixed(3)}`,
        });
      }
      continue;
    }
    if (stand === undefined) continue;
    const fieldTotal = refusedGrowingValueCents(stand, field.acres);
    if (zones.length === 0) {
      const progress = Math.min(1, stand.gddAccrued / stand.gddTarget);
      lines.push({
        fieldId: field.id,
        zoneId: field.id,
        acres: field.acres,
        cropId: stand.cropId,
        progressFraction: Math.round(progress * 1000) / 1000,
        valueCents: fieldTotal,
        cause: `field stand ${stand.cropId} ${stand.stage} gdd ${Math.round(stand.gddAccrued)}/${stand.gddTarget} q=${stand.cumulativeQuality.toFixed(3)}`,
      });
      continue;
    }
    // No zone stands: scoring values the field stand, so apportion it by
    // zone acres×yieldPotential (no grid quality factor at field level).
    const weights = zones.map(
      (zone) => zone.acres * ((zone.yieldPotentialPct ?? 100) / 100),
    );
    const split = distributeCents(fieldTotal, weights);
    const progress = Math.min(1, stand.gddAccrued / stand.gddTarget);
    for (let zoneIndex = 0; zoneIndex < zones.length; zoneIndex += 1) {
      const zone = zones[zoneIndex] as (typeof zones)[number];
      lines.push({
        fieldId: field.id,
        zoneId: zone.id,
        acres: zone.acres,
        cropId: zone.cropStand?.cropId ?? zone.cropId ?? stand.cropId,
        progressFraction: Math.round(progress * 1000) / 1000,
        valueCents: split[zoneIndex] as number,
        cause: `apportioned field stand ${stand.cropId} ${stand.stage} by zone acres×yieldPotential`,
      });
    }
  }
  return {
    lines,
    totalCents: lines.reduce(
      (runningTotal, line) => runningTotal + line.valueCents,
      0,
    ),
  };
}

/** Structured lot nav line exchanged between zone observability callers. */
export interface LotNavLine {
  readonly lotId: string;
  readonly productId: string;
  readonly fieldId: string | null;
  readonly zoneId: string | null;
  readonly quantity: number;
  readonly unit: string;
  readonly grade: string | null;
  readonly moisturePct: number | null;
  readonly valueCents: number;
}

/** Per-lot inventory lines (grade/moisture/dock already in valueCents). */
export function lotNavLines(state: FarmState): {
  readonly lines: readonly LotNavLine[];
  readonly totalCents: number;
} {
  const lines: LotNavLine[] = state.inventory.map((lot) => {
    const rec = lot as typeof lot & {
      readonly fieldId?: string;
      readonly zoneId?: string;
    };
    return {
      lotId: lot.id,
      productId: lot.productId,
      fieldId: rec.fieldId ?? null,
      zoneId: rec.zoneId ?? null,
      quantity: lot.quantity,
      unit: lot.unit,
      grade: lot.grade ?? null,
      moisturePct: lot.moisturePct ?? null,
      valueCents: lot.valueCents,
    };
  });
  return {
    lines,
    totalCents: lines.reduce(
      (runningTotal, line) => runningTotal + line.valueCents,
      0,
    ),
  };
}

/** Bounds a finite number into [min, max], else returns the fallback. */
function bounded(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

/**
 * State-derived maturity factor for a herd with no opening baseline. A weighed
 * young herd is worth its fraction of the mature live weight; unweighed or
 * unknown-species herds stay neutral so a legacy save is not re-priced.
 */
function herdMaturityFactor(herd: FarmState['livestock'][number]): number {
  const mature = DEFAULT_CULL_WEIGHT_KG[herd.speciesId];
  if (mature === undefined || mature <= 0) return 1;
  const weight = herd.avgWeightKg;
  if (typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) {
    return 1;
  }
  return bounded(weight / mature, 0.2, 1, 1);
}

/**
 * NAV for a bought herd with no opening record: the live cull quote at current
 * weight/condition, discounted by health and maturity. The engine quote (never
 * a caller mark) is authoritative, and an unknown/unquoted species falls back to
 * a state-derived haircut of book value rather than silently reading at par.
 */
function noOpeningHerdNavCents(
  herd: FarmState['livestock'][number],
  bookValueCents: number,
): number {
  const head = bounded(herd.head, 0, Number.MAX_SAFE_INTEGER, 0);
  if (head <= 0) return 0;
  const condition = bounded(herd.conditionScore, 1, 5, 3);
  const quotePerHead = defaultCullPriceCentsPerHead({
    speciesId: herd.speciesId,
    ...(Number.isFinite(herd.avgWeightKg)
      ? { avgWeightKg: herd.avgWeightKg as number }
      : {}),
    conditionScore: condition,
  });
  const healthFactor = bounded(
    bounded(herd.healthPct, 0, 100, 100) / 100,
    0,
    1,
    1,
  );
  const marked =
    quotePerHead > 0
      ? Math.round(
          head * quotePerHead * healthFactor * herdMaturityFactor(herd),
        )
      : 0;
  if (marked > 0) return marked;
  // No live quote on file: never lift an unquoted herd above book, but still
  // reflect health/condition/maturity state instead of stamping book at par.
  return Math.round(
    bookValueCents *
      bounded(
        healthFactor *
          (0.6 + ((condition - 1) / 4) * 0.4) *
          herdMaturityFactor(herd),
        0,
        1,
        1,
      ),
  );
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Single-authority valuation adjustments]]
/** Herd value on the single NAV authority: head/health/condition relative to the opening baseline. */
export function livestockNavValueCents(
  herd: FarmState['livestock'][number],
  opening?: FarmState['livestock'][number],
): number {
  const value = bounded(herd.valueCents, 0, Number.MAX_SAFE_INTEGER, 0);
  // Live-sale-only meat enterprises realise value only at sale: a growing
  // batch must not accrue holding NAV from a live cull quote before any
  // sale (`live_sale_only`), so the NAV authority carries book value.
  if (enterpriseDailyOutput(herd.speciesId, 1).unit === 'live_sale_only') {
    return value;
  }
  // A bought herd has no opening record: price it from live state instead of
  // carrying raw book value at par (fb-bench MONEY-OR-NAV / E-T1).
  if (opening === undefined) return noOpeningHerdNavCents(herd, value);
  const openingHead = bounded(opening.head, 0, Number.MAX_SAFE_INTEGER, 0);
  const openingValue = bounded(
    opening.valueCents,
    0,
    Number.MAX_SAFE_INTEGER,
    0,
  );
  if (openingHead <= 0 || openingValue <= 0) return value;
  const headRatio = bounded(
    bounded(herd.head, 0, Number.MAX_SAFE_INTEGER, 0) / openingHead,
    0,
    1.5,
    1,
  );
  const openingHealth = bounded(opening.healthPct, 0, 100, 100);
  const healthRatio =
    openingHealth > 0
      ? bounded(
          bounded(herd.healthPct, 0, 100, openingHealth) / openingHealth,
          0,
          1.2,
          1,
        )
      : 1;
  const openingCondition = bounded(opening.conditionScore, 1, 5, 3);
  const conditionRatio = bounded(
    bounded(herd.conditionScore, 1, 5, openingCondition) / openingCondition,
    0,
    1.2,
    1,
  );
  return Math.max(
    0,
    Math.round(openingValue * headRatio * healthRatio * conditionRatio),
  );
}

/** Structured head nav line exchanged between zone observability callers. */
export interface HeadNavLine {
  readonly herdId: string;
  readonly cohortId: string | null;
  readonly animalId: string | null;
  readonly head: number;
  readonly valueCents: number;
  readonly basis: string;
}

/** Per-head (individual) or per-cohort-mean livestock lines summing to herd value. */
export function livestockNavLines(
  state: FarmState,
  openingState?: FarmState,
): {
  readonly lines: readonly HeadNavLine[];
  readonly totalCents: number;
} {
  const lines: HeadNavLine[] = [];
  const openingHerds = openingState?.livestock ?? [];
  for (const herd of state.livestock) {
    const openingHerd = openingHerds.find(
      (candidate) => candidate.id === herd.id,
    );
    const herdValueCents = livestockNavValueCents(herd, openingHerd);
    const individuals = (herd.individuals ?? []) as readonly {
      readonly id: string;
      readonly cohortId?: string;
      readonly healthStatus?: string;
      readonly bodyConditionScore?: number;
      readonly lactationDay?: number;
      readonly status?: string;
    }[];
    const active = individuals.filter(
      (candidate) => (candidate.status ?? 'active') === 'active',
    );
    if (active.length > 0) {
      const weights = active.map((candidate) => {
        let conditionWeight = 1;
        if (candidate.healthStatus === 'dead') conditionWeight = 0;
        else if (candidate.healthStatus === 'infected') conditionWeight = 0.6;
        else if (
          candidate.healthStatus === 'treated' ||
          candidate.healthStatus === 'exposed'
        )
          conditionWeight = 0.85;
        else if (candidate.healthStatus === 'recovered') conditionWeight = 0.95;
        const bcs =
          typeof candidate.bodyConditionScore === 'number'
            ? candidate.bodyConditionScore
            : 3;
        conditionWeight *= 0.8 + Math.max(1, Math.min(5, bcs)) * 0.08;
        if (
          herd.speciesId === 'dairy_cow' &&
          candidate.lactationDay !== undefined
        ) {
          conditionWeight *=
            candidate.lactationDay > 305 || candidate.lactationDay < 0
              ? 0.7
              : 1;
        }
        return conditionWeight;
      });
      const split = distributeCents(herdValueCents, weights);
      for (let animalIndex = 0; animalIndex < active.length; animalIndex += 1) {
        const animal = active[animalIndex] as (typeof active)[number];
        lines.push({
          herdId: herd.id,
          cohortId: animal.cohortId ?? null,
          animalId: animal.id,
          head: 1,
          valueCents: split[animalIndex] as number,
          basis: `per-head health=${animal.healthStatus ?? 'healthy'} bcs=${animal.bodyConditionScore ?? 3}${herd.speciesId === 'dairy_cow' ? ` lact=${animal.lactationDay ?? 0}` : ''}`,
        });
      }
      continue;
    }
    const cohorts = (herd.cohorts ?? []) as readonly {
      readonly id: string;
      readonly head: number;
      readonly healthPct?: number;
    }[];
    if (cohorts.length > 0) {
      const weights = cohorts.map(
        (cohort) =>
          cohort.head * ((cohort.healthPct ?? herd.healthPct ?? 100) / 100),
      );
      const split = distributeCents(herdValueCents, weights);
      for (
        let cohortIndex = 0;
        cohortIndex < cohorts.length;
        cohortIndex += 1
      ) {
        const cohort = cohorts[cohortIndex] as (typeof cohorts)[number];
        lines.push({
          herdId: herd.id,
          cohortId: cohort.id,
          animalId: null,
          head: cohort.head,
          valueCents: split[cohortIndex] as number,
          basis: `cohort mean health=${cohort.healthPct ?? herd.healthPct ?? 100}`,
        });
      }
      continue;
    }
    lines.push({
      herdId: herd.id,
      cohortId: null,
      animalId: null,
      head: herd.head,
      valueCents: herdValueCents,
      basis: `herd mean health=${herd.healthPct ?? 100}`,
    });
  }
  return {
    lines,
    totalCents: lines.reduce(
      (runningTotal, line) => runningTotal + line.valueCents,
      0,
    ),
  };
}

/** Every zone alert type the builder can emit, in the documented order. */
export const ZONE_ALERT_TYPES: readonly ZoneAlert['type'][] = [
  'ZONE_COMPLETE',
  'ZONE_STRESS_ALERT',
  'ZONE_ROTATION_ALERT',
  'ZONE_SOIL_ALERT',
  'ZONE_SPRAY_RATE_ALERT',
  'PEN_HEALTH_ALERT',
  'WITHDRAWAL_ACTIVE',
  'FLOWER_CUT_STATUS',
];

/** Structured zone alert exchanged between zone observability callers. */
export interface ZoneAlert {
  readonly id: string;
  readonly type:
    | 'ZONE_COMPLETE'
    | 'ZONE_STRESS_ALERT'
    | 'ZONE_ROTATION_ALERT'
    | 'ZONE_SOIL_ALERT'
    | 'ZONE_SPRAY_RATE_ALERT'
    | 'PEN_HEALTH_ALERT'
    | 'WITHDRAWAL_ACTIVE'
    | 'FLOWER_CUT_STATUS';
  readonly severity: 'info' | 'warn' | 'critical';
  readonly message: string;
  readonly causeChain: readonly string[];
  readonly requires: string;
  readonly enablingTool?: string;
  readonly zoneId?: string;
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly cohortId?: string;
  readonly cutCount?: number;
  readonly flowerGrade?: string | null;
  readonly vaseLifeDaysRemaining?: number | null;
}

const ZONE_ALERT_GUIDANCE: Readonly<
  Record<
    ZoneAlert['type'],
    { readonly requires: string; readonly enablingTool: string }
  >
> = {
  ZONE_COMPLETE: {
    requires: 'none; zone work is already complete',
    enablingTool: 'get_zone_detail',
  },
  ZONE_STRESS_ALERT: {
    requires:
      'scout_field on the stressed zone, then treat pest/disease pressure',
    enablingTool: 'scout_field',
  },
  ZONE_ROTATION_ALERT: {
    requires:
      'rotate to a crop whose published interval is satisfied, or wait; intervals and host groups come from get_crop_guide',
    enablingTool: 'get_crop_guide',
  },
  ZONE_SOIL_ALERT: {
    requires:
      'soil-test the lagging zone and apply that zone lime or fertiliser; field reads use the acreage-weighted zone mean',
    enablingTool: 'get_zone_detail',
  },
  ZONE_SPRAY_RATE_ALERT: {
    requires:
      'stop spraying this product on the zone: the crop-year annual label ceiling is already reached',
    enablingTool: 'get_zone_detail',
  },
  PEN_HEALTH_ALERT: {
    requires: 'manage_livestock action:treat for the low-health cohort',
    enablingTool: 'manage_livestock',
  },
  WITHDRAWAL_ACTIVE: {
    requires: 'wait out withdrawal ticks or sell only clean head',
    enablingTool: 'manage_livestock',
  },
  FLOWER_CUT_STATUS: {
    requires: 'none; cut count and quality are read from zoned lots',
    enablingTool: 'get_zone_detail',
  },
};

/** Validated next-step fields so a renamed tool cannot become a dead end. */
function zoneAlertGuidance(type: ZoneAlert['type']): {
  readonly requires: string;
  readonly enablingTool?: string;
} {
  const guidance = ZONE_ALERT_GUIDANCE[type];
  const enabling = validateRegisteredToolReference(guidance.enablingTool);
  return {
    requires: guidance.requires,
    ...(enabling.ok ? { enablingTool: enabling.tool } : {}),
  };
}

function lotZoneIdFromId(
  lotId: string,
  fieldId: string,
  zoneIds: readonly string[] = [],
): string | null {
  const prefix = `L-${fieldId}-`;
  if (!lotId.startsWith(prefix)) return null;
  const remainder = lotId.slice(prefix.length);
  // Prefer a real zone id: zone ids and crop names may both contain dashes,
  // so the last-dash heuristic alone misparses `...-Z-01-cut_flowers-Y0`.
  const known = zoneIds
    .filter(
      (zoneId) => remainder === zoneId || remainder.startsWith(`${zoneId}-`),
    )
    .sort((a, b) => b.length - a.length)[0];
  if (known !== undefined) return known;
  const separator = remainder.lastIndexOf('-');
  return separator > 0 ? remainder.slice(0, separator) : null;
}

/** Briefing deltas with cause chains (05 transparency rule). Read-only. */
/** Per-zone repeat-cut readout sourced from the persisted cut ledger plus the
 * zone's own flower lots. Purpose: a zone read must publish cut progress and
 * latest grade even after every cut lot has been sold. */
export interface ZoneFlowerCutReadout {
  readonly cutCount: number;
  readonly expectedCuts: number;
  readonly bunchYield: number;
  readonly latestGrade: string | null;
  readonly latestVaseLifeDaysRemaining: number | null;
  readonly enablingTool: string;
}

export function zoneFlowerCutReadout(
  state: FarmState,
  field: {
    readonly id: string;
    readonly zones?: readonly { readonly id: string }[];
  },
  zoneId: string,
  cutting: CropStand['flowerCutting'],
): ZoneFlowerCutReadout | undefined {
  if (cutting === undefined) return undefined;
  const zoneIds = (field.zones ?? []).map((zone) => zone.id);
  const lots = state.inventory.filter((lot) => {
    if (!isFlowerLot(lot)) return false;
    const rec = lot as typeof lot & { readonly zoneId?: string };
    const lotZoneId = rec.zoneId ?? lotZoneIdFromId(lot.id, field.id, zoneIds);
    return lotZoneId === zoneId;
  });
  const bunchYield = lots.reduce(
    (total, lot) => total + Math.max(0, lot.quantity),
    0,
  );
  const latest = lots.at(-1);
  const quality = latest?.storageQuality?.flowerQuality;
  return {
    cutCount: cutting.cutsThisYear,
    expectedCuts: cutting.expectedCutsPerYear,
    bunchYield,
    latestGrade: quality?.grade ?? latest?.grade ?? null,
    latestVaseLifeDaysRemaining: quality?.remainingVaseLifeDays ?? null,
    enablingTool:
      cutting.cutsThisYear >= cutting.expectedCutsPerYear
        ? 'terminate_crop'
        : 'harvest_field',
  };
}

export function buildZoneAlerts(state: FarmState): readonly ZoneAlert[] {
  const alerts: ZoneAlert[] = [];
  for (const order of state.workOrders) {
    // Terminal orders keep their 100% progress forever; re-emitting their
    // completion info alerts all year is noise, not a briefing delta.
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed'
    ) {
      continue;
    }
    const orderView = order as typeof order & {
      readonly zones?: readonly { readonly id: string }[];
      readonly zoneProgress?: Readonly<Record<string, number>>;
      readonly zoneId?: string;
    };
    if (orderView.zoneProgress !== undefined) {
      for (const [zoneId, pct] of Object.entries(orderView.zoneProgress)) {
        if (pct >= 100) {
          alerts.push({
            id: `ZONE_COMPLETE:${orderView.id}:${zoneId}`,
            type: 'ZONE_COMPLETE',
            severity: 'info',
            message: `Zone ${zoneId} complete on ${orderView.id} (${orderView.operation} ${orderView.fieldId}).`,
            causeChain: [
              `order ${orderView.id} ${orderView.operation} on ${orderView.fieldId}`,
              `zone ${zoneId} progress ${Math.round(pct)}%`,
              orderView.pausedReason !== null &&
              orderView.pausedReason !== undefined
                ? `order note: ${orderView.pausedReason}`
                : 'coverage truth from work-order progress',
            ],
            ...zoneAlertGuidance('ZONE_COMPLETE'),
            zoneId,
            fieldId: orderView.fieldId,
          });
        }
      }
    }
    void orderView.zoneId;
  }
  for (const field of state.fields) {
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly pestLevel?: number;
      readonly diseaseLevel?: number;
      readonly sprayDamage?: number;
      readonly lastScoutedYearIndex?: number;
      readonly lastScoutedDay?: number;
    }[];
    for (const zone of zones) {
      const stress = Math.max(
        zone.pestLevel ?? 0,
        zone.diseaseLevel ?? 0,
        zone.sprayDamage ?? 0,
      );
      if (stress >= ZONE_STRESS_WARN_LEVEL) {
        alerts.push({
          id: `ZONE_STRESS_ALERT:${field.id}:${zone.id}`,
          type: 'ZONE_STRESS_ALERT',
          severity: stress >= ZONE_STRESS_CRITICAL_LEVEL ? 'critical' : 'warn',
          message: `Zone ${zone.id} on ${field.id} stressed (pest ${zone.pestLevel ?? 0}, disease ${zone.diseaseLevel ?? 0}, spray ${zone.sprayDamage ?? 0}).`,
          causeChain: [
            `zone ${zone.id} stress max=${Math.round(stress * 100)}%`,
            zone.lastScoutedDay !== undefined
              ? `last scouted y${zone.lastScoutedYearIndex ?? 0}d${zone.lastScoutedDay}`
              : 'no zone scout on record; field scouting age applies',
            'sensor noise preserved; only sensor-covered zones tighten reads',
          ],
          ...zoneAlertGuidance('ZONE_STRESS_ALERT'),
          zoneId: zone.id,
          fieldId: field.id,
        });
      }
    }
  }
  for (const field of state.fields) {
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly acres: number;
      readonly cropId?: string;
      readonly cropStand?: { readonly cropId: string };
      readonly priorCropHistory?: readonly {
        readonly cropId: string;
        readonly yearIndex: number;
        readonly yieldPerAcre?: number;
      }[];
    }[];
    for (const zone of zones) {
      const history = zone.priorCropHistory ?? [];
      if (history.length === 0) continue;
      const candidateCropId =
        zone.cropStand?.cropId ?? zone.cropId ?? history.at(-1)?.cropId;
      if (candidateCropId === undefined) continue;
      const penalty = rotationPenaltyForZone(
        zone as Parameters<typeof rotationPenaltyForZone>[0],
        candidateCropId,
        state.clock.yearIndex,
      );
      if (penalty.penaltyFactor >= 1 && penalty.reasons.length === 0) continue;
      alerts.push({
        id: `ZONE_ROTATION_ALERT:${field.id}:${zone.id}`,
        type: 'ZONE_ROTATION_ALERT',
        severity: penalty.penaltyFactor <= 0.85 ? 'warn' : 'info',
        message: `Zone ${zone.id} on ${field.id} has a tight rotation for ${candidateCropId} (penalty ${Math.round(penalty.penaltyFactor * 1000) / 1000}).`,
        causeChain: [
          `zone ${zone.id} history: ${history
            .map((entry) => `${entry.cropId}:y${entry.yearIndex}`)
            .join(', ')}`,
          ...penalty.reasons,
          'choose a rotated crop with a satisfied interval before planting',
        ],
        ...zoneAlertGuidance('ZONE_ROTATION_ALERT'),
        zoneId: zone.id,
        fieldId: field.id,
      });
    }
  }
  for (const field of state.fields) {
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly cropStand?: {
        readonly flowerCutting?: CropStand['flowerCutting'];
      };
    }[];
    const zoneIds = zones.map((candidate) => candidate.id);
    for (const zone of zones) {
      const lots = state.inventory.filter((lot) => {
        if (!isFlowerLot(lot)) return false;
        const rec = lot as typeof lot & { readonly zoneId?: string };
        const lotZoneId =
          rec.zoneId ?? lotZoneIdFromId(lot.id, field.id, zoneIds);
        return lotZoneId === zone.id;
      });
      const cutting = zone.cropStand?.flowerCutting;
      if (lots.length === 0 && cutting === undefined) continue;
      const readout = zoneFlowerCutReadout(state, field, zone.id, cutting);
      const latest = lots.at(-1);
      const quality = latest?.storageQuality?.flowerQuality;
      const grade =
        readout?.latestGrade ?? quality?.grade ?? latest?.grade ?? null;
      const vaseLife =
        readout?.latestVaseLifeDaysRemaining ??
        quality?.remainingVaseLifeDays ??
        null;
      const cutCount = readout?.cutCount ?? lots.length;
      alerts.push({
        id: `FLOWER_CUT_STATUS:${field.id}:${zone.id}`,
        type: 'FLOWER_CUT_STATUS',
        severity: 'info',
        message: `Zone ${zone.id} on ${field.id} has ${cutCount} flower cut(s); grade ${grade ?? 'unknown'}, vase life ${vaseLife ?? 'unknown'} days.`,
        causeChain: [
          readout === undefined
            ? `${lots.length} state-derived flower lot(s) carry zone ${zone.id}`
            : `persisted cut ledger reports ${readout.cutCount}/${readout.expectedCuts} cut(s); ${lots.length} state-derived lot(s) on hand`,
          grade === null
            ? 'no flower grade on the latest lot'
            : `latest lot grade ${grade}`,
          vaseLife === null
            ? 'no vase-life snapshot on the latest lot'
            : `vase life ${vaseLife} day(s) remaining`,
        ],
        ...zoneAlertGuidance('FLOWER_CUT_STATUS'),
        zoneId: zone.id,
        fieldId: field.id,
        cutCount,
        ...(readout === undefined
          ? {}
          : {
              expectedCuts: readout.expectedCuts,
              bunchYield: readout.bunchYield,
              enablingTool: readout.enablingTool,
            }),
        flowerGrade: grade,
        vaseLifeDaysRemaining: vaseLife,
      });
    }
  }
  for (const herd of state.livestock) {
    const cohorts = (herd.cohorts ?? []) as readonly {
      readonly id: string;
      readonly healthPct?: number;
    }[];
    for (const cohort of cohorts) {
      const hp = cohort.healthPct ?? herd.healthPct ?? 100;
      if (hp < 70) {
        alerts.push({
          id: `PEN_HEALTH_ALERT:${herd.id}:${cohort.id}`,
          type: 'PEN_HEALTH_ALERT',
          severity: hp < 40 ? 'critical' : 'warn',
          message: `Pen ${cohort.id} (${herd.id}) health ${hp}%.`,
          causeChain: [
            `cohort ${cohort.id} head report`,
            `herd ${herd.id} health ${herd.healthPct ?? 100}`,
            (herd.treatments ?? []).length > 0
              ? `${(herd.treatments ?? []).length} treatment(s) on record`
              : 'no treatment on record; isolate + treat per head',
          ],
          ...zoneAlertGuidance('PEN_HEALTH_ALERT'),
          herdId: herd.id,
          cohortId: cohort.id,
        });
      }
    }
    const individuals = (herd.individuals ?? []) as readonly {
      readonly id: string;
      readonly healthStatus?: string;
      readonly withdrawalUntilYearIndex?: number;
      readonly withdrawalUntilDay?: number;
    }[];
    const blocked = individuals.filter(
      (animal) =>
        animal.withdrawalUntilDay !== undefined ||
        animal.healthStatus === 'treated' ||
        animal.healthStatus === 'infected',
    );
    if (blocked.length > 0 && individuals.length > 0) {
      const sample = blocked.slice(0, 3).map((animal) => animal.id);
      alerts.push({
        id: `WITHDRAWAL_ACTIVE:${herd.id}`,
        type: 'WITHDRAWAL_ACTIVE',
        severity: 'critical',
        message: `Withdrawal active on ${blocked.length}/${individuals.length} head in ${herd.id}.`,
        causeChain: [
          `treated/isolated head: ${sample.join(', ')}${blocked.length > 3 ? ` +${blocked.length - 3} more` : ''}`,
          'sale of blocked head rejected with WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL',
          'select clean animalIds explicitly to sell; blocked head stays until tick clears',
        ],
        ...zoneAlertGuidance('WITHDRAWAL_ACTIVE'),
        herdId: herd.id,
      });
    } else {
      const legacyBlocked = (herd.treatments ?? []).length;
      // Zone/pen detail must exist before a pen alert is published: a legacy
      // herd with no cohorts or individual roster raises no zone/pen briefing.
      const hasHerdDetail =
        herd.individuals !== undefined || herd.cohorts !== undefined;
      if (legacyBlocked > 0 && individuals.length === 0 && hasHerdDetail) {
        alerts.push({
          id: `WITHDRAWAL_ACTIVE:${herd.id}`,
          type: 'WITHDRAWAL_ACTIVE',
          severity: 'critical',
          message: `Withdrawal active on herd ${herd.id} (${legacyBlocked} treatment record(s)).`,
          causeChain: [
            'group-level treatment record present',
            'sale blocked with WITHDRAWAL_BLOCKED until ticks clear',
            'per-head isolation available when individuals are tracked',
          ],
          ...zoneAlertGuidance('WITHDRAWAL_ACTIVE'),
          herdId: herd.id,
        });
      }
    }
  }
  alerts.push(...zoneSoilAndSprayAdvisories(state));
  return alerts;
}

/** Reference N/P/K targets (kg/ha) used to read a zone soil quality band. */
const ZONE_SOIL_REFERENCE_KG_HA = {
  nitrogen: 95,
  phosphorus: 38,
  potassium: 200,
} as const;

/** Zone-soil quality 0..1: the Liebig minimum of the nutrient and pH channels. */
function zoneSoilQuality(soil: {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
}): number {
  const nutrient = Math.min(
    nutrientSufficiency(soil.nitrogenKgHa, ZONE_SOIL_REFERENCE_KG_HA.nitrogen),
    nutrientSufficiency(
      soil.phosphorusKgHa,
      ZONE_SOIL_REFERENCE_KG_HA.phosphorus,
    ),
    nutrientSufficiency(
      soil.potassiumKgHa,
      ZONE_SOIL_REFERENCE_KG_HA.potassium,
    ),
  );
  return Math.min(nutrient, phQualityFactor(soil.ph));
}

/**
 * Per-zone soil-quality and spray-rate advisories (F-09). The briefing only
 * reads a zone's own soil against the field mean and a zone's own crop-year
 * annual rate against the label ceiling, so a field whose zones match the
 * field mean raises no row.
 */
function zoneSoilAndSprayAdvisories(state: FarmState): ZoneAlert[] {
  const out: ZoneAlert[] = [];
  for (const field of state.fields) {
    const zones = (field.zones ?? []) as readonly {
      readonly id: string;
      readonly acres: number;
    }[];
    const zoneSoils = field.zoneSoils;
    if (zoneSoils !== undefined) {
      // Compare each zone against the acreage-weighted zone mean (the same
      // roll-up the NAV bucket prices), never against the field mean, so an
      // opening whose zones carry different soil test levels stays silent.
      let weightedQuality = 0;
      let totalAcres = 0;
      const qualities = new Map<string, number>();
      for (const zone of zones) {
        const soil = zoneSoils[zone.id];
        if (soil === undefined) continue;
        const quality = zoneSoilQuality(soil);
        qualities.set(zone.id, quality);
        if (!(zone.acres > 0)) continue;
        weightedQuality += quality * zone.acres;
        totalAcres += zone.acres;
      }
      const meanQuality = totalAcres > 0 ? weightedQuality / totalAcres : 0;
      for (const zone of zones) {
        const soil = zoneSoils[zone.id];
        const quality = qualities.get(zone.id);
        if (soil === undefined || quality === undefined) continue;
        if (!(meanQuality - quality >= 0.15)) continue;
        out.push({
          id: `ZONE_SOIL_ALERT:${field.id}:${zone.id}`,
          type: 'ZONE_SOIL_ALERT',
          severity: 'warn',
          message: `Zone ${zone.id} on ${field.id} soil quality ${Math.round(quality * 100)}% lags the zone mean ${Math.round(meanQuality * 100)}% (N ${Math.round(soil.nitrogenKgHa)}, P ${Math.round(soil.phosphorusKgHa)}, K ${Math.round(soil.potassiumKgHa)}, pH ${Math.round(soil.ph * 10) / 10}).`,
          causeChain: [
            `zone ${zone.id} soil quality ${Math.round(quality * 100)}%`,
            `field ${field.id} acreage-weighted zone mean ${Math.round(meanQuality * 100)}%`,
            'zone soil truth overrides the field mean for this zone',
          ],
          ...zoneAlertGuidance('ZONE_SOIL_ALERT'),
          zoneId: zone.id,
          fieldId: field.id,
        });
      }
    }
    const zoneSpray = field.zoneSpray ?? {};
    for (const zone of zones) {
      const plot = zoneSpray[zone.id];
      if (plot === undefined) continue;
      if (plot.sprayRateYearIndex !== state.clock.yearIndex) continue;
      for (const [productId, applied] of Object.entries(
        plot.sprayRateByProduct ?? {},
      )) {
        const label = CROP_PROTECTION_LABELS[productId];
        const maxRate = label?.annualMaxRateLbPerAcre ?? label?.maxRateLPerAcre;
        if (maxRate === undefined || !(maxRate > 0)) continue;
        if (!(applied > maxRate)) continue;
        out.push({
          id: `ZONE_SPRAY_RATE_ALERT:${field.id}:${zone.id}:${productId}`,
          type: 'ZONE_SPRAY_RATE_ALERT',
          severity: applied >= maxRate * 1.2 ? 'critical' : 'warn',
          message: `Zone ${zone.id} on ${field.id} has applied ${Math.round(applied * 100) / 100} L/ac of ${productId} this crop year against the ${maxRate} L/ac annual label ceiling.`,
          causeChain: [
            `zone ${zone.id} crop-year ${state.clock.yearIndex} rate ${Math.round(applied * 100) / 100} L/ac`,
            `label annual ceiling ${maxRate} L/ac for ${productId}`,
            'further sprays on this zone book as LABEL_VIOLATION when strict',
          ],
          ...zoneAlertGuidance('ZONE_SPRAY_RATE_ALERT'),
          zoneId: zone.id,
          fieldId: field.id,
        });
      }
    }
  }
  return out;
}

/** Sensor scoping note: sensors improve only covered zones and cells. */
export function sensorScopeNote(
  sensors: readonly { readonly fieldId: string | null }[] | undefined,
  fieldId: string,
  zoneId?: string,
): {
  readonly scoped: boolean;
  readonly note: string;
} {
  const list = sensors ?? [];
  if (list.length === 0) {
    return {
      scoped: false,
      note: 'no sensors: reads carry full sampling noise; zone/cell detail unchanged',
    };
  }
  const covering = list.filter(
    (sensor) => sensor.fieldId === null || sensor.fieldId === fieldId,
  );
  if (covering.length === 0) {
    return {
      scoped: false,
      note: `no sensor covers ${fieldId}${zoneId === undefined ? '' : `/${zoneId}`}: full noise applies`,
    };
  }
  return {
    scoped: true,
    note: `sensor-covered ${fieldId}${zoneId === undefined ? '' : `/${zoneId}`}: noise tightened on covered zones/cells only; uncovered zones keep full noise; raw RNG never exposed`,
  };
}
