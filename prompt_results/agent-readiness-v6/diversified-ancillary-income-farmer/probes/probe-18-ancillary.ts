/**
 * Fixed-seed dispatcher probe: stage-5 ancillary/custom work on seed 1.
 *
 * In-memory only; no live model provider. Exercises post_custom_offer,
 * NO_WORK_EVIDENCE, wage-only settlement/caps, and the shared owner-hour budget
 * bypass (F18-05).
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-ancillary.ts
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

// 1. Post an offer, then attempt custom work with no completed harvest order.
{
  const s = await openAt(200, 'morning');
  const post = await call(s, 'post_custom_offer', {
    offerId: 'offer1',
    rateCents: 5000,
    units: 2,
  });
  const record = await call(s, 'record_ancillary_income', {
    offerId: 'offer1',
    rateCents: 999999,
    units: 50,
    fuelCents: 500,
    laborCents: 500,
  });
  show('OFFER_AND_NO_WORK_EVIDENCE', {
    postCode: post.code,
    postData: post.data,
    recordCode: record.code,
    recordData: record.data,
    applications: s.run.state.programsState?.applications,
  });
}

// 2. Wage-only path: phase cap, its truncation, and benign zero-revenue retry.
{
  const s = await openAt(200, 'morning');
  const before = cash(s);
  const first = await call(s, 'record_ancillary_income', {
    offFarmHours: 4,
    wageCentsPerHour: 1500,
  });
  const second = await call(s, 'record_ancillary_income', {
    offFarmHours: 4,
    wageCentsPerHour: 1500,
  });
  show('WAGE_PATH_CAPS', {
    firstCode: first.code,
    firstRecorded: (first.data as Record<string, unknown>)?.['recordedCents'],
    secondCode: second.code,
    secondRecorded: (second.data as Record<string, unknown>)?.['recordedCents'],
    cashDelta: cash(s) - before,
    workedHoursToday: worked(s),
    ancillary: s.run.state.extendedSystems?.ancillary,
  });
}

// 3. F18-05: agritourism and off-farm work do not share the owner-hour day.
{
  const s = await openAt(230, 'morning');
  const agri = await call(s, 'offer_agritourism', {
    offeringId: 'harvest_dinner',
    heads: 19,
  });
  const workedAfterAgri = worked(s);
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, phase: 'afternoon', ticks: 917 },
    },
  } as typeof s.run;
  const anc = await call(s, 'record_ancillary_income', {
    offFarmHours: 4,
    wageCentsPerHour: 1000,
  });
  show('OWNER_HOUR_BUDGET', {
    agriCode: agri.code,
    agriOwnerHours: (agri.data as Record<string, unknown>)?.['ownerHours'],
    workedAfterAgri,
    ancCode: anc.code,
    ancData: anc.data,
    workedAfterAnc: worked(s),
  });
}

// 4. Owner-hour sanity per call: 12h accepted, 13h rejected.
{
  const s = await openAt(200, 'morning');
  const twelve = await call(s, 'record_ancillary_income', {
    offFarmHours: 12,
    wageCentsPerHour: 100,
  });
  const thirteen = await call(s, 'record_ancillary_income', {
    offFarmHours: 13,
    wageCentsPerHour: 100,
  });
  show('OWNER_HOUR_PER_CALL', {
    twelveCode: twelve.code,
    thirteenCode: thirteen.code,
    thirteenData: thirteen.data,
  });
}
