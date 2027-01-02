/** Machine-operator specialty entity-readiness regressions (MOS-01..MOS-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ORG_OWNER_ID } from '../../../src/farmbench/engine/delegation.ts';
import { combineSettingsInBounds } from '../../../src/farmbench/engine/harvest.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  breakdownHazard,
  operatorSkillBreakdownMultiplier,
} from '../../../src/farmbench/engine/machinery.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
  SPECIALTY_FOR_OPERATION,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  noShowProbFor,
  recordWorkOrderAttendance,
  reliabilityScoreFor,
  rollWorkerReliabilityNight,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  advanceStandingDuties,
  dutyHoursForWorkerOnDay,
  equipmentOperationSafetyGate,
  setMachineryStandingDuty,
  setStandingDuty,
  setWorkerSpecialty,
  WORKER_SPECIALTIES,
  workerSkillFactor,
} from '../../../src/farmbench/engine/workforce.ts';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-machine-operator-specialty]]
const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'workers-machine-operator-specialty' };

/** Invokes a registered tool the way the dispatcher does. */
function invoke(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`missing tool ${name}`);
  return definition.invoke(state, args, context);
}

/** A hired operator with published baseline terms. */
function worker(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-1',
    role: 'operator',
    skill: 0.7,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    certifications: ['equipment_training'],
    ...overrides,
  };
}

/** Starting state with one hired hand and an optional specialty seam. */
function withOperator(skill = 0.7, specialty?: string, fatigue = 0): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      workers: [worker({ skill, fatigue })],
      wagesPayableCents: 0,
    },
    workerSeams: [
      {
        workerId: 'W-1',
        spendLimitCents: 10_000_000,
        ...(specialty === undefined ? {} : { specialty }),
      },
    ],
  };
}

/** State with one respirator issued to the employed hand. */
function withPpe(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: [],
        ppe: [{ ppeId: 'respirator', quantity: 1 }],
      },
    },
  };
}

/** A proposed till order on the first field. */
function proposedOrder(state: FarmState, id = 'WO-MOS'): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field fixture');
  return createWorkOrder({
    id,
    operation: 'till',
    fieldId: field.id,
    acres: 10,
    plan: planOperation(
      { acres: 10, widthM: 100, lengthM: 100 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
  });
}

/** Scheduler resources without an overhead holdback. */
const RESOURCES = {
  crew: 3,
  machines: 3,
  trucks: 2,
  overheadReserveHours: 0,
};

/** Catalog view activation expects for its binding gate. */
const activationCatalog = {
  equipment: catalog.equipment,
  crops: catalog.crops,
};

/** Tractor that can actually pull a till implement. */
function tillPowerUnit(state: FarmState): string {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === 'row_crop_tractor_150',
  );
  if (machine === undefined) throw new TypeError('missing till power unit');
  return machine.machineId;
}

/** Binding args that attach the published chisel plough to the power unit. */
function tillBinding(state: FarmState, operatorId: string, orderId: string) {
  return {
    id: orderId,
    machineId: tillPowerUnit(state),
    operatorId,
    attachmentId: 'chisel_plow_12ft',
  };
}

/** Starting state whose first field carries a mature corn stand. */
function matureCornField(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new TypeError('missing field fixture');
  const stand = createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1000,
    plantingDay: 60,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  const matureStand = { ...stand, stage: 'mature' as const };
  return {
    ...base,
    // The shared harvest-window gate opens corn from 20 Sep to 10 Nov; place
    // the mature stand inside that window so the harvest path is reachable.
    clock: { ...base.clock, day: 230 },
    fields: [
      {
        ...field,
        cropStand: matureStand,
        // A zoned field harvests its zones, so the mature stand must sit on
        // each zone as well as the whole-field summary.
        ...(field.zones === undefined
          ? {}
          : {
              zones: field.zones.map((zone) => ({
                ...zone,
                cropStand: matureStand,
              })),
            }),
      },
      ...base.fields.slice(1),
    ],
  };
}

describe('MOS-01 machine-operator specialty at binding', () => {
  test('positive: a specialized hand above the 0.6 floor qualifies for harvest', () => {
    const state = withOperator(0.7, 'machine_operator');
    expect(SPECIALTY_FOR_OPERATION.harvest).toBe('machine_operator');
    expect(operatorQualifiedForOperation(state, 'W-1', 'harvest')).toBe(true);
  });

  test('negative: an unspecialized or wrong-specialty hand is rejected', () => {
    const unspecialized = withPpe(withOperator(0.55));
    expect(operatorQualifiedForOperation(unspecialized, 'W-1', 'harvest')).toBe(
      false,
    );
    const wrong = withPpe(withOperator(0.7, 'spray_hand'));
    expect(operatorQualifiedForOperation(wrong, 'W-1', 'harvest')).toBe(false);
    const order = proposedOrder(unspecialized);
    const activation = activateOperationWorkOrder(
      { ...unspecialized, workOrders: [order] },
      tillBinding(unspecialized, 'W-1', order.id),
      RESOURCES,
      activationCatalog,
    );
    expect(activation.code).toBe('SPECIALTY_REQUIRED');
    expect(activation.data).toMatchObject({
      specialty: 'machine_operator',
      minSkill: 0.6,
    });
  });

  test('negative: the equipment-training cert is required for machine work (CD-02)', () => {
    const base = withPpe(withOperator(0.7, 'machine_operator'));
    const uncertified: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [worker({ skill: 0.7, certifications: [] })],
      },
    };
    expect(operatorQualifiedForOperation(uncertified, 'W-1', 'till')).toBe(
      false,
    );
    const order = proposedOrder(uncertified);
    const activation = activateOperationWorkOrder(
      { ...uncertified, workOrders: [order] },
      tillBinding(uncertified, 'W-1', order.id),
      RESOURCES,
      activationCatalog,
    );
    expect(activation.code).toBe('REGULATORY_BLOCK');
    expect(activation.data).toMatchObject({
      required: 'equipment_training',
      enablingTool: 'manage_workforce',
    });
  });
});

describe('MOS-02 grounded machine stops an active order', () => {
  test('negative: a bound machine crossing condition 40 pauses with no progress', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines.find(
      (candidate) => candidate.machineId === tillPowerUnit(base),
    );
    if (machine === undefined) throw new TypeError('missing machine fixture');
    const grounded = {
      ...machine,
      condition: 39,
      outOfService: false,
    };
    const state: FarmState = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === grounded.machineId ? grounded : candidate,
        ),
      },
      workOrders: [
        {
          ...proposedOrder(base),
          status: 'active',
          machineId: grounded.machineId,
          configuredAttachmentId: 'chisel_plow_12ft',
          operatorId: ORG_OWNER_ID,
        },
      ],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      RESOURCES,
      catalog.crops,
      'mos-grounded',
      catalog.equipment,
    );
    expect(result.progressed).toHaveLength(0);
    expect(result.state.workOrders[0]?.status).toBe('paused_operator');
    expect(result.state.workOrders[0]?.pausedReason).toContain('grounded');
  });

  test('positive: a serviced machine keeps working the same order', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines.find(
      (candidate) => candidate.machineId === tillPowerUnit(base),
    );
    if (machine === undefined) throw new TypeError('missing machine fixture');
    const state: FarmState = {
      ...base,
      workOrders: [
        {
          ...proposedOrder(base),
          status: 'active',
          machineId: machine.machineId,
          configuredAttachmentId: 'chisel_plow_12ft',
          operatorId: ORG_OWNER_ID,
        },
      ],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      RESOURCES,
      catalog.crops,
      'mos-serviceable',
      catalog.equipment,
    );
    expect(result.progressed).toHaveLength(1);
  });
});

describe('MOS-03 contractor harvest obeys header and setting gates', () => {
  test('negative: a soybean header cannot cut standing corn', () => {
    const result = invoke('hire_contractor', matureCornField(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
      headerId: 'grain_header_20ft',
    });
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('positive: a contractor combine settles the priced settings loss', () => {
    const result = invoke('hire_contractor', matureCornField(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
      fanRpm: 1600,
      groundSpeedKph: 11,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.at(-1) as
      | { harvestReport?: { rotorLossPct?: number } }
      | undefined;
    expect(lot?.harvestReport?.rotorLossPct ?? 0).toBeGreaterThan(0);
  });

  test('positive: a capacity shortfall names the contractor fallback', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      workOrders: [{ ...proposedOrder(base), status: 'queued' }],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      { crew: 3, machines: 0, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'mos-shortfall',
      catalog.equipment,
    );
    expect(
      result.state.notices.some(
        (notice) =>
          notice.code === 'CAPACITY_SHORTFALL' &&
          notice.enablingTool === 'hire_contractor',
      ),
    ).toBe(true);
  });

  test('negative: a non-contractor operation does not promise the contractor', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      workOrders: [
        {
          ...proposedOrder(base, 'WO-WEED'),
          operation: 'weed' as const,
          status: 'queued',
        },
      ],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      { crew: 3, machines: 0, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'mos-shortfall-weed',
      catalog.equipment,
    );
    void validateToolArgs;
    const notice = result.state.notices.find(
      (candidate) => candidate.code === 'CAPACITY_SHORTFALL',
    );
    // No weed-capable machine exists in the opening fleet, so the notice
    // names the capability remedy rather than the contractor.
    expect(notice?.enablingTool).toBe('configure_machine');
  });
});

describe('MOS-04 contractor rate is state-derived', () => {
  test('negative: a bare acres/rate call is refused', () => {
    const refused = invoke('hire_contractor', matureCornField(), {
      acres: 100,
      rateCentsPerAcre: 999999,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
  });

  test('positive: an inflated offer is echoed but the quote is charged', () => {
    const hired = invoke('hire_contractor', matureCornField(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 10,
      rateCentsPerAcre: 999999,
    });
    expect(hired.code).toBe('OK');
    const data = hired.data as {
      ratePerAcre: number;
      booking: { quotedRateCents: number };
      ignoredArgs?: { rateCentsPerAcre?: number };
    };
    expect(data.ratePerAcre).toBe(data.booking.quotedRateCents);
    expect(data.ignoredArgs?.rateCentsPerAcre).toBe(999999);
  });
});

describe('MOS-05 reserved owner identity and worker uniqueness', () => {
  test('negative: hire_worker cannot mint the owner id', () => {
    const base = buildStartingState(catalog);
    const rejected = invoke('hire_worker', base, {
      workerId: ORG_OWNER_ID,
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(rejected.code).toBe('WORKER_ID_RESERVED');
    expect(rejected.state).toBe(base);
  });

  test('negative: duplicate hired-worker ids fail the canonical sweep', () => {
    const state = withOperator();
    expect(() =>
      assertStateInvariants({
        ...state,
        labour: {
          wagesPayableCents: 0,
          workers: [worker(), worker()],
        },
      }),
    ).toThrow(/labour worker/);
  });
});

describe('MOS-06 PPE is checked and stamped at binding', () => {
  test('negative: no PPE stock rejects the machine order', () => {
    const state = withOperator(0.7, 'machine_operator');
    const order = proposedOrder(state);
    const result = activateOperationWorkOrder(
      { ...state, workOrders: [order] },
      tillBinding(state, 'W-1', order.id),
      RESOURCES,
      activationCatalog,
    );
    expect(result.code).toBe('PPE_REQUIRED');
    expect(result.data).toMatchObject({ enablingTool: 'buy_ppe' });
  });

  test('positive: issued PPE lets the order bind and is stamped on it', () => {
    const state = withPpe(withOperator(0.7, 'machine_operator'));
    const order = proposedOrder(state);
    const result = activateOperationWorkOrder(
      { ...state, workOrders: [order] },
      tillBinding(state, 'W-1', order.id),
      RESOURCES,
      activationCatalog,
    );
    expect(result.code).toBe('OK');
    expect((result.state.workOrders[0] as WorkOrderState).ppeReady).toBe(true);
  });
});

describe('MOS-07 caller skill cannot forge an operator', () => {
  test('negative: a declared 2.0 is capped to the seeded market band', () => {
    const base = buildStartingState(catalog);
    const hired = invoke('hire_worker', base, {
      workerId: 'W-MOS7',
      role: 'operator',
      skill: 2,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    const data = hired.data as {
      skill: number;
      ignoredArgs?: { skill?: number };
    };
    expect(data.skill).toBeLessThan(2);
    expect(data.ignoredArgs?.skill).toBe(2);
  });

  test('positive: a market-index candidate keeps its published skill', () => {
    const hired = invoke('hire_worker', buildStartingState(catalog), {
      workerId: 'W-MOS7B',
      role: 'operator',
      index: 0,
    });
    expect(hired.code).toBe('OK');
    const data = hired.data as { skill: number; marketSkill: number };
    expect(data.skill).toBe(data.marketSkill);
  });
});

describe('MOS-08 acknowledged header mismatch is priced', () => {
  const catalogView = {
    machines: catalog.equipment.machines,
    crops: catalog.crops,
  };
  const mismatchOrder = (headerMismatch: boolean): WorkOrderState => ({
    ...proposedOrder(buildStartingState(catalog), 'WO-MOS8'),
    operation: 'harvest',
    effectData: {
      kind: 'harvest_crop',
      cropId: 'corn',
      headerId: 'grain_header_20ft',
      ...(headerMismatch ? { headerMismatch: true as const } : {}),
    },
  });

  test('negative: without override the incompatible header is refused', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    if (machine === undefined) throw new TypeError('missing combine fixture');
    const verdict = machineCapabilityVerdict(
      base,
      mismatchOrder(false),
      machine,
      catalogView,
    );
    expect(verdict.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });

  test('positive: an acknowledged mismatch binds for priced settlement', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    if (machine === undefined) throw new TypeError('missing combine fixture');
    const verdict = machineCapabilityVerdict(
      base,
      mismatchOrder(true),
      machine,
      catalogView,
    );
    expect(verdict.ok).toBe(true);
  });
});

describe('MOS-09 combine bounds and fatigue debit', () => {
  test('negative: an out-of-window fan is rejected with its published bounds', () => {
    const state = matureCornField();
    const rejected = invoke('harvest_field', state, {
      fieldId: 'F-001',
      fanRpm: 1600,
    });
    expect(rejected.code).toBe('COMBINE_SETTINGS_OUT_OF_BOUNDS');
    expect(rejected.data).toMatchObject({
      bounds: { fanRpm: [400, 1500] },
    });
    expect(combineSettingsInBounds({ fanRpm: 1600 })).toBe(false);
  });

  test('positive: a fatigued operator grades a lot below a rested one', () => {
    const rested = withOperator(0.7, 'machine_operator', 10);
    const tired = withOperator(0.7, 'machine_operator', 85);
    expect(workerSkillFactor(tired, 'W-1')).toBeLessThan(
      workerSkillFactor(rested, 'W-1'),
    );
  });
});

describe('MOS-10 manage_workforce can hire and specialize in one action', () => {
  test('positive: a hire action yields an employed machine operator', () => {
    const hired = invoke('manage_workforce', buildStartingState(catalog), {
      action: 'hire',
      workerId: 'W-MOS10',
      role: 'operator',
      skill: 0.7,
      hourlyWageCents: 2000,
      specialty: 'machine_operator',
    });
    expect(hired.code).toBe('OK');
    expect(
      hired.state.labour?.workers.some(
        (hand) => hand.id === 'W-MOS10' && hand.employed,
      ),
    ).toBe(true);
    expect(hired.state.workerSeams?.[0]?.specialty).toBe('machine_operator');
  });

  test('negative: an unknown action still fails closed', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_workforce', state, {
      action: 'not_an_action',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('MOS-11 operation-to-specialty contract is exported', () => {
  test('positive: the tool-facing specialty map resolves by symbol', () => {
    expect(SPECIALTY_FOR_OPERATION.till).toBe('machine_operator');
    expect(SPECIALTY_FOR_OPERATION.milking).toBe('milker');
  });
});

describe('MOS-12 pre-binding fuel and lay-up gates remain enforced', () => {
  test('negative: a laid-up machine cannot bind', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine fixture');
    const verdict = machineCapabilityVerdict(
      {
        ...base,
        machinery: {
          machines: [
            {
              ...machine,
              laidUp: true,
              layUpYearIndex: base.clock.yearIndex,
            },
          ],
        },
      },
      proposedOrder(base),
      { ...machine, laidUp: true, layUpYearIndex: base.clock.yearIndex },
      { machines: catalog.equipment.machines },
    );
    expect(verdict.code).toBe('MACHINE_LAID_UP');
    expect(verdict.data.enablingTool).toBe('unlay_machine');
  });
});

describe('MOS-13 standing-duty rotation is per duty', () => {
  test('positive: an unrelated completion does not advance this duty', () => {
    const base = withOperator();
    const second = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: [worker(), worker({ id: 'W-2' })],
      },
    };
    const roster = setStandingDuty(
      second,
      'feed',
      ['W-1', 'W-2'],
      1,
      second.clock,
    );
    if (!roster.ok) throw new TypeError('could not book duty');
    const seam = roster.state.extendedSystems?.standingDuties;
    const duty = seam?.duties[0];
    if (seam === undefined || duty === undefined) {
      throw new TypeError('missing duty seam');
    }
    const withForeignCompletion: FarmState = {
      ...roster.state,
      clock: {
        ...second.clock,
        day: duty.lastDoneDay + duty.intervalDays,
      },
      extendedSystems: {
        ...roster.state.extendedSystems,
        standingDuties: {
          ...seam,
          completions: [
            {
              id: 'DUTY-OTHER-1',
              dutyId: 'DUTY-OTHER',
              workerId: 'W-2',
              yearIndex: second.clock.yearIndex,
              day: second.clock.day,
              status: 'present' as const,
            },
          ],
        },
      },
    };
    const next = advanceStandingDuties(withForeignCompletion, 'mos-duty');
    const completion = next.extendedSystems?.standingDuties?.completions.find(
      (entry) => entry.dutyId === duty.id,
    );
    expect(completion?.workerId).toBe('W-1');
  });
});

describe('MOS-14 operator skill modulates the breakdown hazard (F-01)', () => {
  test('positive: a higher skill yields a strictly lower hazard multiplier', () => {
    expect(operatorSkillBreakdownMultiplier(1.5)).toBeLessThan(
      operatorSkillBreakdownMultiplier(0.6),
    );
    expect(operatorSkillBreakdownMultiplier(1)).toBe(1);
    expect(operatorSkillBreakdownMultiplier(undefined)).toBe(1);
    // Bounded: no operator collapses the hazard to zero or doubles it.
    expect(operatorSkillBreakdownMultiplier(0)).toBeGreaterThanOrEqual(0.5);
    expect(operatorSkillBreakdownMultiplier(10)).toBeGreaterThanOrEqual(0.5);
  });

  test('negative: the unskilled hazard stays under the published cap', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine fixture');
    const worn = { ...machine, condition: 0 };
    expect(breakdownHazard(worn, 10)).toBeLessThanOrEqual(0.25);
    expect(
      breakdownHazard(worn, 10) * operatorSkillBreakdownMultiplier(0.6),
    ).toBeLessThanOrEqual(0.25 * 1.5);
  });
});

describe('MOS-15 work-order no-shows feed the reliability EWMA (F-07)', () => {
  test('positive: a work-order no-show lowers reliability and raises no-show odds', () => {
    const state = withOperator(0.7, 'machine_operator');
    const before = reliabilityScoreFor(state, 'W-1');
    const recorded = recordWorkOrderAttendance(state, {
      workerId: 'W-1',
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      status: 'no_show',
    });
    const rolled = rollWorkerReliabilityNight(recorded);
    expect(reliabilityScoreFor(rolled, 'W-1')).toBeLessThan(before);
    expect(noShowProbFor(rolled, 'W-1')).toBeGreaterThan(
      noShowProbFor(state, 'W-1'),
    );
  });

  test('negative: an attended day leaves the reliability score untouched', () => {
    const state = withOperator(0.7, 'machine_operator');
    const rolled = rollWorkerReliabilityNight(state);
    expect(rolled).toBe(state);
    expect(reliabilityScoreFor(rolled, 'W-1')).toBe(
      reliabilityScoreFor(state, 'W-1'),
    );
  });
});

describe('MOS-16 machinery field duty roster (F-03)', () => {
  test('positive: a rostered machine operator accrues duty hours on the day', () => {
    const base = withOperator(0.7, 'machine_operator');
    const booked = setMachineryStandingDuty(
      base,
      ['W-1'],
      1,
      base.clock,
      'F-001',
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const dueClock = { ...base.clock, day: base.clock.day + 1 };
    const advanced = advanceStandingDuties(
      { ...booked.state, clock: dueClock },
      'mos-field-duty-present',
    );
    const seam = advanced.extendedSystems?.machineryStandingDuties;
    expect(seam?.completions.length).toBeGreaterThan(0);
    const completion = seam?.completions[0];
    if (completion?.status === 'no_show') {
      // The roll named a no-show for this seed: the attendance penalty is the
      // observable outcome and no hours are claimed.
      expect(
        advanced.notices.some((notice) => notice.code === 'DUTY_NO_SHOW'),
      ).toBe(true);
      expect(
        dutyHoursForWorkerOnDay(
          advanced,
          'W-1',
          dueClock.yearIndex,
          dueClock.day,
        ),
      ).toBe(0);
    } else {
      expect(
        dutyHoursForWorkerOnDay(
          advanced,
          'W-1',
          dueClock.yearIndex,
          dueClock.day,
        ),
      ).toBeGreaterThan(0);
    }
  });

  test('negative: a wrong-specialty or non-employed hand cannot be rostered', () => {
    const wrongSpecialty = withOperator(0.7, 'spray_hand');
    expect(
      setMachineryStandingDuty(wrongSpecialty, ['W-1'], 1, wrongSpecialty.clock)
        .code,
    ).toBe('SPECIALTY_REQUIRED');
    const unroutedWorker = withOperator(0.7, 'machine_operator');
    expect(
      setMachineryStandingDuty(
        unroutedWorker,
        ['W-MISSING'],
        1,
        unroutedWorker.clock,
      ).code,
    ).toBe('UNKNOWN_WORKER');
    const unpaid = withOperator(0.7, 'machine_operator');
    const fired: FarmState = {
      ...unpaid,
      labour: {
        wagesPayableCents: 0,
        workers: (unpaid.labour?.workers ?? []).map((hand) => ({
          ...hand,
          employed: false,
        })),
      },
    };
    expect(setMachineryStandingDuty(fired, ['W-1'], 1, fired.clock).code).toBe(
      'WORKER_NOT_EMPLOYED',
    );
  });

  test('positive: manage_workforce action=field_duty books the same roster', () => {
    const base = withOperator(0.7, 'machine_operator');
    const booked = invoke('manage_workforce', base, {
      action: 'field_duty',
      workerId: 'W-1',
      intervalDays: 2,
      fieldId: 'F-001',
    });
    expect(booked.code).toBe('OK');
    expect(
      booked.state.extendedSystems?.machineryStandingDuties?.duties.length,
    ).toBe(1);
  });
});

describe('MOS-17 hire-market candidate carries role, specialty and band (F-04)', () => {
  test('positive: every market candidate exposes its role and banded ask', () => {
    const market = invoke('get_hire_market', buildStartingState(catalog), {});
    expect(market.code).toBe('OK');
    const data = market.data as {
      candidates: readonly {
        wageAskCents: number;
        wageAskRawCents: number;
        role: string;
        specialty: string | null;
        wageBand: { minCents: number; maxCents: number };
      }[];
    };
    expect(data.candidates.length).toBeGreaterThan(0);
    for (const candidate of data.candidates) {
      expect(typeof candidate.role).toBe('string');
      expect(candidate.role.length).toBeGreaterThan(0);
      expect(
        candidate.specialty === null || typeof candidate.specialty === 'string',
      ).toBe(true);
      expect(candidate.wageAskRawCents).toBeGreaterThan(0);
      expect(candidate.wageAskCents).toBeLessThanOrEqual(
        candidate.wageBand.maxCents,
      );
      expect(candidate.wageAskCents).toBeGreaterThanOrEqual(
        candidate.wageBand.minCents,
      );
    }
  });

  test('positive: an indexed hire follows the candidate role and published ask', () => {
    const base = buildStartingState(catalog);
    const market = invoke('get_hire_market', base, {});
    const candidates = (
      market.data as {
        candidates: readonly { wageAskCents: number; role: string }[];
      }
    ).candidates;
    const candidate = candidates[0];
    if (candidate === undefined) throw new TypeError('empty market');
    const hired = invoke('hire_worker', base, {
      workerId: 'W-MKT',
      index: 0,
    });
    expect(hired.code).toBe('OK');
    expect(hired.state.labour?.workers[0]?.hourlyWageCents).toBe(
      candidate.wageAskCents,
    );
    expect(hired.state.labour?.workers[0]?.role).toBe(candidate.role);
  });
});

describe('MOS-18 specialty description, mirror and equipment gate (F-05, F-09)', () => {
  test('positive: the specialty carries a description naming the equipment certificate', () => {
    expect(WORKER_SPECIALTIES.machine_operator.description).toContain(
      'equipment_training',
    );
    const base = withOperator(0.7);
    const assigned = setWorkerSpecialty(base, 'W-1', 'machine_operator');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) return;
    expect(assigned.state.workerSeams?.[0]?.specialty).toBe('machine_operator');
    expect(assigned.state.labour?.workers[0]?.specialty).toBe(
      'machine_operator',
    );
  });

  test('negative: a missing worker cannot be specialized', () => {
    const base = withOperator(0.7);
    expect(setWorkerSpecialty(base, 'W-NOBODY', 'machine_operator').code).toBe(
      'UNKNOWN_WORKER',
    );
  });

  test('positive: the equipment gate exempts spray, milking, haul and transport', () => {
    const base = withOperator(0.7, 'machine_operator');
    const uncertified: FarmState = {
      ...base,
      labour: {
        wagesPayableCents: 0,
        workers: (base.labour?.workers ?? []).map((hand) => ({
          ...hand,
          certifications: [],
        })),
      },
    };
    expect(equipmentOperationSafetyGate(uncertified, 'W-1', 'haul').ok).toBe(
      true,
    );
    expect(equipmentOperationSafetyGate(uncertified, 'W-1', 'spray').ok).toBe(
      true,
    );
    expect(equipmentOperationSafetyGate(uncertified, 'W-1', 'milking').ok).toBe(
      true,
    );
    expect(
      equipmentOperationSafetyGate(uncertified, 'W-1', 'transport_machine').ok,
    ).toBe(true);
    expect(equipmentOperationSafetyGate(uncertified, 'W-1', 'till').ok).toBe(
      false,
    );
  });
});

describe('MOS-19 capacity shortfall carries an executable contractor fallback (F-02)', () => {
  test('positive: the notice exposes a machine-readable hire_contractor action', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      workOrders: [{ ...proposedOrder(base), status: 'queued' }],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      { crew: 3, machines: 0, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'mos-fallback',
      catalog.equipment,
    );
    const notice = result.state.notices.find(
      (candidate) => candidate.code === 'CAPACITY_SHORTFALL',
    );
    const action = notice?.fallbackAction as
      | {
          readonly tool: string;
          readonly args: {
            readonly service: string;
            readonly fieldId: string;
            readonly acres: number;
          };
        }
      | undefined;
    expect(action?.tool).toBe('hire_contractor');
    expect(action?.args.service).toBe('till');
    expect(action?.args.fieldId).toBe('F-001');
    if (action === undefined) return;
    const booked = invoke('hire_contractor', result.state, action.args);
    expect(booked.code).toBe('OK');
  });

  test('negative: a non-contractor operation carries no fallback action', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      workOrders: [
        {
          ...proposedOrder(base, 'WO-WEED'),
          operation: 'weed' as const,
          status: 'queued',
        },
      ],
    };
    const result = runScheduler(
      state,
      4,
      state.clock,
      { crew: 3, machines: 0, trucks: 1, overheadReserveHours: 0 },
      catalog.crops,
      'mos-fallback-weed',
      catalog.equipment,
    );
    const notice = result.state.notices.find(
      (candidate) => candidate.code === 'CAPACITY_SHORTFALL',
    );
    expect(notice?.fallbackAction).toBeUndefined();
  });
});
