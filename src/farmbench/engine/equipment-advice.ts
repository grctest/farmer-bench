/**
 * Dealer equipment recommendations derived from catalog stock and published
 * advice quality. The advice read only publishes a recommendation; a separate
 * buy_machine call is always required to create an asset or post cash.
 */
// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
import { uniform } from '../core/rng.ts';
import { adviceSource } from './info-network.ts';
import type { EquipmentAdviceRecommendation } from './info-state.ts';

/** Catalog shape the recommendation needs; prices stay in cents. */
export interface EquipmentAdviceCatalogRow {
  readonly id: string;
  readonly purchase_price_cents: number;
  readonly used_price_cents?: number | null;
  readonly lead_time_days?: number;
  readonly capabilities?: readonly string[];
}

/** Inputs to one dealer equipment recommendation. */
export interface DealerEquipmentAdviceInput {
  readonly sourceId: string;
  readonly bias: number;
  readonly accuracy: number;
  readonly fidelity: number;
  readonly machines: readonly EquipmentAdviceCatalogRow[];
  readonly seed?: string;
}

/**
 * Builds a dealer-stocked new/used recommendation from published source bias
 * and the realized fidelity of the read.
 *
 * Purpose: `get_advice(topic:'equipment')` can point at a real catalog machine
 * without minting one; `buy_machine` consumes the persisted recommendation id.
 * Owner: equipment-advice domain. Sync: equipment ids must come from the loaded
 * catalog, and `enablingTool` must stay the registered purchase tool.
 */
export function dealerEquipmentRecommendation(
  input: DealerEquipmentAdviceInput,
): EquipmentAdviceRecommendation | null {
  if (input.machines.length === 0 || input.sourceId !== 'equipment_dealer') {
    return null;
  }
  const source = adviceSource(input.sourceId);
  if (source.kind !== 'dealer') return null;
  for (const value of [input.bias, input.accuracy, input.fidelity]) {
    if (!Number.isFinite(value)) {
      throw new RangeError('advice quality inputs must be finite');
    }
  }
  const quality = Math.max(
    0,
    Math.min(
      1,
      input.accuracy * input.fidelity * (1 - Math.max(0, input.bias)),
    ),
  );
  const newOdds = Math.max(
    0.05,
    Math.min(0.95, 0.5 + (input.bias - 0.15) + (input.accuracy - 0.6)),
  );
  const draw = uniform(
    input.seed ?? 'farmbench',
    'advice',
    1,
    `dealer-new:${input.sourceId}`,
    0,
  );
  const preferredNew = draw < newOdds;
  const stock = [...input.machines]
    .filter((machine) =>
      preferredNew
        ? Number.isFinite(machine.purchase_price_cents)
        : Number.isFinite(machine.used_price_cents ?? Number.NaN),
    )
    .sort(
      (left, right) => right.purchase_price_cents - left.purchase_price_cents,
    );
  if (stock.length === 0) return null;
  const index = Math.min(
    stock.length - 1,
    Math.floor(((1 - quality) * stock.length) / 2),
  );
  const chosen = stock[index] ?? stock[0];
  if (chosen === undefined) return null;
  return {
    equipmentId: chosen.id,
    newOrUsed: preferredNew ? 'new' : 'used',
    confidence: Math.round(quality * 100) / 100,
    enablingTool: 'buy_machine',
  };
}
