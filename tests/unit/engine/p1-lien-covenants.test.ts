/** P1 lien integrity: every asset sale honours pledged-collateral guards. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COVENANT_CAPEX_FUNDS_KEY,
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  withCovenantCapex,
  withCovenantMarker,
} from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  covenantInputsFromState,
  covenantResults,
} from '../../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p1-lien-covenants]]
const catalog = await loadCatalogBundle();

describe('P1 lien sale guards', () => {
  test('a pledged machine cannot be sold until the lien is released', async () => {
    const run = await createRun({ seed: 'p1-lien-machine' });
    const session = createSession(run);
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    if (machineId === undefined) return;
    const pledge = await invokeTool(session, 'pledge_collateral', {
      collateralId: machineId,
    });
    expect(pledge.code).toBe('OK');
    const blocked = await invokeTool(session, 'sell_machine', { machineId });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const paid = await invokeTool(session, 'pay_off_lien', {
      collateralId: machineId,
    });
    expect(paid.code).toBe('OK');
    const released = await invokeTool(session, 'release_lien', {
      collateralId: machineId,
    });
    expect(released.code).toBe('OK');
    const sold = await invokeTool(session, 'sell_machine', { machineId });
    expect(sold.code).toBe('OK');
  });

  test('pledged land and elevator grain are guarded at handler entry', async () => {
    const run = await createRun({ seed: 'p1-lien-land' });
    const parcel = {
      parcelId: 'PARCEL-OWNED-TEST',
      acres: 10,
      soilClass: 'loam',
      tenure: 'owned' as const,
      annualRentCents: null,
      marketValueCents: 5_000_000,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        land: {
          ...run.state.land,
          parcels: [...run.state.land.parcels, parcel],
        },
        programsState: {
          applications: [`collateral_pledge:${parcel.parcelId}`],
          funds: {},
        },
      },
    });
    const blocked = await invokeTool(session, 'sell_land', {
      parcelId: parcel.parcelId,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const lotId = session.run.state.inventory.find(
      (lot) => lot.unit === 'bu',
    )?.id;
    if (lotId !== undefined) {
      const guarded = createSession({
        ...run,
        state: {
          ...run.state,
          inventory: session.run.state.inventory.map((lot) =>
            lot.id === lotId ? { ...lot, storageStructureId: 'elevator' } : lot,
          ),
          programsState: {
            applications: [`collateral_pledge:${lotId}`],
            funds: {},
          },
        },
      });
      const elevator = await invokeTool(guarded, 'settle_elevator', {
        lotId,
      });
      expect(elevator.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    }
  });

  test('the three previously dead covenant inputs can now move to breached', () => {
    const base = buildStartingState(catalog);
    const marked = withCovenantCapex(
      withCovenantMarker(
        withCovenantMarker(base, COVENANT_NEW_DEBT_MARKER),
        COVENANT_COLLATERAL_SALE_MARKER,
      ),
      300_000,
    );
    expect(marked.programsState?.funds?.[COVENANT_CAPEX_FUNDS_KEY]).toBe(
      300_000,
    );
    const breached = covenantResults(covenantInputsFromState(marked, 1));
    for (const covenant of [
      'capex_cap',
      'no_new_debt',
      'no_collateral_sale_without_consent',
    ]) {
      expect(breached.find((row) => row.covenant === covenant)?.breached).toBe(
        true,
      );
    }
  });
});
