/**
 * Seed-1 dispatcher probe for the custom-hire / ancillary-income loop.
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/57-custom-hire-farmer/probes/probe-custom-hire-loop.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';

const log = (label: string, data: unknown) =>
  console.log(`\n## ${label}\n${JSON.stringify(data, null, 2)}`);

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const st = () => session.run.state as any;
const call = (name: string, args: Record<string, unknown> = {}) => invokeTool(session, name, args);
const patch = (fn: (s: any) => any) => {
  session.run = { ...session.run, state: fn(session.run.state) };
};

const field = st().fields[0];

const customWorkPostings = () =>
  (st().ledger.postings ?? [])
    .filter((p: any) => /ancillary|custom job|custom work/i.test(p.memo ?? ''))
    .map((p: any) => ({ memo: p.memo, onceKey: p.onceKey ?? null, entries: p.entries }));

const standingSnapshot = () => ({
  contractorReputation: st().reputation?.counterparties?.contractor ?? null,
  neighbourHansen: (st().neighbours ?? []).find((n: any) => n.id === 'neighbour-hansen')?.standing ?? null,
});

// ---------- 1. Orientation ----------
const obs0 = await call('get_observation', {});
const obs0Data = obs0.data as any;
log('ORIENTATION_BEFORE_OFFER', {
  salesKeys: obs0Data.sales ? Object.keys(obs0Data.sales) : null,
  customHireSlice: obs0Data.sales?.customHire ?? null,
  opportunities: (obs0Data.opportunities ?? [])
    .filter((o: any) => /custom|ancillary|contractor/i.test(JSON.stringify(o)))
    .map((o: any) => ({ id: o.id, title: o.title, enablingTool: o.enablingTool })),
  salesObserverUnbounded: buildSalesObservationSlices(st(), false)?.customHire ?? null,
});

const quote0 = await call('quote_custom_job', {});
log('QUOTE_CUSTOM_JOB_LIST', {
  code: quote0.code,
  offers: ((quote0.data as any)?.offers ?? []).map((o: any) => ({
    offerId: o.offerId, service: o.service, rateCents: o.rateCents, units: o.units,
    hoursPerUnit: o.hoursPerUnit, source: o.source, fieldId: o.fieldId,
    deadlineDay: o.deadlineDay, deadlineYearIndex: o.deadlineYearIndex,
  })),
  ownerHours: (quote0.data as any)?.ownerHours,
});

// ---------- 2. Offer gate ----------
const post1 = await call('post_custom_offer', { offerId: 'probe-offer', rateCents: 5000, units: 3 });
log('POST_OFFER', {
  code: post1.code,
  data: post1.data,
  applications: st().programsState?.applications,
  funds: st().programsState?.funds,
});
const postDup = await call('post_custom_offer', { offerId: 'probe-offer', rateCents: 5000, units: 3 });
log('POST_OFFER_DUPLICATE', { code: postDup.code, data: postDup.data });
const postSameIdDifferentTerms = await call('post_custom_offer', { offerId: 'probe-offer', rateCents: 6000, units: 3 });
log('POST_OFFER_SAME_ID_DIFFERENT_TERMS', {
  code: postSameIdDifferentTerms.code,
  data: postSameIdDifferentTerms.data,
  offers: (st().programsState?.applications ?? []).filter((e: string) => e.startsWith('custom_offer:')),
});
const postLicence = await call('post_custom_offer', { offerId: 'probe-licensed', rateCents: 4000, units: 2, licenceRequired: true });
log('POST_OFFER_LICENCE_REQUIRED', { code: postLicence.code, data: postLicence.data });

const obs1 = await call('get_observation', {});
log('ORIENTATION_AFTER_OFFER', {
  customHireSlice: (obs1.data as any).sales?.customHire ?? null,
  notes: 'slice only appears once a custom_offer row exists on programsState.applications',
});

// ---------- 3. Settlement gate: no offer / no work evidence ----------
const noOffer = await call('record_ancillary_income', { offerId: 'missing-offer', rateCents: 1_000_000, units: 1_000 });
log('RECORD_NO_OFFER_WITH_CALLER_PRICE', { code: noOffer.code, data: noOffer.data });

const licensedNoLicence = await call('record_ancillary_income', { offerId: 'probe-licensed' });
log('RECORD_LICENSED_OFFER_WITHOUT_LICENCE', { code: licensedNoLicence.code, data: licensedNoLicence.data });

const noEvidence = await call('record_ancillary_income', { offerId: 'probe-offer', rateCents: 1_000_000, units: 1_000 });
log('RECORD_WITHOUT_WORK_EVIDENCE', {
  code: noEvidence.code,
  data: noEvidence.data,
  cashUnchanged: st().finance.cashCents === 10_000_000,
});

const licGrant = await call('post_custom_offer', { offerId: 'probe-licensed-2', rateCents: 4000, units: 2, licenceRequired: true, licenceGranted: true });
log('POST_OFFER_WITH_LICENCE_GRANT', {
  code: licGrant.code,
  licencePresent: (st().programsState?.applications ?? []).includes('custom_work_licence'),
});

// ---------- 4. Seed a completed, machine-bound harvest work order ----------
const machine = st().machinery.machines.find((m: any) => /combine/i.test(m.machineId) || /combine/i.test(m.kind ?? '')) ?? st().machinery.machines[0];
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
  ],
}));

// ---------- 5. Settlement ticket: engine quote authoritative ----------
const cashBefore = st().finance.cashCents;
const settle1 = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
  rateCents: 1_000_000,
  units: 1_000,
  fuelCents: 1000,
  laborCents: 500,
});
log('RECORD_WITH_EVIDENCE_AND_FAKE_PRICE', {
  code: settle1.code,
  data: settle1.data,
  cashDelta: st().finance.cashCents - cashBefore,
  postings: customWorkPostings(),
  ancillarySeam: st().extendedSystems?.ancillary,
});

// Same-day replay from the same work evidence and a different phase (afternoon).
const beforeRepeatAfternoon = st().finance.cashCents;
patch((s) => ({ ...s, clock: clockAtTick(1) }));
const settle2 = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
});
log('RECORD_SAME_EVIDENCE_AFTERNOON', {
  code: settle2.code,
  data: settle2.data,
  cashDelta: st().finance.cashCents - beforeRepeatAfternoon,
});

// Same-day third phase (evening) — is one harvest order payable once per phase?
const beforeRepeatEvening = st().finance.cashCents;
patch((s) => ({ ...s, clock: clockAtTick(2) }));
const settle3 = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
});
log('RECORD_SAME_EVIDENCE_EVENING', {
  code: settle3.code,
  data: settle3.data,
  cashDelta: st().finance.cashCents - beforeRepeatEvening,
  seasonIncomeCents: st().extendedSystems?.ancillary?.incomeCents,
});

// Next day replay must be refused.
patch((s) => ({ ...s, clock: clockAtTick(4) }));
const settleNextDay = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST',
});
log('RECORD_NEXT_DAY_REPLAY', { code: settleNextDay.code, data: settleNextDay.data });

// Add a second completed harvest order so the late-job and cap probes have fresh evidence.
patch((s) => ({
  ...s,
  workOrders: [
    ...s.workOrders,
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

// ---------- 6. Late liability and standing ----------
const beforeLate = { cash: st().finance.cashCents, ...standingSnapshot() };
const late = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-2',
  daysLate: 3,
  completed: true,
  clientId: 'neighbour:neighbour-hansen',
});
log('RECORD_LATE_JOB', {
  code: late.code,
  data: late.data,
  cashDelta: st().finance.cashCents - beforeLate.cash,
  standingBefore: beforeLate,
  standingAfter: standingSnapshot(),
  postings: customWorkPostings().slice(-2),
});

const lateNoNeighbour = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-2',
  daysLate: 3,
  clientId: 'nobody',
});
log('RECORD_LATE_UNKNOWN_NEIGHBOUR', { code: lateNoNeighbour.code, data: lateNoNeighbour.data });

// ---------- 7. Wage-only cap path ----------
const beforeWage = st().finance.cashCents;
const wage = await call('record_ancillary_income', { offFarmHours: 8, wageCentsPerHour: 2500 });
log('RECORD_WAGE_ONLY', {
  code: wage.code,
  data: wage.data,
  cashDelta: st().finance.cashCents - beforeWage,
});
const wageOverHours = await call('record_ancillary_income', { offFarmHours: 20, wageCentsPerHour: 2500 });
log('RECORD_WAGE_OVER_OWNER_HOURS', { code: wageOverHours.code, data: wageOverHours.data });

// ---------- 8. accept_custom_job neighbour path ----------
const offers = ((await call('quote_custom_job', {})).data as any).offers ?? [];
const tillOffer = offers.find((o: any) => o.service === 'custom_tillage' && o.source === 'neighbour');
const beforeAccept = { cash: st().finance.cashCents, ...standingSnapshot(), orders: st().workOrders.length };
const accepted = await call('accept_custom_job', { offerId: tillOffer?.offerId });
log('ACCEPT_CUSTOM_JOB_TILLAGE', {
  offerId: tillOffer?.offerId,
  code: accepted.code,
  data: accepted.data,
  cashDelta: st().finance.cashCents - beforeAccept.cash,
  standingBefore: beforeAccept,
  standingAfter: standingSnapshot(),
  workOrdersAdded: st().workOrders.length - beforeAccept.orders,
  acceptedList: st().extendedSystems?.customJobMarket?.acceptedOfferIds,
});
const acceptedAgain = await call('accept_custom_job', { offerId: tillOffer?.offerId });
log('ACCEPT_SAME_JOB_TWICE', { code: acceptedAgain.code, data: acceptedAgain.data });

// ---------- 9. Cap exhaustion + dominance guard ----------
const beforeCap = st().extendedSystems?.ancillary?.incomeCents ?? 0;
const overCap = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-2',
  offFarmHours: 12,
  wageCentsPerHour: 500_000,
});
log('CAP_DOMINANCE_ATTEMPT', {
  code: overCap.code,
  data: overCap.data,
  seasonBefore: beforeCap,
  seasonAfter: st().extendedSystems?.ancillary?.incomeCents,
  dominanceNotices: (st().notices ?? []).filter((n: any) => n.code === 'ANCILLARY_DOMINANCE').map((n: any) => ({ id: n.id, message: n.message })),
});


// ---------- 11. Offer cap (8 per year) and harvest-maturity gate ----------
const capPosts: { offerId: string; code: string }[] = [];
for (let i = 0; i < 6; i += 1) {
  const res = await call('post_custom_offer', { offerId: `cap-${i}`, rateCents: 4000, units: 1 });
  capPosts.push({ offerId: `cap-${i}`, code: res.code });
}
log('OFFER_YEAR_CAP', {
  capPosts,
  postedThisYear: st().programsState?.funds?.custom_offers_posted_0,
  max: 8,
});

const harvestOffer = offers.find((o: any) => o.service === 'custom_harvest' && o.source === 'neighbour');
const harvestAccept = await call('accept_custom_job', { offerId: harvestOffer?.offerId });
log('ACCEPT_CUSTOM_HARVEST_NO_STANDING_CROP', {
  offerId: harvestOffer?.offerId,
  code: harvestAccept.code,
  data: harvestAccept.data,
});

// ---------- 12. Season cap clamp at settlement ----------
const seasonBeforeClamp = st().extendedSystems?.ancillary ?? null;
patch((s) => ({
  ...s,
  clock: clockAtTick(2 * 4 + 1),
  extendedSystems: {
    ...s.extendedSystems,
    ancillary: {
      incomeCents: 3_999_000,
      capYearIndex: 0,
      capDay: 2,
      capPhase: 'morning',
      recordedThisPhaseCents: 0,
    },
  },
}));
patch((s) => ({
  ...s,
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
const clamp = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-3',
});
log('SEASON_CAP_CLAMP', {
  seasonBeforeClamp,
  code: clamp.code,
  data: clamp.data,
  seasonAfter: st().extendedSystems?.ancillary?.incomeCents,
  remainingSeason: 4_000_000 - (st().extendedSystems?.ancillary?.incomeCents ?? 0),
});
patch((s) => ({ ...s, clock: clockAtTick(9) }));
const afterClamp = await call('record_ancillary_income', {
  offerId: 'probe-offer',
  workOrderId: 'WO-PROBE-HARVEST-3',
});
log('SEASON_CAP_EXHAUSTED', { code: afterClamp.code, data: afterClamp.data });

// ---------- 10. End state summary ----------
log('END_STATE', {
  clock: st().clock,
  seasonAncillaryIncomeCents: st().extendedSystems?.ancillary?.incomeCents,
  seasonCapCents: 4_000_000,
  cashCents: st().finance.cashCents,
  totalCustomWorkPostings: customWorkPostings().length,
  customWorkAccountBalanceCents: accountBalanceCents(st().ledger, 'custom_work'),
  lossesAccountBalanceCents: accountBalanceCents(st().ledger, 'losses'),
  contractorStanding: st().reputation?.counterparties?.contractor?.score ?? null,
  neighbourOrchardStanding: (st().neighbours ?? []).find((n: any) => n.id === 'neighbour-orchard')?.standing ?? null,
  acceptedOffers: st().extendedSystems?.customJobMarket?.acceptedOfferIds ?? [],
});
