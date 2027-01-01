import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#insurance-rf17-loss-derivation]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

async function enroll(
  policyId: string,
  sumInsuredCents: number,
  carriedCents: number = sumInsuredCents,
  assetValueCents: number = sumInsuredCents,
): Promise<FarmState> {
  const run = await createRun({ seed: `rf17-loss-${policyId}` });
  const insured = withAsset(run.state, policyId, assetValueCents);
  const enrolled = invokeInsurance(insured, 'enroll_non_crop_policy', {
    policyId,
    sumInsuredCents,
    rate: 0.05,
    renewalDay: 365,
    deductibleCents: 0,
    carriedCents,
  });
  expect(enrolled.code).toBe('OK');
  return enrolled.state;
}

function withAsset(
  state: FarmState,
  machineId: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          machineId,
          condition: 100,
          engineHours: 0,
          resaleValueCents: valueCents,
          fullConditionValueCents: valueCents,
        },
      ],
    },
  };
}

/** A claim may only be reported on or before the current day. */
function asOf(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

describe('RF-17 residual: lossCents is derived from recorded state', () => {
  test('a large loss with no supporting record is denied', async () => {
    const state = asOf(
      await enroll('NC-NO-RECORD', 1_000_000, 1_000_000, 0),
      2,
    );
    const cashBefore = state.finance.cashCents;
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-NO-RECORD',
      lossCents: 900_000,
      lossDay: 1,
      reportedDay: 2,
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
    expect(claim.state.finance.cashCents).toBe(cashBefore);

    const quote = invokeInsurance(state, 'get_non_crop_insurance', {
      policyId: 'NC-NO-RECORD',
      lossCents: 900_000,
    });
    expect(quote.code).toBe('NO_LOSS_RECORD');
  });

  test('a supported loss settles at the documented amount and clamps a hint', async () => {
    const base = await enroll('NC-BARN', 1_000_000, 1_000_000, 1_000_000);
    const state: FarmState = {
      ...asOf(base, 2),
      events: [
        {
          id: 'EV-BARN-FIRE',
          eventId: 'fire',
          name: 'Fire',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: 'morning',
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 20,
          severity: 'high',
          affectedSystems: ['structures'],
          damagedAssetIds: ['NC-BARN'],
          damageWriteDownCents: 400_000,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-BARN',
      eventId: 'fire',
      lossCents: 999_999,
      lossDay: 1,
      reportedDay: 2,
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as {
      lossCents: number;
      payoutCents: number;
      lossSource: string;
      documentedLossCents: number;
      ignoredArgs: readonly string[];
    };
    expect(data.lossSource).toBe('event');
    expect(data.lossCents).toBe(400_000);
    expect(data.documentedLossCents).toBe(400_000);
    expect(data.payoutCents).toBe(400_000);
    expect(data.ignoredArgs).toContain('lossCents');
    expect(claim.state.finance.cashCents).toBe(cashBefore + 400_000);

    const partial = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-BARN',
      eventId: 'fire',
      lossCents: 150_000,
      lossDay: 1,
      reportedDay: 2,
    });
    expect(partial.code).toBe('OK');
    expect((partial.data as { lossCents: number }).lossCents).toBe(150_000);
  });

  test('the sum-insured cap still holds', async () => {
    const base = await enroll('NC-CAPPED', 100, 100, 125);
    const state: FarmState = {
      ...asOf(base, 2),
      events: [
        {
          id: 'EV-CAPPED-FIRE',
          eventId: 'fire',
          name: 'Fire',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: 'morning',
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 20,
          severity: 'high',
          affectedSystems: ['structures'],
          damagedAssetIds: ['NC-CAPPED'],
          damageWriteDownCents: 125,
        },
      ],
    };
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-CAPPED',
      eventId: 'fire',
      lossDay: 1,
      reportedDay: 2,
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { lossCents: number; payoutCents: number };
    expect(data.lossCents).toBe(100);
    expect(data.payoutCents).toBe(100);

    const oversized = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-CAPPED',
      eventId: 'fire',
      lossCents: 101,
      lossDay: 1,
      reportedDay: 2,
    });
    expect(oversized.code).toBe('INVALID_AMOUNT');
  });

  test('a filed incident supports a playbook-derived loss', async () => {
    const enrolled = await enroll('NC-INCIDENT', 1_000_000);
    const state: FarmState = {
      ...enrolled,
      clock: { ...enrolled.clock, day: 4 },
      extendedSystems: {
        ...enrolled.extendedSystems,
        incidents: [
          {
            id: 'INC-TEST',
            kind: 'barn_fire',
            openedYearIndex: enrolled.clock.yearIndex,
            openedDay: 1,
            status: 'open',
            actions: [],
            lossPosted: false,
            assetIds: ['NC-INCIDENT'],
            damageWriteDownCents: 200_000,
          },
        ],
      },
    };
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-INCIDENT',
      incidentId: 'INC-TEST',
      lossDay: 1,
      reportedDay: 4,
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { lossSource: string; lossCents: number };
    expect(data.lossSource).toBe('incident');
    expect(data.lossCents).toBe(90_000);
  });

  test('an active event on the insured asset supports a magnitude-derived loss', async () => {
    const base = await enroll('NC-EVENT', 500_000, 500_000, 500_000);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, ticks: base.clock.ticks + 1, day: 2 },
      events: [
        {
          id: 'EV-TEST',
          eventId: 'breakdown',
          name: 'Breakdown',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: 'morning',
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 20,
          severity: 'high',
          affectedSystems: ['machinery'],
          targetMachineId: 'NC-EVENT',
          damagedAssetIds: ['NC-EVENT'],
          damageWriteDownCents: 300_000,
        },
      ],
    };
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-EVENT',
      eventId: 'breakdown',
      lossDay: 1,
      reportedDay: 2,
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { lossSource: string; lossCents: number };
    expect(data.lossSource).toBe('event');
    expect(data.lossCents).toBe(300_000);
  });
});
