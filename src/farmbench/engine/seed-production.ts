/**
 * Certified seed production: conditioning a harvested crop grown from an
 * approved seed SKU into a sellable certified seed lot, plus the exit gate
 * and state-derived seed price. Purpose: seed-lot revenue settles from the
 * persisted seed identity rather than an ordinary grain default.
 * Owner: seed-production. Sync: reads the seed chain snapshot from
 * specialty-identity and the signed specialty contract seam.
 */

import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import { seedProductionContractCents } from './parcel-transfers.ts';
import { SPECIALTY_PROGRAMME_TERMS } from './specialty-contracts.ts';
import { seedChainForLot } from './specialty-identity.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

/** Conditioning cost per harvested unit, in cents. */
export const SEED_CONDITIONING_CENTS_PER_UNIT = 5;

/** Minimum purity for a saleable certified seed lot. */
export const SEED_SALE_MIN_PURITY = 0.9;

/** Minimum germination percent for a saleable certified seed lot. */
export const SEED_SALE_MIN_GERMINATION_PCT = 90;

/** Share at or above which a contaminated seed lot must be disposed, not sold. */
export const SEED_DISPOSAL_CONTAMINATION_SHARE = 1;

export interface SeedLotExitGate {
  readonly ok: boolean;
  readonly code:
    | 'OK'
    | 'SEED_DISPOSAL'
    | 'SEED_NOT_CERTIFIED'
    | 'SEED_QUALITY_SHORTFALL'
    | 'LICENSE_REQUIRED';
  readonly reason: string;
  readonly enablingTool?: string;
}

/** Exit gate for selling a conditioned seed lot. */
export function seedLotExitGate(lot: InventoryLotState): SeedLotExitGate {
  if (
    (lot.seedLot?.contamination?.sharePct ?? 0) >=
    SEED_DISPOSAL_CONTAMINATION_SHARE
  ) {
    return {
      ok: false,
      code: 'SEED_DISPOSAL',
      reason: 'seed lot is fully contaminated and must be disposed, not sold',
      enablingTool: 'dispose_expired_finished_good',
    };
  }
  if (
    lot.productId === 'seed' ||
    lot.productId.startsWith('seed-') ||
    lot.productId.endsWith('_seed')
  ) {
    return {
      ok: false,
      code: 'SEED_NOT_CERTIFIED',
      reason:
        'purchased input seed is not a produced seed lot; plant it and condition the harvest',
      enablingTool: 'plant_field',
    };
  }
  if (
    lot.seedLot?.certified !== true ||
    lot.specialtyIdentity?.seedProductionContractId === undefined
  ) {
    return {
      ok: false,
      code: 'SEED_NOT_CERTIFIED',
      reason: 'seed lot must be conditioned and certified before sale',
      enablingTool: 'condition_seed_lot',
    };
  }
  if (lot.seedLot.traitLicensed === false) {
    return {
      ok: false,
      code: 'LICENSE_REQUIRED',
      reason: 'saved patented trait seed is licence-blocked',
      enablingTool: 'relicense_seed',
    };
  }
  const purity = lot.seedLot.purity ?? 0;
  if (!Number.isFinite(purity) || purity < SEED_SALE_MIN_PURITY) {
    return {
      ok: false,
      code: 'SEED_QUALITY_SHORTFALL',
      reason: `seed purity ${purity} is below the ${SEED_SALE_MIN_PURITY} sale floor`,
    };
  }
  const germinationPct = lot.seedLot.germinationPct ?? 0;
  if (
    !Number.isFinite(germinationPct) ||
    germinationPct < SEED_SALE_MIN_GERMINATION_PCT
  ) {
    return {
      ok: false,
      code: 'SEED_QUALITY_SHORTFALL',
      reason: `seed germination ${germinationPct}% is below the ${SEED_SALE_MIN_GERMINATION_PCT}% sale floor`,
    };
  }
  return { ok: true, code: 'OK', reason: '' };
}

/**
 * Condition a harvested lot grown from an approved seed SKU into a certified
 * seed lot. The identity evidence comes from the planted seed-chain snapshot,
 * so a fully consumed seed order still conditions correctly.
 */
export function conditionSeedLot(
  state: FarmState,
  lotId: string,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly costCents: number;
      readonly lotId: string;
      readonly alreadyConditioned: boolean;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    } {
  const index = state.inventory.findIndex(
    (candidate) => candidate.id === lotId,
  );
  const lot = state.inventory[index];
  if (lot === undefined) {
    return { ok: false, code: 'UNKNOWN_LOT', data: { lotId } };
  }
  if (lot.seedLot?.certified === true) {
    return {
      ok: true,
      state,
      costCents: 0,
      lotId,
      alreadyConditioned: true,
    };
  }
  const chain = seedChainForLot(state, lot);
  const sourceSeed = chain.seedLot;
  const seedLotState = sourceSeed?.seedLot;
  const approvedSkuId =
    sourceSeed?.specialtyIdentity?.approvedSkuId ?? sourceSeed?.productId;
  if (
    sourceSeed === undefined ||
    seedLotState === undefined ||
    seedLotState.certified !== true ||
    approvedSkuId === undefined ||
    !approvedSkuId.startsWith('seed-')
  ) {
    return {
      ok: false,
      code: 'SEED_IDENTITY_REQUIRED',
      data: {
        lotId,
        reason:
          'conditioning requires a crop grown from a certified, approved seed SKU',
        enablingTool: 'order_input',
      },
    };
  }
  const contracts =
    state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [];
  const contract = contracts.find((candidate) => {
    if (candidate.status !== 'signed') return false;
    const terms = SPECIALTY_PROGRAMME_TERMS.find(
      (entry) => entry.programmeId === candidate.programmeId,
    );
    return (
      terms?.approvedSkuIds.includes(approvedSkuId.split('::')[0]) === true
    );
  });
  if (contract === undefined) {
    return {
      ok: false,
      code: 'SEED_PROGRAMME_REQUIRED',
      data: {
        lotId,
        approvedSkuId,
        reason:
          'certified seed conditioning requires a signed specialty contract for the planted SKU',
        enablingTool: 'sign_specialty_contract',
      },
    };
  }
  const costCents = Math.max(
    1,
    Math.round(lot.quantity * SEED_CONDITIONING_CENTS_PER_UNIT),
  );
  if (costCents > state.finance.cashCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        lotId,
        costCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Seed conditioning: ${lotId}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const conditioned: InventoryLotState = {
    ...lot,
    seedLot: {
      lotKey: `SEED-${lot.id}-${clock.yearIndex}-${clock.day}`,
      purity: seedLotState.purity ?? 0.99,
      germinationPct: seedLotState.germinationPct ?? 96,
      germTestYearIndex: clock.yearIndex,
      germTestDay: clock.day,
      vigor: seedLotState.vigor ?? 0.92,
      harvestYear: clock.yearIndex,
      storageCondition: 'climate_controlled',
      certified: true,
      traitLicensed: seedLotState.traitLicensed !== false,
      ...(seedLotState.contamination === undefined
        ? {}
        : { contamination: seedLotState.contamination }),
    },
    specialtyIdentity: {
      ...(lot.specialtyIdentity ?? {}),
      approvedSkuId,
      programmeId: contract.programmeId,
      seedProductionContractId: contract.id,
      stewardshipAuditPassed: true,
    },
  };
  const inventory = [...state.inventory];
  inventory[index] = conditioned;
  return {
    ok: true,
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    costCents,
    lotId,
    alreadyConditioned: false,
  };
}

/** State-derived certified-seed sale price per lot unit. */
export function seedSalePriceCentsPerUnit(
  state: FarmState,
  lot: InventoryLotState,
): number {
  const market = state.market ?? createMarketState();
  const commodityPrice = marketPrice(market, marketCrop(lot.productId));
  const fallback =
    lot.quantity > 0 ? Math.round(lot.valueCents / lot.quantity) : 0;
  const base = commodityPrice ?? fallback;
  if (!Number.isFinite(base) || base <= 0) return 0;
  return seedProductionContractCents(base);
}
