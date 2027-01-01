/**
 * Seed-1 dispatcher probe (v2) verifying the sales-readiness fixes for the
 * custom-hire / ancillary-income loop. Short, single-seed run:
 *   bun prompt_results/agent-sales-readiness-v2/57-custom-hire-farmer/probes/probe-custom-hire-loop.seed1.v2.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const log = (label: string, data: unknown) =>
  console.log(`\n## ${label}\n${JSON.stringify(data, null, 2)}`);

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const st = () => session.run.state as any;
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
const patch = (fn: (s: any) => any) => {
  session.run = { ...session.run, state: fn(session.run.state) };
};
const field = st().fields[0];
const machine = st().machinery.machines.find(
  (m: any) => /combine/i.test(m.machineId) || /combine/i.test(m.kind ?? ''),
) ?? st().machinery.machines[0];
const standings = () => ({
  contractor: st().reputation?.counterparties?.contractor?.score ?? null,
  hansen:
    (st().neighbours ?? []).find((n: any) => n.id === 'neighbour-hansen')
      ?.standing ?? null,
});

// ---------- 1. Orientation ----------
const obs = await call('get_observation', {});
const customHire = (obs.data as any)?.sales?.customHire ?? null;
log('ORIENTATION_CUSTOM_HIRE', {
  hasSlice: customHire !== null,
  licenceHeld: customHire?.licenceHeld ?? null,
  phase: customHire?.ancillary?.phase ?? null,
  phaseCapCents: customHire?.ancillary?.phaseCapCents ?? null,
  remainingPhaseCapCents: customHire?.ancillary?.remainingPhaseCapCents ?? null,
  remainingSeasonCapCents: customHire?.remainingSeasonCapCents ?? null,
  firstOffer: customHire?.offers?.[0] ?? null,
  offerCount: customHire?.offers?.length ?? 0,
});

// ---------- 2. Quote preflight ----------
const quote = await call('quote_custom_job', {});
const quoteOffers = (quote.data as any)?.offers ?? [];
log('QUOTE_PREFLIGHT_LIST', {
  code: quote.code,
  remainingPhaseCapCents: (quote.data as any)?.remainingPhaseCapCents ?? null,
  remainingSeasonCapCents: (quote.data as any)?.remainingSeasonCapCents ?? null,
  offerCount: quoteOffers.length,
});
const tillOffer = quoteOffers.find(
  (o: any) => o.service === 'custom_tillage' && o.source === 'neighbour',
);
const oneQuote = await call('quote_custom_job', { offerId: tillOffer?.offerId });
log('QUOTE_PREFLIGHT_ONE', {
  code: oneQuote.code,
  daysLate: (oneQuote.data as any)?.daysLate ?? null,
  lateLiabilityCents: (oneQuote.data as any)?.lateLiabilityCents ?? null,
  remainingPhaseCapCents: (oneQuote.data as any)?.remainingPhaseCapCents ?? null,
});

// ---------- 3. Offer gate ----------
const post1 = await call('post_custom_offer', {
  offerId: 'probe-offer',
  rateCents: 999_999,
  units: 500,
});
log('POST_OFFER_ENGINE_TERMS', {
  code: post1.code,
  data: post1.data,
  applications: (st().programsState?.applications ?? []).filter((e: string) =>
    e.startsWith('custom_offer'),
  ),
});
const postDup = await call('post_custom_offer', {
  offerId: 'probe-offer',
  rateCents: 6000,
  units: 3,
});
log('POST_OFFER_DUPLICATE_ID', { code: postDup.code, data: postDup.data });

// ---------- 4. Seed a completed, machine-bound harvest order ----------
patch((s) => ({
  ...s,
  workOrders: [
    ...s.workOrders,
    {
      id: 'WO-PROBE-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: 5,
      status: 'complete',
      progressPct: 100,
      createdTick: 0,
      machineId: machine.machineId,
      lastMachineId: machine.machineId,
      operatorId: 'W-owner',
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
      lastProgressHours: 3,
      lastProgressTick: 0,
    },
    {
      id: 'WO-PROBE-HARVEST-2',
      operation: 'harvest',
      fieldId: field.id,
      acres: 5,
      status: 'complete',
      progressPct: 100,
      createdTick: 0,
      machineId: machine.machineId,
      lastMachineId: machine.machineId,
      operatorId: 'W-owner',
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
      lastProgressHours: 3,
      lastProgressTick: 0,
    },
  ],
}));

// ---------- 5. Caller costs are refused ----------
const callerCosts = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
  fuelCents: 1000,
  laborCents: 500,
});
log('RECORD_CALLER_COSTS_REJECTED', {
  code: callerCosts.code,
  data: callerCosts.data,
});

// ---------- 6. Engine cost basis, margin and positive standing ----------
const before = { cash: st().finance.cashCents, ...standings() };
const settle = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
  rateCents: 1_000_000,
  units: 1_000,
  clientId: 'neighbour:neighbour-hansen',
});
log('RECORD_ENGINE_COSTED_MARGIN', {
  code: settle.code,
  data: settle.data,
  cashDelta: st().finance.cashCents - before.cash,
  standingsBefore: before,
  standingsAfter: standings(),
});

// ---------- 7. Same-day and next-day replay ----------
patch((s) => ({ ...s, clock: clockAtTick(2) }));
const sameDayEvening = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
});
log('REPLAY_SAME_DAY_EVENING', { code: sameDayEvening.code, data: sameDayEvening.data });

patch((s) => ({ ...s, clock: clockAtTick(4) }));
const nextDay = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
});
log('REPLAY_NEXT_DAY', { code: nextDay.code, data: nextDay.data });

// ---------- 8. Dominance gate blocks a clean job on an exhausted phase ----------
patch((s) => {
  const phase = s.clock.phase === 'night' ? 'evening' : s.clock.phase;
  const cap = phase === 'morning' ? 6000 : phase === 'afternoon' ? 9000 : 4500;
  return {
    ...s,
    extendedSystems: {
      ...s.extendedSystems,
      wellbeing: {
        ...(s.extendedSystems?.wellbeing ?? {}),
        workedHoursToday: 0,
      },
      ancillary: {
        incomeCents: 1000,
        capYearIndex: s.clock.yearIndex,
        capDay: s.clock.day,
        capPhase: phase,
        recordedThisPhaseCents: cap,
      },
    },
  };
});
const blockedCustom = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-2',
});
log('DOMINANCE_BLOCKS_CUSTOM', {
  code: blockedCustom.code,
  data: blockedCustom.data,
});

// ---------- 9. Late liability is not clipped to recorded revenue ----------
patch((s) => ({
  ...s,
  clock: clockAtTick(4 * 2 + 1),
  extendedSystems: {
    ...s.extendedSystems,
    wellbeing: {
      ...(s.extendedSystems?.wellbeing ?? {}),
      workedHoursToday: 0,
    },
  },
  workOrders: [
    ...s.workOrders,
    {
      id: 'WO-PROBE-HARVEST-3',
      operation: 'harvest',
      fieldId: field.id,
      acres: 5,
      status: 'complete',
      progressPct: 100,
      createdTick: 0,
      machineId: machine.machineId,
      lastMachineId: machine.machineId,
      operatorId: 'W-owner',
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
      lastProgressHours: 3,
      lastProgressTick: 0,
    },
  ],
}));
const late = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-3',
  daysLate: 5,
  clientId: 'neighbour:neighbour-hansen',
});
log('LATE_LIABILITY_FULL_CLAIM', {
  code: late.code,
  data: late.data,
  losses: accountBalanceCents(st().ledger, 'losses'),
  accountsPayable: accountBalanceCents(st().ledger, 'accounts_payable'),
});

// ---------- 10. accept_custom_job carries the full claim ----------
patch((s) => ({
  ...s,
  clock: clockAtTick(32),
  extendedSystems: {
    ...s.extendedSystems,
    wellbeing: {
      ...(s.extendedSystems?.wellbeing ?? {}),
      workedHoursToday: 0,
    },
  },
}));
const stale = (await call('quote_custom_job', {}) as any).data?.offers?.find(
  (o: any) =>
    o.source === 'neighbour' && o.service === 'custom_tillage',
);
const acceptedLate = await call('accept_custom_job', { offerId: stale?.offerId });
log('ACCEPT_LATE_JOB_UNCLIPPED', {
  offerId: stale?.offerId,
  code: acceptedLate.code,
  data: acceptedLate.data,
});
