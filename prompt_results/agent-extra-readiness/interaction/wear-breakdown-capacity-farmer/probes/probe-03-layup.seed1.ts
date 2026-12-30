/**
 * Fixed-seed (seed=1) probe 03: winter lay-up notice, cost and capacity.
 *
 * Runs the day-1 Night pass through end_phase (3 phase advances), then reads
 * the lay-up notices, the repairs debit, the laid-up fleet and the resulting
 * capacity. Then calls unlay_machine on one unit to show the priced reversal.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-03-layup.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const base = await createRun({ seed: '1', catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

function cap(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const d = (envelope.data ?? {}) as Record<string, unknown>;
  return { code: envelope.code, machines: d.machines, schedulableMachines: d.schedulableMachines };
}
function repairsTotal(state: typeof session.run.state) {
  return state.ledger.postings.reduce(
    (sum, p) =>
      sum +
      p.entries.reduce(
        (inner, e) =>
          inner + (e.accountId === 'repairs' && e.direction === 'debit' ? e.amountCents : 0),
        0,
      ),
    0,
  );
}

const out: Record<string, unknown> = { seed: '1' };
out.before = {
  clock: session.run.state.clock,
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  cashCents: session.run.state.finance.cashCents,
  frozenByTemperature: await (async () => {
    const st = await invokeTool(session, 'get_machinery_status', {});
    const row = ((st.data ?? {}) as Record<string, unknown>).machines as
      | Array<Record<string, unknown>>
      | undefined;
    return row?.[0]?.freezing ?? null;
  })(),
};

for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
const afterNight = session.run.state;
out.afterLayUpNight = {
  clock: afterNight.clock,
  laidUpCount: afterNight.machinery.machines.filter((m) => m.laidUp === true).length,
  layUpNotices: afterNight.notices
    .filter((n) => n.code === 'MACHINE_LAID_UP')
    .map((n) => ({ code: n.code, message: n.message })),
  repairsDebitTotalCents: repairsTotal(afterNight),
  layUpPostings: afterNight.ledger.postings
    .filter((p) => p.memo.startsWith('Winter lay-up'))
    .map((p) => ({
      memo: p.memo,
      entries: p.entries.map((e) => ({ account: e.accountId, dir: e.direction, cents: e.amountCents })),
    })),
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  cashCents: afterNight.finance.cashCents,
};

const unlayBefore = await invokeTool(session, 'unlay_machine', { machineId: 'utility_tractor_75' });
await invokeTool(session, 'end_phase', {});
const unlay = await invokeTool(session, 'unlay_machine', { machineId: 'utility_tractor_75' });
const afterUnlay = session.run.state;
out.afterUnlay = {
  unlayAtReflection: { code: unlayBefore.code, data: unlayBefore.data },
  clock: afterUnlay.clock,
  code: unlay.code,
  data: unlay.data,
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  repairsDebitTotalCents: repairsTotal(afterUnlay),
  cashCents: afterUnlay.finance.cashCents,
  machine: afterUnlay.machinery.machines.find((m) => m.machineId === 'utility_tractor_75')?.laidUp ?? null,
};

console.log(JSON.stringify(out, null, 2));
