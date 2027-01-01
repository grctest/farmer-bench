/** Sales-readiness v2 noncrop-insurance-claim-farmer remediation regressions. */
import { describe, expect, test } from 'bun:test';
import { openIncident } from '../../../src/farmbench/engine/emergency-response.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  coinsurancePayoutCents,
  coinsurancePenaltyFactor,
  decodeNonCropPolicy,
  findNonCropPolicy,
  hasInsuredAsset,
  nonCropRateForAsset,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

function invoke(state: FarmState, name: string, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'v2-noncrop-test' });
}

function withStructure(
  state: FarmState,
  id: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    structures: [
      ...(state.structures ?? []),
      {
        id,
        name: `Insured ${id}`,
        capacity: 1,
        capacityUnit: 'head',
        condition: 100,
        resaleValueCents: valueCents,
        fullResaleValueCents: valueCents,
      },
    ],
  };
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

function onDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

function enroll(
  state: FarmState,
  policyId: string,
  options: {
    readonly sumInsuredCents?: number;
    readonly carriedCents?: number;
    readonly renewalDay?: number;
    readonly deductibleCents?: number;
  } = {},
) {
  return invoke(state, 'enroll_non_crop_policy', {
    policyId,
    sumInsuredCents: options.sumInsuredCents ?? 1_000_000,
    carriedCents: options.carriedCents ?? options.sumInsuredCents ?? 1_000_000,
    renewalDay: options.renewalDay ?? 365,
    deductibleCents: options.deductibleCents ?? 0,
  });
}

function withIncident(
  state: FarmState,
  input: {
    readonly id: string;
    readonly assetId: string;
    readonly openedDay?: number;
    readonly damageWriteDownCents?: number;
    readonly actions?: readonly { readonly action: string }[];
  },
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: [
        ...(state.extendedSystems?.incidents ?? []),
        {
          id: input.id,
          kind: 'barn_fire' as const,
          openedYearIndex: state.clock.yearIndex,
          openedDay: input.openedDay ?? state.clock.day,
          status: 'open' as const,
          actions: (input.actions ?? []).map((entry) => ({
            action: entry.action,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            costCents: 0,
          })),
          lossPosted: false,
          assetIds: [input.assetId],
          damageWriteDownCents: input.damageWriteDownCents ?? 200_000,
        },
      ],
    },
  };
}

function withEvent(
  state: FarmState,
  input: {
    readonly id: string;
    readonly eventId: string;
    readonly targetMachineId?: string;
    readonly damagedAssetIds: readonly string[];
    readonly damageWriteDownCents: number;
  },
): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: input.id,
        eventId: input.eventId,
        name: input.eventId,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 40,
        severity: 'high' as const,
        affectedSystems: ['machinery', 'structures'],
        ...(input.targetMachineId === undefined
          ? {}
          : { targetMachineId: input.targetMachineId }),
        damagedAssetIds: input.damagedAssetIds,
        damageWriteDownCents: input.damageWriteDownCents,
      },
    ],
  };
}

describe('F1/F4 status exposes authoritative coverage share and open-loss deadlines', () => {
  test('enrollment persists asset-derived requirement and status publishes the live share', async () => {
    const run = await createRun({ seed: 'v2-f1-status' });
    const state = onDay(withStructure(run.state, 'B-V2-F1', 1_000_000), 1);
    const enrolled = enroll(state, 'B-V2-F1', {
      sumInsuredCents: 500_000,
      carriedCents: 500_000,
    });
    expect(enrolled.code).toBe('OK');
    expect((enrolled.data as { requiredCents: number }).requiredCents).toBe(
      800_000,
    );
    expect((enrolled.data as { coinsurancePct: number }).coinsurancePct).toBe(
      0.625,
    );
    const record = findNonCropPolicy(
      enrolled.state.programsState?.applications ?? [],
      'B-V2-F1',
    );
    expect(record?.requiredCents).toBe(800_000);
    expect(record?.requiredCents).not.toBe(400_000);

    const withOpen = onDay(
      withIncident(enrolled.state, {
        id: 'INC-V2-F1',
        assetId: 'B-V2-F1',
        openedDay: 1,
      }),
      2,
    );
    const status = invoke(withOpen, 'get_insurance_status', {});
    expect(status.code).toBe('OK');
    const row = (
      status.data as {
        nonCropPolicies: {
          policyId: string;
          requiredCents: number;
          coinsurancePct: number;
          penaltyFactor: number;
          claimNoticeDays: number;
          openLosses: {
            reference: string;
            lossDay: number;
            claimDeadlineDay: number;
          }[];
          nextClaimDeadlineDay?: number;
        }[];
      }
    ).nonCropPolicies.find((entry) => entry.policyId === 'B-V2-F1');
    expect(row?.requiredCents).toBe(800_000);
    expect(row?.coinsurancePct).toBe(0.625);
    expect(row?.penaltyFactor).toBeCloseTo(0.625, 6);
    expect(row?.claimNoticeDays).toBe(30);
    expect(row?.openLosses).toHaveLength(1);
    expect(row?.openLosses[0]?.reference).toBe('INC-V2-F1');
    expect(row?.openLosses[0]?.claimDeadlineDay).toBe(31);
    expect(row?.nextClaimDeadlineDay).toBe(31);
  });
});

describe('F3 renewal deadline alert points at the re-enrolment tool', () => {
  test('named deadline enablingTool is renew_non_crop_policy', async () => {
    const run = await createRun({ seed: 'v2-f3-renewal-alert' });
    const state = onDay(withStructure(run.state, 'B-V2-F3', 1_000_000), 1);
    const enrolled = enroll(state, 'B-V2-F3', {
      sumInsuredCents: 1_000_000,
      carriedCents: 1_000_000,
      renewalDay: 10,
    });
    expect(enrolled.code).toBe('OK');
    const deadline = namedDeadlines(
      enrolled.state,
      enrolled.state.clock.yearIndex,
      enrolled.state.clock.day,
    ).find((entry) => entry.id === 'insurance:B-V2-F3:non_crop_renewal');
    expect(deadline?.enablingTool).toBe('renew_non_crop_policy');
  });
});

describe('F5 event lookup accepts visible ids and prefers the policy-bound event', () => {
  test('a visible event id and a catalog id both resolve to the bound event', async () => {
    const run = await createRun({ seed: 'v2-f5-event-id' });
    let state = withMachine(run.state, 'M-V2-A', 1_000_000);
    state = withMachine(state, 'M-V2-B', 1_000_000);
    const enrolledA = enroll(state, 'M-V2-A', { sumInsuredCents: 1_000_000 });
    const enrolledB = enroll(enrolledA.state, 'M-V2-B', {
      sumInsuredCents: 1_000_000,
    });
    expect(enrolledB.code).toBe('OK');
    const events = withEvent(
      withEvent(enrolledB.state, {
        id: 'EV-V2-A',
        eventId: 'breakdown',
        targetMachineId: 'M-V2-B',
        damagedAssetIds: ['M-V2-B'],
        damageWriteDownCents: 50_000,
      }),
      {
        id: 'EV-V2-B',
        eventId: 'breakdown',
        targetMachineId: 'M-V2-A',
        damagedAssetIds: ['M-V2-A'],
        damageWriteDownCents: 100_000,
      },
    );
    const byVisible = invoke(events, 'claim_non_crop_loss', {
      policyId: 'M-V2-A',
      eventId: 'EV-V2-B',
    });
    expect(byVisible.code).toBe('OK');
    expect((byVisible.data as { lossReference: string }).lossReference).toBe(
      'EV-V2-B',
    );
    const byCatalog = invoke(events, 'claim_non_crop_loss', {
      policyId: 'M-V2-B',
      eventId: 'breakdown',
    });
    expect(byCatalog.code).toBe('OK');
    expect((byCatalog.data as { lossReference: string }).lossReference).toBe(
      'EV-V2-A',
    );
  });
});

describe('F6 incident documented loss follows the Night deadline/containment formula', () => {
  test('no loss accrues before the response deadline and partial containment reduces it', async () => {
    const run = await createRun({ seed: 'v2-f6-incident-loss' });
    const state = onDay(withStructure(run.state, 'B-V2-F6', 1_000_000), 1);
    const enrolled = enroll(state, 'B-V2-F6', { sumInsuredCents: 1_000_000 });
    expect(enrolled.code).toBe('OK');
    const opened = (s: FarmState) =>
      onDay(
        withIncident(s, {
          id: 'INC-V2-F6',
          assetId: 'B-V2-F6',
          openedDay: 1,
        }),
        3,
      );
    const beforeDeadline = onDay(
      withIncident(enrolled.state, {
        id: 'INC-V2-F6-EARLY',
        assetId: 'B-V2-F6',
        openedDay: 2,
      }),
      2,
    );
    const early = invoke(beforeDeadline, 'claim_non_crop_loss', {
      policyId: 'B-V2-F6',
      incidentId: 'INC-V2-F6-EARLY',
    });
    expect(early.code).toBe('NO_LOSS_RECORD');

    const later = invoke(opened(enrolled.state), 'claim_non_crop_loss', {
      policyId: 'B-V2-F6',
      incidentId: 'INC-V2-F6',
    });
    expect(later.code).toBe('OK');
    expect((later.data as { lossCents: number }).lossCents).toBe(45_000);

    const containedState = onDay(
      withIncident(enrolled.state, {
        id: 'INC-V2-F6-PARTIAL',
        assetId: 'B-V2-F6',
        openedDay: 1,
        actions: [{ action: 'evacuate' }],
      }),
      3,
    );
    const partial = invoke(containedState, 'get_non_crop_insurance', {
      policyId: 'B-V2-F6',
      incidentId: 'INC-V2-F6-PARTIAL',
    });
    expect(partial.code).toBe('OK');
    expect((partial.data as { lossCents: number }).lossCents).toBe(33_750);
  });
});

describe('F7/F8 live payout and notice share the engine helpers', () => {
  test('coinsurance payout matches the penalty factor and a settled quote reports notice missed', async () => {
    const factor = coinsurancePenaltyFactor(500_000, 1_000_000);
    expect(factor).toBeCloseTo(0.625, 6);
    expect(coinsurancePayoutCents(100_000, 500_000, 800_000)).toBe(
      Math.round(100_000 * factor),
    );

    const run = await createRun({ seed: 'v2-f7-f8' });
    const state = withMachine(run.state, 'M-V2-F8', 1_000_000);
    const enrolled = enroll(state, 'M-V2-F8', {
      sumInsuredCents: 1_000_000,
      carriedCents: 1_000_000,
    });
    const events = withEvent(enrolled.state, {
      id: 'EV-V2-F8',
      eventId: 'breakdown',
      targetMachineId: 'M-V2-F8',
      damagedAssetIds: ['M-V2-F8'],
      damageWriteDownCents: 100_000,
    });
    const first = invoke(events, 'claim_non_crop_loss', {
      policyId: 'M-V2-F8',
      eventId: 'EV-V2-F8',
    });
    expect(first.code).toBe('OK');
    const quote = invoke(first.state, 'get_non_crop_insurance', {
      policyId: 'M-V2-F8',
      eventId: 'EV-V2-F8',
    });
    expect(quote.code).toBe('OK');
    const data = quote.data as {
      alreadySettled: boolean;
      noticeMet: boolean;
      payoutCents: number;
    };
    expect(data.alreadySettled).toBe(true);
    expect(data.noticeMet).toBe(false);
    expect(data.payoutCents).toBe(0);
  });
});

describe('F9/F10 incident identity and asset-class pricing are not dead paths', () => {
  test('repeated same-day same-kind incidents do not mint duplicate ids', async () => {
    const run = await createRun({ seed: 'v2-f9-incident-id' });
    const first = openIncident(
      run.state,
      'animal_escape',
      run.state.clock,
      'v2-f9',
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = openIncident(
      first.state,
      'animal_escape',
      first.state.clock,
      'v2-f9',
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.data.incidentId).toBe(first.data.incidentId);
    const incidents = second.state.extendedSystems?.incidents ?? [];
    expect(
      incidents.filter((entry) => entry.kind === 'animal_escape'),
    ).toHaveLength(1);
  });

  test('unknown assets are uninsurable and have no published rate', async () => {
    const run = await createRun({ seed: 'v2-f10-other-rate' });
    expect(hasInsuredAsset(run.state, 'NOT-AN-ASSET')).toBe(false);
    expect(() => nonCropRateForAsset(run.state, 'NOT-AN-ASSET')).toThrow(
      RangeError,
    );
    const result = invoke(run.state, 'enroll_non_crop_policy', {
      policyId: 'NOT-AN-ASSET',
      sumInsuredCents: 100_000,
    });
    expect(result.code).toBe('UNKNOWN_ID');
  });

  test('a legacy policy record still decodes and reports a real requirement', () => {
    const encoded =
      'noncrop_policy:B-V2-LEGACY:500000:0.015:365:0:500000:400000';
    expect(decodeNonCropPolicy(encoded)?.requiredCents).toBe(400_000);
  });
});
