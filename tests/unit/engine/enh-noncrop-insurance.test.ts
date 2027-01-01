/** Non-crop insurance evidence gates: notice from persisted evidence, no bare-ownership loss. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { nonCropSettledClaimKey } from '../../../src/farmbench/engine/non-crop-insurance.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-noncrop-insurance]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

function withMachine(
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

async function enrolledPolicy(
  policyId: string,
  assetValueCents = 1_000_000,
): Promise<FarmState> {
  const run = await createRun({ seed: `enh-noncrop-${policyId}` });
  const enrolled = invokeInsurance(
    withMachine(run.state, policyId, assetValueCents),
    'enroll_non_crop_policy',
    {
      policyId,
      sumInsuredCents: 1_000_000,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 1_000_000,
    },
  );
  expect(enrolled.code).toBe('OK');
  return enrolled.state;
}

function onDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

function withIncident(
  state: FarmState,
  openedDay: number,
  id = 'INC-ENH-1',
  assetIds: readonly string[] = [],
  damageWriteDownCents = 0,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: [
        {
          id,
          kind: 'barn_fire',
          openedYearIndex: state.clock.yearIndex,
          openedDay,
          status: 'open',
          actions: [],
          lossPosted: false,
          assetIds,
          damageWriteDownCents,
        },
      ],
    },
  };
}

function withBreakdown(state: FarmState, machineId: string): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-ENH-BREAKDOWN',
        eventId: 'breakdown',
        name: 'Breakdown',
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 40,
        severity: 'high',
        affectedSystems: ['machinery'],
        targetMachineId: machineId,
        damagedAssetIds: [machineId],
        damageWriteDownCents: 500_000,
      },
    ],
  };
}

function settledKeys(state: FarmState): readonly string[] {
  return Object.keys(state.programsState?.funds ?? {}).filter((key) =>
    key.startsWith('noncrop_claim_settled:'),
  );
}

describe('non-crop claim evidence: INS-01 notice day and INS-03 damage record', () => {
  test('an evidenced incident pays once and a replay is ALREADY_FILED', async () => {
    const enrolled = await enrolledPolicy('NC-ENH-INCIDENT');
    const state = onDay(
      withIncident(enrolled, 1, 'INC-ENH-1', ['NC-ENH-INCIDENT'], 500_000),
      11,
    );
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-INCIDENT',
      incidentId: 'INC-ENH-1',
      lossDay: 11,
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as {
      noticeMet: boolean;
      lossDay: number;
      lossReference: string;
      payoutCents: number;
      ignoredArgs: readonly string[];
    };
    expect(data.noticeMet).toBe(true);
    expect(data.lossDay).toBe(1);
    expect(data.payoutCents).toBeGreaterThan(0);
    expect(data.ignoredArgs).toContain('lossDay');
    expect(
      claim.state.programsState?.funds?.[
        nonCropSettledClaimKey('NC-ENH-INCIDENT', data.lossReference, 0)
      ],
    ).toBe(1);
    const cashAfter = claim.state.finance.cashCents;
    const replay = invokeInsurance(claim.state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-INCIDENT',
      incidentId: 'INC-ENH-1',
      lossDay: 11,
    });
    expect(replay.code).toBe('ALREADY_FILED');
    expect(replay.state.finance.cashCents).toBe(cashAfter);
  });

  test('a backdated caller lossDay cannot reopen the notice window', async () => {
    const enrolled = await enrolledPolicy('NC-ENH-LATE');
    const state = onDay(
      withIncident(enrolled, 1, 'INC-ENH-1', ['NC-ENH-LATE'], 500_000),
      41,
    );
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-LATE',
      incidentId: 'INC-ENH-1',
      lossDay: 41,
    });
    expect(claim.code).toBe('CLAIM_DENIED');
    const data = claim.data as {
      noticeMet: boolean;
      lossDay: number;
      callerLossDay: number;
    };
    expect(data.noticeMet).toBe(false);
    expect(data.lossDay).toBe(1);
    expect(data.callerLossDay).toBe(41);
    expect(claim.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(settledKeys(claim.state)).toHaveLength(0);
  });

  test('mere asset ownership without a damage record is refused', async () => {
    const enrolled = await enrolledPolicy('NC-ENH-OWNED');
    const state = onDay(enrolled, 5);
    const cashBefore = state.finance.cashCents;
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-OWNED',
      lossCents: 500_000,
      lossDay: 1,
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
    expect(claim.state.finance.cashCents).toBe(cashBefore);
    expect(settledKeys(claim.state)).toHaveLength(0);
  });

  test('an active event on the insured machine pays one capped indemnity', async () => {
    const enrolled = await enrolledPolicy('NC-ENH-EVENT');
    const state = onDay(withBreakdown(enrolled, 'NC-ENH-EVENT'), 2);
    const claim = invokeInsurance(state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-EVENT',
      eventId: 'breakdown',
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as {
      lossSource: string;
      lossDay: number;
      lossReference: string;
      payoutCents: number;
    };
    expect(data.lossSource).toBe('event');
    expect(data.lossDay).toBe(1);
    expect(data.payoutCents).toBeGreaterThan(0);
    expect(data.payoutCents).toBeLessThanOrEqual(1_000_000);
    expect(
      claim.state.programsState?.funds?.[
        nonCropSettledClaimKey('NC-ENH-EVENT', data.lossReference, 0)
      ],
    ).toBe(1);
    const replay = invokeInsurance(claim.state, 'claim_non_crop_loss', {
      policyId: 'NC-ENH-EVENT',
      eventId: 'breakdown',
    });
    expect(replay.code).toBe('ALREADY_FILED');
  });

  test('the quote derives notice from the recorded day and refuses bare ownership', async () => {
    const enrolled = await enrolledPolicy('NC-ENH-QUOTE');
    const late = onDay(
      withIncident(enrolled, 1, 'INC-ENH-Q', ['NC-ENH-QUOTE'], 500_000),
      41,
    );
    const quote = invokeInsurance(late, 'get_non_crop_insurance', {
      policyId: 'NC-ENH-QUOTE',
      incidentId: 'INC-ENH-Q',
      lossDay: 41,
    });
    expect(quote.code).toBe('OK');
    const data = quote.data as {
      noticeMet: boolean;
      lossDay: number;
      callerLossDay: number;
      payoutCents: number;
    };
    expect(data.noticeMet).toBe(false);
    expect(data.lossDay).toBe(1);
    expect(data.callerLossDay).toBe(41);
    expect(data.payoutCents).toBe(0);

    const noRecord = invokeInsurance(enrolled, 'get_non_crop_insurance', {
      policyId: 'NC-ENH-QUOTE',
    });
    expect(noRecord.code).toBe('NO_LOSS_RECORD');
  });
});
