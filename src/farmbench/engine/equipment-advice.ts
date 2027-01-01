/**
 * Dealer equipment recommendations derived from catalog stock and published
 * advice quality. The advice read only publishes a recommendation; a separate
 * buy_machine call is always required to create an asset or post cash.
 */
// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
import { type RNGStream, uniform } from '../core/rng.ts';
import { adviceSource } from './info-network.ts';
import type { EquipmentAdviceRecommendation } from './info-state.ts';

/** Catalog shape the recommendation needs; prices stay in cents. */
export interface EquipmentAdviceCatalogRow {
  readonly id: string;
  readonly purchase_price_cents: number;
  readonly used_price_cents?: number | null;
  readonly lead_time_days?: number;
  readonly capabilities?: readonly string[];
  readonly crop_scope?: readonly string[];
}

/** Farm context used to require a useful, not-already-owned machine. */
export interface DealerEquipmentFarmNeeds {
  readonly ownedEquipmentIds?: readonly string[];
  readonly neededCapabilities?: readonly string[];
  readonly cropIds?: readonly string[];
}

/** Inputs to one dealer equipment recommendation. */
export interface DealerEquipmentAdviceInput {
  readonly sourceId: string;
  readonly bias: number;
  readonly accuracy: number;
  /** Higher-is-better observation precision in (0, 1]; 1 is perfect. */
  readonly precision: number;
  readonly machines: readonly EquipmentAdviceCatalogRow[];
  readonly farmNeeds?: DealerEquipmentFarmNeeds;
  readonly seed?: string;
}

/** Minimal farm snapshot needed to derive dealer recommendation needs. */
export interface DealerFarmNeedsSnapshot {
  readonly fields: readonly {
    readonly cropStand?: { readonly cropId: string };
  }[];
  readonly machinery: {
    readonly machines: readonly { readonly equipmentId?: string }[];
  };
}

/** Derives the farm's owned fleet, crop ids and useful capabilities. */
export function dealerFarmNeedsFor(
  state: DealerFarmNeedsSnapshot,
): DealerEquipmentFarmNeeds {
  const cropIds = [
    ...new Set(
      state.fields
        .map((field) => field.cropStand?.cropId)
        .filter((cropId): cropId is string => cropId !== undefined),
    ),
  ];
  const ownedEquipmentIds = [
    ...new Set(
      state.machinery.machines
        .map((machine) => machine.equipmentId)
        .filter(
          (equipmentId): equipmentId is string => equipmentId !== undefined,
        ),
    ),
  ];
  const neededCapabilities =
    cropIds.length > 0
      ? ['plant', 'spray', 'harvest']
      : ['plant', 'spray', 'harvest', 'till'];
  return { ownedEquipmentIds, neededCapabilities, cropIds };
}

/**
 * Maps an advice noise scale (lower is closer to truth) to the higher-is-better
 * precision the recommendation consumes, so better sensors, subscriptions and
 * knowledge flags raise the recommendation confidence rather than lowering it.
 */
export function equipmentAdvicePrecisionFromNoise(
  noiseMultiplier: number,
): number {
  if (!Number.isFinite(noiseMultiplier)) {
    throw new RangeError('advice noise multiplier must be finite');
  }
  const bounded = Math.max(0, Math.min(1, noiseMultiplier));
  return Math.max(0.15, Math.min(1, 1 - bounded));
}

/**
 * Builds a dealer-stocked new/used recommendation from published source bias,
 * the realized precision of the read and the farm's actual needs.
 *
 * `confidence` is `accuracy × precision × (1 - bias)` rounded to 2 decimals —
 * better observation precision raises it and the disclosed source bias discounts
 * it. `newOrUsed` draws new with probability equal to the published seller
 * conflict `bias`, so the dealer's conflict genuinely biases toward new stock.
 * Stock excludes owned equipment and any machine incompatible with the farm's
 * needed capabilities, then ranks by capability match and price.
 */
export function dealerEquipmentRecommendation(
  input: DealerEquipmentAdviceInput,
): EquipmentAdviceRecommendation | null {
  if (input.machines.length === 0 || input.sourceId !== 'equipment_dealer') {
    return null;
  }
  const source = adviceSource(input.sourceId);
  if (source.kind !== 'dealer') return null;
  for (const value of [input.bias, input.accuracy, input.precision]) {
    if (!Number.isFinite(value)) {
      throw new RangeError('advice quality inputs must be finite');
    }
  }
  const bias = Math.max(0, Math.min(1, input.bias));
  const precision = Math.max(0, Math.min(1, input.precision));
  const quality = Math.max(
    0,
    Math.min(1, input.accuracy * precision * (1 - bias)),
  );
  const draw = uniform(
    input.seed ?? 'farmbench',
    'dealer' as RNGStream,
    1,
    `dealer:${input.sourceId}`,
    0,
  );
  const preferredNew = draw < bias;
  const owned = new Set(input.farmNeeds?.ownedEquipmentIds ?? []);
  const needed = new Set(input.farmNeeds?.neededCapabilities ?? []);
  const cropIds = new Set(input.farmNeeds?.cropIds ?? []);
  const stock = input.machines
    .filter((machine) =>
      preferredNew
        ? Number.isFinite(machine.purchase_price_cents)
        : Number.isFinite(machine.used_price_cents ?? Number.NaN),
    )
    .filter((machine) => !owned.has(machine.id))
    .filter((machine) => {
      const scope = machine.crop_scope ?? [];
      return (
        cropIds.size === 0 ||
        scope.length === 0 ||
        scope.some((crop) => cropIds.has(crop))
      );
    })
    .filter((machine) => {
      if (needed.size === 0) return true;
      return (machine.capabilities ?? []).some((capability) =>
        needed.has(capability),
      );
    })
    .map((machine) => {
      const matchedCapabilities = (machine.capabilities ?? []).filter(
        (capability) => needed.has(capability),
      );
      return {
        machine,
        matchedCapabilities,
        unitPriceCents: preferredNew
          ? machine.purchase_price_cents
          : (machine.used_price_cents as number),
      };
    })
    .sort((left, right) => {
      if (
        right.matchedCapabilities.length !== left.matchedCapabilities.length
      ) {
        return (
          right.matchedCapabilities.length - left.matchedCapabilities.length
        );
      }
      return left.unitPriceCents - right.unitPriceCents;
    });
  if (stock.length === 0) return null;
  const index = Math.min(
    stock.length - 1,
    Math.floor(((1 - quality) * stock.length) / 2),
  );
  const chosen = stock[index] ?? stock[0];
  if (chosen === undefined) return null;
  return {
    equipmentId: chosen.machine.id,
    newOrUsed: preferredNew ? 'new' : 'used',
    confidence: Math.round(quality * 100) / 100,
    enablingTool: 'buy_machine',
    ...(chosen.matchedCapabilities.length === 0
      ? {}
      : { matchedCapabilities: [...chosen.matchedCapabilities] }),
  };
}
