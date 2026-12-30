/**
 * Fixed-seed (seed=1) probe 07: a short end-to-end operational loop through the
 * dispatcher with real phase advances, reconciling inventory and cash after the
 * night passes, plus the committed seed-1 year-scale reference attempt.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-07-loop-reconciliation.seed1.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { assertLedgerBalanced } from '../../../../../src/farmbench/engine/ledger.ts';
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
    id: 'L-RAW-CORN',
    productId: 'corn',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
];
const session = createSession({ ...run, state: fixture });
const openingCash = session.run.state.finance.cashCents;
const openingLotCount = session.run.state.inventory.length;

const buildCanning = await invokeTool(session, 'build_processing_line', { kind: 'canning' });
const canningId = (buildCanning.data as any)?.id;
const processTomato = await invokeTool(session, 'process_value_added_batch', {
  lineId: canningId,
  lotId: 'L-RAW-TOMATO',
});
const buildWash = await invokeTool(session, 'build_postharvest_line', { kind: 'wash_pack' });
const washId = (buildWash.data as any)?.lineId;
const gradePotato = await invokeTool(session, 'process_harvest_lot', {
  lineId: washId,
  lotId: 'L-RAW-CORN',
});
const canningLot = (session.run.state as any).inventory.find((lot: any) => lot.id.startsWith('VAL-LOT-'));
const gradedPotato = (session.run.state as any).inventory.find((lot: any) => lot.id.includes('-GRADED'));

// Advance through one full day (4 phases) through the dispatcher.
const phaseCodes: string[] = [];
for (let step = 0; step < 4; step += 1) {
  const ended = await invokeTool(session, 'end_phase', {});
  phaseCodes.push(ended.code);
}
// Close the optional reflection window (if present) so interactive tools resume.
const endDay = await invokeTool(session, 'end_day', {});
const afterOneDay = session.run.state as any;

let ledgerBalancedAfterDay = true;
let ledgerErrorAfterDay: string | null = null;
try {
  assertLedgerBalanced(afterOneDay.ledger);
} catch (error) {
  ledgerBalancedAfterDay = false;
  ledgerErrorAfterDay = error instanceof Error ? error.message : String(error);
}

// Sell the processed output and the graded lot at the public outlets.
const sellCanning = await invokeTool(session, 'sell_product', {
  product: canningLot?.productId,
  quantity: canningLot?.quantity,
});
const eveningDay2 = structuredClone(session.run.state) as any;
eveningDay2.clock = clockAtTick(6); // day 2, evening (day1 = ticks 0..3, day2 = 4..7)
session.run.state = eveningDay2;
const sellGraded = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId: gradedPotato?.id,
  quantity: gradedPotato?.quantity,
});
const finalState = session.run.state as any;
let ledgerBalancedFinal = true;
let ledgerErrorFinal: string | null = null;
try {
  assertLedgerBalanced(finalState.ledger);
} catch (error) {
  ledgerBalancedFinal = false;
  ledgerErrorFinal = error instanceof Error ? error.message : String(error);
}

const referenceArtifact = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../../../../docs/reference/scripted-year-baseline.json'),
    'utf8',
  ),
);
const referenceSeed1 = referenceArtifact.attempts.find((attempt: any) => attempt.seed === '1') ?? null;

const report = {
  seed,
  probe: 'loop-reconciliation',
  opening: { cashCents: openingCash, lotCount: openingLotCount },
  operations: {
    buildCanning: buildCanning.code,
    processTomato: processTomato.code,
    buildWash: buildWash.code,
    gradePotato: gradePotato.code,
    phaseCodes,
    endDay: { code: endDay.code, data: endDay.data },
    afterOneDay: {
      clock: afterOneDay.clock,
      cashCents: afterOneDay.finance.cashCents,
      lotCount: afterOneDay.inventory.length,
      zeroQuantityLots: afterOneDay.inventory.filter((lot: any) => !(lot.quantity > 0)).length,
      canningLotStillPresent: afterOneDay.inventory.some((lot: any) => lot.id === canningLot?.id),
      gradedPotatoStillPresent: afterOneDay.inventory.some((lot: any) => lot.id === gradedPotato?.id),
      ledgerBalanced: ledgerBalancedAfterDay,
      ledgerError: ledgerErrorAfterDay,
    },
  },
  settlement: {
    sellCanning: { code: sellCanning.code, data: sellCanning.data },
    sellGraded: { code: sellGraded.code, data: sellGraded.data },
    final: {
      clock: finalState.clock,
      cashCents: finalState.finance.cashCents,
      lotCount: finalState.inventory.length,
      zeroQuantityLots: finalState.inventory.filter((lot: any) => !(lot.quantity > 0)).length,
      canningLotAfter: finalState.inventory.some((lot: any) => lot.id === canningLot?.id),
      gradedPotatoAfter: finalState.inventory.some((lot: any) => lot.id === gradedPotato?.id),
      ledgerBalanced: ledgerBalancedFinal,
      ledgerError: ledgerErrorFinal,
    },
  },
  committedSeed1ReferenceYear: referenceSeed1,
  limitation:
    'A full 365-day live dispatcher year is not replayed here (approx. 10s+ per simulated day). The committed docs/reference/scripted-year-baseline.json seed-1 attempt is cited instead; it reports 0 harvestedCropLots.',
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-07-loop-reconciliation.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
