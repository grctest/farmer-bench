/**
 * Fixed-seed (seed=1) probe: orientation and capacity-resource derivation.
 *
 * Verifies, through the public dispatcher tool surface only:
 *  - get_action_capacity / get_observation publish live capacity before purchase
 *  - DEFAULT_CAPACITY_RESOURCES (or a session base) is a fallback, not a frozen override
 *  - hire_worker raises crew, buy_machine raises machines
 *  - observation and get_action_capacity disagree on yard-only construct machines
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-01-capacity-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function capSummary(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    ok: envelope.ok,
    code: envelope.code,
    phase: data.phase,
    crew: data.crew,
    machines: data.machines,
    trucks: data.trucks,
    crewHours: data.crewHours,
    machineHours: data.machineHours,
    truckHours: data.truckHours,
    windowHours: data.windowHours,
    overheadReserveHours: data.overheadReserveHours,
    schedulableCrew: data.schedulableCrew,
    schedulableMachines: data.schedulableMachines,
    bindableCrew: data.bindableCrew,
    queued: data.queued,
    active: data.active,
  };
}

function obsSummary(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  const capacity = (data.capacity ?? {}) as Record<string, unknown>;
  return {
    ok: envelope.ok,
    code: envelope.code,
    machineSlots: capacity.machineSlots,
    crewSlots: capacity.crewSlots,
    truckSlots: capacity.truckSlots,
    crewHours: capacity.crewHours,
    phase: capacity.phase,
    phases: capacity.phases,
  };
}

const cloned = structuredClone(base.state);

// 1. Session base resources are a fallback, never a frozen override.
const baseOverrideSession = createSession(
  { ...base, state: structuredClone(cloned) },
  { crew: 9, machines: 9, trucks: 9 },
);
const baseOverrideCapacity = await invokeTool(
  baseOverrideSession,
  'get_action_capacity',
  {},
);

// 2. Baseline orientation through the two agent-facing readouts.
const session = createSession({ ...base, state: structuredClone(cloned) });
const baselineCapacity = await invokeTool(session, 'get_action_capacity', {});
const baselineObservation = await invokeTool(session, 'get_observation', {});

// 3. Hiring a hand changes live crew capacity.
const hire = await invokeTool(session, 'hire_worker', {
  role: 'operator',
  index: 0,
});
const afterHireCapacity = await invokeTool(session, 'get_action_capacity', {});
const afterHireObservation = await invokeTool(session, 'get_observation', {});

// 4. Buying a construct-only yard machine: dispatch excludes it; observation does not.
const buyYardOnly = await invokeTool(session, 'buy_machine', {
  equipmentId: 'skid_loader_bucket',
  used: true,
});
const afterYardOnlyCapacity = await invokeTool(session, 'get_action_capacity', {});
const afterYardOnlyObservation = await invokeTool(session, 'get_observation', {});

// 5. Buying a tillage implement: counted by dispatch as an extra "machine slot".
const buyImplement = await invokeTool(session, 'buy_machine', {
  equipmentId: 'subsoiler',
  used: true,
});
const afterImplementCapacity = await invokeTool(session, 'get_action_capacity', {});
const afterImplementObservation = await invokeTool(session, 'get_observation', {});

// 6. A larger power unit is tier-gated until equipment_training is earned.
const buyTractorBeforeCert = await invokeTool(session, 'buy_machine', {
  equipmentId: 'row_crop_tractor_300',
  used: true,
});
const certify = await invokeTool(session, 'manage_workforce', {
  action: 'certify',
  workerId: 'W-1',
  certification: 'equipment_training',
});
const buyTractorAfterCert = await invokeTool(session, 'buy_machine', {
  equipmentId: 'row_crop_tractor_300',
  used: true,
});
const afterTractorCapacity = await invokeTool(session, 'get_action_capacity', {});

const output = {
  seed,
  baseOverride: capSummary(baseOverrideCapacity),
  baseline: {
    capacity: capSummary(baselineCapacity),
    observation: obsSummary(baselineObservation),
  },
  hire: {
    code: hire.code,
    capacity: capSummary(afterHireCapacity),
    observation: obsSummary(afterHireObservation),
  },
  buyYardOnly: {
    code: buyYardOnly.code,
    capacity: capSummary(afterYardOnlyCapacity),
    observation: obsSummary(afterYardOnlyObservation),
  },
  buyImplement: {
    code: buyImplement.code,
    capacity: capSummary(afterImplementCapacity),
    observation: obsSummary(afterImplementObservation),
  },
  buyTractor: {
    beforeCertCode: buyTractorBeforeCert.code,
    beforeCertData: buyTractorBeforeCert.data,
    certifyCode: certify.code,
    certifyData: certify.data,
    afterCertCode: buyTractorAfterCert.code,
    capacity: capSummary(afterTractorCapacity),
  },
};

console.log(JSON.stringify(output, null, 2));
