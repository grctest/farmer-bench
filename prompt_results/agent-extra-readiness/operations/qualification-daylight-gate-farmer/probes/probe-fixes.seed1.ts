/** Seed-1 probe: fixed daylight activation, daily-cap dispatch and status readouts. */

import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { ORG_OWNER_ID } from '../../../../../src/farmbench/engine/delegation.ts';
import { planOperation } from '../../../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
} from '../../../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  queueWorkOrder,
  type WorkOrderState,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: '1' };
const plan = planOperation(
  { acres: 10, widthM: 100, lengthM: 100 },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
);

function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context);
}

const base = buildStartingState(catalog);
const machines = base.machinery.machines.map((machine) =>
  machine.machineId === 'row_crop_tractor_150'
    ? {
        ...machine,
        attachmentId: 'chisel_plow_12ft',
        configure: { attachmentId: 'chisel_plow_12ft' },
      }
    : machine,
);
const tillState: FarmState = {
  ...base,
  machinery: { machines },
  extendedSystems: {
    ...base.extendedSystems,
    labourCompliance: {
      filings: [],
      ppe: [{ ppeId: 'applicator_respirator', quantity: 10 }],
    },
  },
};
const order = (id: string) =>
  createWorkOrder({
    id,
    operation: 'till',
    fieldId: base.fields[0]?.id ?? 'F-001',
    acres: 10,
    plan,
    createdTick: 0,
  });
const absoluteDay = absoluteRunDay(
  tillState.clock.yearIndex,
  tillState.clock.day,
);
const hired: FarmState = {
  ...tillState,
  labour: {
    workers: [
      {
        id: 'W-1',
        role: 'operator',
        skill: 1,
        hourlyWageCents: 2000,
        shiftHours: 8,
        fatigue: 0,
        payAccruedCents: 0,
        employed: true,
        certifications: ['equipment_training'],
      },
    ],
    wagesPayableCents: 0,
  },
  workerSeams: [
    {
      workerId: 'W-1',
      specialty: 'machine_operator',
      spendLimitCents: 10_000_000,
      hoursWorkedTodayDay: absoluteDay,
      hoursWorkedToday: 0,
    },
  ],
};
const report: Record<string, unknown> = {};

const winterEvening: FarmState = {
  ...tillState,
  clock: clockAtTick((300 - 1) * 4 + 2),
};
const darkOrder = order('WO-DARK');
report.F1_activation = activateOperationWorkOrder(
  { ...winterEvening, workOrders: [darkOrder] },
  {
    id: darkOrder.id,
    machineId: 'row_crop_tractor_150',
    operatorId: ORG_OWNER_ID,
    attachmentId: 'chisel_plow_12ft',
  },
  { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
  { equipment: catalog.equipment, crops: catalog.crops },
).code;

const active: WorkOrderState = {
  ...order('WO-ACTIVE'),
  acres: 500,
  status: 'active',
  machineId: 'row_crop_tractor_150',
  configuredAttachmentId: 'chisel_plow_12ft',
  operatorId: ORG_OWNER_ID,
};
const nightTick = runScheduler(
  { ...winterEvening, workOrders: [active] },
  0,
  winterEvening.clock,
  { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
  catalog.crops,
  '1',
  catalog.equipment,
);
report.F1_active_pause = {
  status: nightTick.state.workOrders[0]?.status,
  reason: nightTick.state.workOrders[0]?.pausedReason,
  operatorId: nightTick.state.workOrders[0]?.operatorId,
};
const morning: FarmState = {
  ...nightTick.state,
  clock: clockAtTick((301 - 1) * 4),
};
const morningTick = runScheduler(
  morning,
  4,
  morning.clock,
  { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
  catalog.crops,
  '1',
  catalog.equipment,
);
report.F1_active_resume = {
  status: morningTick.state.workOrders[0]?.status,
  operatorId: morningTick.state.workOrders[0]?.operatorId,
  progressed: morningTick.progressed.length,
};

const capped: FarmState = {
  ...hired,
  extendedSystems: {
    ...hired.extendedSystems,
    wellbeing: { ...hired.extendedSystems!.wellbeing!, fatigue: 90 },
  },
  workerSeams: [
    {
      workerId: 'W-1',
      specialty: 'machine_operator',
      spendLimitCents: 10_000_000,
      hoursWorkedTodayDay: absoluteDay,
      hoursWorkedToday: 12,
    },
  ],
};
const capOrder = queueWorkOrder(order('WO-CAP'), 'probe');
report.F2_worker_cap = {
  qualified: operatorQualifiedForOperation(capped, 'W-1', 'till', capOrder),
  dispatchStatus: runScheduler(
    { ...capped, workOrders: [capOrder] },
    4,
    capped.clock,
    { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
    catalog.crops,
    '1',
    catalog.equipment,
  ).state.workOrders[0]?.status,
};
const ownerCap: FarmState = {
  ...tillState,
  extendedSystems: {
    ...tillState.extendedSystems,
    wellbeing: {
      ...tillState.extendedSystems!.wellbeing!,
      workedHoursToday: 12,
    },
  },
};
const ownerCapOrder = queueWorkOrder(order('WO-OWNER-CAP'), 'probe');
report.F2_owner_cap = {
  qualified: operatorQualifiedForOperation(
    ownerCap,
    ORG_OWNER_ID,
    'till',
    ownerCapOrder,
  ),
  dispatchStatus: runScheduler(
    { ...ownerCap, workOrders: [ownerCapOrder] },
    4,
    ownerCap.clock,
    { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
    catalog.crops,
    '1',
    catalog.equipment,
  ).state.workOrders[0]?.status,
};

const capacity = invoke('get_action_capacity', hired, {});
const capacityData = capacity.data as Record<string, unknown>;
report.F3_capacity = {
  code: capacity.code,
  hasDaylightHours: typeof capacityData['daylightHours'] === 'number',
  hasFieldHours: typeof capacityData['fieldHours'] === 'number',
  phases: ((capacityData['phases'] as readonly { phase: string }[]) ?? []).map(
    (entry) => entry.phase,
  ),
};
const status = invoke('manage_workforce', hired, {
  action: 'status',
  workerId: 'W-1',
});
const statusData = status.data as Record<string, unknown>;
report.F3_workforce_status = {
  code: status.code,
  hasFatigue: typeof statusData['fatigue'] === 'number',
  hasSpendLimit: typeof statusData['spendLimitCents'] === 'number',
  hasCertifications: Array.isArray(statusData['certifications']),
  hasQualifiedOperations: Array.isArray(statusData['qualifiedOperations']),
};
const gateOrder: WorkOrderState = {
  ...order('WO-GATE'),
  status: 'active',
  machineId: 'row_crop_tractor_150',
  configuredAttachmentId: 'chisel_plow_12ft',
  operatorId: 'W-1',
};
const workOrders = invoke(
  'get_work_orders',
  { ...hired, workOrders: [gateOrder] },
  {},
);
const workOrderRows = workOrders.data as readonly Record<string, unknown>[];
report.F3_work_orders = {
  code: workOrders.code,
  hasOperatorQualified:
    typeof workOrderRows[0]?.['operatorQualified'] === 'boolean',
  hasOperatorFatigue: typeof workOrderRows[0]?.['operatorFatigue'] === 'number',
  hasDaylightLegal: typeof workOrderRows[0]?.['daylightLegal'] === 'boolean',
};

console.log(JSON.stringify(report, null, 2));
