/** Role/cert matching matrix: booking, auto-dispatch and resume paths. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  operatorQualifiedForOperation,
  runScheduler,
} from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  queueWorkOrder,
  reserveWorkOrder,
  type WorkOrderOperation,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const catalog = await loadCatalogBundle();

const plan = planOperation(
  { acres: 10, widthM: 100, lengthM: 100 },
  { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
);

type WorkerOpts = {
  readonly id?: string;
  readonly skill?: number;
  readonly certifications?: readonly string[];
  readonly fatigue?: number;
  readonly employed?: boolean;
  readonly injury?: {
    kind: 'sprain';
    severity: 'minor';
    daysRemaining: number;
  };
};

/** Hired-hand fixture. */
function worker(options: WorkerOpts = {}) {
  return {
    id: options.id ?? 'W-1',
    role: 'operator',
    skill: options.skill ?? 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: options.fatigue ?? 0,
    payAccruedCents: 0,
    employed: options.employed ?? true,
    certifications: [...(options.certifications ?? [])],
    ...(options.injury === undefined ? {} : { injury: options.injury }),
  };
}

/** Adds earned specialties and the PPE stock required to bind machine orders. */
function crewed(
  state: FarmState,
  seams: readonly {
    readonly workerId: string;
    readonly specialty: 'machine_operator' | 'spray_hand';
  }[],
): FarmState {
  return {
    ...state,
    workerSeams: [...(state.workerSeams ?? []), ...seams],
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        filings: state.extendedSystems?.labourCompliance?.filings ?? [],
        ppe: [
          ...(state.extendedSystems?.labourCompliance?.ppe ?? []),
          { ppeId: 'applicator_respirator', quantity: 10 },
        ],
      },
    },
  };
}

/** Proposed order fixture on the first field. */
function proposed(
  state: FarmState,
  id: string,
  operation: WorkOrderOperation,
  effectData?: WorkOrderState['effectData'],
): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return createWorkOrder({
    id,
    operation,
    fieldId: field.id,
    acres: 10,
    plan,
    createdTick: 0,
    ...(effectData === undefined ? {} : { effectData }),
  });
}

/** Books one order through activation with the given operator. */
function book(
  state: FarmState,
  order: WorkOrderState,
  operatorId: string,
  extraArgs: Record<string, unknown> = {},
) {
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('missing machine');
  return activateOperationWorkOrder(
    { ...state, workOrders: [order] },
    { id: order.id, machineId: machine.machineId, operatorId, ...extraArgs },
    { crew: 2, machines: 2, trucks: 1 },
  );
}

/**
 * Dispatch harness: the owner is pinned to a busy order on the first
 * machine, so the queued candidate can only dispatch to the named hand on
 * the second machine. Returns the candidate's post-tick status.
 */
function dispatchTo(
  state: FarmState,
  candidate: WorkOrderState,
): {
  readonly status: WorkOrderState['status'];
  readonly operatorId: string | null;
} {
  const field = state.fields[0];
  const machines = state.machinery.machines;
  const first = machines[0];
  if (field === undefined || first === undefined) {
    throw new Error('missing fixtures');
  }
  // The busy order pins W-owner for the whole tick: oversized acres on a
  // slow plan so it can never complete in-tick and free the owner.
  const busy = activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: 'WO-BUSY',
        operation: 'till',
        fieldId: field.id,
        acres: 500,
        plan: { ...plan, areaRateAcH: 0.1 },
        createdTick: 0,
      }),
      first.machineId,
      'W-owner',
    ),
    0,
  );
  const result = runScheduler(
    { ...state, workOrders: [busy, candidate] },
    2,
    state.clock,
    // Zero reserve isolates the qualification gate from the crew-slot hold.
    { crew: 3, machines: 3, trucks: 2, overheadReserveHours: 0 },
  );
  const order = result.state.workOrders.find(
    (entry) => entry.id === candidate.id,
  );
  return {
    status: order?.status ?? 'queued',
    operatorId: order?.operatorId ?? null,
  };
}

// @lat: [[unit-engine#Engine unit tests#role/cert matching matrix: booking]]
describe('role/cert matching matrix: booking', () => {
  test('spray booking needs the applicator cert, then WPS handling', () => {
    const state = buildStartingState(catalog);
    const uncertified = worker({ certifications: [] });
    const withState = {
      ...state,
      labour: { workers: [uncertified], wagesPayableCents: 0 },
    };
    expect(book(withState, proposed(state, 'WO-S1', 'spray'), 'W-1').code).toBe(
      'NOT_CERTIFIED',
    );
    const sprayOnly = {
      ...state,
      labour: {
        workers: [worker({ certifications: ['sprayer_applicator'] })],
        wagesPayableCents: 0,
      },
    };
    expect(book(sprayOnly, proposed(state, 'WO-S2', 'spray'), 'W-1').code).toBe(
      'REGULATORY_BLOCK',
    );
    const wpsOnly = {
      ...state,
      labour: {
        workers: [worker({ certifications: ['wps_handler'] })],
        wagesPayableCents: 0,
      },
    };
    // The applicator cert is checked first: WPS alone still refuses.
    expect(book(wpsOnly, proposed(state, 'WO-S3', 'spray'), 'W-1').code).toBe(
      'NOT_CERTIFIED',
    );
    const both = crewed(
      {
        ...state,
        labour: {
          workers: [
            worker({ certifications: ['sprayer_applicator', 'wps_handler'] }),
          ],
          wagesPayableCents: 0,
        },
      },
      [{ workerId: 'W-1', specialty: 'spray_hand' }],
    );
    expect(book(both, proposed(state, 'WO-S4', 'spray'), 'W-1').code).toBe(
      'OK',
    );
  });

  test('haul/transport booking gates skill, then the CDL exemption', () => {
    const state = buildStartingState(catalog);
    const unskilled = {
      ...state,
      labour: { workers: [worker({ skill: 0.3 })], wagesPayableCents: 0 },
    };
    for (const operation of ['haul', 'transport_machine'] as const) {
      expect(
        book(unskilled, proposed(state, `WO-${operation}-U`, operation), 'W-1')
          .code,
      ).toBe('INSUFFICIENT_SKILL');
    }
    // Short elevator run stays inside the 150-mile exemption: no CDL needed.
    const skilled = crewed(
      {
        ...state,
        labour: { workers: [worker({ skill: 1 })], wagesPayableCents: 0 },
      },
      [{ workerId: 'W-1', specialty: 'machine_operator' }],
    );
    expect(
      book(skilled, proposed(state, 'WO-HAUL-NEAR', 'haul'), 'W-1').code,
    ).toBe('OK');
    // A caller-supplied 500 km cannot forge a long haul: the gate reads the
    // order's persisted destination, so the short elevator run still passes.
    expect(
      book(skilled, proposed(state, 'WO-HAUL-FAR', 'haul'), 'W-1', {
        distanceKm: 500,
      }).code,
    ).toBe('OK');
    const cdl = crewed(
      {
        ...state,
        labour: {
          workers: [worker({ skill: 1, certifications: ['cdl'] })],
          wagesPayableCents: 0,
        },
      },
      [{ workerId: 'W-1', specialty: 'machine_operator' }],
    );
    expect(
      book(cdl, proposed(state, 'WO-HAUL-CDL', 'haul'), 'W-1', {
        distanceKm: 500,
      }).code,
    ).toBe('OK');
    // A tight per-worker exemption radius also triggers the CDL gate.
    const tightExempt = crewed(
      {
        ...state,
        labour: { workers: [worker({ skill: 1 })], wagesPayableCents: 0 },
        workerSeams: [
          { workerId: 'W-1', cdlExemptMiles: 5, specialty: 'machine_operator' },
        ],
      },
      [],
    );
    const tightOrder = proposed(state, 'WO-HAUL-TIGHT', 'haul');
    const tightBooking = book(tightExempt, tightOrder, 'W-1');
    expect(tightBooking.code).toBe('INSUFFICIENT_SKILL');
    expect(tightBooking.state.workOrders[0]?.status).toBe('proposed');
  });

  test('till is the control: no cert, no skill, no CDL gate', () => {
    const state = buildStartingState(catalog);
    const bare = crewed(
      {
        ...state,
        labour: {
          workers: [worker({ skill: 1, certifications: [] })],
          wagesPayableCents: 0,
        },
      },
      [{ workerId: 'W-1', specialty: 'machine_operator' }],
    );
    expect(book(bare, proposed(state, 'WO-TILL', 'till'), 'W-1').code).toBe(
      'OK',
    );
  });

  test('the owner is cert-exempt but injury and exhaustion still block', () => {
    const state = crewed(buildStartingState(catalog), []);
    expect(
      book(state, proposed(state, 'WO-OWNER-SPRAY', 'spray'), 'W-owner').code,
    ).toBe('OK');
    const injured = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 1,
          disabilityEnrolled: false,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
        },
      },
    };
    for (const operation of ['till', 'spray', 'haul'] as const) {
      const blocked = book(
        injured,
        proposed(state, `WO-OWNER-INJ-${operation}`, operation),
        'W-owner',
      );
      expect(blocked.code).toBe('OPERATOR_EXHAUSTED');
      expect(blocked.data).toMatchObject({
        operatorId: 'W-owner',
        reason: 'owner_unavailable',
      });
    }
    const exhausted = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          fatigue: 95,
          sleepDebt: 0,
          stress: 10,
          health: 100,
          consecutiveWorkDays: 0,
          workedHoursToday: 0,
        },
      },
    };
    expect(
      book(exhausted, proposed(state, 'WO-OWNER-TIRED', 'till'), 'W-owner')
        .code,
    ).toBe('OPERATOR_EXHAUSTED');
  });

  test('hired exhaustion, injury, employment and identity gate booking', () => {
    const state = buildStartingState(catalog);
    const tired = {
      ...state,
      labour: { workers: [worker({ fatigue: 95 })], wagesPayableCents: 0 },
    };
    expect(book(tired, proposed(state, 'WO-TIRED', 'till'), 'W-1').code).toBe(
      'OPERATOR_EXHAUSTED',
    );
    const hurt = {
      ...state,
      labour: {
        workers: [
          worker({
            injury: { kind: 'sprain', severity: 'minor', daysRemaining: 2 },
          }),
        ],
        wagesPayableCents: 0,
      },
    };
    const hurtResult = book(hurt, proposed(state, 'WO-HURT', 'till'), 'W-1');
    expect(hurtResult.code).toBe('OPERATOR_EXHAUSTED');
    expect(hurtResult.data).toMatchObject({
      operatorId: 'W-1',
      reason: 'worker_injured',
    });
    const quit = {
      ...state,
      labour: {
        workers: [worker({ employed: false })],
        wagesPayableCents: 0,
      },
    };
    expect(book(quit, proposed(state, 'WO-QUIT', 'till'), 'W-1').code).toBe(
      'NO_OPERATOR',
    );
    expect(
      book(state, proposed(state, 'WO-GHOST', 'till'), 'W-ghost').code,
    ).toBe('NO_OPERATOR');
  });
});

// @lat: [[unit-engine#Engine unit tests#role/cert matching matrix: auto-dispatch and resume]]
describe('role/cert matching matrix: auto-dispatch and resume', () => {
  test('dispatch holds unqualified hands back and sends qualified ones', () => {
    const state = buildStartingState(catalog);
    const sprayOnly = {
      ...state,
      labour: {
        workers: [
          worker({ id: 'W-1', certifications: ['sprayer_applicator'] }),
        ],
        wagesPayableCents: 0,
      },
    };
    // WPS handling is a dispatch gate too, mirroring booking.
    const held = dispatchTo(
      sprayOnly,
      queueWorkOrder(proposed(state, 'WO-SPRAY-HELD', 'spray'), 'matrix'),
    );
    expect(held.status).toBe('queued');
    const both = {
      ...state,
      labour: {
        workers: [
          worker({
            id: 'W-1',
            certifications: ['sprayer_applicator', 'wps_handler'],
          }),
        ],
        wagesPayableCents: 0,
      },
    };
    const sent = dispatchTo(
      both,
      queueWorkOrder(proposed(state, 'WO-SPRAY-GO', 'spray'), 'matrix'),
    );
    expect(sent).toMatchObject({ status: 'active', operatorId: 'W-1' });
  });

  test('dispatch routes haul by skill and the exemption seam', () => {
    const state = buildStartingState(catalog);
    const unskilled = {
      ...state,
      labour: {
        workers: [worker({ id: 'W-1', skill: 0.3 })],
        wagesPayableCents: 0,
      },
    };
    expect(
      dispatchTo(
        unskilled,
        queueWorkOrder(proposed(state, 'WO-HAUL-HELD', 'haul'), 'matrix'),
      ).status,
    ).toBe('queued');
    const tightExempt = {
      ...state,
      labour: {
        workers: [worker({ id: 'W-1', skill: 1 })],
        wagesPayableCents: 0,
      },
      workerSeams: [{ workerId: 'W-1', cdlExemptMiles: 5 }],
    };
    // Same hand, same elevator run, tight exemption: no CDL, no dispatch.
    expect(
      dispatchTo(
        tightExempt,
        queueWorkOrder(proposed(state, 'WO-HAUL-CDL-HELD', 'haul'), 'matrix'),
      ).status,
    ).toBe('queued');
    const cdl = {
      ...state,
      labour: {
        workers: [worker({ id: 'W-1', skill: 1, certifications: ['cdl'] })],
        wagesPayableCents: 0,
      },
      workerSeams: [
        { workerId: 'W-1', cdlExemptMiles: 5, specialty: 'machine_operator' },
      ],
    };
    expect(
      dispatchTo(
        cdl,
        queueWorkOrder(proposed(state, 'WO-HAUL-CDL-GO', 'haul'), 'matrix'),
      ),
    ).toMatchObject({ status: 'active', operatorId: 'W-1' });
  });

  test('an injured owner is skipped by dispatch and resume', () => {
    const state = buildStartingState(catalog);
    const injured = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 1,
          disabilityEnrolled: false,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
        },
      },
    };
    expect(operatorQualifiedForOperation(injured, 'W-owner', 'till')).toBe(
      false,
    );
    expect(operatorQualifiedForOperation(state, 'W-owner', 'till')).toBe(true);
    // No hired hands: the injured owner is the only candidate, so the
    // queued order waits and a paused order stays paused.
    const queued = dispatchTo(
      injured,
      queueWorkOrder(proposed(state, 'WO-OWNER-Q', 'till'), 'matrix'),
    );
    expect(queued.status).toBe('queued');
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing fixtures');
    }
    const paused = pauseWorkOrder(
      activateWorkOrder(
        reserveWorkOrder(
          proposed(state, 'WO-OWNER-P', 'till'),
          machine.machineId,
          'W-owner',
        ),
        0,
      ),
      'weather',
      'wet',
      state.clock.day,
      state.clock.yearIndex,
    );
    const resumed = runScheduler(
      { ...injured, workOrders: [paused] },
      2,
      state.clock,
      { crew: 2, machines: 2, trucks: 1 },
    );
    expect(
      resumed.state.workOrders.find((entry) => entry.id === 'WO-OWNER-P')
        ?.status,
    ).toBe('paused_weather');
  });

  test('the qualifier mirrors booking for spray, skill, injury-adjacent and CDL rows', () => {
    const state = buildStartingState(catalog);
    const withHands = {
      ...state,
      labour: {
        workers: [
          worker({ id: 'W-spray', certifications: ['sprayer_applicator'] }),
          worker({
            id: 'W-both',
            certifications: ['sprayer_applicator', 'wps_handler'],
          }),
          worker({ id: 'W-low', skill: 0.3 }),
          worker({ id: 'W-cdl', skill: 1, certifications: ['cdl'] }),
          worker({ id: 'W-plain', skill: 1 }),
        ],
        wagesPayableCents: 0,
      },
      workerSeams: [
        {
          workerId: 'W-plain',
          cdlExemptMiles: 5,
          specialty: 'machine_operator',
        },
        { workerId: 'W-cdl', specialty: 'machine_operator' },
      ],
    };
    // Spray: applicator cert alone is not enough; WPS completes it.
    expect(operatorQualifiedForOperation(withHands, 'W-spray', 'spray')).toBe(
      false,
    );
    expect(operatorQualifiedForOperation(withHands, 'W-both', 'spray')).toBe(
      true,
    );
    // Haul: skill floor first, then the exemption seam.
    expect(operatorQualifiedForOperation(withHands, 'W-low', 'haul')).toBe(
      false,
    );
    expect(operatorQualifiedForOperation(withHands, 'W-cdl', 'haul')).toBe(
      true,
    );
    expect(operatorQualifiedForOperation(withHands, 'W-plain', 'haul')).toBe(
      false,
    );
    // A haul_grain order resolves its destination for the CDL check;
    // processor (42 km) sits inside the default exemption, so CDL passes.
    const haulOrder = proposed(state, 'WO-HAUL-DEST', 'haul', {
      kind: 'haul_grain',
      lotId: 'LOT-1',
      bushels: 100,
      dest: 'processor',
    });
    expect(
      operatorQualifiedForOperation(withHands, 'W-cdl', 'haul', haulOrder),
    ).toBe(true);
    // Unknown and unemployed hands never qualify.
    expect(operatorQualifiedForOperation(withHands, 'W-ghost', 'till')).toBe(
      false,
    );
    // Ordinary field work now has a skill floor too: the 0.3 hand is
    // unqualified for till, while a fully skilled hand qualifies.
    expect(operatorQualifiedForOperation(withHands, 'W-low', 'till')).toBe(
      false,
    );
    expect(operatorQualifiedForOperation(withHands, 'W-plain', 'till')).toBe(
      true,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateOperationWorkOrder).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(operatorQualifiedForOperation).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(queueWorkOrder).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
