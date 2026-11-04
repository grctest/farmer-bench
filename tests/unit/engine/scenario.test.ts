import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';

describe('canonical starting farm', () => {
  test('builds the frozen balance sheet and opening NAV', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'scenario-test', catalog });

    expect(run.state.finance.cashCents).toBe(10_000_000);
    expect(run.state.finance.debtCents).toBe(0);
    expect(run.state.finance.operatingLineCents).toBe(5_000_000);
    expect(run.state.finance.householdDrawCentsPerMonth).toBe(300_000);
    expect(run.state.land.parcels).toHaveLength(1);
    expect(run.state.land.parcels[0]?.parcelId).toBe('home_place_40');
    expect(run.state.land.parcels[0]?.acres).toBe(40);
    expect(run.state.land.parcels[0]?.annualRentCents).toBe(900_000);
    expect(run.state.machinery.machines).toHaveLength(10);
    expect(run.state.structures).toHaveLength(6);
    expect(run.state.inventory).toHaveLength(4);
    expect(run.state.livestock).toEqual([
      {
        id: 'H-001',
        speciesId: 'layer',
        head: 60,
        valueCents: 48_000,
        feedReserveKg: 0,
        feedReserveValueCents: 0,
        waterReserveL: 0,
        healthPct: 100,
        productUnits: 0,
        manureKg: 0,
      },
    ]);
    expect(accountBalanceCents(run.state.ledger, 'cash')).toBe(10_000_000);
    expect(accountBalanceCents(run.state.ledger, 'owner_equity')).toBe(
      10_000_000,
    );
    expect(snapshot(run).navCents).toBe(34_656_000);
  });

  test('is deterministic for the same catalog', async () => {
    const catalog = await loadCatalogBundle();
    const left = await createRun({ seed: 'left', catalog });
    const right = await createRun({ seed: 'right', catalog });
    expect(stateHash(left.state)).toBe(stateHash(right.state));
    expect(left.catalogHash).toBe(right.catalogHash);
  });

  test('starts at the first morning of the first crop year', async () => {
    const run = await createRun({ seed: 'clock-test' });
    expect(run.state.clock).toEqual({
      yearIndex: 0,
      day: 1,
      phase: 'morning',
      ticks: 0,
    });
  });
});
