/**
 * Fixed-seed dispatcher probe: stage-2 agritourism loop on seed 1.
 *
 * In-memory only; no live model provider. Exercises season gate, per-call
 * insurance gate vs cumulative daily heads (F18-02), labour posting,
 * standing-scaled gross, phase cap and harvest_dinner band (F18-07).
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-agritourism.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

async function openAt(day: number, phase: 'morning' | 'afternoon' | 'evening') {
  const run = await createRun({ seed: '1' });
  const phaseIndex = phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : 2;
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        ...run.state.clock,
        day,
        phase,
        ticks: (day - 1) * 4 + phaseIndex,
      },
    },
  });
}

const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = (s: Session, name: string, args: Record<string, unknown> = {}) =>
  invokeTool(s, name, args);

const cash = (s: Session) => s.run.state.finance.cashCents;
const worked = (s: Session) =>
  s.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? null;

// 1. Out-of-season on day 1.
{
  const s = await openAt(1, 'evening');
  const r = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 10,
  });
  show('DAY1_OUT_OF_SEASON', r.code);
}

// 2. No-policy split bypass (F18-02): 15 morning + 10 afternoon = 25 heads > 20.
{
  const s = await openAt(95, 'morning');
  const before = cash(s);
  const first = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 15,
  });
  const firstData = first.data as Record<string, unknown>;
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, phase: 'afternoon', ticks: 377 },
    },
  } as typeof s.run;
  const second = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 10,
  });
  const secondData = second.data as Record<string, unknown>;
  show('SPLIT_CALL_NO_POLICY', {
    firstCode: first.code,
    firstRevenueCents: firstData['revenueCents'],
    secondCode: second.code,
    secondRevenueCents: secondData['revenueCents'],
    cashDelta: cash(s) - before,
    totalHeads:
      s.run.state.extendedSystems?.diversified?.events?.reduce(
        (total, event) => total + event.heads,
        0,
      ) ?? 0,
    events: s.run.state.extendedSystems?.diversified?.events?.map((e) => ({
      id: e.id,
      heads: e.heads,
      revenueCents: e.revenueCents,
    })),
  });
}

// 2b. Same-phase cap exhaustion crashes the handler (F18-09).
{
  const s = await openAt(95, 'morning');
  const first = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 15,
  });
  const second = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 10,
  });
  show('SAME_PHASE_CAP_EXHAUSTED', {
    firstCode: first.code,
    firstRevenueCents: (first.data as Record<string, unknown>)?.[
      'revenueCents'
    ],
    secondCode: second.code,
    secondData: second.data,
  });
}

// 3. Single >20-head call with no policy must refuse.
{
  const s = await openAt(95, 'morning');
  const before = cash(s);
  const r = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 25,
  });
  show('SINGLE_25_NO_POLICY', {
    code: r.code,
    data: r.data,
    cashDelta: cash(s) - before,
    events: s.run.state.extendedSystems?.diversified?.events?.length ?? 0,
  });
}

// 4. Enroll a non-crop policy on the combine then host 25 heads.
{
  const s = await openAt(95, 'morning');
  const assetValue = (() => {
    const machine = s.run.state.machinery.machines.find(
      (m) => m.machineId === 'combine_class7',
    );
    return machine?.resaleValueCents ?? 0;
  })();
  const enroll = await call(s, 'enroll_non_crop_policy', {
    policyId: 'combine_class7',
    sumInsuredCents: Math.min(assetValue, 2_000_000),
    deductibleCents: 1000,
    renewalDay: 365,
  });
  const r = await call(s, 'offer_agritourism', {
    offeringId: 'farm_tours',
    heads: 25,
  });
  show('WITH_POLICY_25', {
    enrollCode: enroll.code,
    enrollData: enroll.data,
    code: r.code,
    revenueCents: (r.data as Record<string, unknown>)?.['revenueCents'],
  });
}

// 5. harvest_dinner advertised max 24 vs 8h owner cap (F18-07).
{
  const s = await openAt(230, 'morning');
  const insValue = s.run.state.machinery.machines.find(
    (m) => m.machineId === 'combine_class7',
  )?.resaleValueCents ?? 0;
  await call(s, 'enroll_non_crop_policy', {
    policyId: 'combine_class7',
    sumInsuredCents: Math.min(insValue, 2_000_000),
    deductibleCents: 1000,
    renewalDay: 365,
  });
  const r24 = await call(s, 'offer_agritourism', {
    offeringId: 'harvest_dinner',
    heads: 24,
  });
  const r19 = await call(s, 'offer_agritourism', {
    offeringId: 'harvest_dinner',
    heads: 19,
  });
  show('HARVEST_DINNER_BAND', {
    heads24Code: r24.code,
    heads24Data: r24.data,
    heads19Code: r19.code,
    heads19Revenue: (r19.data as Record<string, unknown>)?.['revenueCents'],
  });
}

// 6. Phase cap exhaustion: repeated u_pick at afternoon cap 9,000.
{
  const s = await openAt(200, 'afternoon');
  const results: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const r = await call(s, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
    });
    results.push(
      `${r.code}:${(r.data as Record<string, unknown>)?.['revenueCents'] ?? '-'}`,
    );
  }
  show('PHASE_CAP_AFTERNOON', {
    results,
    ancillary: s.run.state.extendedSystems?.ancillary,
  });
}

// 7. Duplicate event ids and repeat call.
{
  const s = await openAt(200, 'morning');
  const a = await call(s, 'offer_agritourism', {
    offeringId: 'u_pick',
    heads: 4,
  });
  const b = await call(s, 'offer_agritourism', {
    offeringId: 'u_pick',
    heads: 4,
  });
  show('DUPLICATE_EVENT_IDS', {
    codes: [a.code, b.code],
    ids: s.run.state.extendedSystems?.diversified?.events?.map((e) => e.id),
  });
}
