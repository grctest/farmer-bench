/**
 * Fixed-seed (seed '1') probe for the contract-default and appeal seam.
 * Run: bun prompt_results/agent-sales-readiness-v2/35-contract-default-appeal-farmer/run/probe-default-appeal.ts
 */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import {
  settleDueForwardContracts,
  buyerDefaultKey,
  BUYER_DEFAULT_HAIRCUT_PCT,
  BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
  BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
} from '/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts';
import { clockAtTick } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { getBuyerStanding, buyerStandingBlock } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';
import { getCounterpartyReputation } from '/workspace/farmer-bench/src/farmbench/engine/reputation.ts';
import { buildSalesObservationSlices } from '/workspace/farmer-bench/src/farmbench/engine/observe-views.ts';

const out: Record<string, unknown> = {};
const log = (label: string, value: unknown) => {
  console.log(`\n### ${label}`);
  console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
};

const run = await createRun({ seed: '1' });
const buyer = 'spot_elevator';
const PHASE = ['morning', 'afternoon', 'evening', 'night'] as const;
const at = (day: number, phase: (typeof PHASE)[number]) => clockAtTick((day - 1) * 4 + PHASE.indexOf(phase));

// ---------- A. Orientation ----------
const session = createSession(run);
const standing0 = await invokeTool(session, 'get_market_standing', {});
log('A1 get_market_standing (opening)', standing0.data);
out.openingStanding = standing0.data;

const obs0 = buildSalesObservationSlices(run.state, true);
log('A2 observation slices (budgeted) opening keys', Object.keys(obs0 ?? {}));
out.observationOpeningKeys = Object.keys(obs0 ?? {});

// ---------- B. Sign a deferred_pay contract through the public tool ----------
const signed = await invokeTool(session, 'sign_marketing_contract', {
  crop: 'corn', buyer, quantity: 100, deliveryDay: 10,
  deliverySlot: 'morning', paymentDay: 20, type: 'deferred_pay',
});
const contractId = (signed.data as any)?.id as string;
log('B1 sign_marketing_contract deferred_pay', { code: signed.code, contractId });
out.signCode = signed.code;

const forged = await invokeTool(createSession(run), 'sign_marketing_contract', {
  crop: 'corn', buyer, quantity: 10, deliveryDay: 10,
  deliverySlot: 'morning', type: 'forward', priceCents: 9999,
});
log('B2 caller-supplied price rejected', { code: forged.code, data: forged.data });
out.callerPriceCode = forged.code;

let state = {
  ...session.run.state,
  inventory: [...session.run.state.inventory, { id: 'L-PROBE-CORN', productId: 'corn', quantity: 100, unit: 'bu', valueCents: 50000 } as any],
  clock: at(10, 'morning'),
};
state = settleDueForwardContracts(state, state.clock, run.catalog.grainHandling);
const delivered = (state.market?.contracts ?? []).find((c: any) => c.id === contractId) as any;
log('B3 delivery day 10 morning', { status: delivered?.status, receivableCents: delivered?.receivableCents, settlementCents: delivered?.settlementCents });
out.receivableCents = delivered?.receivableCents;

const cashPre = state.finance.cashCents;
let paid = { ...state, clock: at(20, 'evening') };
paid = settleDueForwardContracts(paid, paid.clock, run.catalog.grainHandling);
const settled = (paid.market?.contracts ?? []).find((c: any) => c.id === contractId) as any;
log('B4 payment day 20 evening — LIVE FLOW (no marker)', {
  cashDelta: paid.finance.cashCents - cashPre,
  expectedReceivable: delivered?.receivableCents,
  status: settled?.status,
  marketSalePaths: paid.extendedSystems?.marketSalePaths ?? null,
  buyerDefaultMarkers: (paid.programsState?.applications ?? []).filter((a: string) => a.startsWith('buyer_default:')),
});
out.liveFlowCashDelta = paid.finance.cashCents - cashPre;

// ---------- C. 365-day contract walk: does a default ever occur? ----------
let walk = paid;
let defaultsMax = 0;
let markersEver = 0;
let blacklistEver = 0;
for (let day = 1; day <= 365; day++) {
  for (const phase of ['morning', 'afternoon', 'evening'] as const) {
    walk = { ...walk, clock: at(day, phase) };
    walk = settleDueForwardContracts(walk, walk.clock, run.catalog.grainHandling);
    defaultsMax = Math.max(defaultsMax, walk.extendedSystems?.marketSalePaths?.defaults ?? 0);
    markersEver += (walk.programsState?.applications ?? []).filter((a: string) => a.startsWith('buyer_default:')).length;
    blacklistEver += walk.extendedSystems?.marketSalePaths?.blacklistedBuyers?.length ?? 0;
  }
}
log('C1 365-day settlement walk', {
  finalStatus: (walk.market?.contracts ?? []).find((c: any) => c.id === contractId)?.status,
  defaultsMax, markersEver, blacklistEver,
});
out.seasonDefaultsMax = defaultsMax;
out.seasonMarkersEver = markersEver;

// ---------- D. Crafted marker (no live writer exists) ----------
let defState = {
  ...state,
  clock: at(20, 'evening'),
  programsState: { applications: [buyerDefaultKey(contractId)], funds: {} },
};
const cashBeforeDefault = defState.finance.cashCents;
defState = settleDueForwardContracts(defState, defState.clock, run.catalog.grainHandling);
const defContract = (defState.market?.contracts ?? []).find((c: any) => c.id === contractId) as any;
log('D1 payment day with crafted buyer_default marker', {
  haircutPct: BUYER_DEFAULT_HAIRCUT_PCT,
  collectionDelayDays: BUYER_DEFAULT_COLLECTION_DELAY_DAYS,
  collectionRecoveryPct: BUYER_DEFAULT_COLLECTION_RECOVERY_PCT,
  cashDelta: defState.finance.cashCents - cashBeforeDefault,
  acceptedReceivable: delivered?.receivableCents,
  status: defContract?.status,
  marketSalePaths: defState.extendedSystems?.marketSalePaths,
  standing: getBuyerStanding(defState, buyer),
  reputation: getCounterpartyReputation(defState, buyer),
  notices: defState.notices.slice(paid.notices.length).map((n: any) => n.code),
  scheduledCollections: defState.scheduled.filter((s: any) => s.kind === 'collection'),
});
out.defaultCashDelta = defState.finance.cashCents - cashBeforeDefault;
out.defaultStanding = getBuyerStanding(defState, buyer);
out.defaultReputation = getCounterpartyReputation(defState, buyer);

// ---------- E. Blacklist is supposed to gate future offers ----------
const blockedSign = await invokeTool(createSession({ ...run, state: defState }), 'sign_marketing_contract', {
  crop: 'corn', buyer, quantity: 10, deliveryDay: 40, deliverySlot: 'morning', type: 'forward',
});
log('E1 sign while blacklisted', { code: blockedSign.code, data: blockedSign.data });
out.blacklistedSignCode = blockedSign.code;

// ---------- F. Appeal gate ----------
const noEvidenceSchema = await invokeTool(createSession({ ...run, state: { ...defState, clock: at(21, 'morning') } }), 'appeal_contract_default', { buyer });
log('F1 appeal without evidence (schema)', { code: noEvidenceSchema.code, data: noEvidenceSchema.data });

let granted: any = null;
let denied: any = null;
for (let day = 21; day <= 60 && (!granted || !denied); day++) {
  const s = createSession({ ...run, state: { ...defState, clock: at(day, 'morning') } });
  const res = await invokeTool(s, 'appeal_contract_default', { buyer, evidence: `buyer defaulted on ${contractId}` });
  if (res.code === 'OK' && (res.data as any).granted === true && granted === null) granted = { day, res, s };
  if (res.code === 'OK' && (res.data as any).granted === false && denied === null) denied = { day, res, s };
}
log('F2 appeal with marker — first DENIED day', denied?.day);
log('F2 appeal with marker — first GRANTED day', granted?.day);
log('F2 denied data', denied?.res.data);
log('F2 granted data', granted?.res.data);
out.appealDeniedDay = denied?.day;
out.appealGrantedDay = granted?.day;

if (granted) {
  const gs = granted.s.run.state;
  log('G1 state after GRANTED appeal', {
    cashDeltaVsPreAppeal: gs.finance.cashCents - defState.finance.cashCents,
    blacklistedBuyers: gs.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    markersLeft: (gs.programsState?.applications ?? []).filter((a: string) => a.startsWith('buyer_default:')),
    standing: getBuyerStanding(gs, buyer),
    reputation: getCounterpartyReputation(gs, buyer),
  });
  out.afterGrantStanding = getBuyerStanding(gs, buyer);
  out.afterGrantReputation = getCounterpartyReputation(gs, buyer);
  const resign = await invokeTool(createSession({ ...run, state: gs }), 'sign_marketing_contract', {
    crop: 'corn', buyer, quantity: 10, deliveryDay: 40, deliverySlot: 'morning', type: 'forward',
  });
  log('G2 re-sign after granted appeal', { code: resign.code });
  out.resignCode = resign.code;
}

// ---------- H. Band blacklist is not appealable ----------
const bandState = {
  ...run.state,
  clock: at(21, 'morning'),
  reputation: {
    ...run.state.reputation,
    counterparties: {
      ...(run.state.reputation?.counterparties ?? {}),
      band_buyer: { score: 10, defaults: 0, violations: 0, lastUpdateYearIndex: 0, lastUpdateDay: 1, lastReason: 'probe' },
    },
  },
  extendedSystems: {
    ...run.state.extendedSystems,
    marketSalePaths: { contracts: 0, defaults: 0, blacklistedBuyers: [], counterpartyStanding: {} },
  },
} as typeof run.state;
const bandBlock = buyerStandingBlock(bandState, 'band_buyer');
const bandAppeal = await invokeTool(createSession({ ...run, state: bandState }), 'appeal_contract_default', {
  buyer: 'band_buyer', evidence: 'please',
});
log('H1 band blacklist (score 10)', { block: bandBlock, appealCode: bandAppeal.code, appealData: bandAppeal.data });
out.bandAppealCode = bandAppeal.code;

// ---------- I. Observation slices: is the default surface budgeted in? ----------
const obsDefault = buildSalesObservationSlices(defState, true);
const obsDefaultUnbounded = buildSalesObservationSlices(defState, false);
log('I1 observation (budgeted) keys with a defaulted buyer', Object.keys(obsDefault ?? {}));
log('I2 observation (unbounded) contracts slice', (obsDefaultUnbounded as any)?.contracts ?? null);
out.observationDefaultKeys = Object.keys(obsDefault ?? {});
out.observationDefaultContractsPruned = (obsDefault as any)?.contracts === undefined;

// ---------- J. Reputation key alias for the elevator ----------
const aliasState = {
  ...run.state,
  reputation: {
    ...run.state.reputation,
    counterparties: {
      ...(run.state.reputation?.counterparties ?? {}),
      [buyer]: { score: 25, defaults: 1, violations: 0, lastUpdateYearIndex: 0, lastUpdateDay: 1, lastReason: 'forward contract defaulted' },
    },
  },
} as typeof run.state;
log('J1 default reputation written under spot_elevator key; standing read', {
  rawRecord: getCounterpartyReputation(aliasState, buyer),
  standing: getBuyerStanding(aliasState, buyer),
});
out.aliasReputationRead = getBuyerStanding(aliasState, buyer);

console.log('\n=== PROBE SUMMARY ===');
console.log(JSON.stringify(out, null, 2));
