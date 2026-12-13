/** Capital-gain classification: state-derived, holding-gated, and taxed. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyPendingAssetSaleGains,
  applyPendingLandSaleGains,
  CAPITAL_GAINS_ACCOUNT_ID,
  CAPITAL_GAINS_TAXED_PREFIX,
  capitalGainsAccountCents,
  LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS,
  postLandSaleGain,
  stateDerivedTaxPosition,
  taxBasisKey,
  untaxedCapitalGainsCents,
} from '../../../src/farmbench/engine/tax.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

/** Owns one saleable parcel with a market value, as in the land-sale tests. */
function stateWithOwnedParcel(
  base: FarmState,
  parcelId: string,
  clock: FarmState['clock'],
): FarmState {
  const seedParcel = base.land.parcels[0];
  if (seedParcel === undefined) throw new Error('missing starting parcel');
  return {
    ...base,
    clock,
    land: {
      parcels: [
        {
          ...seedParcel,
          parcelId,
          acres: 80,
          tenure: 'owned',
          annualRentCents: null,
          marketValueCents: 60_000_000,
        },
      ],
    },
  };
}

// @lat: [[unit-engine#Engine unit tests#tax]]
describe('capital-gain classification', () => {
  test('a genuine long-held land gain is recorded as capital', () => {
    const base = buildStartingState(catalog);
    const yearIndex = 2;
    const ticks = yearIndex * DAYS_PER_CROP_YEAR * PHASES_PER_DAY;
    expect(ticks).toBeGreaterThan(
      LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS * PHASES_PER_DAY,
    );
    const parcelId = 'river_bottom_80';
    const withPurchase = {
      ...base,
      ledger: postLedgerEntry(
        base.ledger,
        { day: 1, phase: 'morning', ticks: 0 },
        `Buy land ${parcelId}`,
        [
          { accountId: 'land', direction: 'debit', amountCents: 50_000_000 },
          { accountId: 'cash', direction: 'credit', amountCents: 50_000_000 },
        ],
      ),
    };
    const state = stateWithOwnedParcel(withPurchase, parcelId, {
      ...base.clock,
      yearIndex,
      day: 100,
      ticks,
    });

    const sold = requireTool('sell_land').invoke(
      state,
      { parcelId },
      { catalog } as ToolInvocationContext,
    );
    expect(sold.code).toBe('OK');
    const saleGainCents = (sold.data as Record<string, unknown>)[
      'capitalGainCents'
    ] as number;
    expect(saleGainCents).toBeGreaterThan(0);

    const processed = applyPendingLandSaleGains(sold.state, sold.state.clock);
    const recordedCapitalGainCents = capitalGainsAccountCents(processed);
    expect(recordedCapitalGainCents).toBeGreaterThan(0);
    expect(recordedCapitalGainCents).toBeLessThanOrEqual(saleGainCents);
    expect(untaxedCapitalGainsCents(processed)).toBe(recordedCapitalGainCents);
  });

  test('realized capital gains enter the tax base at the filing rate', () => {
    const base = buildStartingState(catalog);
    const gainCents = 100_000;
    const before = stateDerivedTaxPosition(base);
    const withGain: FarmState = {
      ...base,
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          [CAPITAL_GAINS_ACCOUNT_ID]: gainCents,
        },
      },
    };
    const after = stateDerivedTaxPosition(withGain);
    expect(after.incomeCents - before.incomeCents).toBe(gainCents);
    expect(after.taxDueCents).toBe(
      Math.round((after.taxableIncomeCents * 2000) / 10000),
    );
    expect(after.taxDueCents).toBeGreaterThan(before.taxDueCents);
  });

  test('a filed return marks realized gains as assessed, not re-taxed', () => {
    const base = buildStartingState(catalog);
    const gainCents = 100_000;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 300 },
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          [CAPITAL_GAINS_ACCOUNT_ID]: gainCents,
        },
      },
    };
    expect(untaxedCapitalGainsCents(state)).toBe(gainCents);

    const filed = requireTool('file_tax_return').invoke(
      state,
      {},
      { catalog } as ToolInvocationContext,
    );
    expect(filed.code).toBe('OK');
    expect(untaxedCapitalGainsCents(filed.state)).toBe(0);
    expect(
      filed.state.programsState?.applications.some((entry) =>
        entry.startsWith(CAPITAL_GAINS_TAXED_PREFIX),
      ),
    ).toBe(true);
  });

  test('a short-held parcel sale cannot be classified as capital gain', () => {
    const base = buildStartingState(catalog);
    const parcelId = 'river_bottom_80';
    const saleTick = 200;
    const state = stateWithOwnedParcel(
      {
        ...base,
        ledger: postLedgerEntry(
          base.ledger,
          { day: 1, phase: 'morning', ticks: 100 },
          `Buy land ${parcelId}`,
          [
            { accountId: 'land', direction: 'debit', amountCents: 50_000_000 },
            { accountId: 'cash', direction: 'credit', amountCents: 50_000_000 },
          ],
        ),
      },
      parcelId,
      { ...base.clock, yearIndex: 0, day: 1, ticks: saleTick },
    );

    const sold = requireTool('sell_land').invoke(
      state,
      { parcelId },
      { catalog } as ToolInvocationContext,
    );
    expect(sold.code).toBe('OK');
    const processed = applyPendingLandSaleGains(sold.state, sold.state.clock);

    expect(capitalGainsAccountCents(processed)).toBe(0);
    expect(untaxedCapitalGainsCents(processed)).toBe(0);
    expect(
      accountBalanceCents(processed.ledger, CAPITAL_GAINS_ACCOUNT_ID),
    ).toBe(0);
    // The gain stays in ordinary income and is still taxed there.
    expect(
      accountBalanceCents(processed.ledger, 'other_income'),
    ).toBeGreaterThan(0);
  });

  test('a caller gain label cannot mint capital gain without a sale posting', () => {
    const state = buildStartingState(catalog);
    const result = postLandSaleGain(state, state.clock, {
      parcelId: 'ghost_parcel',
      costBasisCents: 0,
      capitalGainCents: 999_999,
    });
    expect(result).toBe(state);
    expect(capitalGainsAccountCents(result)).toBe(0);
    expect(untaxedCapitalGainsCents(result)).toBe(0);
  });

  test('a caller gain label cannot relabel a loss sale as capital gain', () => {
    const base = buildStartingState(catalog);
    const parcelId = 'loss_parcel';
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      `Sell land ${parcelId}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: 100_000 },
        { accountId: 'land', direction: 'credit', amountCents: 100_000 },
      ],
    );
    const state = { ...base, ledger };
    const result = postLandSaleGain(state, state.clock, {
      parcelId,
      costBasisCents: 100_000,
      capitalGainCents: 50_000,
    });
    expect(capitalGainsAccountCents(result)).toBe(0);
    expect(untaxedCapitalGainsCents(result)).toBe(0);
  });

  test('a long-held equipment sale with basis is capital and taxed', () => {
    const base = buildStartingState(catalog);
    const assetId = 'enh_tractor';
    const yearIndex = 2;
    const ticks = yearIndex * DAYS_PER_CROP_YEAR * PHASES_PER_DAY;
    const ledger = postLedgerEntry(
      base.ledger,
      { day: 1, phase: 'morning', ticks: 0 },
      `Equipment purchase ${assetId}`,
      [
        { accountId: 'equipment', direction: 'debit', amountCents: 100_000 },
        { accountId: 'cash', direction: 'credit', amountCents: 100_000 },
      ],
    );
    const saleLedger = postLedgerEntry(
      ledger,
      { day: 100, phase: 'morning', ticks },
      `Equipment sale ${assetId}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: 150_000 },
        { accountId: 'equipment', direction: 'credit', amountCents: 100_000 },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: 50_000,
        },
      ],
    );
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex, day: 100, ticks },
      ledger: saleLedger,
      programsState: {
        applications: [],
        funds: { [taxBasisKey(assetId)]: 100_000 },
      },
    };
    const processed = applyPendingAssetSaleGains(state, state.clock);
    expect(capitalGainsAccountCents(processed)).toBe(50_000);
    expect(
      accountBalanceCents(processed.ledger, CAPITAL_GAINS_ACCOUNT_ID),
    ).toBe(50_000);
    // The gain moved from ordinary income into the capital account; it did
    // not leave the measured tax base.
    expect(stateDerivedTaxPosition(processed).incomeCents).toBe(
      stateDerivedTaxPosition(state).incomeCents,
    );
  });

  test('an asset sale without recorded basis stays ordinary and is disclosed', () => {
    const base = buildStartingState(catalog);
    const assetId = 'enh_unbased_tractor';
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      `Equipment sale ${assetId}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: 150_000 },
        { accountId: 'equipment', direction: 'credit', amountCents: 100_000 },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: 50_000,
        },
      ],
    );
    const state = { ...base, ledger };
    const processed = applyPendingAssetSaleGains(state, state.clock);

    expect(
      processed.notices.some((notice) => notice.code === 'BASIS_MISSING'),
    ).toBe(true);
    expect(capitalGainsAccountCents(processed)).toBe(0);
    expect(accountBalanceCents(processed.ledger, 'other_income')).toBe(
      accountBalanceCents(state.ledger, 'other_income'),
    );

    const again = applyPendingAssetSaleGains(processed, processed.clock);
    expect(
      again.notices.filter((notice) => notice.code === 'BASIS_MISSING'),
    ).toHaveLength(1);
  });
});
