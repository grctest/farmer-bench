/** Sales-readiness v2 (report 51): structure and land sale realisation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { revaluedLandQuoteCents } from '../../src/farmbench/engine/parcel-transfers.ts';
import { parcelSaleEstimate } from '../../src/farmbench/engine/land-sale.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

async function newSession(seed = '1'): Promise<Session> {
  return createSession(
    await createRun({
      seed,
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    }),
  );
}

async function call(session: Session, name: string, args: unknown) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  return invokeTool(session, name, args, `test-${name}`);
}

function observe(session: Session) {
  return call(session, 'get_observation', {}) as Promise<{
    readonly code: string;
    readonly data: Record<string, any>;
  }>;
}

function withState(session: Session, mutate: (state: FarmState) => FarmState) {
  const current = session.run.state;
  (session as unknown as { run: unknown }).run = {
    ...session.run,
    state: mutate(current),
  };
}

function standOnField(
  field: FarmState['fields'][number],
  stage: string,
): FarmState['fields'][number] {
  return {
    ...field,
    cropStand: {
      ...createCropStand({
        cropId: 'winter_wheat',
        baseTempC: 10,
        gddTarget: 1200,
        plantingDay: 100,
        plantingYear: 0,
        populationFactor: 0.95,
        seedQuality: 0.95,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu/ac',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 500,
          harvestCostCentsPerUnit: 50,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 1000,
        },
      }),
      stage,
    } as never,
  };
}

describe('structure-land-sale orientation', () => {
  test('opening observation shows every structure and a buyout route', async () => {
    const session = await newSession();
    const observed = await observe(session);
    const assetSales = observed.data['sales']['assetSales'];
    const structures = assetSales['structures'] as readonly {
      readonly id: string;
      readonly enablingTool: string;
      readonly estimatedProceedsCents: number;
    }[];
    expect(structures.length).toBe(session.run.state.structures.length);
    expect(structures.length).toBeGreaterThan(4);
    expect(
      structures.every((row) => row.enablingTool === 'sell_structure'),
    ).toBe(true);
    expect(structures.every((row) => row.estimatedProceedsCents > 0)).toBe(
      true,
    );
    const routes = assetSales['buyoutRoutes'] as readonly {
      readonly parcelId: string;
      readonly enablingTool: string;
      readonly sellTool: string;
    }[];
    expect(routes[0]).toMatchObject({
      parcelId: 'home_place_40',
      enablingTool: 'buy_land',
      sellTool: 'sell_land',
    });
    const opportunityIds = (
      observed.data['opportunities'] as readonly { readonly id: string }[]
    ).map((item) => item.id);
    expect(opportunityIds).toContain('sell_structure');
  });

  test('worn structures advertise both sell_structure and repair_structure', async () => {
    const session = await newSession();
    const status = await call(session, 'get_structure_status', {
      structureId: 'perimeter_fence',
    });
    const row = (
      status.data as {
        structures: readonly {
          enablingTool: string;
          enablingTools: readonly string[];
        }[];
      }
    ).structures[0];
    expect(row.enablingTools).toContain('sell_structure');
    expect(row.enablingTools).toContain('repair_structure');
  });
});

describe('structure sale settlement', () => {
  test('caller price and transport are accepted and echoed as ignored', async () => {
    const session = await newSession();
    const sale = await call(session, 'sell_structure', {
      structureId: 'perimeter_fence',
      priceCents: 999_999_999,
      transportCents: 1,
    });
    expect(sale.code).toBe('OK');
    const data = sale.data as {
      grossCents: number;
      ignoredArgs: readonly string[];
    };
    expect(data.grossCents).toBe(400_000);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['priceCents', 'transportCents']),
    );
  });
});

describe('land sale realisation', () => {
  test('installed tile is priced into the quote, cash and structures ledger', async () => {
    const session = await newSession();
    const bought = await call(session, 'buy_land', {
      parcelId: 'home_place_40',
      financed: true,
      amountCents: 1_468_800,
    });
    expect(bought.code).toBe('OK');
    const beforeTile = computeNav(session.run.state);
    const installed = await call(session, 'install_tile', { fieldId: 'F-001' });
    expect(installed.code).toBe('OK');
    const afterTile = computeNav(session.run.state);
    expect(afterTile.fieldTileNavCents).toBe(3_800_000);
    expect(afterTile.structures - beforeTile.structures).toBe(3_800_000);

    const observed = await observe(session);
    const row = (
      observed.data['sales']['assetSales']['parcels'] as readonly {
        readonly parcelId: string;
        readonly quoteCents: number;
        readonly landQuoteCents: number;
        readonly tileValueCents: number;
        readonly closingCostsCents: number;
        readonly netCashCents: number;
      }[]
    )[0];
    expect(row.tileValueCents).toBe(3_800_000);
    expect(row.quoteCents).toBe(row.landQuoteCents + 3_800_000);
    expect(row.netCashCents).toBe(row.quoteCents - row.closingCostsCents);

    const sold = await call(session, 'sell_land', {
      parcelId: 'home_place_40',
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      tileValueCents: number;
      salePriceCents: number;
      netCashCents: number;
      closingCostsCents: number;
    };
    expect(data.tileValueCents).toBe(3_800_000);
    expect(data.salePriceCents).toBe(row.quoteCents);
    expect(data.netCashCents).toBe(row.netCashCents);
    const afterSale = computeNav(session.run.state);
    expect(afterSale.fieldTileNavCents).toBe(0);
    expect(afterSale.structures).toBe(beforeTile.structures);
    const structuresLedger = session.run.state.ledger.accounts.find(
      (account) => account.accountId === 'structures',
    );
    expect(structuresLedger?.debitsCents).toBe(structuresLedger?.creditsCents);
  });

  test('observation quote matches the revalued sale estimate with mortgage payoff', async () => {
    const session = await newSession();
    await call(session, 'buy_land', {
      parcelId: 'home_place_40',
      financed: true,
      amountCents: 1_468_800,
    });
    const baseState = session.run.state;
    const parcel = baseState.land.parcels.find(
      (candidate) => candidate.parcelId === 'home_place_40',
    );
    if (parcel === undefined) throw new Error('missing owned parcel');
    const laterState: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, yearIndex: 2 },
    };
    const estimate = parcelSaleEstimate(laterState, parcel);
    expect(estimate.landQuoteCents).toBe(
      revaluedLandQuoteCents({
        bookMarketValueCents: estimate.bookQuoteCents,
        acres: parcel.acres,
        yearIndex: 2,
      }),
    );
    expect(estimate.landQuoteCents).toBeGreaterThan(estimate.basisCents);
    expect(estimate.mortgagePayoffCents).toBeGreaterThan(0);

    const observed = buildObservation(laterState, {
      catalog: session.run.catalog,
    });
    const row = observed.sales?.assetSales?.parcels[0];
    expect(row).toBeDefined();
    expect(row?.quoteCents).toBe(estimate.salePriceCents);
    expect(row?.closingCostsCents).toBe(estimate.closingCostsCents);
    expect(row?.netCashCents).toBe(estimate.netCashCents);
    expect(row?.mortgagePayoffCents).toBe(estimate.mortgagePayoffCents);
    expect(row?.outstandingRentCents).toBe(estimate.outstandingRentCents);
    expect(row?.estimatedCashCents).toBe(
      (row?.netCashCents ?? 0) -
        (row?.mortgagePayoffCents ?? 0) -
        (row?.outstandingRentCents ?? 0),
    );
  });

  test('a growing crop stand blocks the sale and is visible before the call', async () => {
    const session = await newSession();
    await call(session, 'buy_land', { parcelId: 'home_place_40' });
    withState(session, (state) => ({
      ...state,
      fields: state.fields.map((field) =>
        field.parcelId === 'home_place_40'
          ? standOnField(field, 'planted')
          : field,
      ),
    }));
    const observed = await observe(session);
    const row = (
      observed.data['sales']['assetSales']['parcels'] as readonly {
        readonly blockedByStand: boolean;
        readonly standBlock?: { readonly enablingTool: string };
      }[]
    )[0];
    expect(row.blockedByStand).toBe(true);
    expect(row.standBlock?.enablingTool).toBe('terminate_crop');

    const blocked = await call(session, 'sell_land', {
      parcelId: 'home_place_40',
    });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(
      (blocked.data as { readonly rejectionCode?: string }).rejectionCode,
    ).toBe('CROP_STAND_BLOCKS_SALE');
  });

  test('a failed stand is cleared by the sale and reported in clearedStands', async () => {
    const session = await newSession();
    await call(session, 'buy_land', { parcelId: 'home_place_40' });
    withState(session, (state) => ({
      ...state,
      fields: state.fields.map((field) =>
        field.parcelId === 'home_place_40'
          ? standOnField(field, 'failed')
          : field,
      ),
    }));
    const sold = await call(session, 'sell_land', {
      parcelId: 'home_place_40',
    });
    expect(sold.code).toBe('OK');
    const cleared = (
      sold.data as {
        clearedStands: readonly {
          fieldId: string;
          stage?: string;
        }[];
      }
    ).clearedStands;
    expect(cleared).toHaveLength(1);
    expect(cleared[0]?.stage).toBe('failed');
  });
});

describe('unlinked infrastructure asset cash outlet', () => {
  test('disposing a silo posts its NAV basis as salvage to cash', async () => {
    const session = await newSession();
    const before = computeNav(session.run.state);
    const disposed = await call(session, 'dispose_infrastructure_asset', {
      assetId: 'silo',
    });
    expect(disposed.code).toBe('OK');
    const data = disposed.data as {
      salvageProceedsCents: number;
      disposed: boolean;
    };
    expect(data.disposed).toBe(true);
    expect(data.salvageProceedsCents).toBeGreaterThan(0);
    const after = computeNav(session.run.state);
    expect(after.infrastructureAssetNavCents).toBe(
      before.infrastructureAssetNavCents - data.salvageProceedsCents,
    );
    expect(session.run.state.finance.cashCents - 10_000_000).toBe(
      data.salvageProceedsCents,
    );
  });
});
