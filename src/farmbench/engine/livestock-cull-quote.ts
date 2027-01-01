/** Shared live-head cull quote: one state-derived price for every cull outlet. */
import type { GeneticsCatalog } from '../catalog/schemas.ts';
import {
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from './livestock-breeding.ts';
import {
  cullClassForHerd,
  effectiveHerdWeightKg,
} from './livestock-cohorts.ts';
import { geneticsAdjustedHeadPriceCents } from './livestock-genetics.ts';
import { herdLamenessScoreForState } from './livestock-husbandry.ts';
import { carcassWeightLb } from './livestock-processing.ts';
import { CULL_CLASS_MULTIPLIER, cullPriceCurve } from './livestock-ration.ts';
import { procedureAdjustedSaleCents } from './livestock-sale-gate.ts';
import { procedureSaleMultiplier } from './livestock-welfare.ts';
import type { FarmState, HerdState } from './state/types.ts';

/**
 * Deterministic replay key for one live-head settlement. Derived from persisted
 * herd state (id, crop date, prior sale rows) so a retried or duplicated sale
 * posts the same ticket instead of crediting cash twice.
 */
export function cullSettlementTicketId(
  state: FarmState,
  herd: HerdState,
): string {
  const priorSales = (herd.movements ?? []).filter(
    (movement) => movement.kind === 'sale',
  ).length;
  return `CULL-${herd.id}-${state.clock.yearIndex}-${state.clock.day}-${priorSales + 1}`;
}

/** Cull-class discount table shared by the quote and caller-class validation. */
export const CULL_CLASS_DISCOUNT: Readonly<Record<string, number>> =
  CULL_CLASS_MULTIPLIER;

/** State-derived cull quote before any outlet-specific welfare or fees. */
export interface CullQuote {
  readonly cullClass: string;
  readonly monthsLate: number;
  readonly reason: string;
  /** Listed live-head value before the cull-class curve. */
  readonly listedPriceCentsPerHead: number;
  /** Class-curve price after the shared procedure adjustment. */
  readonly priceCentsPerHead: number;
  readonly carcassLb?: number;
}

function listedPriceCentsPerHead(
  state: FarmState,
  herd: HerdState,
  geneticsCatalog: GeneticsCatalog | undefined,
  animalIds: readonly string[] | undefined,
): number {
  const effectiveWeightKg = effectiveHerdWeightKg(herd);
  const priceInput = {
    speciesId: herd.speciesId,
    ...(effectiveWeightKg === undefined
      ? {}
      : { avgWeightKg: effectiveWeightKg }),
    ...(herd.conditionScore === undefined
      ? {}
      : { conditionScore: herd.conditionScore }),
  };
  const applyGenetics = (baseCentsPerHead: number): number =>
    geneticsAdjustedHeadPriceCents(
      baseCentsPerHead,
      state.genetics?.records ?? [],
      geneticsCatalog,
      herd.speciesId,
    );
  if (animalIds === undefined || animalIds.length === 0) {
    return applyGenetics(defaultCullPriceCentsPerHead(priceInput));
  }
  const individuals = new Map(
    (herd.individuals ?? []).map((animal) => [animal.id, animal]),
  );
  const fallbackWeightKg =
    effectiveWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId];
  let totalWeightKg = 0;
  for (const id of animalIds) {
    const weightKg = individuals.get(id)?.weightKg;
    if (
      typeof weightKg === 'number' &&
      Number.isFinite(weightKg) &&
      weightKg > 0
    ) {
      totalWeightKg += weightKg;
    } else if (
      typeof fallbackWeightKg === 'number' &&
      Number.isFinite(fallbackWeightKg) &&
      fallbackWeightKg > 0
    ) {
      totalWeightKg += fallbackWeightKg;
    } else {
      return applyGenetics(defaultCullPriceCentsPerHead(priceInput));
    }
  }
  return applyGenetics(
    defaultCullPriceCentsPerHead({
      ...priceInput,
      avgWeightKg: totalWeightKg / animalIds.length,
    }),
  );
}

/**
 * One engine authority for the cull-class quote. Every live-head outlet reads
 * this so a state `dairy_cow` class discounts the same on `cull_livestock`,
 * `manage_livestock action=sell`, processing and the observation slice.
 */
export function cullQuoteForHerdState(
  state: FarmState,
  herd: HerdState,
  options: {
    readonly animalIds?: readonly string[];
    readonly geneticsCatalog?: GeneticsCatalog;
    readonly spentHenPriceCents?: number;
  } = {},
): CullQuote {
  const listed = listedPriceCentsPerHead(
    state,
    herd,
    options.geneticsCatalog,
    options.animalIds,
  );
  const assessment = cullClassForHerd(herd, {
    lamenessScore: herdLamenessScoreForState(state, herd),
  });
  const curve = cullPriceCurve({
    cullClass: assessment.cullClass,
    basePriceCentsPerHead: Math.max(0, listed),
    monthsLate: assessment.monthsLate,
  });
  const catalogFloor =
    assessment.cullClass === 'spent_hen'
      ? (options.spentHenPriceCents ?? 0)
      : 0;
  const settled =
    curve.cullClass === 'prime'
      ? listed
      : Math.max(curve.priceCentsPerHead, catalogFloor);
  const liveWeightKg =
    effectiveHerdWeightKg(herd) ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 0;
  return {
    cullClass: curve.cullClass,
    monthsLate: assessment.monthsLate,
    reason: assessment.reason,
    listedPriceCentsPerHead: listed,
    priceCentsPerHead: procedureAdjustedSaleCents(
      settled,
      procedureSaleMultiplier(herd.procedures, state.clock.day),
    ),
    ...(liveWeightKg > 0
      ? {
          carcassLb:
            Math.round(carcassWeightLb(herd.speciesId, liveWeightKg) * 10) / 10,
        }
      : {}),
  };
}
