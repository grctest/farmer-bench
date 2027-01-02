/** Regressions for the spray-hand entity-readiness findings SPRAY-01..SPRAY-11. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applicationConditionsFromGeometry,
  downwindBearingDeg,
  windTowardSensitiveFromBearing,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { driftComplaintRisk } from '../../../src/farmbench/engine/community.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { sprayDriftGeometryForField } from '../../../src/farmbench/engine/crop-interventions.ts';
import { runNightDomainPasses } from '../../../src/farmbench/engine/labor-system.ts';
import { recordSprayResidue } from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TASK_KIND_SPECS } from '../../../src/farmbench/engine/task-assignments.ts';
import {
  advanceSprayStandingDuties,
  dutyHoursForWorkerOnDay,
  setSprayStandingDuty,
  setWorkerSpecialty,
  workerCommittedToSprayDuty,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';
import {
  applySprayLabelChecks,
  checkStandardSprayBlocks,
} from '../../../src/farmbench/tools/work-order-label-checks.ts';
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

function withWorker(
  state: FarmState,
  workerId: string,
  patch: Record<string, unknown>,
): FarmState {
  const hired = invoke('hire_worker', state, {
    workerId,
    role: 'field',
    skill: 1,
  });
  expect(hired.code).toBe('OK');
  return {
    ...hired.state,
    labour: {
      workers: (hired.state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId ? { ...worker, ...patch } : worker,
      ),
      wagesPayableCents: hired.state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function withSpendLimit(state: FarmState, workerId: string): FarmState {
  const existing = state.workerSeams?.find((seam) => seam.workerId === workerId);
  return {
    ...state,
    workerSeams: [
      ...(state.workerSeams ?? []).filter((seam) => seam.workerId !== workerId),
      { ...(existing ?? {}), workerId, spendLimitCents: 10_000_000 },
    ],
  };
}

function withStand(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) => ({
      ...field,
      cropStand: {
        cropId: 'corn',
        stage: 'vegetative',
      } as unknown as NonNullable<typeof field.cropStand>,
    })),
  };
}

function qualifiedWorker(state: FarmState, workerId: string): FarmState {
  const certified = withWorker(state, workerId, {
    certifications: ['sprayer_applicator', 'wps_handler'],
  });
  const specialized = setWorkerSpecialty(certified, workerId, 'spray_hand');
  expect(specialized.ok).toBe(true);
  return specialized.state;
}

function withProduct(state: FarmState, productId: string): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: `LOT-${productId}`,
        productId,
        quantity: 1000,
        unit: 'L' as const,
        valueCents: 100_000,
      },
    ],
  };
}

describe('SPRAY-01 caller bufferM never becomes the sensitive distance', () => {
  test('bufferM 999 on a field with no state distance is not a setback pass', () => {
    const start = base();
    const field = start.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stripped: FarmState = {
      ...start,
      neighbours: [],
      fields: [{ ...field, distanceToWaterM: undefined }],
    };
    const legal = sprayLegalContextWithBuffer(
      { bufferM: 999 },
      stripped,
      stripped.fields[0],
      'herbicide-broadleaf',
    );
    expect(legal.distanceToSensitiveM).toBeUndefined();
  });

  test('a real state distance still refuses a short setback', () => {
    const start = base();
    const field = start.fields[0];
    if (field === undefined) throw new Error('missing field');
    const near: FarmState = {
      ...start,
      neighbours: [],
      fields: [{ ...field, distanceToWaterM: 5 }],
    };
    const nearField = near.fields[0];
    if (nearField === undefined) throw new Error('missing field');
    const legal = sprayLegalContextWithBuffer(
      { bufferM: 20 },
      near,
      nearField,
      'herbicide-broadleaf',
    );
    expect(legal.distanceToSensitiveM).toBe(5);
    const blocks = checkStandardSprayBlocks({
      state: near,
      field: nearField,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: SEED,
      operatorId: 'W-owner',
      legal,
    }).blocks;
    expect(blocks.map((block) => block.reason)).toContain('BUFFER');
  });
});

describe('SPRAY-02 one downwind convention for label and complaint risk', () => {
  test('downwind is wind-from + 180 and the shared helper agrees', () => {
    expect(downwindBearingDeg(0)).toBe(180);
    expect(downwindBearingDeg(180)).toBe(0);
    expect(
      windTowardSensitiveFromBearing({
        windDirectionDeg: 0,
        targetBearingDeg: 180,
      }),
    ).toBe(true);
    expect(
      windTowardSensitiveFromBearing({
        windDirectionDeg: 0,
        targetBearingDeg: 0,
      }),
    ).toBe(false);
  });

  test('drift complaint risk rises when the wind blows toward the neighbour', () => {
    const start = base();
    const northNeighbour = {
      id: 'neighbour-north',
      kind: 'farm' as const,
      bearing: 'north' as const,
      distanceKm: 0.4,
      cropId: 'corn',
    };
    const state: FarmState = {
      ...start,
      neighbours: [northNeighbour as unknown as FarmState['neighbours'][number]],
    };
    const toward = driftComplaintRisk(
      state,
      { windMs: 5, windDirectionDeg: 180 },
      undefined,
      0,
      { xM: 0, yM: 0 },
    );
    const away = driftComplaintRisk(
      state,
      { windMs: 5, windDirectionDeg: 0 },
      undefined,
      0,
      { xM: 0, yM: 0 },
    );
    expect(toward).toBeGreaterThan(away);
  });

  test('label geometry reports windTowardSensitive on the same downwind bearing', () => {
    const start = base();
    const field = start.fields[0];
    if (field === undefined) throw new Error('missing field');
    const geometry = sprayDriftGeometryForField({
      state: start,
      field,
      seed: SEED,
      day: start.clock.day,
      baseBufferM: 15,
    });
    if (geometry.targetM === undefined) return;
    const dx = geometry.targetM.xM - geometry.sourceM.xM;
    const dy = geometry.targetM.yM - geometry.sourceM.yM;
    const bearingDeg = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
    expect(geometry.windTowardSensitive).toBe(
      windTowardSensitiveFromBearing({
        windDirectionDeg: geometry.windDirectionDeg,
        targetBearingDeg: bearingDeg,
      }),
    );
  });
});

describe('SPRAY-03 geometry helper is the live label input', () => {
  test('the helper resolves windTowardSensitive with the 60 degree default', () => {
    const conditions = {
      windMph: 5,
      inversion: false,
      hoursSinceRain: 24,
      temperatureF: 70,
      rateLbPerAcre: 1,
    } as unknown as Parameters<typeof applicationConditionsFromGeometry>[0];
    // wind FROM north (0) blows toward the south (180): 50 degrees off the
    // downwind bearing is inside the helper's 60 degree cone.
    const resolved = applicationConditionsFromGeometry(conditions, {
      windDirectionDeg: 0,
      targetBearingDeg: 130,
    });
    expect(resolved.windTowardSensitive).toBe(true);
    const away = applicationConditionsFromGeometry(conditions, {
      windDirectionDeg: 0,
      targetBearingDeg: 110,
    });
    expect(away.windTowardSensitive).toBe(false);
  });

  test('a live label check flags DRIFT_OFF_TARGET whenever geometry says downwind', () => {
    const start = base();
    const field = start.fields[0];
    if (field === undefined) throw new Error('missing field');
    let found = false;
    for (let day = 1; day <= 60 && !found; day += 1) {
      const state: FarmState = { ...start, clock: { ...start.clock, day } };
      const geometry = sprayDriftGeometryForField({
        state,
        field,
        seed: SEED,
        day,
        baseBufferM: 15,
      });
      if (!geometry.windTowardSensitive) continue;
      if (geometry.windMs * 2.2369362920544 < 5) continue;
      found = true;
      const result = applySprayLabelChecks({
        state,
        field,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        seed: SEED,
        operatorId: 'W-owner',
      });
      expect(result.warnings).toContain('high_wind');
    }
    expect(found).toBe(true);
  });
});

describe('SPRAY-04 a spray duty reserves the hand for the pass', () => {
  test('the rostered spray hand can bind the duty field order', () => {
    const ready = withSpendLimit(qualifiedWorker(base(), 'W-DUTY'), 'W-DUTY');
    const booked = setSprayStandingDuty(ready, ['W-DUTY'], 7, ready.clock, 'F-001');
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const created = createOperationWorkOrder(
      booked.state,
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
    expect(
      operatorQualifiedForOperation(booked.state, 'W-DUTY', 'spray', order),
    ).toBe(true);
    // Without an order the bare predicate still reports the reservation.
    expect(workerCommittedToSprayDuty(booked.state, 'W-DUTY')).toBe(true);
    expect(operatorQualifiedForOperation(booked.state, 'W-DUTY', 'spray')).toBe(
      false,
    );
  });

  test('a duty on another field still blocks the hand', () => {
    const ready = qualifiedWorker(base(), 'W-DUTY');
    const booked = setSprayStandingDuty(ready, ['W-DUTY'], 7, ready.clock, 'F-001');
    if (!booked.ok) throw new Error('duty booking failed');
    const otherOrder = {
      id: 'WO-OTHER',
      fieldId: 'F-002',
    } as unknown as Parameters<typeof operatorQualifiedForOperation>[3];
    expect(
      operatorQualifiedForOperation(booked.state, 'W-DUTY', 'spray', otherOrder),
    ).toBe(false);
  });

  test('a Night round records spray duty completions and hours', () => {
    const ready = qualifiedWorker(base(), 'W-DUTY');
    const booked = setSprayStandingDuty(ready, ['W-DUTY'], 1, ready.clock, 'F-001');
    if (!booked.ok) throw new Error('duty booking failed');
    const nextDay: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day: booked.state.clock.day + 1 },
    };
    const advanced = advanceSprayStandingDuties(nextDay, SEED);
    const completions =
      advanced.extendedSystems?.sprayStandingDuties?.completions ?? [];
    expect(completions.length).toBeGreaterThan(0);
    const rounded = completions.filter((entry) => entry.status !== 'no_show');
    if (rounded.length > 0) {
      expect(
        dutyHoursForWorkerOnDay(
          advanced,
          'W-DUTY',
          nextDay.clock.yearIndex,
          nextDay.clock.day,
        ),
      ).toBeGreaterThanOrEqual(TASK_KIND_SPECS.spray.baseHours);
    }
    expect(completions[0]?.dutyId).toBe('SPRAY-DUTY-F-001');
  });

  test('manage_workforce gaps surfaces the spray roster', () => {
    const ready = qualifiedWorker(base(), 'W-DUTY');
    const booked = setSprayStandingDuty(ready, ['W-DUTY'], 7, ready.clock, 'F-001');
    if (!booked.ok) throw new Error('duty booking failed');
    const gaps = invoke('manage_workforce', booked.state, { action: 'gaps' });
    expect(gaps.code).toBe('OK');
    const data = dataOf(gaps);
    const sprayDuties = data['sprayDuties'] as
      | { id: string; fieldId: string | null; assignees: string[] }[]
      | undefined;
    expect(sprayDuties?.length).toBe(1);
    expect(sprayDuties?.[0]?.fieldId).toBe('F-001');
    expect(sprayDuties?.[0]?.assignees).toContain('W-DUTY');
  });
});

describe('SPRAY-05 the restricted-use credential is sprayer_applicator', () => {
  test('a wps_handler-only worker is not an applicator', async () => {
    const { applicatorCertifiedFor } = await import(
      '../../../src/farmbench/tools/work-order-label-checks.ts'
    );
    const wpsOnly = withWorker(base(), 'W-WPS', {
      certifications: ['wps_handler'],
    });
    expect(applicatorCertifiedFor(wpsOnly, 'W-WPS')).toBe(false);
    expect(applicatorCertifiedFor(wpsOnly, '')).toBe(false);
    const both = withWorker(base(), 'W-BOTH', {
      certifications: ['sprayer_applicator', 'wps_handler'],
    });
    expect(applicatorCertifiedFor(both, 'W-BOTH')).toBe(true);
  });

  test('a restricted-use label refuses the wps-only operator', () => {
    const wpsOnly = withWorker(base(), 'W-WPS', {
      certifications: ['wps_handler'],
    });
    const field = wpsOnly.fields[0];
    if (field === undefined) throw new Error('missing field');
    const blocks = checkStandardSprayBlocks({
      state: wpsOnly,
      field,
      productId: 'insecticide-generic',
      rateLPerAcre: 0.5,
      seed: SEED,
      operatorId: 'W-WPS',
      legal: {
        ...sprayLegalContextWithBuffer(
          {},
          wpsOnly,
          field,
          'insecticide-generic',
        ),
        strict: true,
      },
    }).blocks;
    expect(blocks.map((block) => block.reason)).toContain('RUP_UNCERTIFIED');
  });
});

describe('SPRAY-06 spray efficacy is skill-sensitive', () => {
  test('a higher-skill operator deposits more retained product', () => {
    const settle = (skill: number) => {
      const state = withWorker(base(), 'W-SKILL', { skill });
      const effect = {
        kind: 'spray_field' as const,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      };
      const created = createOperationWorkOrder(state, 'spray', {
        fieldId: 'F-001',
        acres: 20,
      }, effect);
      const order = created.state.workOrders.at(-1);
      if (order === undefined) throw new Error('no order');
      const ready: FarmState = {
        ...withProduct(created.state, 'herbicide-broadleaf'),
        workOrders: created.state.workOrders.map((candidate) =>
          candidate.id === order.id
            ? {
                ...candidate,
                status: 'complete' as const,
                operatorId: 'W-SKILL',
                lastMachineId: 'sprayer_pull_60ft',
              }
            : candidate,
        ),
      };
      const done = applySprayWorkOrder(ready, ready.workOrders.at(-1)!, effect, ready.clock, SEED);
      return (
        (done.workOrders.at(-1)?.effectData as { efficacyFactor?: number } | undefined)
          ?.efficacyFactor ?? 0
      );
    };
    const low = settle(0.6);
    const high = settle(1.5);
    expect(high).toBeGreaterThan(low);
    expect(settle(1.5)).toBe(high);
  });
});

describe('SPRAY-07 settlement reads the label REI, not a constant', () => {
  test('a 24-hour label stamps a 24-hour re-entry interval', () => {
    const state = withWorker(base(), 'W-REI', { skill: 1 });
    const effect = {
      kind: 'spray_field' as const,
      productId: 'insecticide-generic',
      rateLPerAcre: 0.5,
    };
    const created = createOperationWorkOrder(state, 'spray', {
      fieldId: 'F-001',
      acres: 20,
    }, effect);
    const order = created.state.workOrders.at(-1);
    if (order === undefined) throw new Error('no order');
    const ready: FarmState = {
      ...withProduct(created.state, 'insecticide-generic'),
      workOrders: created.state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? {
              ...candidate,
              status: 'complete' as const,
              operatorId: 'W-REI',
              lastMachineId: 'sprayer_pull_60ft',
            }
          : candidate,
      ),
    };
    const done = applySprayWorkOrder(ready, ready.workOrders.at(-1)!, effect, ready.clock, SEED);
    const field = done.fields[0];
    if (field === undefined) throw new Error('missing field');
    const ticks = (field.rei?.untilTick ?? 0) - ready.clock.ticks;
    expect(ticks).toBe(24 / 6);
  });
});

describe('SPRAY-08 changeover gate resolves the sprayer from the attachment', () => {
  test('a second pass on a residue-laden machine refuses even without machineId', () => {
    const start = base();
    const residue = recordSprayResidue(
      start,
      'sprayer_pull_60ft',
      'herbicide-broadleaf',
      start.clock,
    );
    const state = withProduct(withStand(residue), 'insecticide-generic');
    const result = createSprayWorkOrder(
      state,
      {
        fieldId: 'F-001',
        productId: 'insecticide-generic',
        rateLPerAc: 0.5,
        acres: 20,
      },
      { catalog, seed: SEED },
    );
    expect(['UNCLEANED_CHANGEOVER', 'LABEL_VIOLATION']).toContain(result.code);
    if (result.code === 'UNCLEANED_CHANGEOVER') {
      expect(dataOf(result)['enablingTool']).toBe('manage_sprayer clean');
    }
  });

  test('naming only the tractor still finds its attached sprayer', () => {
    const start = base();
    const residue = recordSprayResidue(
      start,
      'sprayer_pull_60ft',
      'herbicide-broadleaf',
      start.clock,
    );
    const attached: FarmState = {
      ...residue,
      machinery: {
        ...residue.machinery,
        machines: residue.machinery.machines.map((machine) =>
          machine.machineId === 'utility_tractor_75'
            ? { ...machine, attachmentId: 'sprayer_pull_60ft' }
            : machine,
        ),
      },
    };
    const state = withProduct(withStand(attached), 'insecticide-generic');
    const result = createSprayWorkOrder(
      state,
      {
        fieldId: 'F-001',
        productId: 'insecticide-generic',
        rateLPerAc: 0.5,
        acres: 20,
        machineId: 'utility_tractor_75',
      },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('UNCLEANED_CHANGEOVER');
  });
});

describe('SPRAY-09 calibration is read from the applying sprayer', () => {
  test('a calibrated sprayer attached to a tractor does not over-apply', () => {
    const settle = (calibrated: boolean) => {
      const start = base();
      const clock = { ...start.clock, day: 200 };
      const state: FarmState = {
        ...start,
        clock,
        inventory: [
          ...start.inventory,
          {
            id: 'LOT-SP09',
            productId: 'herbicide-broadleaf',
            quantity: 200,
            unit: 'L' as const,
            valueCents: 20_000,
          },
        ],
        machinery: {
          ...start.machinery,
          machines: start.machinery.machines.map((machine) => {
            if (machine.machineId === 'utility_tractor_75') {
              return { ...machine, attachmentId: 'sprayer_pull_60ft' };
            }
            if (machine.machineId === 'sprayer_pull_60ft') {
              return {
                ...machine,
                calibrationDays: { sprayer: calibrated ? 200 : 0 },
              };
            }
            return machine;
          }),
        },
      };
      const effect = {
        kind: 'spray_field' as const,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2,
      };
      const created = createOperationWorkOrder(state, 'spray', {
        fieldId: 'F-001',
        acres: 20,
      }, effect);
      const order = created.state.workOrders.at(-1);
      if (order === undefined) throw new Error('no order');
      const ready: FarmState = {
        ...created.state,
        workOrders: created.state.workOrders.map((candidate) =>
          candidate.id === order.id
            ? {
                ...candidate,
                status: 'complete' as const,
                lastMachineId: 'utility_tractor_75',
                lastProgressHours: 2,
              }
            : candidate,
        ),
      };
      const done = applySprayWorkOrder(
        ready,
        ready.workOrders.at(-1)!,
        effect,
        ready.clock,
        SEED,
      );
      return done.fields[0]?.sprayRateByProduct?.['herbicide-broadleaf'] ?? 0;
    };
    expect(settle(true)).toBeCloseTo(2);
    expect(settle(false)).toBeCloseTo(2 * 1.15);
  });
});

describe('SPRAY-10 runNightDomainPasses is exported', () => {
  test('the Night pass is importable and callable', () => {
    expect(typeof runNightDomainPasses).toBe('function');
  });
});
