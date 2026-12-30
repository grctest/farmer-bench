/**
 * Fixed-seed probe for the value-added-goods audit (prompt 41).
 * Executed from /workspace/farmer-bench with:
 *   bun run prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer/probes-current/probe-value-added.seed1.ts
 */
import { advancePhase } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '/workspace/farmer-bench/src/farmbench/engine/observe-views.ts';
import {
  advanceProcessingNight,
  effectiveShelfLifeDays,
  finishedGoodPriceCentsPerKg,
  PROCESSING_LINES,
} from '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts';
import { getBuyerStanding } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';
import { COUNTERPARTY } from '/workspace/farmer-bench/src/farmbench/engine/reputation.ts';
import { availableToolsForState } from '/workspace/farmer-bench/src/farmbench/tools/registry.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const opening = run.state;

const cash0 = opening.finance.cashCents;
const herds = opening.livestock.map((h: any) => ({
  id: h.id,
  species: h.speciesId,
  head: h.head,
  productUnits: h.productUnits,
}));
console.log(
  'PROBE opening',
  JSON.stringify(
    {
      seed: SEED,
      cashCents: cash0,
      herds,
      inventory: opening.inventory.map((l: any) => ({
        id: l.id,
        productId: l.productId,
        quantity: l.quantity,
        unit: l.unit,
        valueCents: l.valueCents,
      })),
      marketMilkCentsPerLb: opening.market?.pricesCents?.['milk'] ?? null,
      hasValueAdded: opening.extendedSystems?.valueAdded ?? null,
    },
    null,
    2,
  ),
);

const morningTools = availableToolsForState(opening, 'morning').map(
  (t: any) => t.name,
);
console.log(
  'PROBE availability',
  JSON.stringify(
    {
      buildProcessingLine: morningTools.includes('build_processing_line'),
      processValueAddedBatch: morningTools.includes('process_value_added_batch'),
      getValueAddedStatus: morningTools.includes('get_value_added_status'),
      disposeExpiredFinishedGood: morningTools.includes(
        'dispose_expired_finished_good',
      ),
      decommissionProcessingLine: morningTools.includes(
        'decommission_processing_line',
      ),
      sellProduct: morningTools.includes('sell_product'),
      sellDirect: morningTools.includes('sell_direct'),
    },
    null,
    2,
  ),
);

function sessionFor(state: any, phases = 0) {
  let clock = state.clock;
  for (let i = 0; i < phases; i += 1) clock = advancePhase(clock);
  return createSession({ ...run, state: { ...state, clock } });
}

// ---------------------------------------------------------------- build line
let working: any = opening;
let stagedCash = false;
if (working.finance.cashCents < PROCESSING_LINES.cheese.capitalCents) {
  stagedCash = true;
  working = {
    ...working,
    finance: {
      ...working.finance,
      cashCents: PROCESSING_LINES.cheese.capitalCents + 2_000_000,
    },
  };
}
const session = sessionFor(working);
const cashBeforeBuild = session.run.state.finance.cashCents;
const built = await invokeTool(session, 'build_processing_line', {
  kind: 'cheese',
});
const lineId = (built.data as any)?.id as string | undefined;
console.log(
  'PROBE build-line',
  JSON.stringify(
    {
      code: built.code,
      lineId,
      stagedCash,
      cashBefore: cashBeforeBuild,
      cashAfter: session.run.state.finance.cashCents,
      cashDelta: session.run.state.finance.cashCents - cashBeforeBuild,
      structures: session.run.state.structures.length,
      lines: session.run.state.extendedSystems?.valueAdded?.lines?.length,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- collect raw milk
let collected: any = null;
let rawLotId: string | undefined;
let rawSource = 'synthetic';
const dairyHerd = session.run.state.livestock.find(
  (h: any) => h.speciesId === 'dairy_cow',
);
if (dairyHerd !== undefined) {
  const attempt = await invokeTool(session, 'manage_livestock', {
    action: 'collect',
    herdId: dairyHerd.id,
    product: 'milk',
    unit: 'kg',
  });
  collected = attempt;
  if (attempt.code === 'OK') {
    rawLotId = (attempt.data as any)?.lotId;
    rawSource = 'collected';
  }
}
if (rawLotId === undefined) {
  rawLotId = 'L-PROBE-MILK-1';
  const rawMilk = {
    id: rawLotId,
    productId: 'milk',
    quantity: 100,
    unit: 'kg',
    valueCents: Math.round(100 * 19 * 2.2046226218),
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, rawMilk],
    },
  };
}
const rawLot = session.run.state.inventory.find(
  (l: any) => l.id === rawLotId,
);
console.log(
  'PROBE collect-raw',
  JSON.stringify(
    {
      rawSource,
      collectCode: collected?.code ?? null,
      rawLotId,
      rawLot: rawLot
        ? {
            productId: rawLot.productId,
            quantity: rawLot.quantity,
            unit: rawLot.unit,
            valueCents: rawLot.valueCents,
            centsPerKg: Math.round(rawLot.valueCents / rawLot.quantity),
          }
        : null,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- process
const cashBeforeProcess = session.run.state.finance.cashCents;
const processed = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: rawLotId,
  priceCentsPerKg: 1,
  grade: 'florist_a',
});
const processedData = processed.data as any;
const finishedLot = session.run.state.inventory.find(
  (l: any) => l.productId === 'processed_cheese',
);
const batch = session.run.state.extendedSystems?.valueAdded?.batches?.find(
  (b: any) => b.outputLotId === finishedLot?.id,
);
console.log(
  'PROBE process-batch',
  JSON.stringify(
    {
      code: processed.code,
      status: processed.status,
      batchId: processedData?.id,
      processedKg: processedData?.processedKg,
      outputKg: processedData?.outputKg,
      costCents: processedData?.costCents,
      outputValueCents: processedData?.outputValueCents,
      ignoredArgs: processedData?.ignoredArgs,
      batchIdState: batch?.id,
      finishedLot: finishedLot
        ? {
            id: finishedLot.id,
            productId: finishedLot.productId,
            quantity: finishedLot.quantity,
            unit: finishedLot.unit,
            grade: finishedLot.grade,
            valueCents: finishedLot.valueCents,
            centsPerKg: Math.round(
              finishedLot.valueCents / finishedLot.quantity,
            ),
            processedFromLotId: finishedLot.processedFromLotId,
          }
        : null,
      registerPriceCentsPerKg: finishedGoodPriceCentsPerKg('processed_cheese'),
      cashDelta: session.run.state.finance.cashCents - cashBeforeProcess,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- readouts
const status = await invokeTool(session, 'get_value_added_status', {});
const statusData = status.data as any;
const observation = buildObservation(session.run.state);
const observationSales = (observation.sales as any)?.saleableLots ?? [];
const boundedSales = buildSalesObservationSlices(session.run.state, false);
const boundedIds = boundedSales?.saleableLots?.map((r: any) => r.lotId) ?? [];
const finishedOnlyState = {
  ...session.run.state,
  inventory: session.run.state.inventory.filter(
    (l: any) => l.id === finishedLot?.id,
  ),
};
const finishedOnlySales = buildSalesObservationSlices(
  finishedOnlyState,
  false,
);
const finishedOnlyRow = finishedOnlySales?.saleableLots?.[0] as any;
console.log(
  'PROBE readouts',
  JSON.stringify(
    {
      statusCode: status.code,
      statusLines: statusData?.lines?.length,
      statusProfiles: Object.keys(statusData?.profiles ?? {}).length,
      statusFinishedLots: statusData?.finishedLots?.map((l: any) => ({
        lotId: l.lotId,
        salePriceCentsPerKg: l.salePriceCentsPerKg,
        expectedRevenueCents: l.expectedRevenueCents,
        shelfLifeRemainingDays: l.shelfLifeRemainingDays,
        spoilageSharePct: l.spoilageSharePct,
      })),
      observationSaleableLotIds: observationSales.map((r: any) => r.lotId),
      observationFinishedLotVisible: observationSales.some(
        (r: any) => r.lotId === finishedLot?.id,
      ),
      unboundedSaleableIds: boundedIds,
      unboundedFinishedVisible: boundedIds.includes(finishedLot?.id),
      finishedOnlyRow:
        finishedOnlyRow === undefined
          ? null
          : {
              lotId: finishedOnlyRow.lotId,
              basePriceCentsPerUnit: finishedOnlyRow.basePriceCentsPerUnit,
              netQuoteCentsPerUnit: finishedOnlyRow.netQuoteCentsPerUnit,
              buyerStandingMultiplier:
                finishedOnlyRow.buyerStandingMultiplier,
            },
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- in-date sell_product
const cashBeforeSale = session.run.state.finance.cashCents;
const standingBefore = getBuyerStanding(
  session.run.state,
  COUNTERPARTY.elevator,
).score;
const sale = await invokeTool(session, 'sell_product', {
  product: 'processed_cheese',
  quantity: finishedLot?.quantity ?? 0,
  priceCentsPerKg: 999_999,
  priceCents: 999_999,
  unitPriceCents: 999_999,
  grade: 'florist_a',
});
const saleData = sale.data as any;
const cashAfterSale = session.run.state.finance.cashCents;
const standingAfter = getBuyerStanding(
  session.run.state,
  COUNTERPARTY.elevator,
).score;
console.log(
  'PROBE sell-product-in-date',
  JSON.stringify(
    {
      code: sale.code,
      status: sale.status,
      priceCentsPerKg: saleData?.priceCentsPerKg,
      revenueCents: saleData?.revenueCents,
      ignoredArgs: saleData?.ignoredArgs,
      cashDelta: cashAfterSale - cashBeforeSale,
      expectedAtRegister: Math.round(
        (finishedLot?.quantity ?? 0) *
          (finishedGoodPriceCentsPerKg('processed_cheese') ?? 0),
      ),
      buyerStandingBefore: standingBefore,
      buyerStandingAfter: standingAfter,
      finishedLotsRemaining: session.run.state.inventory.filter(
        (l: any) => l.productId === 'processed_cheese',
      ).length,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- in-date sell_direct
const sessionDirect = sessionFor(session.run.state, 0);
// second batch for direct sale
sessionDirect.run = {
  ...sessionDirect.run,
  state: {
    ...sessionDirect.run.state,
    inventory: [
      ...sessionDirect.run.state.inventory,
      {
        id: 'L-PROBE-MILK-2',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: Math.round(100 * 19 * 2.2046226218),
      },
    ],
  },
};
const processed2 = await invokeTool(sessionDirect, 'process_value_added_batch', {
  lineId,
  lotId: 'L-PROBE-MILK-2',
});
const finished2 = sessionDirect.run.state.inventory.find(
  (l: any) => l.productId === 'processed_cheese',
);
const cashBeforeDirect = sessionDirect.run.state.finance.cashCents;
const directSale = await invokeTool(sessionDirect, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'processed_cheese',
  quantity: finished2?.quantity ?? 0,
  priceCentsPerKg: 1_000_000,
  priceCents: 1_000_000,
});
const directData = directSale.data as any;
console.log(
  'PROBE sell-direct-in-date',
  JSON.stringify(
    {
      processCode: processed2.code,
      code: directSale.code,
      priceCentsPerUnit: directData?.priceCentsPerUnit,
      revenueCents: directData?.revenueCents,
      grossChannelRevenueCents: directData?.grossChannelRevenueCents,
      labourCents: directData?.labourCents,
      channelPremiumPct: directData?.channelPremiumPct,
      ignoredArgs: directData?.ignoredArgs,
      cashDelta: sessionDirect.run.state.finance.cashCents - cashBeforeDirect,
      finishedLotsRemaining: sessionDirect.run.state.inventory.filter(
        (l: any) => l.productId === 'processed_cheese',
      ).length,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- expired path
// Move to the next day so the line's daily capacity resets, then process.
const day2Clock = (() => {
  let c = sessionDirect.run.state.clock;
  for (let i = 0; i < 4; i += 1) c = advancePhase(c);
  return c;
})();
const sessionExp = createSession({
  ...run,
  state: {
    ...sessionDirect.run.state,
    clock: day2Clock,
    inventory: [
      ...sessionDirect.run.state.inventory,
      {
        id: 'L-PROBE-MILK-3',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: Math.round(100 * 19 * 2.2046226218),
      },
    ],
  },
});
const processed3 = await invokeTool(sessionExp, 'process_value_added_batch', {
  lineId,
  lotId: 'L-PROBE-MILK-3',
});
const finished3 = sessionExp.run.state.inventory.find(
  (l: any) => l.productId === 'processed_cheese',
);
const batch3 = sessionExp.run.state.extendedSystems?.valueAdded?.batches?.find(
  (b: any) => b.outputLotId === finished3?.id,
);
// Move 61 days forward without running the Night pass yet.
let clock = sessionExp.run.state.clock;
for (let i = 0; i < 61 * 4; i += 1) clock = advancePhase(clock);
const expState = { ...sessionExp.run.state, clock };
const sessionExpired = createSession({ ...run, state: expState });
const cashBeforeExpired = sessionExpired.run.state.finance.cashCents;
const expiredSale = await invokeTool(sessionExpired, 'sell_product', {
  product: 'processed_cheese',
  quantity: finished3?.quantity ?? 0,
});
const expiredDirect = await invokeTool(sessionExpired, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'processed_cheese',
  quantity: finished3?.quantity ?? 0,
});
const cashAfterExpired = sessionExpired.run.state.finance.cashCents;
const disposeBeforeNight = await invokeTool(
  sessionExpired,
  'dispose_expired_finished_good',
  { lotId: finished3?.id },
);
const nightState = advanceProcessingNight(
  sessionExpired.run.state,
  sessionExpired.run.state.clock,
);
const batchAfterNight = nightState.extendedSystems?.valueAdded?.batches?.find(
  (b: any) => b.outputLotId === finished3?.id,
);
const lotAfterNight = nightState.inventory.find(
  (l: any) => l.id === finished3?.id,
);
const sessionNight = createSession({ ...run, state: nightState });
const cashBeforeDispose = sessionNight.run.state.finance.cashCents;
const dispose = await invokeTool(
  sessionNight,
  'dispose_expired_finished_good',
  { lotId: finished3?.id },
);
console.log(
  'PROBE expired-path',
  JSON.stringify(
    {
      processCode: processed3.code,
      batchProducedDay: batch3?.producedDay,
      shelfLifeDays: batch3?.shelfLifeDays,
      effectiveShelfLifeDays:
        batch3 === undefined
          ? null
          : effectiveShelfLifeDays(expState, batch3),
      clock: {
        yearIndex: expState.clock.yearIndex,
        day: expState.clock.day,
        phase: expState.clock.phase,
      },
      expiredSellProductCode: expiredSale.code,
      expiredSellDirectCode: expiredDirect.code,
      expiredDirectData: expiredDirect.data,
      disposeBeforeNightCode: disposeBeforeNight.code,
      cashDeltaFromExpiredAttempts: cashAfterExpired - cashBeforeExpired,
      batchSpoiledBeforeNight: batch3?.spoiled,
      afterNight: {
        batchSpoiled: batchAfterNight?.spoiled,
        lotValueBefore: finished3?.valueCents,
        lotValueAfter: lotAfterNight?.valueCents,
      },
      disposeCode: dispose.code,
      disposeData: dispose.data,
      disposeCashDelta:
        sessionNight.run.state.finance.cashCents - cashBeforeDispose,
      lotRemainingAfterDispose: sessionNight.run.state.inventory.some(
        (l: any) => l.id === finished3?.id,
      ),
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- quarantine guard
const quarantinedState = {
  ...sessionExp.run.state,
  inventory: [
    ...sessionExp.run.state.inventory,
    {
      id: 'L-PROBE-MILK-Q',
      productId: 'milk',
      quantity: 50,
      unit: 'kg',
      valueCents: Math.round(50 * 19 * 2.2046226218),
      quarantined: true,
    },
  ],
};
const sessionQ = createSession({ ...run, state: quarantinedState });
const qProcess = await invokeTool(sessionQ, 'process_value_added_batch', {
  lineId,
  lotId: 'L-PROBE-MILK-Q',
});
console.log(
  'PROBE quarantine',
  JSON.stringify(
    { processCode: qProcess.code, data: qProcess.data },
    null,
    2,
  ),
);
