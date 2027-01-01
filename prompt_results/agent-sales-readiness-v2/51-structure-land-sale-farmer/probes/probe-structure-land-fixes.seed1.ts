/**
 * Fresh fixed-seed (seed 1) verification probe for the implementation fixes of
 * report 51 (structure-land-sale farmer).
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/51-structure-land-sale-farmer/probes/probe-structure-land-fixes.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { parcelSaleEstimate } from '../../../../src/farmbench/engine/land-sale.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../../src/farmbench/engine/phenology.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

let seq = 0;
async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const call = async (name: string, args: unknown) => {
    (session as unknown as { roundsUsed: number }).roundsUsed = 0;
    seq += 1;
    return invokeTool(session, name, args, `fixes-${seq}`);
  };
  return { session, call };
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

async function orientation() {
  const { session, call } = await boot();
  const obs = (await call('get_observation', {})) as {
    data: Record<string, any>;
  };
  const assetSales = obs.data['sales']['assetSales'];
  console.log(
    'ORIENTATION',
    JSON.stringify({
      structureIds: (assetSales['structures'] ?? []).map((row: any) => row.id),
      allStructureCount: session.run.state.structures.length,
      structureEnablingTools: [
        ...new Set(
          (assetSales['structures'] ?? []).map((row: any) => row.enablingTool),
        ),
      ],
      structureProceedsSample:
        assetSales['structures']?.[0]?.estimatedProceedsCents,
      buyoutRoutes: assetSales['buyoutRoutes'],
      opportunityIds: (obs.data['opportunities'] ?? []).map(
        (item: any) => item.id,
      ),
      observationMentionsSellStructure: JSON.stringify(obs.data).includes(
        'sell_structure',
      ),
      observationMentionsSellLand: JSON.stringify(obs.data).includes(
        'sell_land',
      ),
    }),
  );
  const status = (await call('get_structure_status', {
    structureId: 'perimeter_fence',
  })) as { data: { structures: readonly any[] } };
  console.log('STRUCTURE_STATUS', JSON.stringify(status.data.structures[0]));
}

async function structureSale() {
  const { session, call } = await boot();
  const sale: any = await call('sell_structure', {
    structureId: 'perimeter_fence',
    priceCents: 999_999_999,
    transportCents: 1,
  });
  console.log(
    'STRUCTURE_SALE',
    JSON.stringify({
      code: sale.code,
      grossCents: sale.data?.grossCents,
      proceedsCents: sale.data?.proceedsCents,
      ignoredArgs: sale.data?.ignoredArgs,
      cash: session.run.state.finance.cashCents,
    }),
  );
}

async function landTile() {
  const { session, call } = await boot();
  await call('buy_land', {
    parcelId: 'home_place_40',
    financed: true,
    amountCents: 1_468_800,
  });
  const before = computeNav(session.run.state);
  const tile: any = await call('install_tile', { fieldId: 'F-001' });
  const afterTile = computeNav(session.run.state);
  const obs = (await call('get_observation', {})) as {
    data: Record<string, any>;
  };
  const row = obs.data['sales']['assetSales']['parcels'][0];
  const sold: any = await call('sell_land', {
    parcelId: 'home_place_40',
  });
  const afterSale = computeNav(session.run.state);
  const ledger = session.run.state.ledger.accounts.find(
    (account) => account.accountId === 'structures',
  );
  console.log(
    'LAND_TILE',
    JSON.stringify({
      installCode: tile.code,
      structuresDeltaOnInstall: afterTile.structures - before.structures,
      fieldTileNavAfterInstall: afterTile.fieldTileNavCents,
      observationRow: {
        quoteCents: row?.quoteCents,
        landQuoteCents: row?.landQuoteCents,
        tileValueCents: row?.tileValueCents,
        closingCostsCents: row?.closingCostsCents,
        netCashCents: row?.netCashCents,
        mortgagePayoffCents: row?.mortgagePayoffCents,
        estimatedCashCents: row?.estimatedCashCents,
        blockedByStand: row?.blockedByStand,
      },
      sellCode: sold.code,
      sellTileValueCents: sold.data?.tileValueCents,
      sellSalePriceCents: sold.data?.salePriceCents,
      sellNetCashCents: sold.data?.netCashCents,
      structuresDeltaOnSale: afterSale.structures - afterTile.structures,
      fieldTileNavAfterSale: afterSale.fieldTileNavCents,
      structuresLedger: ledger,
    }),
  );
}

async function observationRevaluation() {
  const { session, call } = await boot();
  await call('buy_land', {
    parcelId: 'home_place_40',
    financed: true,
    amountCents: 1_468_800,
  });
  const base = session.run.state;
  const parcel = base.land.parcels.find(
    (candidate) => candidate.parcelId === 'home_place_40',
  );
  if (parcel === undefined) throw new Error('missing parcel');
  const later: FarmState = {
    ...base,
    clock: { ...base.clock, yearIndex: 2 },
  };
  const estimate = parcelSaleEstimate(later, parcel);
  const obs = buildObservation(later, { catalog: session.run.catalog });
  const row = obs.sales?.assetSales?.parcels[0];
  console.log(
    'OBSERVATION_REVALUATION',
    JSON.stringify({
      estimate: {
        bookQuoteCents: estimate.bookQuoteCents,
        landQuoteCents: estimate.landQuoteCents,
        salePriceCents: estimate.salePriceCents,
        closingCostsCents: estimate.closingCostsCents,
        netCashCents: estimate.netCashCents,
        mortgagePayoffCents: estimate.mortgagePayoffCents,
        estimatedCashCents: estimate.estimatedCashCents,
      },
      row,
      matchesEstimate:
        row?.quoteCents === estimate.salePriceCents &&
        row?.netCashCents === estimate.netCashCents &&
        row?.mortgagePayoffCents === estimate.mortgagePayoffCents,
    }),
  );
}

async function cropBlock() {
  const planted = await boot();
  await planted.call('buy_land', { parcelId: 'home_place_40' });
  const plantedState: FarmState = {
    ...planted.session.run.state,
    fields: planted.session.run.state.fields.map((field) =>
      field.parcelId === 'home_place_40'
        ? standOnField(field, 'planted')
        : field,
    ),
  };
  (planted.session as unknown as { run: unknown }).run = {
    ...planted.session.run,
    state: plantedState,
  };
  const obs = (await planted.call('get_observation', {})) as {
    data: Record<string, any>;
  };
  const row = obs.data['sales']['assetSales']['parcels'][0];
  const blocked: any = await planted.call('sell_land', {
    parcelId: 'home_place_40',
  });

  const failed = await boot();
  await failed.call('buy_land', { parcelId: 'home_place_40' });
  (failed.session as unknown as { run: unknown }).run = {
    ...failed.session.run,
    state: {
      ...failed.session.run.state,
      fields: failed.session.run.state.fields.map((field) =>
        field.parcelId === 'home_place_40'
          ? standOnField(field, 'failed')
          : field,
      ),
    },
  };
  const sold: any = await failed.call('sell_land', {
    parcelId: 'home_place_40',
  });
  console.log(
    'CROP_BLOCK',
    JSON.stringify({
      observationBlockedByStand: row?.blockedByStand,
      observationStandBlock: row?.standBlock,
      sellCode: blocked.code,
      rejectionCode: blocked.data?.rejectionCode,
      failedStandSellCode: sold.code,
      clearedStands: sold.data?.clearedStands,
    }),
  );
}

async function disposeAsset() {
  const { session, call } = await boot();
  const before = computeNav(session.run.state);
  const disposed: any = await call('dispose_infrastructure_asset', {
    assetId: 'silo',
  });
  const after = computeNav(session.run.state);
  console.log(
    'DISPOSE_UNLINKED_ASSET',
    JSON.stringify({
      code: disposed.code,
      salvageProceedsCents: disposed.data?.salvageProceedsCents,
      cashDelta: session.run.state.finance.cashCents - 10_000_000,
      infraNavDelta:
        after.infrastructureAssetNavCents - before.infrastructureAssetNavCents,
      disposed: disposed.data?.disposed,
    }),
  );
}

await orientation();
await structureSale();
await landTile();
await observationRevaluation();
await cropBlock();
await disposeAsset();
