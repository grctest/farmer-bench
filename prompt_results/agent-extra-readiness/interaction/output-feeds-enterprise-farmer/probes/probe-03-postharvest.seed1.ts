/**
 * Fixed-seed (seed=1) probe 03: specialty post-harvest mints one sellable
 * graded lot, clears the source, refuses a second pass (and records how the
 * refusal is surfaced through the dispatcher), and leaves no zero-quantity lot.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-03-postharvest.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });

const fixture = structuredClone(run.state);
fixture.inventory = [
  ...fixture.inventory,
  {
    id: 'L-RAW-TOMATO',
    productId: 'tomato',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
  {
    id: 'L-RAW-BIG',
    productId: 'tomato',
    quantity: 4_500,
    unit: 'kg',
    valueCents: 900_000,
    grade: 'A',
  },
];
const session = createSession({ ...run, state: fixture });

const build = await invokeTool(session, 'build_postharvest_line', { kind: 'wash_pack' });
const lineId = (build.data as any)?.lineId;

const process = await invokeTool(session, 'process_harvest_lot', {
  lineId,
  lotId: 'L-RAW-TOMATO',
});
const afterProcess = session.run.state as any;
const graded = afterProcess.inventory.find((lot: any) => lot.id.includes('-GRADED'));
const sourceAfter = afterProcess.inventory.find((lot: any) => lot.id === 'L-RAW-TOMATO');

// Second pass on the graded lot: engine should refuse ALREADY_GRADED.
const secondPass = await invokeTool(session, 'process_harvest_lot', {
  lineId,
  lotId: graded?.id,
});
// Re-run on the consumed source id: source should be gone.
const sourceAgain = await invokeTool(session, 'process_harvest_lot', {
  lineId,
  lotId: 'L-RAW-TOMATO',
});
// Partial-capacity pass: 4500 kg raw into a 4000 kg/day line leaves a positive remainder.
const partial = await invokeTool(session, 'process_harvest_lot', {
  lineId,
  lotId: 'L-RAW-BIG',
});
const afterPartial = session.run.state as any;
const bigRemainder = afterPartial.inventory.find((lot: any) => lot.id === 'L-RAW-BIG');

const status = await invokeTool(session, 'get_postharvest_status', {});
const inventoryAfter = (session.run.state as any).inventory;
const zeroQuantityLots = inventoryAfter.filter((lot: any) => !(lot.quantity > 0));

const report = {
  seed,
  probe: 'specialty-postharvest',
  build: { code: build.code, lineId },
  process: {
    code: process.code,
    data: process.data,
    sourceRemoved: sourceAfter === undefined,
    gradedLot: graded,
    gradedLotCount: afterProcess.inventory.filter((lot: any) => lot.id.includes('-GRADED')).length,
  },
  noDoubleMint: {
    secondPassOnGradedLot: { code: secondPass.code, data: secondPass.data },
    processConsumedSourceAgain: { code: sourceAgain.code, data: sourceAgain.data },
  },
  partialPass: {
    code: partial.code,
    data: partial.data,
    rawRemainderQuantity: bigRemainder?.quantity ?? null,
    rawRemainderValueCents: bigRemainder?.valueCents ?? null,
  },
  zeroQuantityResidue: {
    count: zeroQuantityLots.length,
    lots: zeroQuantityLots.map((lot: any) => ({ id: lot.id, quantity: lot.quantity })),
  },
  postharvestStatus: {
    code: status.code,
    lines: (status.data as any)?.lines?.map((line: any) => ({ id: line.id, kind: line.kind })),
    capacityRemainingKgByLine: (status.data as any)?.capacityRemainingKgByLine,
    gradedLots: (status.data as any)?.gradedLots?.map((lot: any) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      grade: lot.grade,
      shelfLifeDays: lot.gradedShelfLifeDays,
      spoiled: lot.gradedSpoiled,
    })),
  },
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-03-postharvest.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
