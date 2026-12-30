/**
 * Fixed-seed dispatcher probe (seed 1): short-cash Night climate energy.
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-short-cash.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents, postLedgerEntry } from '../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
await invokeTool(session, 'manage_greenhouse', { action: 'enable', fieldId });
await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  targetHumidityPct: 70,
});

const broke: FarmState = { ...session.run.state };
const cashToZero = broke.finance.cashCents;
const drainedLedger = postLedgerEntry(
  broke.ledger,
  broke.clock,
  'Probe: drain cash',
  [
    { accountId: 'retained_earnings', direction: 'debit', amountCents: cashToZero },
    { accountId: 'cash', direction: 'credit', amountCents: cashToZero },
  ],
);
const brokeState: FarmState = {
  ...broke,
  ledger: drainedLedger,
  finance: {
    ...broke.finance,
    cashCents: accountBalanceCents(drainedLedger, 'cash'),
  },
};
session.run = { ...session.run, state: brokeState };
const postingsBefore = session.run.state.ledger.postings.length;
const endCodes: string[] = [];
for (let index = 0; index < 3; index += 1) {
  const ended = await invokeTool(session, 'end_phase');
  endCodes.push(ended.code);
}

out.shortCashNight = {
  endCodes,
  clock: session.run.state.clock,
  cashCents: session.run.state.finance.cashCents,
  postingsAdded: session.run.state.ledger.postings.length - postingsBefore,
  greenhouseEnergyPostings: session.run.state.ledger.postings.filter(
    (posting: any) => posting.memo === 'Greenhouse energy: F-001',
  ).length,
  energyUnpaidNotices: session.run.state.notices
    .filter((notice: any) => notice.code === 'GREENHOUSE_ENERGY_UNPAID')
    .map((notice: any) => ({
      code: notice.code,
      message: notice.message,
      enablingTool: notice.enablingTool,
    })),
  climate: session.run.state.fields[0]?.greenhouseClimate ?? null,
};

console.log(JSON.stringify(out, null, 2));
