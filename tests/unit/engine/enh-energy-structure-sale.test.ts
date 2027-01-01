/** Enhanced audit: structure sales cannot strip an energy or digester site. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buildDigester,
  convertFieldToEnergy,
  diversifiedDisposalProceedsCents,
  ENERGY_SETTLEMENT_DAYS,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertDiversifiedState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-energy-structure-sale]]
const catalog = await loadCatalogBundle();

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function openField(state: FarmState): string {
  return (
    state.fields.find((field) => field.cropStand === undefined)?.id ??
    state.fields[0]?.id ??
    'F-001'
  );
}

function energyState(): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: 100_000_000,
    },
  ]);
  const funded: FarmState = {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const converted = convertFieldToEnergy(
    funded,
    openField(funded),
    'solar',
    funded.clock,
    1,
  );
  if (!converted.ok) throw new TypeError('energy conversion failed');
  return converted.state;
}

describe('structure sales and diversified enterprises', () => {
  test('positive: a solar structure cannot be sold away from its site; retirement pays resale once', () => {
    const state = energyState();
    const siteId = state.extendedSystems?.diversified?.energySites[0]?.id ?? '';
    expect(siteId).not.toBe('');
    const sell = findTool('sell_structure');
    expect(sell).toBeDefined();
    const refused = sell!.invoke(state, { structureId: siteId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe('retire_enterprise');
    expect(refused.state.structures.some((item) => item.id === siteId)).toBe(
      true,
    );
    expect(
      refused.state.extendedSystems?.diversified?.energySites,
    ).toHaveLength(1);

    const settled = settleEnergyContracts(
      state,
      { ...state.clock, day: 365 },
      {
        solarMjSeasonTotal: 1_000,
      },
    );
    expect(settled.ok).toBe(true);

    const retire = findTool('retire_enterprise');
    expect(retire).toBeDefined();
    const proceedsCents = diversifiedDisposalProceedsCents(state, siteId);
    expect(proceedsCents).toBeGreaterThan(0);
    const cashBefore = state.finance.cashCents;
    const retired = retire!.invoke(state, { target: 'energy' });
    expect(retired.code).toBe('OK');
    const data = dataOf(retired);
    expect(data['realizedProceedsCents']).toBe(proceedsCents);
    expect(data['decommissionCashPaidCents']).toBeGreaterThan(0);
    expect(data['unpaidDecommissionCents']).toBe(0);
    expect(retired.state.finance.cashCents).toBe(
      cashBefore +
        proceedsCents -
        (data['decommissionCashPaidCents'] as number),
    );
    expect(accountBalanceCents(retired.state.ledger, 'accounts_payable')).toBe(
      0,
    );
    expect(retired.state.structures.some((item) => item.id === siteId)).toBe(
      false,
    );
    expect(
      retired.state.extendedSystems?.diversified?.energySites ?? [],
    ).toHaveLength(0);
    const settledAfter = settleEnergyContracts(
      retired.state,
      retired.state.clock,
    );
    if (settledAfter.ok) {
      throw new TypeError('energy revenue survived retirement');
    }
    expect(settledAfter.code).toBe('NO_ENERGY_SITES');

    const secondRetire = retire!.invoke(retired.state, { target: 'energy' });
    expect(secondRetire.code).toBe('NOT_FOUND');
    expect(secondRetire.state.finance.cashCents).toBe(
      retired.state.finance.cashCents,
    );
    expect(sell!.invoke(retired.state, { structureId: siteId }).code).toBe(
      'UNKNOWN_STRUCTURE',
    );
    expect(() => assertDiversifiedState(retired.state)).not.toThrow();
    assertLedgerBalanced(retired.state.ledger);
  });

  test('positive: a digester structure is held to the retirement path and pays proceeds once', () => {
    const base = buildStartingState(catalog);
    const funded: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * 50,
      })),
    };
    const built = buildDigester(funded, funded.clock);
    if (!built.ok) throw new TypeError('digester build failed');
    const digesterId =
      built.state.extendedSystems?.diversified?.digesters[0]?.id ?? '';
    expect(digesterId).not.toBe('');
    const sell = findTool('sell_structure')!;
    const refused = sell.invoke(built.state, { structureId: digesterId });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['enablingTool']).toBe('retire_enterprise');

    const settled = settleBiogasRevenue(built.state, {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    expect(settled.ok).toBe(true);

    const retire = findTool('retire_enterprise')!;
    const proceedsCents = diversifiedDisposalProceedsCents(
      built.state,
      digesterId,
    );
    const retired = retire.invoke(built.state, { target: 'digester' });
    expect(retired.code).toBe('OK');
    expect(dataOf(retired)['realizedProceedsCents']).toBe(proceedsCents);
    if (settleBiogasRevenue(retired.state, retired.state.clock).ok) {
      throw new TypeError('biogas revenue survived retirement');
    }
    expect(retire.invoke(retired.state, { target: 'digester' }).code).toBe(
      'NOT_FOUND',
    );
  });

  test('negative: a non-enterprise barn sale is unchanged and a repeat sale is refused', () => {
    const base = buildStartingState(catalog);
    const sell = findTool('sell_structure')!;
    const first = sell.invoke(base, { structureId: 'barn' });
    expect(first.code).toBe('OK');
    expect(first.state.structures.some((item) => item.id === 'barn')).toBe(
      false,
    );
    expect(first.state.finance.cashCents).toBeGreaterThan(
      base.finance.cashCents,
    );
    const second = sell.invoke(first.state, { structureId: 'barn' });
    expect(second.code).toBe('UNKNOWN_STRUCTURE');
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });
});
