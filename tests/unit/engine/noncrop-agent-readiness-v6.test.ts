/** v6 non-crop asset-insurance remediation regressions (NCA-01..NCA-10, INS-02). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  policyActive,
  policyCoversLossAbsoluteDay,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#noncrop-agent-readiness-v6]]
function invoke(state: FarmState, name: string, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'v6-noncrop-test' });
}

function withStructure(
  state: FarmState,
  id: string,
  valueCents: number,
  options: {
    readonly condition?: number;
    readonly fullResaleValueCents?: number;
  } = {},
): FarmState {
  const condition = options.condition ?? 100;
  const full = options.fullResaleValueCents ?? valueCents;
  return {
    ...state,
    structures: [
      ...(state.structures ?? []),
      {
        id,
        name: `Insured ${id}`,
        capacity: 1,
        capacityUnit: 'head',
        condition,
        resaleValueCents: valueCents,
        fullResaleValueCents: full,
      },
    ],
  };
}

function withMachine(
  state: FarmState,
  machineId: string,
  valueCents: number,
  condition = 100,
): FarmState {
  return {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          machineId,
          condition,
          engineHours: 0,
          resaleValueCents: Math.round((valueCents * condition) / 100),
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
    readonly kind?: string;
    readonly assetIds?: readonly string[];
    readonly damageWriteDownCents?: number;
    readonly openedDay?: number;
    readonly openedYearIndex?: number;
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
          kind: (input.kind ?? 'barn_fire') as 'barn_fire',
          openedYearIndex: input.openedYearIndex ?? state.clock.yearIndex,
          openedDay: input.openedDay ?? state.clock.day,
          status: 'open',
          actions: [],
          lossPosted: false,
          ...(input.assetIds === undefined ? {} : { assetIds: input.assetIds }),
          ...(input.damageWriteDownCents === undefined
            ? {}
            : { damageWriteDownCents: input.damageWriteDownCents }),
        },
      ],
    },
  };
}

function withStormEvent(
  state: FarmState,
  input: {
    readonly id: string;
    readonly eventId: string;
    readonly damagedAssetIds?: readonly string[];
    readonly damageWriteDownCents?: number;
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
        expiresAtTick: state.clock.ticks + 20,
        severity: 'high',
        affectedSystems: ['structures'],
        ...(input.damagedAssetIds === undefined
          ? {}
          : { damagedAssetIds: input.damagedAssetIds }),
        ...(input.damageWriteDownCents === undefined
          ? {}
          : { damageWriteDownCents: input.damageWriteDownCents }),
      },
    ],
  };
}

function cashOf(state: FarmState): number {
  return state.finance.cashCents;
}

describe('NCA-01 incident evidence must bind to a damaged insured asset', () => {
  test('an unbound incident cannot mint an indemnity', async () => {
    const run = await createRun({ seed: 'nca01-unbound' });
    const state = withMachine(run.state, 'M-NCA01', 1_000_000);
    const enrolled = enroll(state, 'M-NCA01');
    expect(enrolled.code).toBe('OK');
    const unbound = withIncident(enrolled.state, {
      id: 'INC-NCA01',
      kind: 'animal_escape',
    });
    const cashBefore = cashOf(unbound);
    const claim = invoke(unbound, 'claim_non_crop_loss', {
      policyId: 'M-NCA01',
      incidentId: 'INC-NCA01',
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
    expect(cashOf(claim.state)).toBe(cashBefore);
  });

  test('a bound incident pays once, capped at the recorded write-down', async () => {
    const run = await createRun({ seed: 'nca01-bound' });
    const state = withMachine(run.state, 'M-NCA01B', 1_000_000);
    const enrolled = enroll(state, 'M-NCA01B');
    const damaged = withIncident(onDay(enrolled.state, 3), {
      id: 'INC-NCA01B',
      kind: 'barn_fire',
      assetIds: ['M-NCA01B'],
      damageWriteDownCents: 40_000,
      openedDay: 1,
    });
    const cashBefore = cashOf(damaged);
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'M-NCA01B',
      incidentId: 'INC-NCA01B',
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { payoutCents: number; lossCents: number };
    expect(data.lossCents).toBeLessThanOrEqual(40_000);
    expect(data.payoutCents).toBeLessThanOrEqual(40_000);
    expect(cashOf(claim.state)).toBe(cashBefore + data.payoutCents);
    const replay = invoke(claim.state, 'claim_non_crop_loss', {
      policyId: 'M-NCA01B',
      incidentId: 'INC-NCA01B',
    });
    expect(replay.code).toBe('ALREADY_FILED');
    expect(cashOf(replay.state)).toBe(cashOf(claim.state));
  });

  test('an incident bound to a different asset is refused', async () => {
    const run = await createRun({ seed: 'nca01-wrong-asset' });
    let state = withMachine(run.state, 'M-NCA01C', 1_000_000);
    state = withMachine(state, 'M-OTHER', 500_000);
    const enrolled = enroll(state, 'M-NCA01C');
    const damaged = withIncident(enrolled.state, {
      id: 'INC-OTHER',
      assetIds: ['M-OTHER'],
      damageWriteDownCents: 50_000,
    });
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'M-NCA01C',
      incidentId: 'INC-OTHER',
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
  });
});

describe('NCA-02 get_non_crop_insurance exposes policy_id', () => {
  test('the exported schema carries policy_id and the boundary requires it', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_non_crop_insurance',
    );
    expect(schema).toBeDefined();
    const properties =
      (schema?.inputSchema['properties'] as Record<string, unknown>) ?? {};
    expect(Object.keys(properties)).toContain('policy_id');
    const tool = findTool('get_non_crop_insurance');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const empty = validateToolArgs(tool, {});
    expect(empty.ok).toBe(false);
    const snake = validateToolArgs(tool, { policy_id: 'BLDG-1' });
    expect(snake.ok).toBe(true);
    const camel = validateToolArgs(tool, { policyId: 'BLDG-1' });
    expect(camel.ok).toBe(true);
  });
});

describe('NCA-03 loss day governs cover, not the claim day', () => {
  test('a loss that predates re-enrolment is refused', async () => {
    const based = await createRun({ seed: 'nca03-prerenroll2' });
    const baseState = withStructure(based.state, 'B-NCA03', 1_000_000);
    const enrolledBase = enroll(baseState, 'B-NCA03', {
      renewalDay: 100,
      sumInsuredCents: 1_000_000,
    });
    expect(enrolledBase.code).toBe('OK');
    const withLoss = withIncident(onDay(enrolledBase.state, 115), {
      id: 'INC-NCA03',
      openedDay: 110,
      assetIds: ['B-NCA03'],
      damageWriteDownCents: 200_000,
    });
    const renewed = invoke(withLoss, 'renew_non_crop_policy', {
      policyId: 'B-NCA03',
    });
    expect(renewed.code).toBe('OK');
    const cashBefore = cashOf(renewed.state);
    const denied = invoke(renewed.state, 'claim_non_crop_loss', {
      policyId: 'B-NCA03',
      incidentId: 'INC-NCA03',
    });
    expect(denied.code).toBe('CLAIM_DENIED');
    const data = denied.data as {
      reason: string;
      policyActive: boolean;
      noticeMet: boolean;
    };
    expect(data.reason).toBe('loss predates re-enrolment');
    expect(data.policyActive).toBe(false);
    expect(data.noticeMet).toBe(true);
    expect(cashOf(denied.state)).toBe(cashBefore);

    const later = withIncident(onDay(renewed.state, 118), {
      id: 'INC-NCA03-LATER',
      openedDay: 116,
      assetIds: ['B-NCA03'],
      damageWriteDownCents: 200_000,
    });
    const paid = invoke(later, 'claim_non_crop_loss', {
      policyId: 'B-NCA03',
      incidentId: 'INC-NCA03-LATER',
    });
    expect(paid.code).toBe('OK');
  });
});

describe('INS-02 underwriter inspection is tool-operable and effective', () => {
  test('an inspection raises the renewal premium and is disclosed', async () => {
    const run = await createRun({ seed: 'ins02-inspect' });
    const state = withMachine(run.state, 'M-INS02', 1_000_000, 50);
    const enrolled = enroll(state, 'M-INS02', { renewalDay: 10 });
    expect(enrolled.code).toBe('OK');
    const inspected = invoke(enrolled.state, 'inspect_non_crop_policy', {
      policyId: 'M-INS02',
    });
    expect(inspected.code).toBe('OK');
    const data = inspected.data as {
      premiumUpliftPct: number;
      exclusions: readonly string[];
      renewalOffered: boolean;
      premiumCents: number;
    };
    expect(data.premiumUpliftPct).toBe(0.1);
    expect(data.exclusions).toContain('NEGLIGENT_MAINTENANCE');
    expect(data.renewalOffered).toBe(true);

    const status = invoke(inspected.state, 'get_insurance_status', {});
    expect(status.code).toBe('OK');
    const summary = status.data as {
      nonCropPolicies: {
        policyId: string;
        inspection: {
          inspected: boolean;
          premiumUpliftPct: number;
          exclusions: readonly string[];
          renewalOffered: boolean;
        };
        exclusions: readonly string[];
        renewalPremiumCents: number;
      }[];
    };
    const row = summary.nonCropPolicies.find(
      (policy) => policy.policyId === 'M-INS02',
    );
    expect(row?.inspection.inspected).toBe(true);
    expect(row?.inspection.premiumUpliftPct).toBe(0.1);
    expect(row?.exclusions).toContain('NEGLIGENT_MAINTENANCE');

    // Billing at Night uses the same inspection-uplifted premium.
    const billingState = onDay(inspected.state, 10);
    const due = invoke(billingState, 'get_upcoming_obligations', {});
    const obligations = due.data as {
      items: { id: string; amountCents: number }[];
    };
    const obligation = obligations.items.find((entry) =>
      entry.id.includes('noncrop-premium-M-INS02'),
    );
    expect(obligation?.amountCents).toBe(data.premiumCents);

    const insuranceBefore = accountBalanceCents(
      inspected.state.ledger,
      'insurance',
    );
    const nightClock = {
      ...inspected.state.clock,
      day: 10,
      phase: 'night' as const,
      ticks: inspected.state.clock.yearIndex * 1460 + 9 * 4 + 3,
    };
    const billed = createFinanceSystem().run(
      { ...inspected.state, clock: nightClock },
      { completedClock: nightClock, seed: 'v6-noncrop-night' },
    );
    expect(
      accountBalanceCents(billed.ledger, 'insurance') - insuranceBefore,
    ).toBe(data.premiumCents);
  });

  test('an underwriter exclusion denies the claim with an observable reason', async () => {
    const run = await createRun({ seed: 'ins02-exclusion' });
    const state = withMachine(run.state, 'M-INS02EX', 1_000_000, 50);
    const enrolled = enroll(state, 'M-INS02EX');
    const inspected = invoke(enrolled.state, 'inspect_non_crop_policy', {
      policyId: 'M-INS02EX',
    });
    expect(inspected.code).toBe('OK');
    const damaged = withIncident(onDay(inspected.state, 3), {
      id: 'INC-INS02EX',
      openedDay: 1,
      assetIds: ['M-INS02EX'],
      damageWriteDownCents: 100_000,
    });
    const cashBefore = cashOf(damaged);
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'M-INS02EX',
      incidentId: 'INC-INS02EX',
    });
    expect(claim.code).toBe('CLAIM_DENIED');
    expect((claim.data as { reason: string }).reason).toContain(
      'underwriter exclusion',
    );
    expect(cashOf(claim.state)).toBe(cashBefore);
  });

  test('a clean inspection reports no uplift and an uninspected policy no exclusions', async () => {
    const run = await createRun({ seed: 'ins02-clean' });
    const state = withMachine(run.state, 'M-INS02CLEAN', 1_000_000, 100);
    const enrolled = enroll(state, 'M-INS02CLEAN');
    const before = invoke(enrolled.state, 'get_insurance_status', {});
    const beforeRow = (
      before.data as {
        nonCropPolicies: {
          policyId: string;
          inspection: { inspected: boolean; exclusions: readonly string[] };
        }[];
      }
    ).nonCropPolicies.find((row) => row.policyId === 'M-INS02CLEAN');
    expect(beforeRow?.inspection.inspected).toBe(false);
    expect(beforeRow?.inspection.exclusions).toEqual([]);
    const inspected = invoke(enrolled.state, 'inspect_non_crop_policy', {
      policyId: 'M-INS02CLEAN',
    });
    expect(inspected.code).toBe('OK');
    const data = inspected.data as {
      premiumUpliftPct: number;
      exclusions: readonly string[];
      renewalOffered: boolean;
    };
    expect(data.premiumUpliftPct).toBe(0);
    expect(data.exclusions).toEqual([]);
    expect(data.renewalOffered).toBe(true);
  });
});

describe('NCA-04 event damage is bound to real damaged assets', () => {
  test('a storm that damaged the insured structure pays within the write-down', async () => {
    const run = await createRun({ seed: 'nca04-storm' });
    const state = withStructure(run.state, 'B-NCA04', 1_000_000);
    const enrolled = enroll(state, 'B-NCA04');
    const damaged = withStormEvent(enrolled.state, {
      id: 'EV-NCA04',
      eventId: 'hail',
      damagedAssetIds: ['B-NCA04'],
      damageWriteDownCents: 150_000,
    });
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'B-NCA04',
      eventId: 'hail',
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { lossCents: number; payoutCents: number };
    expect(data.lossCents).toBeLessThanOrEqual(150_000);
    expect(data.payoutCents).toBeLessThanOrEqual(data.lossCents);
  });

  test('a storm that damaged a different asset cannot pay the barn policy', async () => {
    const run = await createRun({ seed: 'nca04-other' });
    let state = withStructure(run.state, 'B-NCA04', 1_000_000);
    state = withStructure(state, 'B-OTHER', 500_000);
    const enrolled = enroll(state, 'B-NCA04');
    const damaged = withStormEvent(enrolled.state, {
      id: 'EV-NCA04-OTHER',
      eventId: 'hail',
      damagedAssetIds: ['B-OTHER'],
      damageWriteDownCents: 100_000,
    });
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'B-NCA04',
      eventId: 'hail',
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
  });

  test('an event with no recorded damage fails closed', async () => {
    const run = await createRun({ seed: 'nca04-nodamage' });
    const state = withStructure(run.state, 'B-NCA04N', 1_000_000);
    const enrolled = enroll(state, 'B-NCA04N');
    const damaged = withStormEvent(enrolled.state, {
      id: 'EV-NCA04N',
      eventId: 'hail',
      damagedAssetIds: ['B-NCA04N'],
    });
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'B-NCA04N',
      eventId: 'hail',
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
  });
});

describe('NCA-05 renewal is idempotent and priced', () => {
  test('renewing twice is ALREADY_FILED and leaves the state invariant-clean', async () => {
    const run = await createRun({ seed: 'nca05-renew' });
    const state = withStructure(run.state, 'B-NCA05', 1_000_000);
    const enrolled = enroll(state, 'B-NCA05', {
      renewalDay: 100,
      sumInsuredCents: 1_000_000,
    });
    const lapsed = onDay(enrolled.state, 110);
    const first = invoke(lapsed, 'renew_non_crop_policy', {
      policyId: 'B-NCA05',
    });
    expect(first.code).toBe('OK');
    expect(cashOf(first.state)).toBeLessThan(cashOf(lapsed));
    const second = invoke(first.state, 'renew_non_crop_policy', {
      policyId: 'B-NCA05',
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(second.state).toBe(first.state);
    expect(() => assertStateInvariants(first.state)).not.toThrow();
  });

  test('renewing an active policy is a no-op and an unknown policy fails', async () => {
    const run = await createRun({ seed: 'nca05-active' });
    const state = withStructure(run.state, 'B-NCA05A', 1_000_000);
    const enrolled = enroll(state, 'B-NCA05A', { renewalDay: 300 });
    const cashBefore = cashOf(enrolled.state);
    const active = invoke(enrolled.state, 'renew_non_crop_policy', {
      policyId: 'B-NCA05A',
    });
    expect(active.code).toBe('OK');
    expect((active.data as { alreadyEnrolled: boolean }).alreadyEnrolled).toBe(
      true,
    );
    expect(cashOf(active.state)).toBe(cashBefore);
    const unknown = invoke(enrolled.state, 'renew_non_crop_policy', {
      policyId: 'NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_POLICY');
  });
});

describe('NCA-06 enrollment and status disclose terms and deadlines', () => {
  test('enrollment publishes premium, requirement, coinsurance and notice days', async () => {
    const run = await createRun({ seed: 'nca06-enroll' });
    const state = withStructure(run.state, 'B-NCA06', 1_000_000);
    const enrolled = enroll(state, 'B-NCA06', {
      sumInsuredCents: 1_000_000,
      carriedCents: 600_000,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as {
      premiumCents: number;
      requiredCents: number;
      coinsurancePct: number;
      claimNoticeDays: number;
    };
    expect(data.premiumCents).toBe(15_000);
    expect(data.requiredCents).toBe(800_000);
    expect(data.coinsurancePct).toBeCloseTo(0.75, 5);
    expect(data.claimNoticeDays).toBe(30);
  });

  test('status publishes the notice window, inspection and last loss deadline', async () => {
    const run = await createRun({ seed: 'nca06-status' });
    const state = withStructure(run.state, 'B-NCA06S', 1_000_000);
    const enrolled = enroll(state, 'B-NCA06S');
    const damaged = withIncident(onDay(enrolled.state, 3), {
      id: 'INC-NCA06',
      openedDay: 1,
      assetIds: ['B-NCA06S'],
      damageWriteDownCents: 100_000,
    });
    const claim = invoke(damaged, 'claim_non_crop_loss', {
      policyId: 'B-NCA06S',
      incidentId: 'INC-NCA06',
    });
    expect(claim.code).toBe('OK');
    const status = invoke(claim.state, 'get_insurance_status', {});
    const row = (
      status.data as {
        nonCropPolicies: {
          policyId: string;
          claimNoticeDays: number;
          lastLossDay?: number;
          claimDeadlineDay?: number;
          inspection: { inspected: boolean };
        }[];
      }
    ).nonCropPolicies.find((entry) => entry.policyId === 'B-NCA06S');
    expect(row?.claimNoticeDays).toBe(30);
    expect(row?.lastLossDay).toBe(1);
    expect(row?.claimDeadlineDay).toBe(31);
    expect(row?.inspection.inspected).toBe(false);
  });
});

describe('NCA-07 coinsurance prices replacement, not damaged resale', () => {
  test('a storm-damaged structure keeps the full-condition requirement', async () => {
    const run = await createRun({ seed: 'nca07-basis' });
    const state = withStructure(run.state, 'B-NCA07', 700_000, {
      condition: 70,
      fullResaleValueCents: 1_000_000,
    });
    const enrolled = enroll(state, 'B-NCA07', {
      sumInsuredCents: 400_000,
      carriedCents: 400_000,
    });
    expect(enrolled.code).toBe('OK');
    const overInsured = enroll(state, 'B-NCA07', {
      sumInsuredCents: 1_000_001,
      carriedCents: 1_000_000,
    });
    expect(overInsured.code).toBe('VALIDATION_ERROR');
    const fullState = withStructure(run.state, 'B-NCA07F', 700_000, {
      condition: 70,
      fullResaleValueCents: 1_000_000,
    });
    const fullEnrolled = enroll(fullState, 'B-NCA07F', {
      sumInsuredCents: 800_000,
      carriedCents: 800_000,
    });
    expect(fullEnrolled.code).toBe('OK');
    const fullQuote = invoke(
      withIncident(onDay(fullEnrolled.state, 3), {
        id: 'INC-NCA07F',
        openedDay: 1,
        assetIds: ['B-NCA07F'],
        damageWriteDownCents: 100_000,
      }),
      'get_non_crop_insurance',
      { policyId: 'B-NCA07F', incidentId: 'INC-NCA07F' },
    );
    expect(fullQuote.code).toBe('OK');
    expect((fullQuote.data as { coinsurancePct: number }).coinsurancePct).toBe(
      1,
    );
    const damaged = withIncident(onDay(enrolled.state, 3), {
      id: 'INC-NCA07',
      openedDay: 1,
      assetIds: ['B-NCA07'],
      damageWriteDownCents: 100_000,
    });
    const quote = invoke(damaged, 'get_non_crop_insurance', {
      policyId: 'B-NCA07',
      incidentId: 'INC-NCA07',
    });
    expect(quote.code).toBe('OK');
    const data = quote.data as {
      requiredCents: number;
      coinsurancePct: number;
    };
    expect(data.requiredCents).toBe(800_000);
    expect(data.coinsurancePct).toBe(0.5);
  });
});

describe('NCA-09 cross-year lapse arm', () => {
  test('policyCoversLossAbsoluteDay enforces the lapsed-year gate', () => {
    expect(policyCoversLossAbsoluteDay(100, 50)).toBe(true);
    expect(
      policyCoversLossAbsoluteDay(100, 366, undefined, {
        lapsedYearIndex: 0,
      }),
    ).toBe(false);
    expect(
      policyCoversLossAbsoluteDay(100, 366, 1, {
        lapsedYearIndex: 0,
        reEnrolledYearIndex: 1,
      }),
    ).toBe(true);
    expect(
      policyActive(100, 50, undefined, {
        yearIndex: 1,
        lapsedYearIndex: 0,
      }),
    ).toBe(false);
  });
});

describe('NCA-10 non-crop policy invariant', () => {
  test('a malformed policy marker fails the boundary invariant', async () => {
    const run = await createRun({ seed: 'nca10-invariant' });
    const state = withStructure(run.state, 'B-NCA10', 1_000_000);
    const enrolled = enroll(state, 'B-NCA10');
    expect(() => assertStateInvariants(enrolled.state)).not.toThrow();
    const corrupt: FarmState = {
      ...enrolled.state,
      programsState: {
        applications: [
          ...(enrolled.state.programsState?.applications ?? []),
          'noncrop_policy:B-NCA10:not-a-number:0.015:365:0:1000000:800000',
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    expect(() => assertStateInvariants(corrupt)).toThrow(/non-crop policy/);
  });

  test('a policy with carried above sum insured fails the invariant', async () => {
    const run = await createRun({ seed: 'nca10-carried' });
    const state = withStructure(run.state, 'B-NCA10B', 1_000_000);
    const enrolled = enroll(state, 'B-NCA10B');
    const corrupt: FarmState = {
      ...enrolled.state,
      programsState: {
        applications: [
          ...(enrolled.state.programsState?.applications ?? []).map((entry) =>
            entry.startsWith('noncrop_policy:B-NCA10B')
              ? 'noncrop_policy:B-NCA10B:1000000:0.015:365:0:9000000:800000'
              : entry,
          ),
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    expect(() => assertStateInvariants(corrupt)).toThrow(
      /non-crop policy B-NCA10B has invalid fields/,
    );
  });
});
