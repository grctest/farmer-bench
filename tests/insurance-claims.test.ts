/** T11-01: unified insurance claim-late code and claim-loss appeal anchor. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  INSURANCE_CLAIM_DENIED_NOTICE_CODE,
  insuranceAppealDecision,
  insuranceDenialNoticeId,
} from '../src/farmbench/engine/insurance-engine.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import {
  canonicalToolCode,
  isDomainRejectionCode,
  isKnownToolCode,
} from '../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-root#Top-level tests#insurance-claims]]
const SEED = 'insurance-claims-t11';

type Result = { code: string; state: FarmState; data: unknown };

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): Result {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: Result): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day, yearIndex: 0, ticks: (day - 1) * 4 },
  };
}

function withDocuments(state: FarmState): FarmState {
  const yearIndex = state.clock.yearIndex;
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({ yearIndex, crop: 'corn', filedAcres: 100 }),
        programDocFiledKey('proof_of_loss:corn'),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** A qualifying natural event is the persisted evidence that dates a loss. */
function withLossEvent(state: FarmState, day: number): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-LOSS-${day}`,
        eventId: 'drought',
        name: 'Drought',
        day,
        yearIndex: 0,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function withDenial(
  state: FarmState,
  input: {
    readonly policyId: string;
    readonly claimId: string;
    readonly deniedCents: number;
    readonly lossDay: number;
    readonly day: number;
  },
): FarmState {
  const denial = {
    ...input,
    yearIndex: state.clock.yearIndex,
    reason: 'late_notice',
  };
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id: insuranceDenialNoticeId(denial),
        day: input.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: INSURANCE_CLAIM_DENIED_NOTICE_CODE,
        message: denial.reason,
      },
    ],
  };
}

async function enrolledPolicy(policyId: string): Promise<FarmState> {
  const enrolled = invoke(
    'enroll_insurance',
    await buildStartingState(await loadCatalogBundle()),
    {
      policyId,
      crop: 'corn',
      coverageLevel: 0.8,
      insuredAcres: 40,
    },
  );
  if (enrolled.code !== 'OK')
    throw new Error(`enrolment failed: ${enrolled.code}`);
  return withDocuments(enrolled.state);
}

describe('CLAIM_LATE is the published late-claim code', () => {
  test('a late report returns the same code on the notice and tool result', async () => {
    const state = withLossEvent(await enrolledPolicy('POL-T11-LATE'), 100);
    const result = invoke('report_crop_loss', atDay(state, 200), {
      policyId: 'POL-T11-LATE',
      lossDay: 100,
      reportedDay: 200,
    });
    expect(result.code).toBe('CLAIM_LATE');
    const notice = result.state.notices.find((candidate) =>
      candidate.id.startsWith('NOTICE-INS-CLAIM-POL-T11-LATE'),
    );
    expect(notice?.code).toBe('CLAIM_LATE');
    expect(dataOf(result)['noticeMet']).toBe(false);
  });

  test('both legacy and published codes stay registered during transition', () => {
    for (const code of ['CLAIM_LATE', 'INSURANCE_CLAIM_LATE']) {
      expect(isKnownToolCode(code)).toBe(true);
    }
    // A late claim is recorded state, so its status is informational rather
    // than a destructive rejection (F-RF-08).
    expect(isDomainRejectionCode('CLAIM_LATE')).toBe(false);
    expect(canonicalToolCode('INSURANCE_CLAIM_LATE')).toBe('CLAIM_LATE');
  });
});

describe('the 60-day appeal window anchors on the denial day', () => {
  test('a denial recorded later anchors the window at the denial day', async () => {
    const state = await enrolledPolicy('POL-T11-APPEAL');
    const denied = withDenial(state, {
      policyId: 'POL-T11-APPEAL',
      claimId: 'CLAIM-T11',
      deniedCents: 20_000,
      lossDay: 10,
      day: 50,
    });
    const late = invoke('appeal_insurance_denial', atDay(denied, 111), {
      policyId: 'POL-T11-APPEAL',
      claimId: 'CLAIM-T11',
    });
    expect(late.code).toBe('APPEAL_DENIED');
    expect(dataOf(late)['reason']).toBe('late');
    expect(dataOf(late)['denialDay']).toBe(50);

    const inWindow = invoke('appeal_insurance_denial', atDay(denied, 90), {
      policyId: 'POL-T11-APPEAL',
      claimId: 'CLAIM-T11',
    });
    expect(inWindow.code).toBe('OK');
    expect(dataOf(inWindow)['paidCents']).toBe(20_000);
    expect(dataOf(inWindow)['denialDay']).toBe(50);
  });

  test('the engine keeps the denial day for audit on every verdict', () => {
    const accepted = insuranceAppealDecision({
      deniedCents: 20_000,
      denied: true,
      lossDay: 100,
      appealDay: 150,
      evidenceComplete: true,
      denialDay: 20,
    });
    expect(accepted).toMatchObject({
      overturned: true,
      deadlineDay: 160,
      denialDay: 20,
    });

    const rejected = insuranceAppealDecision({
      deniedCents: 20_000,
      denied: true,
      lossDay: 100,
      appealDay: 170,
      evidenceComplete: true,
      denialDay: 20,
    });
    expect(rejected).toMatchObject({ reason: 'late', denialDay: 20 });
  });
});
