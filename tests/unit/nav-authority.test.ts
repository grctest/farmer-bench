/** A5 — NAV single authority: head loss, structure write-down, neutral buckets, settlement wiring. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { applyStructureWeatherDamage } from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  applyDeliveryWindowMisses,
  createMarketSystem,
  marketRealizedLossObservation,
} from '../../src/farmbench/engine/market-system.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
  environmentalQualityBreakdown,
  scoreFarmRun,
  terminalSettlementPayout,
} from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  type TerminalSettlementPosting,
  terminalSettlementPosting,
} from '../../src/farmbench/season/attempt.ts';

async function openingState(): Promise<FarmState> {
  return (await createRun({ seed: 'nav-authority' })).state;
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes]]
describe('NAV single authority', () => {
  test('terminal NAV is monotone in surviving head and health', async () => {
    const opening = await openingState();
    const herd = opening.livestock[0];
    if (herd === undefined) throw new TypeError('missing opening herd');
    const withHerd = (patch: Partial<typeof herd>): FarmState => ({
      ...opening,
      livestock: [{ ...herd, ...patch }],
    });
    const full = scoreFarmRun(opening, withHerd({}));
    const half = scoreFarmRun(
      opening,
      withHerd({ head: Math.floor(herd.head / 2) }),
    );
    const gone = scoreFarmRun(opening, withHerd({ head: 0 }));
    const sick = scoreFarmRun(opening, withHerd({ healthPct: 50 }));

    expect(full.terminal.total).toBe(
      scoreFarmRun(opening, opening).terminal.total,
    );
    expect(full.terminal.total).toBeGreaterThan(half.terminal.total);
    expect(half.terminal.total).toBeGreaterThan(gone.terminal.total);
    expect(sick.terminal.total).toBeLessThan(full.terminal.total);
    expect(
      environmentalQualityBreakdown(withHerd({ head: 0 }), opening)
        .herdConditionCents,
    ).toBeLessThan(0);
    for (const score of [full, half, gone, sick]) {
      expect(() => assertNavBreakdownReconciles(score.terminal)).not.toThrow();
    }
  });

  test('a stormed structure is written down once, on the asset record basis', async () => {
    const opening = await openingState();
    const target = opening.structures[0];
    if (target === undefined) throw new TypeError('missing opening structure');
    const damaged = applyStructureWeatherDamage(opening, {
      eventId: 'A5-STORM',
      severity: 1,
      structureIds: [target.id],
      clock: opening.clock,
    }).state;
    const before = computeNav(opening);
    const after = computeNav(damaged);
    const stormed = damaged.structures.find(
      (structure) => structure.id === target.id,
    );
    if (stormed === undefined) throw new TypeError('missing stormed structure');
    const fullBasis = Math.round(
      (
        stormed as typeof stormed & {
          readonly fullResaleValueCents?: number;
        }
      ).fullResaleValueCents ?? stormed.resaleValueCents,
    );
    const onlyDamaged: FarmState = {
      ...damaged,
      structures: [stormed],
      extendedSystems: {
        ...damaged.extendedSystems,
        infrastructure: {
          ...damaged.extendedSystems?.infrastructure,
          assets: [],
        },
      },
    };
    const stormedNav = computeNav(onlyDamaged);
    const quality = environmentalQualityBreakdown(onlyDamaged);
    expect(stormedNav.structures).toBe(fullBasis);
    expect(stormedNav.structures + quality.structureConditionCents).toBe(
      stormed.resaleValueCents,
    );
    // Write-down rides the asset-record condition bucket, not the basis: the
    // structures basis stays on full resale value and quality absorbs damage.
    expect(after.structures).toBe(before.structures);
    expect(
      environmentalQualityBreakdown(damaged).structureConditionCents,
    ).toBeLessThan(
      environmentalQualityBreakdown(opening).structureConditionCents,
    );
    expect(() => assertNavBreakdownReconciles(after)).not.toThrow();
  });

  test('new optional NAV adjustments are neutral when their state is absent', async () => {
    const opening = await openingState();
    const quality = environmentalQualityBreakdown(opening);
    const nav = computeNav(opening);
    expect(quality.herdConditionCents).toBe(0);
    expect(quality.powerContinuityCents).toBe(0);
    expect(quality.traceabilityCreditCents).toBe(0);
    expect(nav.environmentalQuality).toBe(quality.totalCents);
    expect(() => assertNavBreakdownReconciles(nav)).not.toThrow();
  });

  test('terminal settlement is posted only on the forced-liquidation basis', async () => {
    const state = await openingState();
    expect(terminalSettlementPosting(state, 'holding')).toBeUndefined();
    const posting = terminalSettlementPosting(state, 'forced');
    if (posting === undefined) throw new TypeError('missing forced posting');
    const terminalDay = state.clock.day;
    expect(posting.settlement).toEqual(
      terminalSettlementPayout(state, undefined, terminalDay, 0),
    );
    const debits = posting.ledgerEntries
      .filter((entry) => entry.direction === 'debit')
      .reduce((total, entry) => total + entry.amountCents, 0);
    const credits = posting.ledgerEntries
      .filter((entry) => entry.direction === 'credit')
      .reduce((total, entry) => total + entry.amountCents, 0);
    expect(debits).toBe(credits);
    const expectedPayout = posting.settlement.settled
      ? posting.settlement.payoutCents
      : 0;
    expect(debits).toBe(expectedPayout);
    expect(posting.cashAfterCents).toBe(
      state.finance.cashCents + expectedPayout,
    );
    const exposed = terminalSettlementPosting(state, 'forced', {
      terminalDay,
      deferredSaleExposureCents: 1_000_000,
    }) as TerminalSettlementPosting;
    expect(exposed.settlement.deferredSaleClawbackCents).toBeGreaterThan(
      posting.settlement.deferredSaleClawbackCents,
    );
  });
});

// @lat: [[events-markets#Markets and risks#Markets and prices]]
describe('market realized losses in NAV', () => {
  test('a delivery miss lowers NAV once through the cash bucket', async () => {
    const opening = await openingState();
    const state = {
      ...opening,
      clock: { ...opening.clock, day: 3, phase: 'night' as const },
      scheduled: [
        {
          id: 'NAV-DELIVERY-MISS',
          dueDay: 1,
          dueYearIndex: 0,
          kind: 'delivery' as const,
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const before = computeNav(state);
    const afterState = applyDeliveryWindowMisses(state, state.clock);
    const after = computeNav(afterState);
    expect(marketRealizedLossObservation(afterState).realizedLossCents).toBe(
      800,
    );
    expect(after.cash).toBe(before.cash - 800);
    expect(after.total).toBe(before.total - 800);
    assertNavBreakdownReconciles(after);
  });

  test('night storage and heating shrink lowers NAV by the posted realized loss', async () => {
    const opening = await openingState();
    const state: FarmState = {
      ...opening,
      clock: {
        ...opening.clock,
        yearIndex: 0,
        day: 200,
        phase: 'night' as const,
      },
      scheduled: [],
      structures: [
        ...opening.structures,
        {
          id: 'NAV-LOSS-BIN',
          name: 'Wet bin',
          capacity: 20_000,
          capacityUnit: 'bu',
          condition: 70,
          resaleValueCents: 800_000,
        },
      ],
      inventory: [
        {
          id: 'NAV-DRY',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 15,
        },
        {
          id: 'NAV-HOT',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 22,
          wetHoldingHours: 30,
          wetHoldingLimitHours: 24,
          storageStructureId: 'NAV-LOSS-BIN',
        },
      ],
    };
    const before = computeNav(state);
    const afterState = createMarketSystem().run(state, {
      completedClock: state.clock,
      seed: 'nav-market-realized-loss',
    }) as FarmState;
    const after = computeNav(afterState);
    const observed = marketRealizedLossObservation(afterState);
    expect(observed.storageLossCents).toBeGreaterThan(0);
    expect(observed.heatingLossCents).toBeGreaterThan(0);
    expect(before.total - after.total).toBe(observed.realizedLossCents);
    assertNavBreakdownReconciles(after);
  });
});
