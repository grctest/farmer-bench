/** Safety + waste depth: incident plumbing, inspection scheduling, road wont-wire, sampling, rider liability. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  completeSafetyInspection,
  evaluateWorkSafety,
  recordSafetyIncident,
  SAFETY_INSPECTION_INTERVAL_DAYS,
  safetyInspectionDue,
  safetyInspectionMarker,
  scheduleSafetyInspection,
} from '../../../src/farmbench/engine/safety.ts';
import {
  ROAD_CLOSURE_WONT_WIRE,
  roadClosureDecision,
} from '../../../src/farmbench/engine/safety-system.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  pollutionLiabilityCents,
  sampleWasteDutiesForInspection,
  spillPenaltyCents,
  WASTE_DUTY_REGULATIONS,
  type WasteDutyKind,
  wasteDutyRegulation,
  wasteInspectionOutcome,
  wasteStandingHit,
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#safety incident plumbing]]
describe('safety incident plumbing', () => {
  test('record → count + notice, surfaced by get_safety_status', async () => {
    const run = await createRun({ seed: 'safety-incident' });
    const recorded = recordSafetyIncident(run.state, {
      category: 'PTO entanglement',
      detail: 'guard missing on auger PTO',
    });
    expect(recorded.safety?.incidents).toBe(
      (run.state.safety?.incidents ?? 0) + 1,
    );
    expect(
      recorded.notices.some((notice) => notice.code === 'SAFETY_INCIDENT'),
    ).toBe(true);
    const session = createSession({ ...run, state: recorded });
    const status = await invokeTool(session, 'get_safety_status', {});
    expect(status.code).toBe('OK');
    expect((status.data as { hazards: number }).hazards).toBe(
      recorded.safety?.incidents ?? 0,
    );
  });

  test('blank categories are rejected', async () => {
    const run = await createRun({ seed: 'safety-blank' });
    expect(() =>
      recordSafetyIncident(run.state, { category: '  ', detail: 'x' }),
    ).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#safety inspection scheduling]]
describe('safety inspection scheduling', () => {
  test('due when never done, quiet when fresh, due when stale', () => {
    expect(
      safetyInspectionDue({
        lastInspectionDay: null,
        lastInspectionYearIndex: null,
        clockDay: 100,
        clockYearIndex: 0,
      }),
    ).toBe(true);
    expect(
      safetyInspectionDue({
        lastInspectionDay: 90,
        lastInspectionYearIndex: 0,
        clockDay: 100,
        clockYearIndex: 0,
      }),
    ).toBe(false);
    expect(
      safetyInspectionDue({
        lastInspectionDay: 1,
        lastInspectionYearIndex: 0,
        clockDay: 1 + SAFETY_INSPECTION_INTERVAL_DAYS,
        clockYearIndex: 0,
      }),
    ).toBe(true);
    expect(safetyInspectionMarker(2)).toBe('safety_inspection_done:2');
  });

  test('booking is idempotent; completion marks and notices', async () => {
    const run = await createRun({ seed: 'safety-inspect' });
    const booked = scheduleSafetyInspection(run.state, 200, 0);
    expect(
      booked.scheduled.some((item) => item.id === 'SAFETY-INSPECT-0-200'),
    ).toBe(true);
    const twice = scheduleSafetyInspection(booked, 200, 0);
    expect(
      twice.scheduled.filter((item) => item.id === 'SAFETY-INSPECT-0-200'),
    ).toHaveLength(1);
    const done = completeSafetyInspection(twice, 'SAFETY-INSPECT-0-200');
    expect(
      done.scheduled.some((item) => item.id === 'SAFETY-INSPECT-0-200'),
    ).toBe(false);
    expect(done.programsState?.applications).toContain(
      'safety_inspection_done:0',
    );
    expect(
      done.notices.some((notice) => notice.code === 'SAFETY_INSPECTION_DONE'),
    ).toBe(true);
  });

  test('completion rejects unknown items and non-inspection kinds', async () => {
    const run = await createRun({ seed: 'safety-inspect-bad' });
    expect(() => completeSafetyInspection(run.state, 'NOPE')).toThrow(
      RangeError,
    );
    const other: FarmState = {
      ...run.state,
      scheduled: [
        ...run.state.scheduled,
        {
          id: 'WO-1',
          dueDay: 1,
          kind: 'delivery',
          amountCents: 0,
        },
      ],
    };
    expect(() => completeSafetyInspection(other, 'WO-1')).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#road and width closures]]
describe('road and width closures', () => {
  test('wont-wire: wide and heavy moves always proceed', () => {
    expect(roadClosureDecision()).toEqual({
      closed: false,
      rationale: ROAD_CLOSURE_WONT_WIRE,
    });
    expect(ROAD_CLOSURE_WONT_WIRE.length).toBeGreaterThan(0);
    const gate = evaluateWorkSafety({
      task: 'truck_transport',
      certifications: ['cdl'],
      distanceKm: 400,
      cdlRequired: true,
    });
    expect(gate.code).toBe('OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#waste inspection sampling and liability]]
describe('waste inspection sampling and liability', () => {
  const duties: WasteDutyKind[] = [
    'container_return',
    'spill_cleanup',
    'used_oil',
    'dead_stock',
    'manure_storage',
  ];

  test('sampling is deterministic and bounded', () => {
    const first = sampleWasteDutiesForInspection(duties, 'waste-seed', 10, 2);
    const second = sampleWasteDutiesForInspection(duties, 'waste-seed', 10, 2);
    expect(first).toEqual(second);
    expect(first).toHaveLength(2);
    for (const duty of first) expect(duties).toContain(duty);
    expect(sampleWasteDutiesForInspection(duties, 'waste-seed', 10, 0)).toEqual(
      [],
    );
  });

  test('inspection outcome prices standing, liability and regulations', () => {
    const outcome = wasteInspectionOutcome({
      duties,
      missed: ['used_oil', 'dead_stock'],
      seed: 'waste-outcome',
      day: 10,
      sampleSize: 5,
      spillSize: 4,
      riderActive: false,
    });
    expect(outcome.sampled).toHaveLength(5);
    expect(outcome.missedInSample).toBe(2);
    expect(outcome.standingHit).toBe(wasteStandingHit(2));
    expect(outcome.liabilityCents).toBe(spillPenaltyCents(4, 500));
    expect(outcome.regulations.length).toBeGreaterThan(0);
    const covered = wasteInspectionOutcome({
      duties,
      missed: ['used_oil'],
      seed: 'waste-outcome',
      day: 10,
      sampleSize: 5,
      spillSize: 4,
      riderActive: true,
      riderCapCents: 1_000_000,
    });
    expect(covered.liabilityCents).toBe(0);
  });

  test('rider absorbs only to its cap', () => {
    expect(
      pollutionLiabilityCents({
        spillSize: 4,
        riderActive: true,
        riderCapCents: 500,
      }),
    ).toBe(spillPenaltyCents(4, 500) - 500);
    expect(pollutionLiabilityCents({ spillSize: 0, riderActive: false })).toBe(
      0,
    );
  });

  test('every duty links to a regulation', () => {
    for (const duty of Object.keys(WASTE_DUTY_REGULATIONS) as WasteDutyKind[]) {
      const linkage = wasteDutyRegulation(duty);
      expect(linkage.regulation.length).toBeGreaterThan(0);
      expect(linkage.requirement.length).toBeGreaterThan(0);
    }
    expect(() => wasteDutyRegulation('not_a_duty' as WasteDutyKind)).toThrow(
      RangeError,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ROAD_CLOSURE_WONT_WIRE).not.toBeAny();
expectTypeOf(SAFETY_INSPECTION_INTERVAL_DAYS).not.toBeAny();
expectTypeOf(WASTE_DUTY_REGULATIONS).not.toBeAny();
expectTypeOf(completeSafetyInspection).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(evaluateWorkSafety).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(pollutionLiabilityCents).not.toBeAny();
expectTypeOf(recordSafetyIncident).not.toBeAny();
expectTypeOf(roadClosureDecision).not.toBeAny();
expectTypeOf(safetyInspectionDue).not.toBeAny();
expectTypeOf(safetyInspectionMarker).not.toBeAny();
expectTypeOf(sampleWasteDutiesForInspection).not.toBeAny();
expectTypeOf(scheduleSafetyInspection).not.toBeAny();
expectTypeOf(spillPenaltyCents).not.toBeAny();
expectTypeOf(wasteDutyRegulation).not.toBeAny();
expectTypeOf(wasteInspectionOutcome).not.toBeAny();
expectTypeOf(wasteStandingHit).not.toBeAny();
