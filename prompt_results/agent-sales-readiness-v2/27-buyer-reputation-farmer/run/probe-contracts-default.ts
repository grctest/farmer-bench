/**
 * Fixed-seed (seed 1) dispatcher probe for the contract/default half of the
 * buyer-reputation lens: forward delivery pricing, shortfall terms, deferred
 * pay collection, and whether a buyer default or blacklist is reachable
 * through the public tool surface.
 *
 * Documented preconditions: one corn lot is injected into inventory at day 1
 * so a forward delivery can settle; all ticks are real phase ticks.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-contracts-default.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { COUNTERPARTY } from '../../../../src/farmbench/engine/reputation.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../../../src/farmbench/engine/buyer-standing.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `probe2-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};

const dryHarvestLot = {
  id: 'L-REP-CORN',
  productId: 'corn',
  quantity: 20000,
  unit: 'bu',
  valueCents: 9200000,
  moisturePct: 14.0,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 20000,
  },
};

const wetHarvestLot = { ...dryHarvestLot, id: 'L-REP-CORN-WET', moisturePct: 16.5 };

async function freshArm(options: {
  score: number;
  withLot: boolean;
  lot?: typeof dryHarvestLot;
}) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick(0),
      ...(options.withLot
        ? {
            inventory: [
              ...session.run.state.inventory,
              options.lot ?? dryHarvestLot,
            ],
          }
        : {}),
      reputation: {
        counterparties: {
          ...(session.run.state.reputation?.counterparties ?? {}),
          [COUNTERPARTY.elevator]: {
            ...(session.run.state.reputation?.counterparties?.[
              COUNTERPARTY.elevator
            ] ?? {}),
            score: options.score,
          },
        },
      },
    },
  } as typeof session.run;
  return session;
}

/** Advance real phase ticks until we reach the target day/phase, then tick it. */
function tickAt(session: Session, targetDay: number, targetPhase: string) {
  for (let n = 0; n < 40; n += 1) {
    const clock = stateOf(session).clock;
    if (clock.day === targetDay && clock.phase === targetPhase) {
      tick(session);
      return;
    }
    tick(session);
  }
}

function contractRows(session: Session): any[] {
  return stateOf(session).market?.contracts ?? [];
}

// ---- A. Forward delivery: does buyer reputation change paid cash?
async function forwardDeliveryArm(score: number) {
  const session = await freshArm({ score, withLot: true });
  const signed = await call(session, 'sign_marketing_contract', {
    crop: 'corn',
    buyer: 'spot_elevator',
    qty: 1000,
    deliveryDay: 3,
    deliverySlot: 'morning',
    type: 'forward',
  });
  const cashBefore = stateOf(session).finance.cashCents;
  tickAt(session, 3, 'morning');
  const contract = contractRows(session)[0] ?? null;
  const settlement = await call(session, 'get_contract_settlement', {});
  const terms = await call(session, 'get_contract_terms', {});
  return {
    score,
    signedCode: signed.code,
    signedPriceCentsPerUnit: signed.data?.priceCentsPerUnit ?? null,
    standingAtSigning: getBuyerStanding(stateOf(session), 'spot_elevator'),
    contractAfterDue: contract,
    settlementRows: settlement.data?.settlements ?? null,
    termsContracts: terms.data?.contracts ?? null,
    cashDelta: stateOf(session).finance.cashCents - cashBefore,
    reputationAfter:
      stateOf(session).reputation?.counterparties?.[COUNTERPARTY.elevator] ??
      null,
  };
}
const forward50 = await forwardDeliveryArm(50);
const forward100 = await forwardDeliveryArm(100);
console.log(
  'FORWARD_DELIVERY',
  JSON.stringify({
    at50: {
      signedCode: forward50.signedCode,
      signedPriceCentsPerUnit: forward50.signedPriceCentsPerUnit,
      status: forward50.contractAfterDue?.status,
      deliveredQuantity: forward50.contractAfterDue?.deliveredQuantity,
      settlementCents: forward50.contractAfterDue?.settlementCents,
      cashDelta: forward50.cashDelta,
    },
    at100: {
      signedCode: forward100.signedCode,
      signedPriceCentsPerUnit: forward100.signedPriceCentsPerUnit,
      status: forward100.contractAfterDue?.status,
      deliveredQuantity: forward100.contractAfterDue?.deliveredQuantity,
      settlementCents: forward100.contractAfterDue?.settlementCents,
      cashDelta: forward100.cashDelta,
    },
  }),
);

// ---- B. Forward shortfall: does terms multiplier price the seller penalty?
async function shortfallArm(score: number) {
  const session = await freshArm({ score, withLot: false });
  const signed = await call(session, 'sign_marketing_contract', {
    crop: 'corn',
    buyer: 'spot_elevator',
    qty: 1000,
    deliveryDay: 3,
    deliverySlot: 'morning',
    type: 'forward',
  });
  const cashBefore = stateOf(session).finance.cashCents;
  tickAt(session, 3, 'morning');
  const contract = contractRows(session)[0] ?? null;
  const notices = stateOf(session).notices.filter(
    (notice: any) => notice.code === 'CONTRACT_DEFAULT',
  );
  return {
    score,
    signedCode: signed.code,
    status: contract?.status,
    shortfallQuantity: contract?.shortfallQuantity,
    settlementCents: contract?.settlementCents,
    buybackCents: contract?.buybackCents ?? null,
    cashDelta: stateOf(session).finance.cashCents - cashBefore,
    defaultNotices: notices.map((notice: any) => notice.message),
    buyerRepAfter:
      stateOf(session).reputation?.counterparties?.[COUNTERPARTY.elevator]
        ?.score ?? null,
    buyerBlacklisted:
      stateOf(session).extendedSystems?.marketSalePaths?.blacklistedBuyers ??
      null,
  };
}
const short50 = await shortfallArm(50);
const short100 = await shortfallArm(100);
console.log(
  'FORWARD_SHORTFALL',
  JSON.stringify({ at50: short50, at100: short100 }),
);

// ---- C. Deferred pay: receivable booked, collected, no buyer default.
const deferred = await freshArm({ score: 50, withLot: true });
const deferredSigned = await call(deferred, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  qty: 1000,
  deliveryDay: 3,
  deliverySlot: 'morning',
  type: 'deferred_pay',
  paymentDay: 6,
});
const cashBeforeDeferred = stateOf(deferred).finance.cashCents;
tickAt(deferred, 3, 'morning');
const afterDelivery = contractRows(deferred)[0] ?? null;
tickAt(deferred, 6, 'evening');
const afterPayment = contractRows(deferred)[0] ?? null;
const standingAfterPayment = await call(deferred, 'get_market_standing', {});
const repAfterDeferred = await call(deferred, 'get_reputation', {
  counterpartyId: 'elevator',
});
console.log(
  'DEFERRED_PAY',
  JSON.stringify({
    signedCode: deferredSigned.code,
    afterDelivery: {
      status: afterDelivery?.status,
      receivableCents: afterDelivery?.receivableCents,
      settlementCents: afterDelivery?.settlementCents,
    },
    afterPayment: {
      status: afterPayment?.status,
      receivableCents: afterPayment?.receivableCents,
      settlementCents: afterPayment?.settlementCents,
    },
    cashDelta: stateOf(deferred).finance.cashCents - cashBeforeDeferred,
    marketStanding: standingAfterPayment.data,
    buyerRepScore: repAfterDeferred.data?.score,
    buyerDefaultMarkers: (stateOf(deferred).programsState?.applications ?? [])
      .filter((entry: string) => entry.startsWith('buyer_default:')),
  }),
);

// ---- D. Can the public surface create a buyer default or blacklist?
tickAt(deferred, 7, 'morning');
const appeal = await call(deferred, 'appeal_contract_default', {
  buyer: 'spot_elevator',
  evidence: 'probe',
});
console.log(
  'BUYER_DEFAULT_REACHABILITY',
  JSON.stringify({
    appealWithoutBlacklist: { code: appeal.code, data: appeal.data },
    blacklistedAtEnd:
      stateOf(deferred).extendedSystems?.marketSalePaths?.blacklistedBuyers ??
      [],
    defaultsAtEnd:
      stateOf(deferred).extendedSystems?.marketSalePaths?.defaults ?? 0,
  }),
);

// ---- E. Can a delivery-standing collapse alone blacklist the buyer?
const collapsed = await freshArm({ score: 50, withLot: false });
collapsed.run = {
  ...collapsed.run,
  state: {
    ...stateOf(collapsed),
    extendedSystems: {
      ...stateOf(collapsed).extendedSystems,
      marketSalePaths: {
        contracts: 0,
        counterpartyStanding: { spot_elevator: 0 },
      },
    },
  },
} as typeof collapsed.run;
const collapsedStanding = getBuyerStanding(
  stateOf(collapsed),
  'spot_elevator',
);
const collapsedBlock = buyerStandingBlock(stateOf(collapsed), 'spot_elevator');
console.log(
  'COLLAPSED_DELIVERY_STANDING',
  JSON.stringify({
    standing: collapsedStanding,
    buyerStandingBlock: collapsedBlock,
  }),
);

// ---- F. Wet-lot forward delivery: does scale shrink break the invariant?
const wet = await freshArm({ score: 50, withLot: true, lot: wetHarvestLot });
const wetSigned = await call(wet, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  qty: 1000,
  deliveryDay: 3,
  deliverySlot: 'morning',
  type: 'forward',
});
let wetDelivery: unknown = 'no-tick';
try {
  tickAt(wet, 3, 'morning');
  const afterSettle = contractRows(wet)[0] ?? null;
  // The invariant is evaluated on the following tick.
  tick(wet);
  wetDelivery = { afterSettle, crashed: false };
} catch (error) {
  wetDelivery = {
    threw: String(error),
    contract: contractRows(wet)[0] ?? null,
  };
}
console.log(
  'WET_LOT_FORWARD_DELIVERY',
  JSON.stringify({ signedCode: wetSigned.code, wetDelivery }),
);

