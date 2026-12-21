/** Prevented-planting claim gates: unplanted acres, cumulative acre cap, settlement re-check. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  PREVENTED_PLANTING_KIND,
  preventedPlantingAcresKey,
  preventedPlantingCumulativeKey,
  preventedPlantingDedupeKey,
  preventedPlantingPolicyAcresKey,
  settleDuePreventedPlanting,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-prevented-planting]]
/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState): FarmState {
  const clock = {
    ...state.clock,
    phase: 'night' as const,
    ticks: state.clock.yearIndex * 1460 + (state.clock.day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'enh-prevented-planting' },
  );
}

/** Invokes an insurance tool by name. */
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

/** Enrolls a corn policy so claims have something to draw on. */
function enroll(
  state: FarmState,
  policyId: string,
  insuredAcres = 100,
): FarmState {
  const enrolled = invokeInsurance(state, 'enroll_insurance', {
    policyId,
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [],
    insuredAcres,
  });
  expect(enrolled.code).toBe('OK');
  return enrolled.state;
}

/** Files the acreage report the claim handler requires. */
function withAcreageReport(
  state: FarmState,
  acres = 100,
  crop = 'corn',
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        `acreage_report:${state.clock.yearIndex}:${crop}:${acres}`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Adds one active eligible event starting now. */
function withEvent(state: FarmState, eventId: string): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-${eventId}`,
        eventId,
        name: eventId,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

/** Puts a crop stand on the first field. */
function withStand(state: FarmState, cropId = 'corn'): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            cropStand: {
              cropId,
              plantingYear: state.clock.yearIndex,
              plantingDay: state.clock.day,
            } as never,
          }
        : field,
    ),
  };
}

/** Records a harvest of the crop in the current year. */
function withHarvest(
  state: FarmState,
  acres = 100,
  cropId = 'corn',
): FarmState {
  return {
    ...state,
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        bushels: acres * 100,
        acres,
      },
    ],
  };
}

/** Claims prevented planting for one event. */
function claim(state: FarmState, eventId: string, policyId = 'POL-PP') {
  return invokeInsurance(state, 'claim_prevented_planting', {
    policyId,
    eventId,
    acres: 100,
  });
}

describe('prevented-planting unplanted-acre gate', () => {
  test('pays exactly one indemnity for unplanted, unharvested acres', async () => {
    const run = await createRun({ seed: 'enh-pp-positive' });
    const prepared = withEvent(
      withAcreageReport(enroll(run.state, 'POL-PP')),
      'flood',
    );
    const claimed = claim(prepared, 'flood');
    expect(claimed.code).toBe('OK');
    const items = claimed.state.scheduled.filter(
      (item) => item.kind === PREVENTED_PLANTING_KIND,
    );
    expect(items).toHaveLength(1);
    const item = items[0];
    if (item === undefined) throw new Error('missing scheduled item');
    const dedupeKey = preventedPlantingDedupeKey(item.id);
    expect(dedupeKey).not.toBeNull();
    if (dedupeKey === null) throw new Error('unparseable item id');
    const funds = claimed.state.programsState?.funds ?? {};
    expect(funds[preventedPlantingAcresKey(dedupeKey)]).toBe(100);
    expect(
      funds[
        preventedPlantingCumulativeKey('corn', claimed.state.clock.yearIndex)
      ],
    ).toBe(100);
    expect(
      funds[
        preventedPlantingPolicyAcresKey('POL-PP', claimed.state.clock.yearIndex)
      ],
    ).toBe(100);
    const incomeBefore = accountBalanceCents(
      claimed.state.ledger,
      'other_income',
    );
    const settled = nightTick(claimed.state);
    expect(accountBalanceCents(settled.ledger, 'other_income')).toBe(
      incomeBefore + (item.amountCents ?? 0),
    );
    expect(
      settled.notices.filter(
        (notice) => notice.code === 'PREVENTED_PLANTING_PAID',
      ),
    ).toHaveLength(1);
  });

  test('refuses a claim on planted acres and moves no cash', async () => {
    const run = await createRun({ seed: 'enh-pp-planted' });
    const prepared = withStand(
      withEvent(withAcreageReport(enroll(run.state, 'POL-PP')), 'flood'),
    );
    const claimed = claim(prepared, 'flood');
    expect(claimed.code).toBe('INVALID_ACRES');
    expect(
      claimed.state.scheduled.some(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toBe(false);
    expect(claimed.state.ledger).toBe(prepared.ledger);
  });

  test('refuses a claim after the crop was harvested', async () => {
    const run = await createRun({ seed: 'enh-pp-harvested' });
    const prepared = withHarvest(
      withEvent(withAcreageReport(enroll(run.state, 'POL-PP')), 'flood'),
    );
    const claimed = claim(prepared, 'flood');
    expect(claimed.code).toBe('INVALID_ACRES');
    expect(
      claimed.state.scheduled.some(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toBe(false);
    expect(claimed.state.ledger).toBe(prepared.ledger);
  });

  test('does not pay a second event on the same acres', async () => {
    const run = await createRun({ seed: 'enh-pp-second-event' });
    const prepared = withEvent(
      withEvent(withAcreageReport(enroll(run.state, 'POL-PP')), 'flood'),
      'drought',
    );
    const first = claim(prepared, 'flood');
    expect(first.code).toBe('OK');
    const second = claim(first.state, 'drought');
    expect(second.code).toBe('INVALID_ACRES');
    expect((second.data as Record<string, unknown>)['remainingAcres']).toBe(0);
    expect(
      second.state.scheduled.filter(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toHaveLength(1);
    const settled = nightTick(first.state);
    expect(claim(settled, 'drought').code).toBe('INVALID_ACRES');
  });

  test('caps one policy at its insured acres across events', async () => {
    const run = await createRun({ seed: 'enh-pp-policy-cap' });
    const insured = enroll(run.state, 'POL-PP', 100);
    const prepared = withEvent(
      withEvent(withAcreageReport(insured, 200), 'flood'),
      'drought',
    );
    const first = claim(prepared, 'flood');
    expect(first.code).toBe('OK');
    const second = claim(first.state, 'drought');
    expect(second.code).toBe('INVALID_ACRES');
    expect((second.data as Record<string, unknown>)['remainingAcres']).toBe(0);
  });

  test('does not pay a second policy on the same filed acreage', async () => {
    const run = await createRun({ seed: 'enh-pp-second-policy' });
    const insured = enroll(enroll(run.state, 'POL-A'), 'POL-B');
    const prepared = withEvent(withAcreageReport(insured), 'flood');
    const first = claim(prepared, 'flood', 'POL-A');
    expect(first.code).toBe('OK');
    const second = claim(first.state, 'flood', 'POL-B');
    expect(second.code).toBe('INVALID_ACRES');
    expect(
      second.state.scheduled.filter(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toHaveLength(1);
  });

  test('drops a scheduled claim whose acres are planted before settlement', async () => {
    const run = await createRun({ seed: 'enh-pp-settle-recheck' });
    const prepared = withEvent(
      withAcreageReport(enroll(run.state, 'POL-PP')),
      'flood',
    );
    const claimed = claim(prepared, 'flood');
    expect(claimed.code).toBe('OK');
    const planted = withStand(claimed.state);
    const incomeBefore = accountBalanceCents(planted.ledger, 'other_income');
    // Exercise the settlement re-check directly: a full Night tick would reject
    // the deliberately minimal stand fixture at the field invariant.
    const settled = settleDuePreventedPlanting(planted, planted.clock);
    expect(accountBalanceCents(settled.ledger, 'other_income')).toBe(
      incomeBefore,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'PREVENTED_PLANTING_ACRES_PLANTED',
      ),
    ).toBe(true);
    expect(
      settled.scheduled.some((item) => item.kind === PREVENTED_PLANTING_KIND),
    ).toBe(false);
  });
});
