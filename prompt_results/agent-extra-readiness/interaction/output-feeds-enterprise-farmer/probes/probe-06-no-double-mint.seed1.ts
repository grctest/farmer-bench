/**
 * Fixed-seed (seed=1) probe 06: no-double-mint and sale-gate parity.
 *
 * - A graded lot cannot be re-sold after it is fully sold.
 * - An expired graded lot is refused at both the direct channel and the
 *   evening spot/elevator outlet (both read the graded gate).
 * - A processed finished good fully settles once and is then gone.
 * - Provenance: once the raw source lot is deleted, the output's herd lineage
 *   is no longer observable and the sale gates cannot see the source herd.
 * - Reports which engine refusal codes are unregistered at the tool boundary.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-06-no-double-mint.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { lotSourceHerdIds } from '../../../../../src/farmbench/engine/food-safety.ts';
import {
  finishedGoodSaleGate,
  gradedLotSaleGate,
} from '../../../../../src/farmbench/engine/value-added-processing.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { isKnownToolCode } from '../../../../../src/farmbench/tools/tool-codes.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

// ---------- 6a: graded lot expiry parity at two outlets ----------
const runA = await createRun({ seed, catalog });
const fixtureA = structuredClone(runA.state);
fixtureA.inventory = [
  ...fixtureA.inventory,
  {
    id: 'L-RAW-POTATO',
    productId: 'potato',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
];
const sessionA = createSession({ ...runA, state: fixtureA });
const wash = await invokeTool(sessionA, 'build_postharvest_line', { kind: 'wash_pack' });
const washLineId = (wash.data as any)?.lineId;
const grade = await invokeTool(sessionA, 'process_harvest_lot', {
  lineId: washLineId,
  lotId: 'L-RAW-POTATO',
});
const gradedLotId = (grade.data as any)?.lotId;

// Evening of day 1, before expiry: the spot/elevator outlet should settle the lot.
const eveningDay1 = structuredClone(sessionA.run.state) as any;
eveningDay1.clock = clockAtTick(2);
const sessionEvening = createSession({ ...sessionA.run, state: eveningDay1 });
const spotBeforeExpiry = await invokeTool(sessionEvening, 'sell_spot', {
  crop: 'potato',
  lotId: gradedLotId,
  quantity: 10,
});

// Day 8: graded shelf life is 7 days from day 1, so the lot is expired.
const expiredState = structuredClone(sessionA.run.state) as any;
expiredState.clock = clockAtTick((8 - 1) * 4 + 2);
const sessionExpired = createSession({ ...sessionA.run, state: expiredState });
const directExpired = await invokeTool(sessionExpired, 'sell_direct', {
  channel: 'direct_local',
  crop: 'potato',
  lotId: gradedLotId,
  quantity: 10,
});
const spotExpired = await invokeTool(sessionExpired, 'sell_spot', {
  crop: 'potato',
  lotId: gradedLotId,
  quantity: 10,
});
const dispose = await invokeTool(sessionExpired, 'dispose_expired_finished_good', {
  lotId: gradedLotId,
});
const inventoryAfterDispose = (sessionExpired.run.state as any).inventory.filter(
  (lot: any) => lot.id === gradedLotId,
);

// ---------- 6b: processed finished good sold fully once ----------
const runB = await createRun({ seed, catalog });
const fixtureB = structuredClone(runB.state);
fixtureB.inventory = [
  ...fixtureB.inventory,
  {
    id: 'L-RAW-TOMATO',
    productId: 'tomato',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
];
const sessionB = createSession({ ...runB, state: fixtureB });
const canning = await invokeTool(sessionB, 'build_processing_line', { kind: 'canning' });
const canningId = (canning.data as any)?.id;
const batch = await invokeTool(sessionB, 'process_value_added_batch', {
  lineId: canningId,
  lotId: 'L-RAW-TOMATO',
});
const outputLot = (sessionB.run.state as any).inventory.find(
  (lot: any) => lot.id.startsWith('VAL-LOT-'),
);
const sellAll = await invokeTool(sessionB, 'sell_product', {
  product: outputLot?.productId,
  quantity: outputLot?.quantity,
});
const outputAfterSell = (sessionB.run.state as any).inventory.find(
  (lot: any) => lot.id === outputLot?.id,
);
const sellAgain = await invokeTool(sessionB, 'sell_product', {
  product: outputLot?.productId,
  quantity: 1,
});

// ---------- 6c: provenance after the source lot is consumed ----------
const runC = await createRun({ seed, catalog });
const fixtureC = structuredClone(runC.state);
fixtureC.inventory = [
  ...fixtureC.inventory,
  {
    id: 'L-RAW-MILK',
    productId: 'milk',
    quantity: 100,
    unit: 'kg',
    valueCents: 200_000,
    sourceHerdId: 'H-001',
  },
];
const sessionC = createSession({ ...runC, state: fixtureC });
const cheese = await invokeTool(sessionC, 'build_processing_line', { kind: 'cheese' });
const cheeseId = (cheese.data as any)?.id;
const cheeseBatch = await invokeTool(sessionC, 'process_value_added_batch', {
  lineId: cheeseId,
  lotId: 'L-RAW-MILK',
});
const stateC = sessionC.run.state as any;
const cheeseLot = stateC.inventory.find((lot: any) => lot.id.startsWith('VAL-LOT-'));
const sourceMilkAfter = stateC.inventory.find((lot: any) => lot.id === 'L-RAW-MILK');
const obsC = await invokeTool(sessionC, 'get_observation', {});
const lineageC = ((obsC.data as any)?.lineage ?? []).filter(
  (row: any) => row.outputLotId === cheeseLot?.id,
);

// ---------- 6d: boundary code registration ----------
const boundaryCodes = [
  'ALREADY_GRADED',
  'INVALID_UNIT',
  'NO_PROVENANCE',
  'NO_CONTRACT',
].map((code) => ({ code, registered: isKnownToolCode(code) }));

// Trigger the two engine refusals that are only reachable from valid-looking calls.
const runD = await createRun({ seed, catalog });
const fixtureD = structuredClone(runD.state);
fixtureD.inventory = [
  ...fixtureD.inventory,
  {
    id: 'L-ZERO-VALUE',
    productId: 'tomato',
    quantity: 100,
    unit: 'kg',
    valueCents: 0,
    grade: 'A',
  },
  {
    id: 'L-BAD-UNIT',
    productId: 'tomato',
    quantity: 100,
    unit: 'widget',
    valueCents: 1000,
    grade: 'A',
  },
];
const sessionD = createSession({ ...runD, state: fixtureD });
const canningD = await invokeTool(sessionD, 'build_processing_line', { kind: 'canning' });
const zeroValue = await invokeTool(sessionD, 'process_value_added_batch', {
  lineId: (canningD.data as any)?.id,
  lotId: 'L-ZERO-VALUE',
});
const washD = await invokeTool(sessionD, 'build_postharvest_line', { kind: 'wash_pack' });
const badUnit = await invokeTool(sessionD, 'process_harvest_lot', {
  lineId: (washD.data as any)?.lineId,
  lotId: 'L-BAD-UNIT',
});

const report = {
  seed,
  probe: 'no-double-mint-and-gates',
  gradedExpiryParity: {
    gradedLotId,
    spotBeforeExpiry: { code: spotBeforeExpiry.code, data: spotBeforeExpiry.data },
    directExpired: { code: directExpired.code, data: directExpired.data },
    spotExpired: { code: spotExpired.code, data: spotExpired.data },
    disposeExpired: { code: dispose.code, data: dispose.data },
    gradedLotAfterDispose: inventoryAfterDispose.length,
  },
  processedSaleOnce: {
    outputLotId: outputLot?.id,
    outputQuantity: outputLot?.quantity,
    sellAll: { code: sellAll.code, data: sellAll.data },
    outputAfterSell: outputAfterSell ?? null,
    sellAgain: { code: sellAgain.code, data: sellAgain.data },
  },
  provenanceAfterSourceConsumed: {
    sourceRemoved: sourceMilkAfter === undefined,
    cheeseLot: cheeseLot ?? null,
    cheeseBatch: batch?.code === 'OK' ? undefined : cheeseBatch.data,
    lotSourceHerdIdsForOutput: lotSourceHerdIds(cheeseLot, stateC.inventory),
    observationLineageForOutput: lineageC,
    finishedGoodSaleGate: finishedGoodSaleGate(stateC, cheeseLot, stateC.clock),
    gradedLotSaleGate: gradedLotSaleGate(stateC, cheeseLot, stateC.clock),
  },
  boundaryCodeRegistration: boundaryCodes,
  boundaryRefusalsObserved: {
    zeroValueRawLot: { code: zeroValue.code, data: zeroValue.data },
    badUnitRawLot: { code: badUnit.code, data: badUnit.data },
  },
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-06-no-double-mint.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
