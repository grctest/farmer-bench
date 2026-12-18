/**
 * Fixed-seed probe (seed '1') for the contract-default / appeal seam.
 * Not a test: a small scripted dispatcher + engine walk.
 */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { settleDueForwardContracts } from '/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts';
import { clockAtTick } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { getBuyerStanding } from '/workspace/farmer-bench/src/farmbench/engine/buyer-standing.ts';
import { getCounterpartyReputation, getReputationScore } from '/workspace/farmer-bench/src/farmbench/engine/reputation.ts';

const run = await createRun({ seed: '1' });
const clock = clockAtTick(6); // day 2, evening
const buyer = 'probe_elevator';
const contractId = 'C-PROBE1';
const marker = `buyer_default:${contractId}`;

const base = run.state;
const crafted = {
  ...base,
  clock,
  market: {
    ...(base.market as any),
    contracts: [
      ...((base.market as any)?.contracts ?? []),
      {
        id: contractId,
        type: 'deferred_pay',
        cropId: 'corn',
        buyer,
        quantity: 100,
        unit: 'bu',
        priceCentsPerUnit: 500,
        deliveryYearIndex: 0,
        deliveryDay: 1,
        deliverySlot: 'evening',
        paymentYearIndex: 0,
        paymentDay: 2,
        status: 'defaulted',
        deliveredQuantity: 60,
        shortfallQuantity: 40,
        settlementCents: 30_000,
        receivableCents: 30_000,
      },
    ],
  },
  programsState: {
    ...((base as any).programsState ?? { funds: {} }),
    applications: [...((base as any).programsState?.applications ?? []), marker],
  },
  extendedSystems: {
    ...base.extendedSystems,
    marketSalePaths: {
      contracts: 1,
      defaults: 0,
      blacklistedBuyers: [],
      counterpartyStanding: { [buyer]: 70 },
    },
  },
} as typeof base;

console.log('== BEFORE (crafted evening, day 2) ==');
console.log('cash', crafted.finance.cashCents);
console.log('standing', getBuyerStanding(crafted, buyer));
console.log('reputation', getCounterpartyReputation(crafted, buyer));

const after = settleDueForwardContracts(crafted, clock, run.catalog.grainHandling);
console.log('\n== AFTER deferred-payment settlement with buyer_default marker ==');
console.log('cash delta', after.finance.cashCents - crafted.finance.cashCents);
console.log('blacklistedBuyers', (after as any).extendedSystems?.marketSalePaths?.blacklistedBuyers);
console.log('counterpartyStanding', (after as any).extendedSystems?.marketSalePaths?.counterpartyStanding);
console.log('defaults counter', (after as any).extendedSystems?.marketSalePaths?.defaults);
console.log('reputation', getCounterpartyReputation(after, buyer));
console.log('new notices', after.notices.slice(crafted.notices.length).map((n) => n.code));

const session = createSession({ ...run, state: after });
const appeal = await invokeTool(session, 'appeal_contract_default', {
  buyer,
  evidence: 'buyer defaulted on C-PROBE1',
});
console.log('\n== APPEAL with evidence ==');
console.log('ok', appeal.ok, 'code', appeal.code);
console.log('data', JSON.stringify(appeal.data));
const appealed = session.run.state;
console.log('cash delta vs post-default', appealed.finance.cashCents - after.finance.cashCents);
console.log('blacklistedBuyers', (appealed as any).extendedSystems?.marketSalePaths?.blacklistedBuyers);
console.log('counterpartyStanding', (appealed as any).extendedSystems?.marketSalePaths?.counterpartyStanding);
console.log('reputation', getCounterpartyReputation(appealed, buyer));
console.log('markers left', ((appealed as any).programsState?.applications ?? []).filter((a: string) => a.startsWith('buyer_default:')));

// Second probe: no evidence -> APPEAL_DENIED on a freshly blacklisted buyer.
const buyer2 = 'probe_elevator_2';
const crafted2 = {
  ...after,
  extendedSystems: {
    ...after.extendedSystems,
    marketSalePaths: {
      ...((after as any).extendedSystems?.marketSalePaths ?? {}),
      blacklistedBuyers: [buyer2],
    },
  },
} as typeof after;
const session2 = createSession({ ...run, state: crafted2 });
const noEvidence = await invokeTool(session2, 'appeal_contract_default', { buyer: buyer2 });
console.log('\n== APPEAL without evidence ==');
console.log('ok', noEvidence.ok, 'code', noEvidence.code, JSON.stringify(noEvidence.data));

// Third probe: buyer2 has no marker of its own, but C-PROBE1's marker still exists -> granted?
const crossEvidence = await invokeTool(session2, 'appeal_contract_default', {
  buyer: buyer2,
  evidence: 'a different contract defaulted',
});
console.log('\n== APPEAL for buyer2 citing C-PROBE1 marker (cross-buyer evidence) ==');
console.log('ok', crossEvidence.ok, 'code', crossEvidence.code, JSON.stringify(crossEvidence.data));
