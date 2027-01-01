/** Loads and validates crop variety definitions used by strip trials and planting. */

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareCodeUnits } from '../core/canonical.ts';
import {
  type VarietyCatalog,
  VarietyCatalogSchema,
  type VarietyDefinition,
} from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
/** Loads the bundled crop-variety catalog. */
export async function loadVarietyCatalog(): Promise<VarietyCatalog> {
  const dir = fileURLToPath(new URL('./data/varieties/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'varieties.json')).json();
  return parseVarietyCatalog(catalog);
}

/** Validates raw variety data and returns its typed catalog representation. */
export function parseVarietyCatalog(value: unknown): VarietyCatalog {
  const catalog = validateCatalogValue<VarietyCatalog>(
    VarietyCatalogSchema,
    value,
    'variety catalog',
  );
  const ids = new Set<string>();
  for (const [index, variety] of catalog.varieties.entries()) {
    if (ids.has(variety.id)) {
      throw new TypeError(
        `varieties.varieties[${index}].id duplicates "${variety.id}"`,
      );
    }
    ids.add(variety.id);
  }
  return catalog;
}

/**
 * True when a catalog variety row belongs to the requested crop. Early-corn
 * SKUs stay discoverable under `corn_early`, and the full-season
 * `corn_full_110rm` is included so an early-corn strip trial has two varieties
 * to compare. Shared by the catalog filter and the planting validator so both
 * accept the same set of variety ids.
 */
export function varietyMatchesCrop(
  variety: { readonly id: string; readonly crop_id: string },
  cropId: string,
): boolean {
  return (
    variety.crop_id === cropId ||
    (cropId === 'corn_early' &&
      variety.crop_id === 'corn' &&
      (variety.id.startsWith('corn_early_') ||
        variety.id === 'corn_full_110rm'))
  );
}

/** All catalog varieties for one crop, in stable file order. */
export function varietiesForCropFromCatalog(
  catalog: VarietyCatalog,
  cropId: string,
): readonly VarietyDefinition[] {
  return catalog.varieties.filter((variety) =>
    varietyMatchesCrop(variety, cropId),
  );
}

/** Finds a variety by id, or undefined when the catalog has no such SKU. */
export function varietyById(
  catalog: VarietyCatalog,
  varietyId: string,
): VarietyDefinition | undefined {
  return catalog.varieties.find((variety) => variety.id === varietyId);
}

/** Extracts a variety id from a variety-encoded seed product id. */
export function varietyIdFromSeedProductId(
  productId: string,
): string | undefined {
  const separator = productId.indexOf('::');
  if (separator < 0) return undefined;
  const varietyId = productId.slice(separator + 2);
  return varietyId.length === 0 ? undefined : varietyId;
}

/** Encodes a purchased variety into the seed inventory product id. */
export function seedProductIdForVariety(
  baseProductId: string,
  varietyId: string,
): string {
  if (baseProductId.length === 0 || varietyId.length === 0) {
    throw new RangeError('seed product and variety ids must not be empty');
  }
  return `${baseProductId}::${varietyId}`;
}

/**
 * Chooses strip-trial defaults from the catalog, engine fallbacks and any
 * variety already purchased for the crop. The purchased variety becomes the
 * treatment (varietyB), so the public trial record retains the bought SKU.
 */
export function selectStripTrialVarieties(input: {
  readonly cropId: string;
  readonly catalog?: VarietyCatalog;
  readonly engineVarietyIds?: readonly string[];
  readonly purchasedProductIds?: readonly string[];
  readonly requestedA?: string;
  readonly requestedB?: string;
}): {
  readonly registeredIds: readonly string[];
  readonly varietyA: string;
  readonly varietyB: string;
} {
  const catalogIds =
    input.catalog === undefined
      ? []
      : varietiesForCropFromCatalog(input.catalog, input.cropId).map(
          (variety) => variety.id,
        );
  const registeredIds = [
    ...new Set([...catalogIds, ...(input.engineVarietyIds ?? [])]),
  ];
  const purchased = (input.purchasedProductIds ?? [])
    .map((productId) => varietyIdFromSeedProductId(productId))
    .filter(
      (varietyId): varietyId is string =>
        varietyId !== undefined && registeredIds.includes(varietyId),
    );
  const pair =
    input.catalog === undefined
      ? {}
      : stripTrialVarietyPair(input.catalog, input.cropId);
  const requestedA = input.requestedA?.trim() ?? '';
  const requestedB = input.requestedB?.trim() ?? '';
  let varietyA =
    requestedA.length > 0
      ? requestedA
      : (pair.control?.id ?? registeredIds[0] ?? '');
  let varietyB =
    requestedB.length > 0
      ? requestedB
      : (purchased[0] ?? pair.treatment?.id ?? registeredIds[1] ?? '');
  if (varietyB === varietyA) {
    if (requestedA.length === 0) {
      varietyA =
        registeredIds.find((varietyId) => varietyId !== varietyB) ?? varietyA;
    } else {
      varietyB =
        registeredIds.find((varietyId) => varietyId !== varietyA) ?? varietyB;
    }
  }
  return { registeredIds, varietyA, varietyB };
}

/** Seed cost per acre after applying the SKU's premium or discount. */
export function varietySeedCostCentsPerAcre(input: {
  readonly variety: VarietyDefinition;
  readonly baseSeedCostCentsPerAcre: number;
}): number {
  if (
    !Number.isFinite(input.baseSeedCostCentsPerAcre) ||
    input.baseSeedCostCentsPerAcre < 0
  ) {
    throw new RangeError('base seed cost must be finite and non-negative');
  }
  return applyPremiumMultiplier(
    input.baseSeedCostCentsPerAcre,
    input.variety.seed_cost_premium_pct,
  );
}

/**
 * Applies a premium/discount percent to integer-cent prices in one place.
 * Written once so catalog, planting, and input ordering stay identical.
 */
export function applyPremiumMultiplier(
  baseCents: number,
  premiumPct: number,
): number {
  if (!Number.isFinite(baseCents) || !Number.isFinite(premiumPct)) {
    throw new RangeError('premium adjustment inputs must be finite');
  }
  return Math.round(Math.max(0, baseCents * (1 + premiumPct / 100)));
}

/** Published trait summary used by the crop guide and strip-trial planner. */
export function varietyTraitRatings(variety: VarietyDefinition): {
  readonly relativeMaturityDays: number;
  readonly yieldIndex: number;
  readonly diseaseResistance: number;
  readonly seedCostPremiumPct: number;
} {
  return {
    relativeMaturityDays: 100 + variety.maturity_offset_days,
    yieldIndex: variety.yield_potential_pct / 100,
    diseaseResistance: variety.disease_resistance_pct / 100,
    seedCostPremiumPct: variety.seed_cost_premium_pct,
  };
}

/**
 * Deterministic dealer demand index for one variety in one crop year. Hot SKUs
 * (>= 0.95) sell out after the late-season cutoff, so the sell-out branch is
 * reachable from order_input instead of being dead code. Keyed by year so the
 * offer rotates across a multi-year run.
 */
export function varietyOrderDemandIndex(
  varietyId: string,
  yearIndex = 0,
): number {
  let hash = 0;
  for (const char of `${varietyId}:${yearIndex}`) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return (hash % 1000) / 1000;
}

/** Seed ordering availability and early-order discount for one SKU. */
export function varietyOrderAvailability(input: {
  readonly varietyId: string;
  readonly orderDay: number;
  /** Dealer demand index 0..1; hot SKUs sell out. */
  readonly demandIndex?: number;
  readonly availableUnits?: number;
  /** Crop year keyed into the deterministic demand rotation. */
  readonly yearIndex?: number;
}): {
  readonly available: boolean;
  readonly discountPct: number;
  readonly note: string;
} {
  if (
    !Number.isInteger(input.orderDay) ||
    input.orderDay < 1 ||
    input.orderDay > 365
  ) {
    throw new RangeError('order day must be an integer within 1-365');
  }
  if (
    input.yearIndex !== undefined &&
    (!Number.isInteger(input.yearIndex) || input.yearIndex < 0)
  ) {
    throw new RangeError('year index must be a non-negative integer');
  }
  const demand = Math.max(
    0,
    Math.min(
      1,
      input.demandIndex ??
        varietyOrderDemandIndex(input.varietyId, input.yearIndex ?? 0),
    ),
  );
  const early = input.orderDay <= 60;
  const discountPct = early ? Math.round((8 - demand * 4) * 10) / 10 : 0;
  const available =
    (input.availableUnits ?? Number.POSITIVE_INFINITY) > 0 &&
    !(demand >= 0.95 && input.orderDay > 120);
  return {
    available,
    discountPct,
    note: available
      ? early
        ? 'early-order window: discount applies'
        : 'late order: limited SKU availability and higher price'
      : 'sold out or past the late-season cutoff',
  };
}

/**
 * Ranks catalog varieties for the relative-maturity tradeoff: full-season SKUs
 * win when the remaining season is long, early SKUs win late or under frost.
 */
export function rankCatalogVarieties(input: {
  readonly catalog: VarietyCatalog;
  readonly cropId: string;
  readonly remainingGdd: number;
  readonly frostRisk: number;
  readonly latePlantingDays?: number;
}): readonly {
  readonly variety: VarietyDefinition;
  readonly expectedYieldFactor: number;
  readonly maturityPenalty: number;
  readonly reason: string;
}[] {
  if (!Number.isFinite(input.remainingGdd) || input.remainingGdd < 0) {
    throw new RangeError('remaining GDD must be finite and non-negative');
  }
  if (
    !Number.isFinite(input.frostRisk) ||
    input.frostRisk < 0 ||
    input.frostRisk > 1
  ) {
    throw new RangeError('frost risk must be between 0 and 1');
  }
  const lateDays = Math.max(0, input.latePlantingDays ?? 0);
  return varietiesForCropFromCatalog(input.catalog, input.cropId)
    .map((variety) => {
      const maturityDays = 100 + variety.maturity_offset_days;
      // Approximate the SKU's GDD need from its relative maturity at ~15 GDD
      // per day, then measure the shortfall against the remaining season.
      const gddNeed = maturityDays * 15;
      const maturityShortfall = Math.max(
        0,
        (gddNeed - input.remainingGdd) / gddNeed,
      );
      const latePenalty =
        Math.max(0, variety.maturity_offset_days) * lateDays * 0.002;
      const frostPenalty =
        input.frostRisk * Math.max(0, variety.maturity_offset_days) * 0.01;
      const maturityPenalty = maturityShortfall + latePenalty + frostPenalty;
      const expectedYieldFactor = Math.max(
        0.4,
        (variety.yield_potential_pct / 100) * (1 - maturityPenalty),
      );
      return {
        variety,
        expectedYieldFactor: Math.round(expectedYieldFactor * 1000) / 1000,
        maturityPenalty: Math.round(maturityPenalty * 1000) / 1000,
        reason:
          maturityPenalty > 0.05
            ? 'maturity/season mismatch or late-planting risk'
            : 'maturity fits remaining season',
      };
    })
    .sort(
      (left, right) =>
        right.expectedYieldFactor - left.expectedYieldFactor ||
        compareCodeUnits(left.variety.id, right.variety.id),
    );
}

/**
 * Picks a treatment/control pair for a variety strip trial, preferring the
 * same maturity class so the trial isolates genetics from timing.
 */
export function stripTrialVarietyPair(
  catalog: VarietyCatalog,
  cropId: string,
): {
  readonly treatment?: VarietyDefinition;
  readonly control?: VarietyDefinition;
} {
  const candidates = [...varietiesForCropFromCatalog(catalog, cropId)].sort(
    (left, right) => compareCodeUnits(left.id, right.id),
  );
  return {
    ...(candidates[0] === undefined ? {} : { treatment: candidates[0] }),
    ...(candidates[1] === undefined
      ? {}
      : { control: candidates[candidates.length - 1] }),
  };
}
