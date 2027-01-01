/** Sales-readiness v2 authority fixes for the prevented-planting indemnity flow. */
import { describe, expect, test } from 'bun:test';
import { complianceRequirements } from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import { settlementSweepsNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import {
  PREVENTED_PLANTING_EVENT_IDS,
  PREVENTED_PLANTING_KIND,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

type InvokeResult = { code: string; state: FarmState; data: unknown };
const SEED = 'pp-authority';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  catalog: unknown,
): InvokeResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as InvokeResult;
}

function at(
  state: FarmState,
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night',
): FarmState {
  const index = { morning: 0, afternoon: 1, evening: 2, night: 3 }[phase];
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + index,
    },
  };
}

async function enrolledState(acres = 20) {
  const run = await createRun({ seed: SEED });
  const enrolled = invoke(
    'enroll_insurance',
    run.state,
    { crop: 'corn', coverageLevel: 0.8, insuredAcres: acres },
    run.catalog,
  );
  expect(enrolled.code).toBe('OK');
  const filed = invoke(
    'file_acreage_report',
    enrolled.state,
    { crop: 'corn', filedAcres: acres },
    run.catalog,
  );
  expect(filed.code).toBe('OK');
  return { state: filed.state, catalog: run.catalog };
}

function rolledEvent(state: FarmState, eventId: string): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-0-40-morning-${eventId}`,
        eventId,
        name: eventId,
        day: 40,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: 40 * 4,
        expiresAtTick: 40 * 4 + 100,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

describe('prevented-planting sales-readiness v2 authority', () => {
  test('annual obligations wall reports the billed producer premium', async () => {
    const { state, catalog } = await enrolledState();
    const policy = state.insurance?.policies[0];
    if (policy === undefined) throw new Error('missing policy');
    const obligations = invoke(
      'get_upcoming_obligations',
      state,
      { horizonDays: 365 },
      catalog,
    );
    const lines = (
      (
        obligations.data as {
          items?: readonly { kind: string; amountCents: number }[];
        }
      ).items ?? []
    ).filter((row) => row.kind === 'insurance_premium');
    expect(lines).toHaveLength(1);
    expect(lines[0]?.amountCents).toBe(policy.premiumCents);
  });

  test('a caller-armed catalog event cannot support a prevented-planting claim', async () => {
    const { state, catalog } = await enrolledState();
    const armed = invoke(
      'arm_disaster_campaign',
      state,
      { eventId: 'drought', startDay: 20 },
      catalog,
    );
    expect(armed.code).toBe('OK');
    const day21 = at(armed.state, 21, 'morning');
    const claim = invoke(
      'claim_prevented_planting',
      day21,
      { policyId: 'POL-1', eventId: 'drought', acres: 20 },
      catalog,
    );
    expect(claim.code).toBe('UNLINKED_EVENT');
    expect(
      claim.state.scheduled.some(
        (item) => item.kind === PREVENTED_PLANTING_KIND,
      ),
    ).toBe(false);
  });

  test('claim window is exclusive on the expiry tick like isEventActive', async () => {
    const { state, catalog } = await enrolledState();
    const withEvent = rolledEvent(state, 'drought');
    const lastEvent = withEvent.events[withEvent.events.length - 1];
    if (lastEvent === undefined) throw new Error('missing rolled event');
    const expiryTick = lastEvent.expiresAtTick;
    const atExpiry: FarmState = {
      ...withEvent,
      clock: { ...withEvent.clock, ticks: expiryTick },
    };
    const expiredClaim = invoke(
      'claim_prevented_planting',
      atExpiry,
      { policyId: 'POL-1', eventId: 'drought', acres: 20 },
      catalog,
    );
    expect(expiredClaim.code).toBe('UNLINKED_EVENT');
    const beforeExpiry: FarmState = {
      ...withEvent,
      clock: { ...withEvent.clock, ticks: expiryTick - 1 },
    };
    const liveClaim = invoke(
      'claim_prevented_planting',
      beforeExpiry,
      { policyId: 'POL-1', eventId: 'drought', acres: 20 },
      catalog,
    );
    expect(liveClaim.code).toBe('OK');
  });

  test('a lawful prevented-planting year does not trip the year-end fraud audit', async () => {
    const { state, catalog } = await enrolledState();
    const withEvent = rolledEvent(state, 'drought');
    const day41 = at(withEvent, 41, 'morning');
    const claim = invoke(
      'claim_prevented_planting',
      day41,
      { policyId: 'POL-1', eventId: 'drought', acres: 20 },
      catalog,
    );
    expect(claim.code).toBe('OK');
    const settlementDay = Number(
      (claim.data as { settlementDay?: number }).settlementDay ?? 93,
    );
    const settled = settlementSweepsNight(
      at(claim.state, settlementDay, 'night'),
      {
        clock: at(claim.state, settlementDay, 'night').clock,
        seed: SEED,
        inspectionProbability: 0,
      },
    );
    const yearEnd = at(settled, 365, 'night');
    const audited = insuranceSettlementNight(yearEnd, {
      clock: yearEnd.clock,
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(
      audited.notices.some((notice) => notice.code === 'INSURANCE_FRAUD'),
    ).toBe(false);
    expect(audited.insurance?.policies[0]?.settledYear).toBe(0);
  });

  test('short APH histories route through the backfill helper', async () => {
    const run = await createRun({ seed: SEED });
    const withHistory: FarmState = {
      ...run.state,
      harvestLog: [
        ...(run.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 200, bushels: 4000, acres: 20 },
        { cropId: 'corn', yearIndex: 1, day: 200, bushels: 3900, acres: 20 },
        { cropId: 'corn', yearIndex: 2, day: 200, bushels: 3800, acres: 20 },
      ],
      clock: { ...run.state.clock, yearIndex: 3, day: 1, ticks: 3 * 1460 },
    };
    const enrolled = invoke(
      'enroll_insurance',
      withHistory,
      { crop: 'corn', coverageLevel: 0.8, insuredAcres: 20 },
      run.catalog,
    );
    expect(enrolled.code).toBe('OK');
    const policy = enrolled.state.insurance?.policies[0];
    expect(policy?.aph).not.toBe(205);
    expect(policy?.aphHistoryYears).toBe(3);
  });

  test('an outlier harvest year cannot push APH above the catalog yield ceiling', async () => {
    const run = await createRun({ seed: SEED });
    const withHistory: FarmState = {
      ...run.state,
      harvestLog: [
        ...(run.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 200, bushels: 100000, acres: 20 },
      ],
      clock: { ...run.state.clock, yearIndex: 1, day: 1, ticks: 1460 },
    };
    const enrolled = invoke(
      'enroll_insurance',
      withHistory,
      { crop: 'corn', coverageLevel: 0.8, insuredAcres: 20 },
      run.catalog,
    );
    expect(enrolled.code).toBe('OK');
    const policy = enrolled.state.insurance?.policies[0];
    expect(policy?.aph).toBeLessThanOrEqual(220);
  });

  test('the prevented-planting notice is a live, fileable compliance obligation', async () => {
    const { state, catalog } = await enrolledState();
    const withEvent = rolledEvent(state, 'drought');
    const day41 = at(withEvent, 41, 'morning');
    const claim = invoke(
      'claim_prevented_planting',
      day41,
      { policyId: 'POL-1', eventId: 'drought', acres: 20 },
      catalog,
    );
    expect(claim.code).toBe('OK');
    const requirements = complianceRequirements(claim.state);
    const notice = requirements.find(
      (requirement) => requirement.recordId === 'prevented_planting_notice',
    );
    expect(notice).toBeDefined();
    expect(notice?.dueDay).toBe(44);
    const filed = invoke(
      'file_report',
      claim.state,
      { report_type: 'prevented_planting_notice' },
      catalog,
    );
    expect(filed.code).toBe('OK');
    expect(
      complianceRequirements(filed.state).some(
        (requirement) => requirement.recordId === 'prevented_planting_notice',
      ),
    ).toBe(false);
  });

  test('the severest weather hazards are claimable', () => {
    for (const eventId of ['severe_drought', 'blizzard', 'derecho', 'storm']) {
      expect(PREVENTED_PLANTING_EVENT_IDS).toContain(eventId);
    }
  });
});
