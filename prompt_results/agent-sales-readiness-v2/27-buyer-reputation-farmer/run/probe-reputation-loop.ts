/**
 * Fixed-seed (seed 1) dispatcher probe for the buyer-reputation lens:
 * observation -> reputation state -> price effect -> terms effect ->
 * default recording -> blacklist.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-reputation-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  COUNTERPARTY,
  DEFAULT_REPUTATION_SCORE,
  recordDefaultReputation,
  reputationBand,
  reputationPriceMultiplier,
  reputationTermsMultiplier,
} from '../../../../src/farmbench/engine/reputation.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../../../src/farmbench/engine/buyer-standing.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;

function salesSliceOf(observation: any) {
  const sales = observation?.sales;
  return {
    hasSales: sales !== undefined,
    salesKeys: sales === undefined ? [] : Object.keys(sales).sort(),
    salesChars: sales === undefined ? 0 : JSON.stringify(sales).length,
    buyerStanding: sales?.buyerStanding ?? null,
    contracts: sales?.contracts ?? null,
  };
}

// ---- 1. Orientation on a fresh seed-1 run.
const run = await createRun({ seed: '1' });
const session = createSession(run);
const obs1: any = (await call(session, 'get_observation', {})).data;
console.log(
  'OBS_DAY1',
  JSON.stringify({
    day: stateOf(session).clock.day,
    phase: stateOf(session).clock.phase,
    ...salesSliceOf(obs1),
    topLevelReputation: obs1?.reputation ?? null,
  }),
);

const repTool = await call(session, 'get_reputation', {});
const standingTool = await call(session, 'get_standing', {});
const marketStandingTool = await call(session, 'get_market_standing', {});
console.log(
  'READ_TOOLS',
  JSON.stringify({
    get_reputation_code: repTool.code,
    get_reputation_data: repTool.code === 'OK' ? undefined : repTool.data,
    counterparties:
      repTool.data?.counterparties?.length ?? null,
    elevatorRecord:
      repTool.data?.counterparties?.find(
        (row: any) => row.id === COUNTERPARTY.elevator,
      ) ?? null,
    get_standing_reputation_rows:
      standingTool.data?.reputation?.length ?? null,
    get_standing_reputation_elevator:
      standingTool.data?.reputation?.find(
        (row: any) => row.id === COUNTERPARTY.elevator,
      ) ?? null,
    get_market_standing: marketStandingTool.data ?? null,
  }),
);

// ---- 2. Orientation with realistic saleable inventory (the slice budget path).
const harvestLot = {
  id: 'L-REP-CORN',
  productId: 'corn',
  quantity: 10000,
  unit: 'bu',
  valueCents: 4600000,
  moisturePct: 15.5,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
  harvestReport: {
    fieldId: 'F-001',
    cropId: 'corn',
    harvestYearIndex: 0,
    day: 1,
    yieldBu: 10000,
  },
};
session.run = {
  ...session.run,
  state: {
    ...stateOf(session),
    inventory: [...stateOf(session).inventory, harvestLot],
    clock: clockAtTick((1 - 1) * 4 + 2),
  },
} as typeof session.run;
const obs2: any = (await call(session, 'get_observation', {})).data;
console.log(
  'OBS_WITH_LOT',
  JSON.stringify({
    day: stateOf(session).clock.day,
    phase: stateOf(session).clock.phase,
    ...salesSliceOf(obs2),
  }),
);

// ---- 3. Price effect: static helper and live sell_spot with three scores.
console.log(
  'MULTIPLIERS',
  JSON.stringify(
    [0, 25, 50, 75, 100].map((score) => ({
      score,
      band: reputationBand(score),
      price: reputationPriceMultiplier(score),
      terms: reputationTermsMultiplier(score),
    })),
  ),
);

async function saleAtScore(score: number | null) {
  const base = await createRun({ seed: '1' });
  const s = createSession(base);
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: clockAtTick((1 - 1) * 4 + 2),
      inventory: [...s.run.state.inventory, harvestLot],
    },
  } as typeof s.run;
  if (score !== null) {
    s.run = {
      ...s.run,
      state: {
        ...stateOf(s),
        reputation: {
          counterparties: {
            ...(stateOf(s).reputation?.counterparties ?? {}),
            [COUNTERPARTY.elevator]: {
              ...(stateOf(s).reputation?.counterparties?.[
                COUNTERPARTY.elevator
              ] ?? {}),
              score,
            },
          },
        },
      },
    } as typeof s.run;
  }
  const cashBefore = stateOf(s).finance.cashCents;
  const res = await call(s, 'sell_spot', {
    crop: 'corn',
    lotId: 'L-REP-CORN',
    quantity: 5000,
  });
  return {
    score,
    standing: getBuyerStanding(stateOf(s), COUNTERPARTY.elevator),
    code: res.code,
    priceCentsPerUnit: res.data?.priceCentsPerUnit ?? null,
    effectivePriceCentsPerUnit: res.data?.effectivePriceCentsPerUnit ?? null,
    paidQuantity: res.data?.paidQuantity ?? null,
    grossRevenueCents: res.data?.grossRevenueCents ?? null,
    revenueCents: res.data?.revenueCents ?? null,
    dryingFeeCents: res.data?.dryingFeeCents ?? null,
    grade: res.data?.grade ?? null,
    cashDelta:
      res.code === 'OK' ? stateOf(s).finance.cashCents - cashBefore : 0,
    elevationAfter:
      stateOf(s).reputation?.counterparties?.[COUNTERPARTY.elevator] ?? null,
  };
}

const priceAt50 = await saleAtScore(50);
const priceAt100 = await saleAtScore(100);
const priceAt25 = await saleAtScore(25);
const priceAt75 = await saleAtScore(75);
const priceAt0 = await saleAtScore(0);
console.log(
  'PRICE_EFFECT',
  JSON.stringify({ priceAt25, priceAt50, priceAt75, priceAt100, priceAt0 }),
);

// ---- 4. Caller-supplied price rejection.
const priceForge = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-REP-CORN',
  quantity: 100,
  priceCentsPerUnit: 99999,
});
console.log(
  'CALLER_PRICE',
  JSON.stringify({
    code: priceForge.code,
    data: priceForge.data,
  }),
);

// ---- 5. Reputation mutation from a real sale (before/after, same session).
const beforeSale =
  (await call(session, 'get_reputation', { counterpartyId: 'elevator' })).data;
const sale = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-REP-CORN',
  quantity: 2000,
});
const afterSale =
  (await call(session, 'get_reputation', { counterpartyId: 'elevator' })).data;
console.log(
  'SALE_MUTATES_SCORE',
  JSON.stringify({
    saleCode: sale.code,
    before: {
      score: beforeSale?.score,
      band: beforeSale?.band,
      defaults: beforeSale?.defaults,
      lastReason: beforeSale?.lastReason,
    },
    after: {
      score: afterSale?.score,
      band: afterSale?.band,
      defaults: afterSale?.defaults,
      lastReason: afterSale?.lastReason,
    },
  }),
);

// ---- 6. recordDefaultReputation -> band -> buyerStandingBlock -> sell_spot.
function applyDefaults(scoreStart: number, count: number) {
  let state = stateOf(session);
  state = {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [COUNTERPARTY.elevator]: {
          ...(state.reputation?.counterparties?.[COUNTERPARTY.elevator] ?? {}),
          score: scoreStart,
        },
      },
    },
  };
  const steps: any[] = [];
  for (let n = 0; n < count; n += 1) {
    state = recordDefaultReputation(state, COUNTERPARTY.elevator, 50_000);
    steps.push(state.reputation.counterparties[COUNTERPARTY.elevator].score);
  }
  return { state, steps };
}

const twoDefaults = applyDefaults(DEFAULT_REPUTATION_SCORE, 2);
session.run = { ...session.run, state: twoDefaults.state } as typeof session.run;
const block = buyerStandingBlock(stateOf(session), COUNTERPARTY.elevator);
const standingAfterDefaults = getBuyerStanding(
  stateOf(session),
  COUNTERPARTY.elevator,
);
const blockedSale = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-REP-CORN',
  quantity: 100,
});
console.log(
  'DEFAULTS_AND_BLACKLIST',
  JSON.stringify({
    scoreSteps: twoDefaults.steps,
    standing: standingAfterDefaults,
    buyerStandingBlock: block,
    blacklistedBuyersPersisted:
      stateOf(session).extendedSystems?.marketSalePaths?.blacklistedBuyers ??
      null,
    sellSpotCode: blockedSale.code,
    sellSpotData: blockedSale.data,
  }),
);

// ---- 7. One default only: is the buyer blocked yet?
const oneDefault = applyDefaults(DEFAULT_REPUTATION_SCORE, 1);
session.run = { ...session.run, state: oneDefault.state } as typeof session.run;
const oneBlock = buyerStandingBlock(stateOf(session), COUNTERPARTY.elevator);
const oneStanding = getBuyerStanding(stateOf(session), COUNTERPARTY.elevator);
const oneSale = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-REP-CORN',
  quantity: 100,
});
console.log(
  'ONE_DEFAULT',
  JSON.stringify({
    scoreAfterOne: oneDefault.steps[0],
    standing: oneStanding,
    buyerStandingBlock: oneBlock,
    sellSpotCode: oneSale.code,
  }),
);

// ---- 8. How the persisted blacklist list gates sign_marketing_contract.
const blacklistState = {
  ...stateOf(session),
  reputation: {
    counterparties: {
      ...(stateOf(session).reputation?.counterparties ?? {}),
      [COUNTERPARTY.elevator]: {
        ...(stateOf(session).reputation?.counterparties?.[
          COUNTERPARTY.elevator
        ] ?? {}),
        score: 50,
      },
    },
  },
  extendedSystems: {
    ...stateOf(session).extendedSystems,
    marketSalePaths: {
      ...(stateOf(session).extendedSystems?.marketSalePaths ?? {
        contracts: 0,
      }),
      blacklistedBuyers: ['spot_elevator'],
    },
  },
};
session.run = { ...session.run, state: blacklistState } as typeof session.run;
const listedSale = await call(session, 'sell_spot', {
  crop: 'corn',
  lotId: 'L-REP-CORN',
  quantity: 100,
});
const listedContract = await call(session, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  quantity: 1000,
  deliveryDay: 10,
  type: 'forward',
});
console.log(
  'PERSISTED_BLACKLIST',
  JSON.stringify({
    sellSpot: { code: listedSale.code, data: listedSale.data },
    signContract: { code: listedContract.code, data: listedContract.data },
  }),
);
