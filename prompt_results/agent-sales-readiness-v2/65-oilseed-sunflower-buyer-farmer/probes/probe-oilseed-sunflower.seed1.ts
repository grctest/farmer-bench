/**
 * Fixed-seed dispatcher probe for the oilseed-sunflower-buyer audit.
 * Opens a real run (seed configurable via argv), injects a pound-denominated
 * oilseed sunflower lot and an ornamental sunflower_flowers bunch lot, then
 * drives the real `get_market_channels` / `sell_direct` / `get_market_standing`
 * / `get_observation` handlers through the dispatcher. It also mints a real
 * sunflower harvest via applyCropWorkOrderCompletion to inspect the lot unit and
 * value. No mocking.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { oilseedLbPerBushel } from '../../../../src/farmbench/engine/crop-quality.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { applyCropWorkOrderCompletion } from '../../../../src/farmbench/engine/crop-completion.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../../../src/farmbench/engine/scheduler/work-orders.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);

function harvestOrder(
  field: FarmState['fields'][number],
  operation: 'plant' | 'harvest',
): WorkOrderState {
  return {
    id: `WO-PROBE-${operation.toUpperCase()}`,
    operation,
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData:
      operation === 'plant'
        ? {
            kind: 'plant_crop',
            cropId: 'sunflower',
            seedUnits: 22_000 * field.acres,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
          }
        : ({ kind: 'harvest_crop', cropId: 'sunflower' } as WorkOrderEffectData),
  };
}

const catalog = await loadCatalogBundle();
{
  const base = buildStartingState(catalog);
  const field = base.fields[0]!;
  const plantClock = { ...base.clock, day: 90 };
  const planted = applyCropWorkOrderCompletion(
    { ...base, clock: plantClock },
    harvestOrder(field, 'plant'),
    catalog.crops,
    plantClock,
    catalog.grainHandling,
  );
  const plantedField = planted.fields[0]!;
  const matureField = {
    ...plantedField,
    cropStand: {
      ...plantedField.cropStand!,
      gddTarget: 1200,
      yieldPotentialPerAcre: 2_200,
      stage: 'mature' as const,
      gddAccrued: 1200,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: 2_200,
    },
  };
  const harvestClock = { ...base.clock, day: 280 };
  const harvested = applyCropWorkOrderCompletion(
    { ...planted, fields: [matureField], clock: harvestClock },
    harvestOrder(matureField, 'harvest'),
    catalog.crops,
    harvestClock,
    catalog.grainHandling,
  );
  const lot = harvested.inventory.find((entry) =>
    entry.id.startsWith('L-WO-PROBE-HARVEST'),
  );
  console.log(
    JSON.stringify({
      label: 'harvest path: applyCropWorkOrderCompletion sunflower',
      lotId: lot?.id ?? null,
      unit: lot?.unit ?? null,
      quantity: lot?.quantity ?? null,
      valueCents: lot?.valueCents ?? null,
      valueCentsPerUnit: lot?.valueCentsPerUnit ?? null,
      testWeight: lot?.testWeight ?? null,
      moisturePct: lot?.moisturePct ?? null,
      handlingClass: lot?.storageQuality?.handlingClass ?? null,
      grade: lot?.grade ?? null,
      impliedOilseedBushels:
        lot !== undefined && oilseedLbPerBushel('sunflower') !== undefined
          ? lot.quantity / oilseedLbPerBushel('sunflower')!
          : null,
    }),
  );
  if (lot !== undefined) {
    const entry = findTool('sell_direct');
    if (entry !== undefined) {
      const res = entry.invoke(
        harvested,
        {
          channel: 'oil_crush',
          crop: 'sunflower',
          quantity: 50000,
          lotId: lot.id,
        },
        { catalog, seed },
      );
      const data = res.data as Record<string, unknown>;
      console.log(
        JSON.stringify({
          label: 'harvested lb lot sold to oil_crush (tool invoke)',
          code: res.code,
          priceCentsPerUnit: data['priceCentsPerUnit'],
          basePriceCentsPerUnit: data['basePriceCentsPerUnit'],
          grade: data['grade'],
          saleUnit: data['saleUnit'],
          revenueCents: data['revenueCents'],
          labourCents: data['labourCents'],
        }),
      );
    }
  }
}

const sunflowerLot = (
  id: string,
  grade: string,
  quantityLb: number,
  valueCentsPerLb: number,
) => ({
  id,
  productId: 'sunflower',
  quantity: quantityLb,
  unit: 'lb',
  grade,
  valueCents: Math.round(quantityLb * valueCentsPerLb),
  moisturePct: 9,
  testWeight: 30,
});

const bunchLot = {
  id: 'L-SUNFLOWER-FLOWERS-PROBE',
  productId: 'sunflower_flowers',
  quantity: 80,
  unit: 'bunch',
  grade: 'florist_a',
  valueCents: 72000,
  storageQuality: {
    handlingClass: 'ornamental',
    flowerQuality: {
      grade: 'florist_a',
      turgorPct: 92,
      stemLengthCm: 60,
      bloomCount: 5,
      damagePct: 2,
      initialVaseLifeDays: 7,
      remainingVaseLifeDays: 7,
    },
  },
};

(session.run as { state: unknown }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    sunflowerLot('L-SUN-PROBE-1', 'US No. 1', 6000, 25),
    sunflowerLot('L-SUN-PROBE-2', 'US No. 2', 3000, 25),
    bunchLot,
  ],
};

const pick = (result: Awaited<ReturnType<typeof invokeTool>>) => {
  const data = result.data as Record<string, unknown>;
  return {
    ok: result.ok,
    code: result.code,
    channel: data['channel'],
    crop: data['crop'],
    lotId: data['lotId'],
    priceCentsPerUnit: data['priceCentsPerUnit'],
    basePriceCentsPerUnit: data['basePriceCentsPerUnit'],
    saleUnit: data['saleUnit'],
    grade: data['grade'],
    quantity: data['quantity'],
    labourCents: data['labourCents'],
    standing: data['standing'],
    nextStanding: data['nextStanding'],
    remainingCapacity: data['remainingCapacity'],
    revenueCents: data['revenueCents'],
    ignoredArgs: data['ignoredArgs'],
    accepted: data['accepted'],
    expectedUnit: data['expectedUnit'],
    actualUnit: data['actualUnit'],
    reason: data['reason'],
    enablingTool: data['enablingTool'],
    navCents: result.navCents,
    stateHash: result.stateHash,
  };
};

console.log(
  JSON.stringify({
    label: 'oilseedLbPerBushel(sunflower)',
    value: oilseedLbPerBushel('sunflower'),
    sunflowerFlowers: oilseedLbPerBushel('sunflower_flowers') ?? null,
  }),
);

const channels = await invokeTool(session, 'get_market_channels', {
  cropId: 'sunflower',
});
const rows = (channels.data as { channels: readonly Record<string, unknown>[] })
  .channels;
const oilRow = rows.find((row) => row['id'] === 'oil_crush');
const floristRow = rows.find((row) => row['id'] === 'florist_direct');
console.log(
  JSON.stringify({
    label: 'get_market_channels crop=sunflower',
    channelIds: rows.map((row) => row['id']),
    oil_crush: oilRow
      ? {
          saleUnit: oilRow['saleUnit'],
          capacity: oilRow['capacity'],
          remainingCapacity: oilRow['remainingCapacity'],
          soldToday: oilRow['soldToday'],
          effectivePremiumPct: oilRow['effectivePremiumPct'],
          headlinePremiumPct: oilRow['headlinePremiumPct'],
          buyerStanding: oilRow['buyerStanding'],
          accepted_grades: oilRow['accepted_grades'] ?? null,
          gateSatisfied: oilRow['gateSatisfied'],
          enablingTool: oilRow['enablingTool'],
        }
      : null,
    florist_direct_exposed_for_sunflower: floristRow !== undefined,
  }),
);

const cashBefore = session.run.state.finance.cashCents;
const inventoryBefore = session.run.state.inventory.find(
  (lot) => lot.id === 'L-SUN-PROBE-1',
);

const honest = await invokeTool(session, 'sell_direct', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 2000,
  lotId: 'L-SUN-PROBE-1',
});
const inventoryAfter = session.run.state.inventory.find(
  (lot) => lot.id === 'L-SUN-PROBE-1',
);
console.log(
  JSON.stringify({
    label: 'honest oil_crush sale: 2000 lb sunflower US No. 1',
    ...pick(honest),
    cashAfter: session.run.state.finance.cashCents,
    cashDelta: session.run.state.finance.cashCents - cashBefore,
    lotQtyBefore: inventoryBefore?.quantity ?? null,
    lotQtyAfter: inventoryAfter === undefined ? 0 : inventoryAfter.quantity,
  }),
);

const channelsAfter = await invokeTool(session, 'get_market_channels', {
  cropId: 'sunflower',
});
const afterRow = (
  channelsAfter.data as { channels: readonly Record<string, unknown>[] }
).channels.find((row) => row['id'] === 'oil_crush');
console.log(
  JSON.stringify({
    label: 'get_market_channels oil_crush AFTER 2000 lb sale',
    soldToday: afterRow?.['soldToday'],
    remainingCapacity: afterRow?.['remainingCapacity'],
    capacity: afterRow?.['capacity'],
    counterKey: afterRow?.['counterKey'],
  }),
);

const standingAfterSale = await invokeTool(session, 'get_market_standing', {});
console.log(
  JSON.stringify({
    label: 'get_market_standing after sale',
    counterpartyStanding:
      (standingAfterSale.data as Record<string, unknown>)['counterpartyStanding'],
    directSales:
      (standingAfterSale.data as Record<string, unknown>)['directSales'],
  }),
);

const forged = await invokeTool(session, 'sell_direct', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 1000,
  lotId: 'L-SUN-PROBE-1',
  priceCentsPerUnit: 99999,
  price: 99999,
  unit: 'bu',
});
console.log(
  JSON.stringify({
    label: 'forged caller price/unit on oil_crush',
    ...pick(forged),
  }),
);

const forgedGrade = await invokeTool(session, 'sell_direct', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 1000,
  lotId: 'L-SUN-PROBE-2',
  grade: 'US No. 1',
});
console.log(
  JSON.stringify({
    label: 'forged caller grade on US No. 2 sunflower lot',
    ...pick(forgedGrade),
  }),
);

const gradeTruth = await invokeTool(session, 'sell_direct', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 1000,
  lotId: 'L-SUN-PROBE-2',
});
console.log(
  JSON.stringify({
    label: 'grade truth: US No. 2 sunflower lot (no caller grade)',
    ...pick(gradeTruth),
  }),
);

const cashBeforeLeak = session.run.state.finance.cashCents;
const leak1 = await invokeTool(session, 'sell_direct', {
  channel: 'florist_direct',
  crop: 'sunflower_flowers',
  quantity: 500,
  lotId: 'L-SUN-PROBE-1',
});
console.log(
  JSON.stringify({
    label: 'leakage 1: oilseed lb lot into florist_direct under flower label',
    ...pick(leak1),
    cashDelta: session.run.state.finance.cashCents - cashBeforeLeak,
  }),
);

const cashBeforeLeak2 = session.run.state.finance.cashCents;
const leak2 = await invokeTool(session, 'sell_direct', {
  channel: 'florist_direct',
  crop: 'sunflower',
  quantity: 500,
  lotId: 'L-SUN-PROBE-1',
});
console.log(
  JSON.stringify({
    label: 'leakage 2: sunflower crop into florist_direct',
    ...pick(leak2),
    cashDelta: session.run.state.finance.cashCents - cashBeforeLeak2,
  }),
);

const cashBeforeLeak3 = session.run.state.finance.cashCents;
const leak3 = await invokeTool(session, 'sell_direct', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 10,
  lotId: 'L-SUNFLOWER-FLOWERS-PROBE',
});
console.log(
  JSON.stringify({
    label: 'leakage 3: sunflower_flowers bunch lot into oil_crush',
    ...pick(leak3),
    cashDelta: session.run.state.finance.cashCents - cashBeforeLeak3,
  }),
);

const directCheck = (label: string, args: Record<string, unknown>) => {
  const entry = findTool('sell_direct');
  if (entry === undefined) return;
  const stateBefore = session.run.state;
  const res = entry.invoke(stateBefore, args, { catalog, seed });
  console.log(
    JSON.stringify({
      label,
      code: res.code,
      stateUnchangedByIdentity: res.state === stateBefore,
      dataKeys: Object.keys(res.data as Record<string, unknown>),
    }),
  );
};
directCheck('direct invoke leakage 1 (no dispatcher clock advance)', {
  channel: 'florist_direct',
  crop: 'sunflower_flowers',
  quantity: 500,
  lotId: 'L-SUN-PROBE-1',
});
directCheck('direct invoke leakage 2 (no dispatcher clock advance)', {
  channel: 'florist_direct',
  crop: 'sunflower',
  quantity: 500,
  lotId: 'L-SUN-PROBE-1',
});
directCheck('direct invoke leakage 3 (no dispatcher clock advance)', {
  channel: 'oil_crush',
  crop: 'sunflower',
  quantity: 10,
  lotId: 'L-SUNFLOWER-FLOWERS-PROBE',
});

const obs = await invokeTool(session, 'get_observation', {});
const obsData = obs.data as Record<string, unknown>;
const saleSlice = (obsData['sales'] ?? {}) as Record<string, unknown>;
const saleable = (saleSlice['saleableLots'] ?? []) as readonly Record<
  string,
  unknown
>[];
const oilLotRow = saleable.find((row) => row['lotId'] === 'L-SUN-PROBE-1');
console.log(
  JSON.stringify({
    label: 'get_observation with 4 opening lots + 3 injected lots',
    saleableLotIds: saleable.map((row) => row['lotId']),
    oilLotVisible: oilLotRow !== undefined,
    opportunityTools: (
      (obsData['opportunities'] ?? []) as readonly Record<string, unknown>[]
    ).map((row) => row['enablingTool'] ?? row['tool'] ?? null),
  }),
);

// A clean observation where the sunflower lot is inside the 4-lot slice.
const isolated = {
  ...session.run.state,
  inventory: [sunflowerLot('L-SUN-OBS', 'US No. 1', 4000, 25)],
};
(session.run as { state: unknown }).state = isolated;
const obs2 = await invokeTool(session, 'get_observation', {});
const obs2Data = obs2.data as Record<string, unknown>;
const obs2Saleable =
  ((obs2Data['sales'] ?? {})['saleableLots'] ?? []) as readonly Record<
    string,
    unknown
  >[];
const obs2Row = obs2Saleable.find((row) => row['lotId'] === 'L-SUN-OBS');
console.log(
  JSON.stringify({
    label: 'get_observation with sunflower lot inside slice',
    row: obs2Row
      ? {
          cost: {
            lotId: obs2Row['lotId'],
            cropId: obs2Row['cropId'],
            unit: obs2Row['unit'],
            grade: obs2Row['grade'],
            basePriceCentsPerUnit: obs2Row['basePriceCentsPerUnit'],
            netQuoteCentsPerUnit: obs2Row['netQuoteCentsPerUnit'],
            spotQuoteCentsPerUnit: obs2Row['spotQuoteCentsPerUnit'],
            enablingTool: obs2Row['enablingTool'],
          },
        }
      : null,
    oilCrushInCatalogues:
      ((obs2Data['catalogues'] ?? {})['channels'] as readonly Record<
        string,
        unknown
      >[])
        .find((row) => row['id'] === 'oil_crush') ?? null,
  }),
);
