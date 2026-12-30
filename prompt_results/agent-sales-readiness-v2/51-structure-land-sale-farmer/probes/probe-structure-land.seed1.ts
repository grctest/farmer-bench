/**
 * Fixed-seed (seed 1) dispatcher probe for the structure-land-sale farmer.
 *
 * Covers: orientation, structure sale settlement, land sale settlement,
 * growing-crop block, closing-cost/gain plumbing, structures NAV bucket and
 * field-tile NAV realisation, and a short persistence loop.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/51-structure-land-sale-farmer/probes/probe-structure-land.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: any) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session as any, name, args, `probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const navOf = (session: Session): any => computeNav(stateOf(session));
async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}

// ------------------------------------------------------------- A orientation
const sA = await boot();
const obs: any = await call(sA, 'get_observation', {});
const sales = obs.data?.sales ?? {};
const assetSales = sales.assetSales ?? {};
console.log(
  'ORIENTATION',
  JSON.stringify({
    salesKeys: Object.keys(sales),
    structureIdsShown: (assetSales.structures ?? []).map((s: any) => s.id),
    structureEnablingTools: [
      ...new Set((assetSales.structures ?? []).map((s: any) => s.enablingTool)),
    ],
    parcelsShown: assetSales.parcels ?? [],
    allStructureIds: stateOf(sA).structures.map((s: any) => s.id),
    observationMentionsSellLand: JSON.stringify(obs.data ?? {}).includes('sell_land'),
    observationMentionsSellStructure: JSON.stringify(obs.data ?? {}).includes('sell_structure'),
    structuresBucket: navOf(sA).structures,
    infrastructureAssetNavCents: navOf(sA).infrastructureAssetNavCents,
    envQuality: navOf(sA).environmentalQuality,
  }),
);

// ------------------------------------------------------------- B structure sale
const sB = await boot();
const beforeB = navOf(sB);
const sellStruct: any = await call(sB, 'sell_structure', {
  structureId: 'perimeter_fence',
  priceCents: 999999999,
  transportCents: 1,
});
const afterB = navOf(sB);
console.log(
  'STRUCTURE_SALE',
  JSON.stringify({
    code: sellStruct.code,
    data: sellStruct.data,
    cashAfter: stateOf(sB).finance.cashCents,
    navStructuresDelta: afterB.structures - beforeB.structures,
    navEnvQualityDelta: afterB.environmentalQuality - beforeB.environmentalQuality,
    navTotalDelta: afterB.total - beforeB.total,
    ledgerStructures: stateOf(sB).ledger.accounts.find(
      (a: any) => a.accountId === 'structures',
    ),
  }),
);
const again: any = await call(sB, 'sell_structure', { structureId: 'perimeter_fence' });
console.log('STRUCTURE_SALE_REPEAT', JSON.stringify({ code: again.code }));

const sB2 = await boot();
const binBefore = navOf(sB2);
const bin: any = await call(sB2, 'sell_structure', { structureId: 'grain_bin_hopper' });
const binAfter = navOf(sB2);
console.log(
  'STRUCTURE_LINKED_INFRA',
  JSON.stringify({
    code: bin.code,
    retiredInfrastructureAssetIds: bin.data?.retiredInfrastructureAssetIds,
    infraNavDelta:
      binAfter.infrastructureAssetNavCents - binBefore.infrastructureAssetNavCents,
    structuresDelta: binAfter.structures - binBefore.structures,
    cashDelta: stateOf(sB2).finance.cashCents - 10000000,
  }),
);

const sB3 = await boot();
const water: any = await call(sB3, 'sell_structure', { structureId: 'water_system' });
const shed: any = await call(sB3, 'sell_structure', { structureId: 'machine_shed' });
const disposeSilo: any = await call(sB3, 'dispose_infrastructure_asset', {
  assetId: 'silo',
});
console.log(
  'STRUCTURE_REFUSALS_AND_UNLINKED_ASSET',
  JSON.stringify({
    waterSystemWithHerd: { code: water.code, data: water.data },
    machineShed: shed.code,
    disposeSilo: { code: disposeSilo.code, data: disposeSilo.data },
    navSiloDrop: navOf(sB3).infrastructureAssetNavCents,
  }),
);

// ------------------------------------------------------------- C land sale
const sC = await boot();
const buyC: any = await call(sC, 'buy_land', { parcelId: 'home_place_40' });
const landBefore = navOf(sC);
const obsC: any = await call(sC, 'get_observation', {});
const parcelRow = (obsC.data?.sales?.assetSales?.parcels ?? []).find(
  (p: any) => p.parcelId === 'home_place_40',
);
const sellLand: any = await call(sC, 'sell_land', {
  parcelId: 'home_place_40',
  salePriceCents: 999999999,
  costBasisCents: 1,
});
const landAfter = navOf(sC);
console.log(
  'LAND_SALE',
  JSON.stringify({
    buyCode: buyC.code,
    buy: buyC.data,
    observationParcelRow: parcelRow,
    sellCode: sellLand.code,
    sellPriceCents: sellLand.data?.salePriceCents,
    closingCostsCents: sellLand.data?.closingCostsCents,
    capitalGainCents: sellLand.data?.capitalGainCents,
    capitalLossCents: sellLand.data?.capitalLossCents,
    netCashCents: sellLand.data?.netCashCents,
    ignoredArgs: sellLand.data?.ignoredArgs,
    callerPricing: sellLand.data?.callerPricing,
    priceSource: sellLand.data?.priceSource,
    landNavDelta: landAfter.land - landBefore.land,
    cashDelta: stateOf(sC).finance.cashCents - 10000000,
    ledgerLand: stateOf(sC).ledger.accounts.find((a: any) => a.accountId === 'land'),
    parcelsLeft: stateOf(sC).land.parcels.map((p: any) => p.parcelId),
  }),
);
const sellAgain: any = await call(sC, 'sell_land', { parcelId: 'home_place_40' });
console.log('LAND_SALE_REPEAT', JSON.stringify({ code: sellAgain.code }));

// ------------------------------------------------------------- D growing crop
const sD = await boot();
await call(sD, 'buy_land', {
  parcelId: 'home_place_40',
  financed: true,
  amountCents: 1468800,
});
const shedD: any = await call(sD, 'sell_structure', { structureId: 'machine_shed' });
await call(sD, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const seedD: any = await call(sD, 'order_input', {
  product: 'seed-winter_wheat',
  quantity: 12000000,
});
await call(sD, 'advance_one_day', {});
const plantD: any = await call(sD, 'plant_field', {
  fieldId: 'F-001',
  cropId: 'winter_wheat',
  seedUnits: 10800000,
});
await call(sD, 'advance_one_day', {});
const blocked: any = await call(sD, 'sell_land', { parcelId: 'home_place_40' });
console.log(
  'GROWING_CROP_BLOCK',
  JSON.stringify({
    shedProceeds: shedD.data?.proceedsCents,
    seedFill: seedD.data?.fulfilledQuantity,
    plantCode: plantD.code,
    plantWorkOrder: plantD.data?.id,
    code: blocked.code,
    rejectionCode: blocked.data?.rejectionCode,
    reason: blocked.data?.reason,
    standStage: blocked.data?.standStage,
    blockingZoneIds: blocked.data?.blockingZoneIds,
    enablingTool: blocked.data?.enablingTool,
    alternativeEnablingTool: blocked.data?.alternativeEnablingTool,
    parcelStillOwned: stateOf(sD).land.parcels.some(
      (p: any) => p.parcelId === 'home_place_40' && p.tenure === 'owned',
    ),
  }),
);

// ------------------------------------------------------------- E tile NAV
const sE = await boot();
await call(sE, 'buy_land', {
  parcelId: 'home_place_40',
  financed: true,
  amountCents: 2000000,
});
const tileBefore = navOf(sE);
const tile: any = await call(sE, 'install_tile', { fieldId: 'F-001', acres: 40 });
const tileAfter = navOf(sE);
const sellE: any = await call(sE, 'sell_land', { parcelId: 'home_place_40' });
const tileAfterSale = navOf(sE);
console.log(
  'TILE_NAV',
  JSON.stringify({
    installCode: tile.code,
    tileCostCents: tile.data?.costCents,
    fieldTileNavCentsAfterInstall: tileAfter.fieldTileNavCents,
    structuresDeltaOnInstall: tileAfter.structures - tileBefore.structures,
    sellCode: sellE.code,
    netCashCents: sellE.data?.netCashCents,
    structuresDeltaOnSale: tileAfterSale.structures - tileAfter.structures,
    fieldTileNavCentsAfterSale: tileAfterSale.fieldTileNavCents,
    navTotalDeltaOnSale: tileAfterSale.total - tileAfter.total,
  }),
);

// ------------------------------------------------------------- F short loop
const sF = await boot();
await call(sF, 'buy_land', { parcelId: 'home_place_40' });
const sellF: any = await call(sF, 'sell_land', { parcelId: 'home_place_40' });
const cashAfterSale = stateOf(sF).finance.cashCents;
const navAfterSale = navOf(sF).total;
for (let i = 0; i < 5; i += 1) {
  await call(sF, 'advance_one_day', {});
}
console.log(
  'SHORT_LOOP',
  JSON.stringify({
    sellCode: sellF.code,
    cashAfterSale,
    cashAfter5Days: stateOf(sF).finance.cashCents,
    navAfterSale,
    navAfter5Days: navOf(sF).total,
    parcelsLeft: stateOf(sF).land.parcels.map((p: any) => p.parcelId),
    day: stateOf(sF).clock.day,
  }),
);
