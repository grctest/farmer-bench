/** Seed-1 probe: does the agent see operator skill, authority, fatigue and daylight before binding? */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

await invokeTool(session, 'manage_workforce', {
  action: 'hire',
  role: 'operator',
  specialty: 'machine_operator',
  workerId: 'W-1',
});
const cert = await invokeTool(session, 'manage_workforce', {
  action: 'certify',
  workerId: 'W-1',
  certification: 'equipment_training',
});

await invokeTool(session, 'buy_ppe', { ppeId: 'gloves', quantity: 5 });
const obs = await invokeTool(session, 'get_observation');
const observation = obs.data as Record<string, unknown>;
const capacity = observation['capacity'] as Record<string, unknown>;
const phases = capacity['phases'] as Record<string, unknown>[];
const crew = (observation['readiness'] as Record<string, unknown>)[
  'crew'
] as Record<string, unknown>[];
const owner = observation['owner'] as Record<string, unknown>;

const capacityTool = await invokeTool(session, 'get_action_capacity');
const capacityToolData = capacityTool.data as Record<string, unknown>;

const workforceStatus = await invokeTool(session, 'manage_workforce', {
  action: 'status',
  workerId: 'W-1',
});
const workforceStatusData = workforceStatus.data as Record<string, unknown>;

const start = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const orderId = (start.data as Record<string, unknown>)['id'] as string;
const bound = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  machineId: 'row_crop_tractor_150',
  operatorId: 'W-1',
  attachmentId: 'chisel_plow_12ft',
});

const afterObs = await invokeTool(session, 'get_observation');
const afterObservation = afterObs.data as Record<string, unknown>;
const observedOrder = (
  afterObservation['workOrders'] as Record<string, unknown>[]
).find((order) => order['id'] === orderId);
const rawOrders = await invokeTool(session, 'get_work_orders');
const rawOrder = (
  rawOrders.data as Record<string, unknown>[]
).find((order) => order['id'] === orderId);

const crewEntry = crew[0] ?? {};

const report = {
  clock: {
    yearIndex: observation['yearIndex'],
    day: observation['day'],
    phase: observation['phase'],
    tick: observation['tick'],
  },
  capacityExposure: {
    currentPhase: capacity['phase'],
    daylightHours: capacity['daylightHours'],
    fieldHours: capacity['fieldHours'],
    phases: phases.map((phase) => ({
      phase: phase['phase'],
      windowHours: phase['windowHours'],
      daylightHours: phase['daylightHours'],
      fieldHours: phase['fieldHours'],
    })),
  },
  ownerWorkload: {
    fatigue: owner['fatigue'],
    band: owner['band'],
    restDayRecommended: owner['restDayRecommended'],
    ownerHoursCap: owner['ownerHoursCap'],
    ownerHoursUsed: owner['ownerHoursUsed'],
  },
  crewEntry: {
    keys: Object.keys(crewEntry).sort(),
    hasFatigue: 'fatigue' in crewEntry,
    fatigue: crewEntry['fatigue'],
    skill: crewEntry['skill'],
    specialty: crewEntry['specialty'],
    qualifiedOperations: crewEntry['qualifiedOperations'],
    spendLimitCents: crewEntry['spendLimitCents'],
  },
  capacityTool: {
    hasDaylightHours: 'daylightHours' in capacityToolData,
    hasFieldHours: 'fieldHours' in capacityToolData,
    hasPhases: 'phases' in capacityToolData,
    keys: Object.keys(capacityToolData).sort(),
  },
  workforceStatus: {
    keys: Object.keys(workforceStatusData).sort(),
    hasFatigue: 'fatigue' in workforceStatusData,
    hasSpendAuthority: 'spendLimitCents' in workforceStatusData,
    hasCertifications: 'certifications' in workforceStatusData,
  },
  workOrderViews: {
    activateCode: bound.code,
    observedOrderGateTruth: {
      hasOperatorQualified: 'operatorQualified' in (observedOrder ?? {}),
      operatorQualified: observedOrder?.['operatorQualified'],
      operatorFatigue: observedOrder?.['operatorFatigue'],
      daylightLegal: observedOrder?.['daylightLegal'],
    },
    getWorkOrdersRaw: {
      keys: Object.keys(rawOrder ?? {}).sort(),
      hasOperatorQualified: 'operatorQualified' in (rawOrder ?? {}),
      hasOperatorFatigue: 'operatorFatigue' in (rawOrder ?? {}),
      hasDaylightLegal: 'daylightLegal' in (rawOrder ?? {}),
      status: rawOrder?.['status'],
    },
  },
  certCode: cert.code,
};

console.log(JSON.stringify(report, null, 2));
