// @lat: [[tool-domains#Tool domains#Registry groups]]
/**
 * One lot-settlement guard shared by every secondary sell / settle / donate /
 * processing outlet in the tool layer.
 *
 * Purpose: a lot cannot leave the farm through an auxiliary outlet by skipping
 * a check the primary spot/elevator path enforces. The guard composes the
 * existing engine authorities (food-safety hold, graded-lot hold/expiry,
 * byproduct non-sale, lien release and contract-review consent) so each outlet
 * reports the same registered code for the same persisted fact. It is a pure
 * read: it refuses, never mutates state and never accepts caller economics.
 *
 * Owner: tools settlement guard. Sync: every code returned here is registered
 * in `tool-codes.ts`; adding a new authority means adding its code there too.
 */

import { contractReviewBlock } from '../engine/consultation.ts';
import { byproductSaleGate } from '../engine/diversified-enterprises.ts';
import { lienSaleGuard } from '../engine/lender.ts';
import { lotFoodSafetyBlock } from '../engine/livestock-sale-gate.ts';
import type { FarmState, InventoryLotState } from '../engine/state/types.ts';
import { gradedLotSaleGate } from '../engine/value-added-processing.ts';

/** Structured refusal shared by every outlet that consumes a lot. */
export interface LotSettlementBlock {
  readonly code: string;
  readonly lotId?: string;
  readonly reason?: string;
  readonly assay?: 'safe' | 'suspect' | 'contaminated';
  readonly enablingTool?: string;
}

/** Which authorities an outlet applies; defaults favour fail-closed. */
export interface LotSettlementGuardInput {
  readonly state: FarmState;
  readonly lots: readonly InventoryLotState[];
  /** Food-safety quarantine / feed-safety assay hold (default true). */
  readonly foodSafety?: boolean;
  /** Graded-lot withdrawal / expiry hold (default true). */
  readonly graded?: boolean;
  /** Byproduct lots with no honest sale path (default true). */
  readonly byproduct?: boolean;
  /** Pledged-collateral lien release (default true). */
  readonly lien?: boolean;
  /** Paid contract-review consent (default false; primary paths opt in). */
  readonly consent?: boolean;
  /** Enabling tool for a food-safety hold; outlet-specific. */
  readonly holdEnablingTool?: string;
}

/**
 * Returns the first refusal for the supplied lots, or `null` when every
 * enabled authority allows the settlement. Check order is fixed: quarantine,
 * graded hold, byproduct, lien, consent.
 */
export function lotSettlementGuard(
  input: LotSettlementGuardInput,
): LotSettlementBlock | null {
  const { state, lots } = input;
  const applications = state.programsState?.applications ?? [];
  if (input.foodSafety !== false) {
    const hold = lotFoodSafetyBlock(lots);
    if (hold !== null) {
      return {
        ...hold,
        ...(input.holdEnablingTool === undefined
          ? {}
          : { enablingTool: input.holdEnablingTool }),
      };
    }
  }
  for (const lot of lots) {
    if (input.graded !== false) {
      const graded = gradedLotSaleGate(state, lot, state.clock);
      if (graded !== null) {
        return {
          code: graded,
          lotId: lot.id,
          reason: `graded-lot ${graded.toLowerCase().replaceAll('_', ' ')}`,
          ...(graded === 'WITHDRAWAL_ACTIVE'
            ? { enablingTool: 'get_food_safety_status' }
            : { enablingTool: 'process_harvest_lot' }),
        };
      }
    }
    if (input.byproduct !== false) {
      const gate = byproductSaleGate(lot.productId);
      if (!gate.sellable) {
        return {
          code: gate.code,
          lotId: lot.id,
          reason: gate.reason,
          ...(gate.enablingTool === undefined
            ? {}
            : { enablingTool: gate.enablingTool }),
        };
      }
    }
    if (input.lien !== false) {
      const lien = lienSaleGuard(applications, lot.id);
      if (!lien.allowed) {
        return {
          code: lien.code ?? 'SALE_REQUIRES_LIEN_RELEASE',
          lotId: lot.id,
          ...(lien.reason === undefined ? {} : { reason: lien.reason }),
          ...(lien.enablingTool === undefined
            ? {}
            : { enablingTool: lien.enablingTool }),
        };
      }
    }
  }
  if (input.consent === true) {
    const review = contractReviewBlock(state);
    if (review !== null) {
      return {
        code: review.code,
        reason: review.reason,
        enablingTool: review.enablingTool,
      };
    }
  }
  return null;
}
