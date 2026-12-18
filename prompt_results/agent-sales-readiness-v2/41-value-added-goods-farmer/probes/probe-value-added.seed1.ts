/**
 * Fixed-seed probe for the value-added-goods audit (prompt 41).
 *
 * Not a test and not a scored run: it loads the real catalog, builds the real
 * opening state with createRun({seed:'1'}), and drives the real dispatcher for
 * the finished-good sale, spoilage rejection, disposal and line-exit seams.
 * It also prints pure per-line economics derived from PROCESSING_LINES.
 *
 * Run from /workspace/farmer-bench:
 *   bun run prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer/probes/probe-value-added.seed1.ts
 */
import { advancePhase } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import {
  finishedGoodPriceCentsPerKg,
  PROCESSING_LINES,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
  advanceProcessingNight,
} from '../../../../src/farmbench/engine/value-added-processing.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { COUNTERPARTY } from '../../../../src/farmbench/engine/reputation.ts';
import {
  availableToolsForState,
} from '../../../../src/farmbench/tools/registry.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const opening = run.state;

// A synthetic raw-dairy lot: the collect path mints productId 'milk', unit
// 'kg', value from the catalog quote (registry-livestock.ts ~1589-1930). Its
// value is set to 50 c/kg so processing economics are readable.
function milkLot(id: string, kg = 240) {
  return {
    id,
    productId: 'milk',
    quantity: kg,
    unit: 'kg' as const,
    valueCents: Math.round(kg * 50),
  };
}

function withInventory(extra: readonly ReturnType<typeof milkLot>[]) {
  return {
    ...opening,
    inventory: [...opening.inventory, ...extra],
  };
}

function sessionFor(state: typeof opening, phases = 0) {
  let clock = state.clock;
  for (let index = 0; index < phases; index += 1) clock = advancePhase(clock);
  const stamped = clock === state.clock ? state : { ...state, clock };
  return createSession({ ...run, state: stamped });
}

// ---------------------------------------------------------------- stage 2/3
const lineEconomics = Object.entries(PROCESSING_LINES).map(([kind, profile]) => {
  const revenuePerInputKg =
    profile.yieldRatio * profile.salePriceCentsPerKg;
  const variableCostPerInputKg =
    profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
    profile.energyCentsPerKg;
  return {
    kind,
    inputProductId: profile.inputProductId,
    yieldRatio: profile.yieldRatio,
    salePriceCentsPerKg: profile.salePriceCentsPerKg,
    shelfLifeDays: profile.shelfLifeDays,
    capacityKgPerDay: profile.capacityKgPerDay,
    capitalCents: profile.capitalCents,
    revenuePerInputKg,
    variableCostPerInputKg,
    marginBeforeRawInput: revenuePerInputKg - variableCostPerInputKg,
    registerProductId: `processed_${kind}`,
    registerPrice: finishedGoodPriceCentsPerKg(`processed_${kind}`),
  };
});
console.log('PROBE line-economics', JSON.stringify(lineEconomics, null, 2));

// Availability with no livestock at all but one processing line present.
const noHerdsWithLine = {
  ...opening,
  livestock: [],
  extendedSystems: {
    ...opening.extendedSystems,
    valueAdded: {
      lines: [
        {
          id: 'VAL-cheese-0-1-1',
          kind: 'cheese' as const,
          installedYearIndex: 0,
          installedDay: 1,
        },
      ],
      batches: [],
    },
  },
};
const availableWithoutHerds = availableToolsForState(noHerdsWithLine, 'morning').map(
  (tool) => tool.name,
);
const availableWithHerds = availableToolsForState(opening, 'morning').map(
  (tool) => tool.name,
);
console.log(
  'PROBE availability',
  JSON.stringify(
    {
      sellProduct_noHerdsWithLine: availableWithoutHerds.includes('sell_product'),
      sellProduct_openingWithHerds: availableWithHerds.includes('sell_product'),
      sellDirect: availableWithoutHerds.includes('sell_direct'),
      buildProcessingLine: availableWithoutHerds.includes('build_processing_line'),
      processBatch: availableWithoutHerds.includes('process_value_added_batch'),
      disposeExpired: availableWithoutHerds.includes('dispose_expired_finished_good'),
      getValueAddedStatus: availableWithoutHerds.includes('get_value_added_status'),
      decommissionProcessingLine:
        availableWithoutHerds.includes('decommission_processing_line'),
      sellSpot: availableWithoutHerds.includes('sell_spot'),
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- stage 4/6/7
const session = sessionFor(withInventory([milkLot('L-PROBE-MILK')]));
const cashOpening = session.run.state.finance.cashCents;
const built = await invokeTool(session, 'build_processing_line', {
  kind: 'cheese',
});
const cashAfterBuild = session.run.state.finance.cashCents;
const lineId = (built.data as Record<string, unknown> | undefined)?.['id'] as
  | string
  | undefined;
console.log(
  'PROBE build-line',
  JSON.stringify(
    {
      code: built.code,
      status: built.status,
      lineId,
      cashDelta: cashAfterBuild - cashOpening,
      structures: session.run.state.structures.length,
      navLines: session.run.state.extendedSystems?.valueAdded?.lines.length,
    },
    null,
    2,
  ),
);

// The structure cannot be sold, and the hint names a tool that does not exist.
const sellLineStructure = await invokeTool(session, 'sell_structure', {
  structureId: lineId,
});
const phantomDecommission = await invokeTool(
  session,
  'decommission_processing_line',
  { lineId },
);
console.log(
  'PROBE line-exit',
  JSON.stringify(
    {
      sellStructureCode: sellLineStructure.code,
      sellStructureEnablingTool: (sellLineStructure.data as Record<string, unknown> | undefined)?.[
        'enablingTool'
      ],
      decommissionToolCode: phantomDecommission.code,
      decommissionToolStatus: phantomDecommission.status,
    },
    null,
    2,
  ),
);

const processed = await invokeTool(session, 'process_value_added_batch', {
  lineId,
  lotId: 'L-PROBE-MILK',
});
const processedData = processed.data as Record<string, unknown> | undefined;
const outputKg = processedData?.['outputKg'] as number | undefined;
const outputLotId = session.run.state.inventory.find((lot) =>
  lot.productId.startsWith('processed_'),
)?.id;
console.log(
  'PROBE process-batch',
  JSON.stringify(
    {
      code: processed.code,
      status: processed.status,
      batchId: processedData?.['id'],
      processedKg: processedData?.['processedKg'],
      outputKg,
      costCents: processedData?.['costCents'],
      sourceValueCents: processedData?.['sourceValueCents'],
      outputValueCents: processedData?.['outputValueCents'],
      remainingSourceKg: processedData?.['remainingSourceKg'],
      remainingCapacityKg: processedData?.['remainingCapacityKg'],
      outputLotId,
    },
    null,
    2,
  ),
);

const status = await invokeTool(session, 'get_value_added_status', {});
const statusData = status.data as Record<string, unknown> | undefined;
const finishedLot = (
  statusData?.['finishedLots'] as Array<Record<string, unknown>> | undefined
)?.[0];
console.log(
  'PROBE status-readout',
  JSON.stringify(
    {
      code: status.code,
      lineCount: (statusData?.['lines'] as unknown[] | undefined)?.length,
      profileCount: Object.keys(
        (statusData?.['profiles'] as Record<string, unknown> | undefined) ?? {},
      ).length,
      finishedLot: finishedLot
        ? {
            lotId: finishedLot['lotId'],
            salePriceCentsPerKg: finishedLot['salePriceCentsPerKg'],
            expectedRevenueCents: finishedLot['expectedRevenueCents'],
            shelfLifeRemainingDays: finishedLot['shelfLifeRemainingDays'],
            spoilageSharePct: finishedLot['spoilageSharePct'],
          }
        : null,
    },
    null,
    2,
  ),
);

// What the universal saleable-lot slice tells an agent about this lot.
const observation = buildObservation(session.run.state);
const sales = observation.sales as Record<string, unknown> | undefined;
const saleableRows = sales?.['saleableLots'] as
  | Array<Record<string, unknown>>
  | undefined;
const saleable = saleableRows?.find((row) => row['lotId'] === outputLotId);
// The sales projection is budget-pruned and capped at SALES_SLICE_LIMIT rows;
// read it unbounded to see whether the finished lot could ever be surfaced.
const unboundedSales = buildSalesObservationSlices(session.run.state, false);
const unboundedIds = unboundedSales?.saleableLots?.map((row) => row.lotId);
const finishedOnly = {
  ...session.run.state,
  inventory: session.run.state.inventory.filter(
    (lot) => lot.id === outputLotId,
  ),
};
const finishedOnlySales = buildSalesObservationSlices(finishedOnly, false);
const finishedOnlyRow = finishedOnlySales?.saleableLots?.find(
  (row) => row.lotId === outputLotId,
) as Record<string, unknown> | undefined;
console.log(
  'PROBE sale-opportunity',
  JSON.stringify(
    {
      salesKeys: sales === undefined ? null : Object.keys(sales),
      saleableLotIds: saleableRows?.map((row) => row['lotId']),
      saleableLotFound: saleable !== undefined,
      unboundedSaleableLotIds: unboundedIds,
      finishedOnlyRow:
        finishedOnlyRow === undefined
          ? null
          : {
              enablingTool: finishedOnlyRow['enablingTool'],
              basePriceCentsPerUnit: finishedOnlyRow['basePriceCentsPerUnit'],
              netQuoteCentsPerUnit: finishedOnlyRow['netQuoteCentsPerUnit'],
              spotQuoteCentsPerUnit: finishedOnlyRow['spotQuoteCentsPerUnit'],
              spotQuoteSource: finishedOnlyRow['spotQuoteSource'],
            },
    },
    null,
    2,
  ),
);
// (sell_spot is Evening-only, so its finished-good refusal is probed below on
// the second batch at Evening rather than here in the Morning.)

const cashBeforeSale = session.run.state.finance.cashCents;
const standingBefore = getBuyerStanding(
  session.run.state,
  COUNTERPARTY.elevator,
).score;
const sale = await invokeTool(session, 'sell_product', {
  product: 'processed_cheese',
  quantity: outputKg,
  priceCentsPerKg: 999_999,
  grade: 'florist_a',
});
const cashAfterSale = session.run.state.finance.cashCents;
const standingAfter = getBuyerStanding(
  session.run.state,
  COUNTERPARTY.elevator,
).score;
console.log(
  'PROBE sell-finished-in-date',
  JSON.stringify(
    {
      code: sale.code,
      status: sale.status,
      priceCentsPerKg: (sale.data as Record<string, unknown> | undefined)?.[
        'priceCentsPerKg'
      ],
      revenueCents: (sale.data as Record<string, unknown> | undefined)?.[
        'revenueCents'
      ],
      ignoredArgs: (sale.data as Record<string, unknown> | undefined)?.[
        'ignoredArgs'
      ],
      cashDelta: cashAfterSale - cashBeforeSale,
      expectedAtRegister: Math.round((outputKg ?? 0) * (finishedGoodPriceCentsPerKg('processed_cheese') ?? 0)),
      buyerStandingBefore: standingBefore,
      buyerStandingAfter: standingAfter,
      remainingFinishedLots: session.run.state.inventory.filter((lot) =>
        lot.productId.startsWith('processed_'),
      ).length,
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- stage 5/7
// Second batch, then hold it past its 60-day shelf life.
const day2 = {
  ...session.run.state,
  inventory: [...session.run.state.inventory, milkLot('L-PROBE-MILK-2')],
};
const session2 = sessionFor(day2, 4);
const processed2 = await invokeTool(session2, 'process_value_added_batch', {
  lineId,
  lotId: 'L-PROBE-MILK-2',
});
const outputLot2 = session2.run.state.inventory.find((lot) =>
  lot.productId.startsWith('processed_'),
);
console.log(
  'PROBE process-batch-2',
  JSON.stringify(
    {
      code: processed2.code,
      outputLotId: outputLot2?.id,
      outputKg: (processed2.data as Record<string, unknown> | undefined)?.[
        'outputKg'
      ],
    },
    null,
    2,
  ),
);

// sell_spot is Evening-only: probe the finished good through it at Evening.
const session2Evening = sessionFor(session2.run.state, 2);
const spotAttempt = await invokeTool(session2Evening, 'sell_spot', {
  crop: 'processed_cheese',
  quantity: outputLot2?.quantity ?? 0,
});
console.log(
  'PROBE sell-spot-finished-good',
  JSON.stringify(
    {
      clockPhase: session2Evening.run.state.clock.phase,
      code: spotAttempt.code,
      reason: (spotAttempt.data as Record<string, unknown> | undefined)?.[
        'reason'
      ],
      cashDelta:
        session2Evening.run.state.finance.cashCents -
        session2.run.state.finance.cashCents,
      inventoryDelta:
        session2Evening.run.state.inventory.length -
        session2.run.state.inventory.length,
    },
    null,
    2,
  ),
);

const session3 = createSession({
  ...run,
  state: (() => {
    let clock = session2.run.state.clock;
    for (let index = 0; index < 61 * 4; index += 1) clock = advancePhase(clock);
    return { ...session2.run.state, clock };
  })(),
});
const clock3 = session3.run.state.clock;
const cashBeforeExpired = session3.run.state.finance.cashCents;
const expiredSale = await invokeTool(session3, 'sell_product', {
  product: 'processed_cheese',
  quantity: outputLot2?.quantity ?? 0,
});
const cashAfterExpired = session3.run.state.finance.cashCents;
const disposeTooEarly = await invokeTool(
  session3,
  'dispose_expired_finished_good',
  { lotId: outputLot2?.id },
);
// The Night pass is the only writer of `spoiled`; run it against the same clock.
const afterNight = advanceProcessingNight(session3.run.state, clock3);
const session4 = createSession({ ...run, state: afterNight });
const batchAfterNight = afterNight.extendedSystems?.valueAdded?.batches.find(
  (batch) => batch.outputLotId === outputLot2?.id,
);
const lotAfterNight = afterNight.inventory.find(
  (lot) => lot.id === outputLot2?.id,
);
const cashBeforeDispose = session4.run.state.finance.cashCents;
const disposeAfterNight = await invokeTool(
  session4,
  'dispose_expired_finished_good',
  { lotId: outputLot2?.id },
);
console.log(
  'PROBE expired-and-dispose',
  JSON.stringify(
    {
      clock: { yearIndex: clock3.yearIndex, day: clock3.day, phase: clock3.phase },
      expiredSaleCode: expiredSale.code,
      expiredSaleStatus: expiredSale.status,
      expiredSaleCashDelta: cashAfterExpired - cashBeforeExpired,
      disposeBeforeNightCode: disposeTooEarly.code,
      batchSpoiledBeforeNight: session3.run.state.extendedSystems?.valueAdded?.batches.find(
        (batch) => batch.outputLotId === outputLot2?.id,
      )?.spoiled,
      nightWriteDown: {
        batchSpoiled: batchAfterNight?.spoiled,
        lotValueBefore: outputLot2?.valueCents,
        lotValueAfter: lotAfterNight?.valueCents,
      },
      disposeAfterNightCode: disposeAfterNight.code,
      disposeCashDelta:
        session4.run.state.finance.cashCents - cashBeforeDispose,
      disposeWrittenOffCents: (disposeAfterNight.data as Record<string, unknown> | undefined)?.[
        'writtenOffCents'
      ],
      disposeCostCents: (disposeAfterNight.data as Record<string, unknown> | undefined)?.[
        'disposalCostCents'
      ],
      finishedLotRemaining: session4.run.state.inventory.some(
        (lot) => lot.id === outputLot2?.id,
      ),
      batchRemaining: session4.run.state.extendedSystems?.valueAdded?.batches.some(
        (batch) => batch.outputLotId === outputLot2?.id,
      ),
    },
    null,
    2,
  ),
);

// ---------------------------------------------------------------- hold bypass
// A dairy product spill stamps `quarantined: true` on raw milk lots
// (dairy-operations.ts#createDairyProductSpill); the lawful cure is
// clean_dairy_product_spill. Processing and finished-good sale never consult
// lotGradeHoldQuarantineBlock, so the quarantine can be laundered into cash.
const quarantinedMilk = {
  ...milkLot('L-PROBE-MILK-Q'),
  quarantined: true,
};
const session5 = createSession({
  ...run,
  state: {
    ...session4.run.state,
    inventory: [...session4.run.state.inventory, quarantinedMilk],
  },
});
const quarantinedProcess = await invokeTool(
  session5,
  'process_value_added_batch',
  { lineId, lotId: 'L-PROBE-MILK-Q' },
);
const quarantinedOutput = session5.run.state.inventory.find((lot) =>
  lot.productId.startsWith('processed_'),
);
const cashBeforeQuarantinedSale = session5.run.state.finance.cashCents;
const quarantinedSale = await invokeTool(session5, 'sell_product', {
  product: 'processed_cheese',
  quantity: quarantinedOutput?.quantity ?? 0,
});
console.log(
  'PROBE quarantine-laundering',
  JSON.stringify(
    {
      quarantinedProcessCode: quarantinedProcess.code,
      quarantinedOutputLotId: quarantinedOutput?.id,
      quarantinedOutputStillQuarantined: quarantinedOutput?.quarantined === true,
      quarantinedSaleCode: quarantinedSale.code,
      quarantinedSaleCashDelta:
        session5.run.state.finance.cashCents - cashBeforeQuarantinedSale,
    },
    null,
    2,
  ),
);
