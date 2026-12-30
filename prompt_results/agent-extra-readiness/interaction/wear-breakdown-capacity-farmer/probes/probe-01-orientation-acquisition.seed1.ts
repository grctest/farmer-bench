/**
 * Fixed-seed (seed=1) probe 01: orientation and acquisition.
 *
 * Through the public dispatcher tool surface only:
 *  - get_machinery_status publishes condition/engineHours/outOfService/grounded
 *  - get_action_capacity and get_observation publish fleet-derived machine slots
 *  - buy_machine raises the machine-slot count and the new unit is part of the fleet
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-01-orientation-acquisition.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const base = await createRun({ seed: '1', catalog });

function cap(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const d = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    ok: envelope.ok,
    code: envelope.code,
    phase: d.phase,
    crew: d.crew,
    machines: d.machines,
    trucks: d.trucks,
    schedulableMachines: d.schedulableMachines,
    boundMachines: d.boundMachines,
  };
}

function obsCap(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const d = (envelope.data ?? {}) as Record<string, unknown>;
  const c = (d.capacity ?? {}) as Record<string, unknown>;
  const inf = (d.infrastructure ?? {}) as Record<string, unknown>;
  return {
    machineSlots: c.machineSlots,
    outOfServiceMachines: c.outOfServiceMachines,
    lowConditionMachines: c.lowConditionMachines,
    totalMachines: c.totalMachines,
    machines: (inf.machines as Array<Record<string, unknown>> | undefined)?.map(
      (m) => ({
        machineId: m.machineId,
        condition: m.condition,
        grounded: m.grounded,
        available: m.available,
        laidUp: m.laidUp,
      }),
    ),
  };
}

function machineStatusRows(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const d = (envelope.data ?? {}) as Record<string, unknown>;
  const rows = (d.machines ?? []) as Array<Record<string, unknown>>;
  return rows.map((m) => ({
    machineId: m.machineId,
    equipmentId: m.equipmentId,
    condition: m.condition,
    engineHours: m.engineHours,
    outOfService: m.outOfService,
    grounded: m.grounded,
    delivered: m.delivered,
    laidUp: m.laidUp,
    freezing: m.freezing,
    frozenBasis: m.freezingBasis,
  }));
}

const session = createSession({ ...base, state: structuredClone(base.state) });

const status0 = await invokeTool(session, 'get_machinery_status', {});
const cap0 = await invokeTool(session, 'get_action_capacity', {});
const obs0 = await invokeTool(session, 'get_observation', {});

// Buy a cheap used T1 weeder: it should add a fleet record and a machine slot.
const buy = await invokeTool(session, 'buy_machine', {
  equipmentId: 'row_hoe',
  used: true,
});

const status1 = await invokeTool(session, 'get_machinery_status', {});
const cap1 = await invokeTool(session, 'get_action_capacity', {});
const obs1 = await invokeTool(session, 'get_observation', {});

const s = session.run.state;
const ledgerRepairs = s.ledger.postings.reduce(
  (sum, p) =>
    sum +
    p.entries.reduce(
      (inner, e) =>
        inner +
        (e.accountId === 'repairs' && e.direction === 'debit' ? e.amountCents : 0),
      0,
    ),
  0,
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      orientation: {
        status: { ok: status0.ok, code: status0.code, machines: machineStatusRows(status0) },
        capacity: cap(cap0),
        observation: obsCap(obs0),
      },
      acquisition: {
        buy: { ok: buy.ok, code: buy.code, data: buy.data },
        status: { machines: machineStatusRows(status1).slice(-2) },
        capacity: cap(cap1),
        observation: {
          machineSlots: obsCap(obs1).machineSlots,
          totalMachines: obsCap(obs1).totalMachines,
          lastMachine: obsCap(obs1).machines?.slice(-1),
        },
      },
      ledgerRepairsDebitCents: ledgerRepairs,
    },
    null,
    2,
  ),
);
