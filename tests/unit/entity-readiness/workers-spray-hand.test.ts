/** Acceptance regressions for spray-hand readiness findings SH-01..SH-16. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CROP_PROTECTION_LABELS } from '../../../src/farmbench/engine/application-constraints.ts';
import { sprayerAppliedRateErrorPct } from '../../../src/farmbench/engine/calibration.ts';
import { reiEntryOutcome } from '../../../src/farmbench/engine/crop-interventions.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import {
  delegateWorkOrder,
  ORG_OWNER_ID,
} from '../../../src/farmbench/engine/delegation.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  LABOUR_FILING_IDS,
  sprayPPEStocked,
} from '../../../src/farmbench/engine/labour-compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  planChore,
  TASK_KIND_SPECS,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  attemptCertification,
  CERT_EXAM_COST_CENTS,
  setSprayStandingDuty,
  setWorkerSpecialty,
  workerCommittedToSprayDuty,
} from '../../../src/farmbench/engine/workforce.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { checkStandardSprayBlocks } from '../../../src/farmbench/tools/work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from '../../../src/farmbench/tools/work-order-planning.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-spray-hand]]
const SEED = 'workers-spray-hand';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

function hire(state: FarmState, workerId: string): FarmState {
  const result = invoke('hire_worker', state, {
    workerId,
    role: 'field',
    skill: 1,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function withWorker(
  state: FarmState,
  workerId: string,
  patch: Partial<WorkerState>,
): FarmState {
  return {
    ...state,
    labour: {
      workers: (state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId ? { ...worker, ...patch } : worker,
      ),
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function qualified(state: FarmState, workerId: string): FarmState {
  const certified = withWorker(state, workerId, {
    certifications: ['sprayer_applicator', 'wps_handler'],
  });
  const specialized = setWorkerSpecialty(certified, workerId, 'spray_hand');
  expect(specialized.ok).toBe(true);
  return specialized.state;
}

function withFloweringStand(state: FarmState): FarmState {
  const firstField = state.fields[0];
  return {
    ...state,
    apiary: [
      {
        colony: { id: 'B-001', population: 20000, healthPct: 80 },
      },
    ] as unknown as FarmState['apiary'],
    ...(firstField === undefined
      ? {}
      : { apiarySeams: [{ colonyId: 'B-001', fieldId: firstField.id }] }),
    fields: state.fields.map((field) => ({
      ...field,
      cropStand: {
        cropId: 'corn',
        stage: 'flowering',
      } as unknown as NonNullable<typeof field.cropStand>,
    })),
  };
}

function queuedSprayOrder(state: FarmState): FarmState {
  const created = createOperationWorkOrder(
    state,
    'spray',
    { fieldId: 'F-001', acres: 20 },
    {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    },
  );
  const order = created.state.workOrders.at(-1);
  if (order === undefined) throw new Error('no spray order created');
  return {
    ...state,
    workOrders: created.state.workOrders.map((candidate) =>
      candidate.id === order.id
        ? { ...candidate, status: 'queued' as const }
        : candidate,
    ),
  };
}

describe('SH-01 state-derived label gates', () => {
  test('active REI and plant-back stamps block a call with no timing args', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stamped: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          rei: { untilTick: state.clock.ticks + 2 },
          plantBackAppliedDay: state.clock.day,
          plantBackAppliedYear: state.clock.yearIndex,
          plantBackRequiredDays: 14,
        },
      ],
    };
    const legal = sprayLegalContextWithBuffer(
      {
        hoursSinceApplication: 999,
        plantBackElapsedDays: 365,
        distanceToSensitiveM: 100_000,
      },
      stamped,
      stamped.fields[0],
      'herbicide-broadleaf',
    );
    expect(legal['hoursSinceApplication']).toBeLessThan(12);
    expect(legal['plantBackElapsedDays']).toBe(0);
    const blocks = checkStandardSprayBlocks({
      state: stamped,
      field: stamped.fields[0] as NonNullable<(typeof stamped.fields)[number]>,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: SEED,
      operatorId: 'W-owner',
      legal,
    }).blocks;
    expect(blocks.map((block) => block.reason)).toContain('REI');
    // Plant-back is a planting restriction, never a re-spray gate.
    expect(blocks.map((block) => block.reason)).not.toContain('PLANT_BACK');
  });

  test('an unstamped field books and a plant-back stamp does not gate a re-spray', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clean = checkStandardSprayBlocks({
      state,
      field,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: SEED,
      operatorId: 'W-owner',
      legal: sprayLegalContextWithBuffer(
        {},
        state,
        field,
        'herbicide-broadleaf',
      ),
    });
    expect(clean.blocks.map((block) => block.reason)).not.toContain('REI');
    expect(clean.blocks.map((block) => block.reason)).not.toContain(
      'PLANT_BACK',
    );

    const stamped: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          plantBackAppliedDay: state.clock.day,
          plantBackAppliedYear: state.clock.yearIndex,
          plantBackRequiredDays: 14,
        },
      ],
    };
    const overridden = checkStandardSprayBlocks({
      state: stamped,
      field: stamped.fields[0] as NonNullable<(typeof stamped.fields)[number]>,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: SEED,
      operatorId: 'W-owner',
      legal: { plantBackElapsedDays: 2 },
    });
    // Plant-back does not gate a re-spray regardless of the supplied stamp.
    expect(overridden.blocks.map((block) => block.reason)).not.toContain(
      'PLANT_BACK',
    );
  });
});

describe('SH-02 hire-time certifications are earned, not declared', () => {
  test('declaring a certificate at hire is rejected with the enabling tool', () => {
    const result = invoke('hire_worker', base(), {
      workerId: 'W-CERT',
      role: 'field',
      skill: 1,
      certifications: ['sprayer_applicator'],
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['enablingTool']).toBe('manage_workforce');
  });

  test('a clean hire carries no certificates', () => {
    const hired = hire(base(), 'W-CERT');
    expect(hired.labour?.workers[0]?.certifications ?? []).toEqual([]);
  });
});

describe('SH-03 certification retry cooldown is enforced', () => {
  test('a stamped seam rejects an early retry without charging', () => {
    const hired = hire(base(), 'W-COOL');
    const stamped: FarmState = {
      ...hired,
      workerSeams: (hired.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-COOL'
          ? { ...seam, nextAttemptDay: 8, nextAttemptYearIndex: 0 }
          : seam,
      ),
    };
    const early = attemptCertification(
      stamped,
      'W-COOL',
      'sprayer_applicator',
      { ...stamped.clock, day: 2 },
      SEED,
    );
    if (early.ok) throw new Error('cooldown must refuse the retry');
    expect(early.code).toBe('CERT_RETRY_COOLDOWN');
    expect(early.data?.nextAttemptDay).toBe(8);
    expect(early.state.finance.cashCents).toBe(stamped.finance.cashCents);
  });

  test('the first legal day charges the published fee and records one attempt', () => {
    const hired = hire(base(), 'W-COOL');
    const stamped: FarmState = {
      ...hired,
      workerSeams: (hired.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-COOL'
          ? { ...seam, nextAttemptDay: 8, nextAttemptYearIndex: 0 }
          : seam,
      ),
    };
    const before = stamped.finance.cashCents;
    const legalDay = attemptCertification(
      stamped,
      'W-COOL',
      'sprayer_applicator',
      { ...stamped.clock, day: 8 },
      SEED,
    );
    if (legalDay.ok) {
      expect(legalDay.data?.costCents).toBe(CERT_EXAM_COST_CENTS);
    } else {
      expect(legalDay.code).toBe('CERT_EXAM_FAILED');
      expect(legalDay.data?.nextAttemptDay).toBe(15);
    }
    expect(before - legalDay.state.finance.cashCents).toBe(
      CERT_EXAM_COST_CENTS,
    );
    expect(
      legalDay.state.workerSeams?.find((seam) => seam.workerId === 'W-COOL')
        ?.certAttempts,
    ).toBe(1);
  });
});

describe('SH-04 spray specialty is required to bind', () => {
  test('certified field hand without the specialty is refused at activation', () => {
    const certified = withWorker(hire(base(), 'W-SPRAY'), 'W-SPRAY', {
      certifications: ['sprayer_applicator', 'wps_handler'],
    });
    const created = createOperationWorkOrder(
      certified,
      'spray',
      { fieldId: 'F-001', acres: 10 },
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    );
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no spray order');
    const result = activateOperationWorkOrder(created.state, {
      id: order.id,
      machineId: 'sprayer_pull_60ft',
      operatorId: 'W-SPRAY',
    });
    expect(result.code).toBe('SPECIALTY_REQUIRED');
    expect(dataOf(result)['enablingTool']).toBe('manage_workforce');
  });

  test('an assigned spray_hand specialty clears the specialty gate', () => {
    const ready = qualified(hire(base(), 'W-SPRAY'), 'W-SPRAY');
    const created = createOperationWorkOrder(
      ready,
      'spray',
      { fieldId: 'F-001', acres: 10 },
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
    );
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no spray order');
    const result = activateOperationWorkOrder(created.state, {
      id: order.id,
      machineId: 'sprayer_pull_60ft',
      operatorId: 'W-SPRAY',
    });
    expect(result.code).not.toBe('SPECIALTY_REQUIRED');
  });

  test('hire can assign the spray_hand specialty in one action', () => {
    const hired = invoke('manage_workforce', base(), {
      action: 'hire',
      workerId: 'W-HIRE',
      role: 'field',
      skill: 1,
      specialty: 'spray_hand',
    });
    expect(hired.code).toBe('OK');
    expect(
      hired.state.workerSeams?.find((seam) => seam.workerId === 'W-HIRE')
        ?.specialty,
    ).toBe('spray_hand');
  });
});

describe('SH-05 spray standing duties reserve a hand', () => {
  test('a spray duty reserves the certified hand for its window', () => {
    const ready = qualified(hire(base(), 'W-DUTY'), 'W-DUTY');
    expect(workerCommittedToSprayDuty(ready, 'W-DUTY')).toBe(false);
    const booked = setSprayStandingDuty(ready, ['W-DUTY'], 7, ready.clock);
    expect(booked.ok).toBe(true);
    expect(workerCommittedToSprayDuty(booked.state, 'W-DUTY')).toBe(true);
    expect(operatorQualifiedForOperation(booked.state, 'W-DUTY', 'spray')).toBe(
      false,
    );
  });

  test('an unspecialized hand cannot be rostered to a spray duty', () => {
    const hired = hire(base(), 'W-DUTY');
    const result = setSprayStandingDuty(hired, ['W-DUTY'], 7, hired.clock);
    if (result.ok) throw new Error('unspecialized hand must be refused');
    expect(result.code).toBe('SPECIALTY_REQUIRED');
  });
});

describe('SH-06 / SH-13 strict label mode is expressible and binding', () => {
  test('schema exposes strict aliases and buffer overrides', () => {
    const keys = fallbackArgKeysFor('spray_field');
    for (const key of [
      'strict',
      'strictLabelMode',
      'bufferMRequired',
      'requiredBufferM',
      'zoneBufferM',
    ]) {
      expect(keys, key).toContain(key);
    }
  });

  test('bloom with foraging hives hard-blocks only in strict mode', () => {
    const state = withFloweringStand(base());
    const field = state.fields[0] as NonNullable<(typeof state.fields)[number]>;
    const input = {
      state,
      field,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: SEED,
      operatorId: 'W-owner',
    };
    const strict = checkStandardSprayBlocks({
      ...input,
      legal: { strict: true },
    });
    const priced = checkStandardSprayBlocks({ ...input });
    expect(strict.blocks.map((block) => block.reason)).toContain('POLLINATOR');
    expect(priced.blocks.map((block) => block.reason)).not.toContain(
      'POLLINATOR',
    );
  });
});

describe('SH-07 label table and gate inputs are observable', () => {
  test('the read-only label tool publishes table, ladder and REI modes', () => {
    const result = invoke('get_crop_protection_label', base(), {});
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(Array.isArray(data['labels'])).toBe(true);
    expect(data['stageLadder']).toBeDefined();
    expect(data['reiModes']).toContain('supervisor_override');
  });

  test('observation publishes the live hard-gate inputs or neutral nulls', () => {
    const clean = buildObservation(base(), { seed: SEED });
    expect(clean.v6?.labelGateInputs['hoursSinceApplication']).toBeNull();
    expect(clean.v6?.labelGateInputs['plantBackElapsedDays']).toBeNull();

    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stamped: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          rei: { untilTick: state.clock.ticks + 2 },
          plantBackAppliedDay: state.clock.day,
          plantBackAppliedYear: state.clock.yearIndex,
          plantBackRequiredDays: 14,
        },
      ],
    };
    const observed = buildObservation(stamped, { seed: SEED });
    expect(observed.v6?.labelGateInputs['hoursSinceApplication']).toBeLessThan(
      12,
    );
    expect(observed.v6?.labelGateInputs['plantBackElapsedDays']).toBe(0);
  });
});

describe('SH-08 exam diagnostics survive the public tool', () => {
  test('a cooldown failure reports attempt count and next legal day', () => {
    const hired = hire(base(), 'W-EXAM');
    const stamped: FarmState = {
      ...hired,
      workerSeams: (hired.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-EXAM'
          ? { ...seam, nextAttemptDay: 9, nextAttemptYearIndex: 0 }
          : seam,
      ),
    };
    const result = invoke('manage_workforce', stamped, {
      action: 'certify',
      workerId: 'W-EXAM',
      certification: 'sprayer_applicator',
    });
    expect(result.code).toBe('CERT_RETRY_COOLDOWN');
    expect(dataOf(result)).toMatchObject({ nextAttemptDay: 9, attempts: 0 });
  });

  test('crew readiness exposes exam counters and the next attempt day', () => {
    const clean = buildObservation(hire(base(), 'W-CREW'), { seed: SEED });
    const crew = clean.readiness.crew.find(
      (entry) => entry.workerId === 'W-CREW',
    );
    expect(crew?.certAttempts).toBe(0);
    expect(crew?.nextAttemptDay).toBeNull();
  });
});

describe('SH-09 spray PPE and pesticide-applicator filing', () => {
  test('applicator respirator stock is state-derived, not declarable', () => {
    expect(sprayPPEStocked(base())).toBe(false);
    const declared = invoke('buy_ppe', base(), {
      ppeId: 'applicator_respirator',
      quantity: 1,
      ppe: 'applicator_respirator',
    });
    expect(declared.code).toBe('OK');
    expect(sprayPPEStocked(declared.state)).toBe(true);
    const generic = invoke('buy_ppe', base(), {
      ppeId: 'gloves',
      quantity: 1,
    });
    expect(sprayPPEStocked(generic.state)).toBe(false);
  });

  test('the pesticide-applicator filing is a priced public filing id', () => {
    expect(LABOUR_FILING_IDS).toContain('pesticide_applicator_filing');
    const filed = invoke('file_labour_compliance', base(), {
      filingId: 'pesticide_applicator_filing',
    });
    expect(filed.code).toBe('OK');
  });
});

describe('SH-10 REI override consequence is a recorded event', () => {
  test('a logged supervisor entry is not blocked and carries a consequence', () => {
    const outcome = reiEntryOutcome({
      entered: true,
      enteredDuringRei: true,
      overrideMode: 'supervisor_override',
      acknowledgedBy: 'W-manager',
    });
    expect(outcome.blocked).toBe(false);
    expect(outcome.violation).toBe(false);
    expect(outcome.consequence?.noticeCode).toBe('REI_OVERRIDE_ILLNESS');
  });

  test('an unlogged entry is blocked and flagged as a violation', () => {
    const outcome = reiEntryOutcome({
      entered: true,
      enteredDuringRei: true,
      overrideMode: 'blocked',
    });
    expect(outcome.blocked).toBe(true);
    expect(outcome.violation).toBe(true);
  });
});

describe('SH-11 overdue calibration changes the applied crop rate', () => {
  test('an overdue sprayer deposits a higher rate than a calibrated one', () => {
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
    };
    const withMachineStamp = (calibrated: boolean): FarmState => {
      const state = base();
      const clock = { ...state.clock, day: 200 };
      return {
        ...state,
        clock,
        inventory: [
          ...state.inventory,
          {
            id: 'L-SH11',
            productId: effect.productId,
            quantity: 200,
            unit: 'L' as const,
            valueCents: 20_000,
          },
        ],
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === 'sprayer_pull_60ft'
              ? {
                  ...machine,
                  calibrationDays: {
                    sprayer: calibrated ? 200 : 0,
                  },
                }
              : machine,
          ),
        },
      };
    };
    const orderFor = (state: FarmState) => {
      const created = createOperationWorkOrder(
        state,
        'spray',
        { fieldId: 'F-001', acres: 20 },
        effect,
      );
      const order = created.state.workOrders.at(-1);
      if (order === undefined) throw new Error('no spray order');
      return {
        ...created.state,
        workOrders: created.state.workOrders.map((candidate) =>
          candidate.id === order.id
            ? {
                ...candidate,
                status: 'complete' as const,
                lastMachineId: 'sprayer_pull_60ft',
                lastProgressHours: 2,
              }
            : candidate,
        ),
      };
    };
    const order = orderFor(withMachineStamp(false)).workOrders.at(-1);
    if (order === undefined) throw new Error('no order');
    const overdueState = orderFor(withMachineStamp(false));
    const calibratedState = orderFor(withMachineStamp(true));
    const overdue = applySprayWorkOrder(
      overdueState,
      order,
      effect,
      overdueState.clock,
      SEED,
    );
    const calibrated = applySprayWorkOrder(
      calibratedState,
      order,
      effect,
      calibratedState.clock,
      SEED,
    );
    const overdueRate =
      overdue.fields[0]?.sprayRateByProduct?.['herbicide-broadleaf'] ?? 0;
    const calibratedRate =
      calibrated.fields[0]?.sprayRateByProduct?.['herbicide-broadleaf'] ?? 0;
    expect(overdueRate).toBeCloseTo(2 * (1 + 0.15));
    expect(calibratedRate).toBe(2);
  });

  test('the applied-rate error helper is the published over-rate', () => {
    expect(
      sprayerAppliedRateErrorPct({
        targetRateLbPerAcre: 2,
        actualRateLbPerAcre: 2.3,
      }),
    ).toBeCloseTo(0.15);
  });
});

describe('SH-12 a spray chore requires the specialty and both certs', () => {
  test('a worker without certificates is refused the spray chore', () => {
    const state = hire(base(), 'W-CHORE');
    const worker = state.labour?.workers.find(
      (entry) => entry.id === 'W-CHORE',
    );
    if (worker === undefined) throw new Error('missing worker');
    const result = planChore({
      state,
      worker,
      kind: 'spray',
      instructionText: 'Spray F-001 at label rate, stop in high wind',
      targetId: 'F-001',
      stopRule: 'stop above 10 mph wind',
      seed: SEED,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(result.data['requiredCertifications']).toEqual([
      'sprayer_applicator',
      'wps_handler',
    ]);
  });

  test('a certified spray hand passes and spray_guard stays separate', () => {
    const state = qualified(hire(base(), 'W-CHORE'), 'W-CHORE');
    const worker = state.labour?.workers.find(
      (entry) => entry.id === 'W-CHORE',
    );
    if (worker === undefined) throw new Error('missing worker');
    const application = planChore({
      state,
      worker,
      kind: 'spray',
      instructionText: 'Spray F-001 at label rate, stop in high wind',
      targetId: 'F-001',
      stopRule: 'stop above 10 mph wind',
      seed: SEED,
    });
    expect(application.ok).toBe(true);
    expect(TASK_KIND_SPECS['spray'].requiredCertifications).toEqual([
      'sprayer_applicator',
      'wps_handler',
    ]);
    const guard = planChore({
      state,
      worker,
      kind: 'spray_guard',
      instructionText: 'Watch the spray swath at F-001, stop on drift',
      targetId: 'F-001',
      stopRule: 'stop if wind shifts downwind',
      seed: SEED,
    });
    expect(guard.ok).toBe(true);
  });
});

describe('SH-14 delegation checks qualification before binding', () => {
  test('an unqualified hand is refused with an enabling tool', () => {
    const hired = hire(base(), 'W-DELEGATE');
    const state = queuedSprayOrder({
      ...hired,
      workerSeams: [{ workerId: 'W-DELEGATE', spendLimitCents: 10_000_000 }],
    });
    const orderId = state.workOrders.at(-1)?.id ?? '';
    const result = invoke('delegate_work_order', state, {
      workOrderId: orderId,
      workerId: 'W-DELEGATE',
      managerId: ORG_OWNER_ID,
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(dataOf(result)['enablingTool']).toBe('manage_workforce');
  });

  test('the engine refuses without the qualification callback', () => {
    const hired = hire(base(), 'W-DELEGATE');
    const state = queuedSprayOrder({
      ...hired,
      workerSeams: [{ workerId: 'W-DELEGATE', spendLimitCents: 10_000_000 }],
    });
    const orderId = state.workOrders.at(-1)?.id ?? '';
    const result = delegateWorkOrder(
      state,
      orderId,
      'W-DELEGATE',
      ORG_OWNER_ID,
      () => false,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
  });

  test('a qualified spray hand is delegated successfully', () => {
    const qualifiedState = queuedSprayOrder(
      qualified(hire(base(), 'W-DELEGATE'), 'W-DELEGATE'),
    );
    const state = {
      ...qualifiedState,
      workerSeams: (qualifiedState.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-DELEGATE'
          ? { ...seam, spendLimitCents: 10_000_000 }
          : seam,
      ),
    };
    const orderId = state.workOrders.at(-1)?.id ?? '';
    const result = invoke('delegate_work_order', state, {
      workOrderId: orderId,
      workerId: 'W-DELEGATE',
      managerId: ORG_OWNER_ID,
    });
    expect(result.code).toBe('OK');
  });
});

describe('SH-15 / SH-16 schema and tool descriptions match handlers', () => {
  test('spray_field describes auto-binding and both certificates', () => {
    const description = findTool('spray_field')?.description ?? '';
    expect(description).toContain('auto-bound');
    expect(description).toContain('wps_handler');
    expect(description).toContain('activate_work_order');
  });

  test('manage_workforce hire alias creates the same worker as hire_worker', () => {
    const result = invoke('manage_workforce', base(), {
      action: 'hire',
      workerId: 'W-ALIAS',
      role: 'field',
      skill: 1,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.labour?.workers.some(
        (worker) => worker.id === 'W-ALIAS' && worker.employed,
      ),
    ).toBe(true);
  });
});

describe('catalog provenance stays attached to published labels', () => {
  test('the crop-protection label table keeps its provisional magnitudes', () => {
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    expect(label?.plantBackDays).toBe(14);
    expect(label?.phiDays).toBe(30);
  });
});
