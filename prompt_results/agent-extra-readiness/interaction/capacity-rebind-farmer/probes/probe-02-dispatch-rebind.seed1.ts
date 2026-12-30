/**
 * Fixed-seed (seed=1) probe: does a capacity purchase rebind dispatch slots?
 *
 * Branch A (baseline): one owner, one 150 hp tractor + chisel plow; two till
 * orders are created; only one can activate; one end_phase dispatches one.
 *
 * Branch B (expanded): hire a hand, add machine_operator specialty,
 * equipment_training cert and PPE, buy a used 300 hp tractor and used
 * subsoiler, configure both power units, then create the same two till orders.
 * Both activate and both progress in the same phase.
 *
 * Also records the activation refusals a bare hire_worker call produces.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-02-dispatch-rebind.seed1.ts
 */
import { createRun, type FarmRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function cloneRun(run: FarmRun, state = structuredClone(run.state)): FarmRun {
  return { ...run, state };
}

function summarizeOrders(session: ToolSession) {
  return session.run.state.workOrders.map((order) => ({
    id: order.id,
    operation: order.operation,
    status: order.status,
    machineId: order.machineId,
    operatorId: order.operatorId,
    progressPct: Math.round(order.progressPct * 10) / 10,
  }));
}

function capacitySummary(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    phase: data.phase,
    crew: data.crew,
    machines: data.machines,
    crewHours: data.crewHours,
    schedulableCrew: data.schedulableCrew,
    schedulableMachines: data.schedulableMachines,
    bindableCrew: data.bindableCrew,
    overheadReserveHours: data.overheadReserveHours,
  };
}

// --- Section 1: what a bare hire does for machine-order dispatch -------------
const hireOnlySession = createSession(cloneRun(base));
const hireOnly: Record<string, unknown> = {};
hireOnly['hireCode'] = (
  await invokeTool(hireOnlySession, 'hire_worker', {
    role: 'operator',
    index: 0,
  })
).code;
hireOnly['capacityAfterHire'] = capacitySummary(
  await invokeTool(hireOnlySession, 'get_action_capacity', {}),
);
await invokeTool(hireOnlySession, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const orderA = await invokeTool(hireOnlySession, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const orderAId = (orderA.data as Record<string, unknown>)['id'] as string;
hireOnly['activateWithOwner'] = (
  await invokeTool(hireOnlySession, 'activate_work_order', {
    workOrderId: orderAId,
    machineId: 'row_crop_tractor_150',
    operator: 'W-owner',
  })
).code;
const orderB = await invokeTool(hireOnlySession, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const orderBId = (orderB.data as Record<string, unknown>)['id'] as string;
const bareActivation = await invokeTool(hireOnlySession, 'activate_work_order', {
  workOrderId: orderBId,
  machineId: 'row_crop_tractor_150',
  operator: 'W-1',
});
hireOnly['activateBareHand'] = {
  code: bareActivation.code,
  data: bareActivation.data,
};
// Now give the hand the specialty; activation still fails on equipment training.
hireOnly['specialtyCode'] = (
  await invokeTool(hireOnlySession, 'manage_workforce', {
    action: 'specialty',
    workerId: 'W-1',
    specialty: 'machine_operator',
  })
).code;
const afterSpecialty = await invokeTool(
  hireOnlySession,
  'activate_work_order',
  {
    workOrderId: orderBId,
    machineId: 'row_crop_tractor_150',
    operator: 'W-1',
  },
);
hireOnly['activateAfterSpecialty'] = {
  code: afterSpecialty.code,
  data: afterSpecialty.data,
};

// --- Section 2: prepare the baseline and expanded states on day 1 morning ----
// A fresh session resets the per-phase round budget without moving the clock,
// so both branches run the same day/phase window.
const baselinePrepared = cloneRun(base);

const expandedPrepSession = createSession(cloneRun(base));
const prepLog: Array<[string, string]> = [];
prepLog.push([
  'hire_worker',
  (
    await invokeTool(expandedPrepSession, 'hire_worker', {
      role: 'operator',
      index: 0,
    })
  ).code,
]);
prepLog.push([
  'specialty',
  (
    await invokeTool(expandedPrepSession, 'manage_workforce', {
      action: 'specialty',
      workerId: 'W-1',
      specialty: 'machine_operator',
    })
  ).code,
]);
prepLog.push([
  'certify',
  (
    await invokeTool(expandedPrepSession, 'manage_workforce', {
      action: 'certify',
      workerId: 'W-1',
      certification: 'equipment_training',
    })
  ).code,
]);
prepLog.push([
  'buy_ppe:gloves',
  (
    await invokeTool(expandedPrepSession, 'buy_ppe', {
      ppeId: 'gloves',
      quantity: 2,
    })
  ).code,
]);
prepLog.push([
  'buy_ppe:hearing',
  (
    await invokeTool(expandedPrepSession, 'buy_ppe', {
      ppeId: 'hearing',
      quantity: 2,
    })
  ).code,
]);
prepLog.push([
  'buy_machine:tractor300',
  (
    await invokeTool(expandedPrepSession, 'buy_machine', {
      equipmentId: 'row_crop_tractor_300',
      used: true,
    })
  ).code,
]);
prepLog.push([
  'buy_machine:subsoiler',
  (
    await invokeTool(expandedPrepSession, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    })
  ).code,
]);
prepLog.push([
  'configure:tractor150',
  (
    await invokeTool(expandedPrepSession, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
    })
  ).code,
]);
prepLog.push([
  'configure:tractor300',
  (
    await invokeTool(expandedPrepSession, 'configure_machine', {
      machineId:
        expandedPrepSession.run.state.machinery.machines.find(
          (machine) => machine.equipmentId === 'row_crop_tractor_300',
        )?.machineId ?? 'M-1',
      attachmentId:
        expandedPrepSession.run.state.machinery.machines.find(
          (machine) => machine.equipmentId === 'subsoiler',
        )?.machineId ?? 'M-2',
    })
  ).code,
]);
const expandedPrepared = cloneRun(base, expandedPrepSession.run.state);
const expandedSecondTractor =
  expandedPrepared.state.machinery.machines.find(
    (machine) => machine.equipmentId === 'row_crop_tractor_300',
  )?.machineId ?? 'M-1';

// --- Section 3: run the same two-order window on both prepared states --------
async function runWindow(
  prepared: FarmRun,
  useSecondHand: boolean,
  secondTractor: string,
  label: string,
  operation = 'till',
  firstMachine = 'row_crop_tractor_150',
) {
  const session = createSession(cloneRun(prepared));
  const capacityBefore = capacitySummary(
    await invokeTool(session, 'get_action_capacity', {}),
  );
  if (label === 'baseline') {
    await invokeTool(session, 'configure_machine', {
      machineId: firstMachine,
      attachmentId: 'chisel_plow_12ft',
    });
  }
  const orders: string[] = [];
  for (let index = 0; index < 2; index += 1) {
    const created = await invokeTool(session, 'start_work_order', {
      operation,
      fieldId: 'F-001',
    });
    orders.push((created.data as Record<string, unknown>)['id'] as string);
  }
  const activations: Array<Record<string, unknown>> = [];
  for (let index = 0; index < 2; index += 1) {
    const machineId =
      index === 0
        ? firstMachine
        : useSecondHand
          ? secondTractor
          : firstMachine;
    const operatorId =
      index === 0 ? 'W-owner' : useSecondHand ? 'W-1' : 'W-owner';
    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId: orders[index],
      machineId,
      operator: operatorId,
    });
    activations.push({ machineId, operatorId, code: activated.code });
  }
  const beforeEnd = summarizeOrders(session);
  const end = await invokeTool(session, 'end_phase', {});
  const afterEnd = summarizeOrders(session);
  return {
    label,
    capacityBefore,
    activations,
    beforeEnd,
    endCode: end.code,
    afterEnd,
    dispatchedOrders: afterEnd.filter(
      (order) => order.status === 'active' || order.progressPct > 0,
    ).length,
    progressedOrders: afterEnd.filter((order) => order.progressPct > 0).length,
  };
}

// Buy-only branch: buy a used T1 roller and configure the 75 hp utility
// tractor, but hire nobody. Machine supply grows; crew stays at one owner.
const buyOnlyPrepSession = createSession(cloneRun(base));
const buyOnlyPrep: Array<[string, string]> = [];
buyOnlyPrep.push([
  'buy_machine:roller',
  (
    await invokeTool(buyOnlyPrepSession, 'buy_machine', {
      equipmentId: 'roller',
      used: true,
    })
  ).code,
]);
const buyOnlyRoller =
  buyOnlyPrepSession.run.state.machinery.machines.find(
    (machine) => machine.equipmentId === 'roller',
  )?.machineId ?? 'M-1';
buyOnlyPrep.push([
  'configure:utility_tractor_75',
  (
    await invokeTool(buyOnlyPrepSession, 'configure_machine', {
      machineId: 'utility_tractor_75',
      attachmentId: buyOnlyRoller,
    })
  ).code,
]);
const buyOnlyPrepared = cloneRun(base, buyOnlyPrepSession.run.state);

const baselineWindow = await runWindow(
  baselinePrepared,
  false,
  'row_crop_tractor_150',
  'baseline',
);
const buyOnlyWindow = await runWindow(
  buyOnlyPrepared,
  false,
  'utility_tractor_75',
  'buy-only',
  'roll',
  'utility_tractor_75',
);
const expandedWindow = await runWindow(
  expandedPrepared,
  true,
  expandedSecondTractor,
  'hire+cert+ppe+buy',
);

const output = {
  seed,
  hireOnly,
  expandedPrep: prepLog,
  buyOnlyPrep,
  baselineWindow,
  buyOnlyWindow,
  expandedWindow,
};

console.log(JSON.stringify(output, null, 2));
