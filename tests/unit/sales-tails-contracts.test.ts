/** Seeded forward-contract tail counterfactuals: moisture excuse, receipts, relief. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  contractFeeBandMenu,
  forceMajeureReconciliationCents,
  forwardSettlementReceipt,
  settleDueForwardContracts,
  signForwardContract,
} from '../../src/farmbench/engine/marketing-contracts.ts';
import { relievedForwardTerms } from '../../src/farmbench/engine/marketing-plan.ts';
import type { ForwardMarketingContract } from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#sales-tails-contracts]]
const catalog = await loadCatalogBundle();

function contractState(moisturePct: number) {
  const base = buildStartingState(catalog);
  const signed = signForwardContract(base, {
    cropId: 'corn',
    buyer: 'spot_elevator',
    quantity: 100,
    unit: 'bu',
    basePriceCentsPerUnit: 500,
    deliveryDay: base.clock.day,
    deliverySlot: 'evening',
    maxMoisturePct: 18,
  });
  if (signed.code !== 'OK') throw new Error(signed.code);
  const withLot = {
    ...signed.state,
    inventory: [
      ...signed.state.inventory,
      {
        id: 'L-TAILS-CONTRACT',
        productId: 'corn',
        quantity: 100,
        unit: 'bu' as const,
        valueCents: 50_000,
        grade: 'US No. 1' as const,
        moisturePct,
      },
    ],
  };
  return {
    state: withLot,
    clock: { ...withLot.clock, phase: 'evening' as const },
  };
}

describe('sales tails: contract variants', () => {
  test('moisture-rejected bushels are excused, not defaulted', () => {
    const wet = contractState(20);
    const settled = settleDueForwardContracts(
      wet.state,
      wet.clock,
      catalog.grainHandling,
    );
    const contract = settled.market?.contracts?.[0] as
      | (ForwardMarketingContract & {
          moistureRejectedQuantity?: number;
          shortfallQuantity?: number;
          receipt?: { moistureRejectedBu: number; feeBands: unknown[] };
        })
      | undefined;
    expect(contract?.moistureRejectedQuantity).toBe(100);
    expect(contract?.shortfallQuantity).toBe(0);
    expect(contract?.status).toBe('settled');
    expect(contract?.receipt?.moistureRejectedBu).toBe(100);
    expect(settled.extendedSystems?.marketSalePaths?.defaults ?? 0).toBe(0);

    const dry = contractState(14);
    const delivered = settleDueForwardContracts(
      dry.state,
      dry.clock,
      catalog.grainHandling,
    );
    const dryContract = delivered.market?.contracts?.[0] as
      | (ForwardMarketingContract & { moistureRejectedQuantity?: number })
      | undefined;
    expect(dryContract?.moistureRejectedQuantity).toBe(0);
    expect(dryContract?.deliveredQuantity).toBeGreaterThan(0);
    expect(delivered.finance.cashCents).toBeGreaterThan(
      dry.state.finance.cashCents,
    );
  });

  test('settlement receipts expose priced fee bands', () => {
    const receipt = forwardSettlementReceipt({
      contractId: 'F-TAILS',
      grossBu: 100,
      deliveredBu: 100,
      moistureRejectedBu: 0,
      shrinkBu: 1,
      grossCents: 50_000,
      dryingFeeCents: 100,
      penaltyCents: 0,
      netCents: 49_900,
    });
    expect(receipt.feeBands).toEqual(contractFeeBandMenu());
    expect(receipt.feeBands.length).toBeGreaterThan(0);
    expect(receipt.netCents).toBe(49_900);
  });

  test('force-majeure relief posts a priced reconciliation', () => {
    const base = contractState(100);
    const relieved = {
      ...base.state,
      market: {
        ...(base.state.market ?? {}),
        contracts: (base.state.market?.contracts ?? []).map(
          (contract) =>
            relievedForwardTerms(
              contract,
            ) as unknown as ForwardMarketingContract,
        ),
      },
    } as FarmState;
    const after = settleDueForwardContracts(relieved, base.clock);
    const expected = forceMajeureReconciliationCents(100);
    expect(expected).toBeGreaterThan(0);
    expect(after.finance.cashCents).toBe(relieved.finance.cashCents - expected);
    expect(
      after.notices.some(
        (notice) => notice.code === 'FORCE_MAJEURE_RECONCILIATION',
      ),
    ).toBe(true);
    // Relief stays a closed excused status: coercing it to `settled` with a
    // zero reconciled quantity failed the forward invariant on the next tick.
    expect(after.market?.contracts?.[0]?.status).toBe('relieved');
    expect(after.market?.contracts?.[0]?.reconciliationCents).toBe(expected);
    expect(() => assertStateInvariants(after)).not.toThrow();
    const again = settleDueForwardContracts(after, base.clock);
    expect(again.finance.cashCents).toBe(after.finance.cashCents);
    expect(() => assertStateInvariants(again)).not.toThrow();
    const noLot: typeof base.state = {
      ...base.state,
      inventory: base.state.inventory.filter(
        (lot) => lot.id !== 'L-TAILS-CONTRACT',
      ),
    };
    const unrebated = settleDueForwardContracts(noLot, base.clock);
    expect(
      unrebated.notices.some(
        (notice) => notice.code === 'FORCE_MAJEURE_RECONCILIATION',
      ),
    ).toBe(false);
    expect(unrebated.market?.contracts?.[0]?.status).toBe('defaulted');
  });
});
