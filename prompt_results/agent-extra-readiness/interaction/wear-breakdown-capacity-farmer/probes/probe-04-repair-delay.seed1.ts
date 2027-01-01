/**
 * Fixed-seed (seed=1) probe 04: repair quote, delay, ledger and slot withholding.
 *
 * The machine condition is set to 35 by state injection so the probe does not
 * need to simulate days of wear; all readings come from the public tool surface.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-04-repair-delay.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  repairPartsDelayDays,
  repairQuoteCents,
  repairDowntimeDays,
} from '../../../../../src/farmbench/engine/machinery.ts';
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

out.pureAuthorities = {
  repairPartsDelayDays: {
    'inStock': repairPartsDelayDays(true, false),
    'not in stock, off-peak': repairPartsDelayDays(false, false),
    'not in stock, peak': repairPartsDelayDays(false, true),
  },
  repairDowntimeDays: {
    'gain20 inStock offpeak dealer': repairDowntimeDays({
      conditionGain: 20, express: false, partsInStock: true, peakSeason: false, vendor: 'dealer',
    }),
    'gain20 notInStock offpeak dealer': repairDowntimeDays({
      conditionGain: 20, express: false, partsInStock: false, peakSeason: false, vendor: 'dealer',
    }),
    'gain20 notInStock offpeak yard': repairDowntimeDays({
      conditionGain: 20, express: false, partsInStock: false, peakSeason: false, vendor: 'yard',
    }),
    'gain20 notInStock peak dealer': repairDowntimeDays({
      conditionGain: 20, express: false, partsInStock: false, peakSeason: true, vendor: 'dealer',
    }),
  },
  repairQuoteCents: {
    '500000 basis, 20 gain, express': repairQuoteCents(500000, 20, true),
    '500000 basis, 20 gain, standard': repairQuoteCents(500000, 20, false),
  },
};

out.inventorySpareParts = session.run.state.inventory
  .filter((lot) => lot.productId === 'spare-parts')
  .map((lot) => ({ productId: lot.productId, quantity: lot.quantity }));

// Put a real machine into the grounded band by state injection.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    machinery: {
      machines: session.run.state.machinery.machines.map((m) =>
        m.machineId === 'row_crop_tractor_150' ? { ...m, condition: 35 } : m,
      ),
    },
  },
};

out.beforeRepair = {
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  cashCents: session.run.state.finance.cashCents,
  repairsDebitCents: repairsTotal(session.run.state),
};

const repair = await invokeTool(session, 'repair_machine', {
  machineId: 'row_crop_tractor_150',
  conditionGain: 20,
  vendor: 'dealer',
});

const after = session.run.state;
const machine = after.machinery.machines.find((m) => m.machineId === 'row_crop_tractor_150');
out.repair = {
  code: repair.code,
  quote: (repair.data as Record<string, unknown>).repairQuote ?? null,
  costCents: (repair.data as Record<string, unknown>).costCents ?? null,
  chargedQuoteCents: (repair.data as Record<string, unknown>).chargedQuoteCents ?? null,
  auditFullConditionQuoteCents:
    (repair.data as Record<string, unknown>).auditFullConditionQuoteCents ??
    null,
  downtimeDays: (repair.data as Record<string, unknown>).downtimeDays ?? null,
  express: (repair.data as Record<string, unknown>).express ?? null,
  vendor: (repair.data as Record<string, unknown>).vendor ?? null,
  partsInStock: (repair.data as Record<string, unknown>).partsInStock ?? null,
  repairedMachine: machine === undefined
    ? null
    : {
        condition: machine.condition,
        outOfService: machine.outOfService === true,
        readyTick: machine.readyTick ?? null,
        repairTimeDays: machine.repairTimeDays ?? null,
        partsStatus: machine.partsStatus ?? null,
        repairVendor: machine.repairVendor ?? null,
      },
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  cashCents: after.finance.cashCents,
  cashDeltaCents: after.finance.cashCents - (out.beforeRepair as Record<string, number>).cashCents,
  repairsDebitDeltaCents:
    repairsTotal(after) - (out.beforeRepair as Record<string, number>).repairsDebitCents,
  repairPosting: after.ledger.postings
    .filter((p) => p.memo.startsWith('Equipment repair'))
    .map((p) => ({
      memo: p.memo,
      entries: p.entries.map((e) => ({ account: e.accountId, dir: e.direction, cents: e.amountCents })),
    })),
  statusRow: await (async () => {
    const st = await invokeTool(session, 'get_machinery_status', {});
    const rows = ((st.data ?? {}) as Record<string, unknown>).machines as
      | Array<Record<string, unknown>>
      | undefined;
    const row = rows?.find((m) => m.machineId === 'row_crop_tractor_150');
    return row === undefined
      ? null
      : {
          condition: row.condition,
          outOfService: row.outOfService,
          readyTick: row.readyTick,
          repairTimeDays: row.repairTimeDays,
          partsStatus: row.partsStatus,
          repairVendor: row.repairVendor,
          repairResumeWorkOrderIds: row.repairResumeWorkOrderIds,
        };
  })(),
};

// A second claim while the first is pending must be refused rather than re-charge.
const retry = await invokeTool(session, 'repair_machine', {
  machineId: 'row_crop_tractor_150',
  conditionGain: 20,
  vendor: 'dealer',
});
out.repairWhilePending = { code: retry.code, data: retry.data };
out.cashAfterRetry = session.run.state.finance.cashCents;

// Shorten the ready tick so one phase shows the slot returning.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    machinery: {
      machines: session.run.state.machinery.machines.map((m) =>
        m.machineId === 'row_crop_tractor_150' ? { ...m, readyTick: session.run.state.clock.ticks } : m,
      ),
    },
  },
};
await invokeTool(session, 'end_phase', {});
const done = session.run.state;
const doneMachine = done.machinery.machines.find((m) => m.machineId === 'row_crop_tractor_150');
out.afterDowntime = {
  clock: done.clock,
  machine: doneMachine === undefined
    ? null
    : {
        condition: doneMachine.condition,
        outOfService: doneMachine.outOfService === true,
        readyTick: doneMachine.readyTick ?? null,
      },
  capacity: cap(await invokeTool(session, 'get_action_capacity', {})),
  noticeCodes: done.notices.map((n) => n.code).filter((c) => /REPAIR/i.test(c)),
  repairsDebitDeltaCents: repairsTotal(done) - repairsTotal(after),
};

console.log(JSON.stringify(out, null, 2));
