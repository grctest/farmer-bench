/**
 * Fixed-seed (seed 1) dispatcher probe for traceability -> sale acceptance,
 * price, residue outcome and the honey/farm-audit gate.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-sale-and-residue.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { residueTestOutcome } from '../../../../src/farmbench/engine/food-safety.ts';
import { traceabilityComplete } from '../../../../src/farmbench/engine/food-safety.ts';

type Session = ReturnType<typeof createSession>;
let callSeq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  callSeq += 1;
  return invokeTool(session, name, args, `probe-${callSeq}`);
}
const cashOf = (session: Session) =>
  (session.run.state as any).finance.cashCents as number;

async function fresh(extra?: { clockTick?: number }) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  if (extra?.clockTick !== undefined) {
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(extra.clockTick),
      },
    } as typeof session.run;
  }
  return session;
}

// ---- 1. residue outcome scan: untraceable lot with a foreign-matter failure.
const seed = '1';
let hit: string | null = null;
let traceableOutcome: unknown = null;
let untraceableOutcome: unknown = null;
for (let n = 0; n < 5000; n += 1) {
  const lotId = `L-SCAN-${n}`;
  const untraced = residueTestOutcome({
    seed,
    productId: 'eggs',
    lotId,
    clock: clockAtTick(0),
    withdrawalActive: false,
    traceable: false,
  });
  const traced = residueTestOutcome({
    seed,
    productId: 'eggs',
    lotId,
    clock: clockAtTick(0),
    withdrawalActive: false,
    traceable: true,
  });
  if (!untraced.passed && traced.passed) {
    hit = lotId;
    untraceableOutcome = untraced;
    traceableOutcome = traced;
    break;
  }
}
console.log(
  'RESIDUE_SCAN',
  JSON.stringify({ hit, untraceableOutcome, traceableOutcome }),
);

if (hit !== null) {
  for (const traced of [false, true]) {
    const session = await fresh();
    const lot = {
      id: hit,
      productId: 'eggs',
      quantity: 120,
      unit: 'egg',
      valueCents: 120 * 200,
      grade: 'A',
      ...(traced ? { origin: { herdId: 'H-PROBE', day: 1, yearIndex: 0 } } : {}),
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, lot],
      },
    } as typeof session.run;
    const cashBefore = cashOf(session);
    const result = await call(session, 'run_residue_test', {
      lotId: hit,
      testKind: 'foreign-matter',
    });
    console.log(
      `RESIDUE_TOOL traced=${traced}`,
      JSON.stringify({
        code: result.code,
        passed: (result.data as any)?.result?.passed,
        reason: (result.data as any)?.result?.reason,
        riskPct: (result.data as any)?.result?.riskPct,
        fineCents: (result.data as any)?.fineCents,
        feeCents: (result.data as any)?.feeCents,
        cashDelta: cashOf(session) - cashBefore,
      }),
    );
  }
}

// ---- 2. sale acceptance for a residue-tested product: eggs traced vs untraced.
for (const traced of [false, true]) {
  const session = await fresh();
  const lot = {
    id: `L-EGGS-${traced ? 'TRACED' : 'UNTRACED'}`,
    productId: 'eggs',
    quantity: 120,
    unit: 'egg',
    valueCents: 120 * 200,
    grade: 'A',
    ...(traced ? { origin: { herdId: 'H-PROBE', day: 1, yearIndex: 0 } } : {}),
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, lot],
    },
  } as typeof session.run;
  const cashBefore = cashOf(session);
  const result = await call(session, 'sell_product', {
    product: 'eggs',
    quantity: 10,
    lotId: lot.id,
  });
  console.log(
    `SELL_EGGS traced=${traced}`,
    JSON.stringify({
      code: result.code,
      reason: (result.data as any)?.reason,
      enablingTool: (result.data as any)?.enablingTool,
      revenueCents: (result.data as any)?.revenueCents,
      cashDelta: cashOf(session) - cashBefore,
    }),
  );
}

// ---- 3. grain sale price: traced vs untraced corn at the same engine quote.
for (const traced of [false, true]) {
  const session = await fresh({ clockTick: 2 }); // day 1 evening
  const lot = {
    id: `L-CORN-${traced ? 'TRACED' : 'UNTRACED'}`,
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500000,
    grade: 'US No. 1',
    moisturePct: 14,
    ...(traced ? { seedLotId: 'SL-PROBE-1' } : {}),
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [lot],
    },
  } as typeof session.run;
  const cashBefore = cashOf(session);
  const result = await call(session, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId: lot.id,
  });
  console.log(
    `SELL_SPOT traced=${traced}`,
    JSON.stringify({
      code: result.code,
      priceCentsPerUnit: (result.data as any)?.priceCentsPerUnit,
      revenueCents: (result.data as any)?.revenueCents,
      cashDelta: cashOf(session) - cashBefore,
    }),
  );
}

// ---- 3b. caller-supplied price is rejected on sell_spot.
{
  const session = await fresh({ clockTick: 2 });
  const lot = {
    id: 'L-CORN-CALLER-PRICE',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500000,
    grade: 'US No. 1',
    moisturePct: 14,
    seedLotId: 'SL-PROBE-1',
  };
  session.run = {
    ...session.run,
    state: { ...session.run.state, inventory: [lot] },
  } as typeof session.run;
  const result = await call(session, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId: lot.id,
    priceCentsPerUnit: 99999,
  });
  console.log(
    'SELL_SPOT_CALLER_PRICE',
    JSON.stringify({
      code: result.code,
      rejectionCode: (result.data as any)?.rejectionCode,
      ignoredArgs: (result.data as any)?.ignoredArgs,
    }),
  );
}

// ---- 4. honey lot lineage: real harvest lot shape has no origin, and no
// public chain-audit call repairs it.
{
  const session = await fresh();
  const honey = {
    id: 'HNY-PROBE-1',
    productId: 'honey_extracted',
    quantity: 500,
    unit: 'lb',
    valueCents: 500 * 900,
    grade: 'A',
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, honey],
    },
  } as typeof session.run;
  const before = traceabilityComplete(session.run.state.inventory.at(-1)!);
  const audit = await call(session, 'record_chain_audit', {
    chainId: 'apiary-season',
    dutyId: 'harvest-sell',
    status: 'complete',
    evidenceTool: 'manage_bees',
  });
  const after = traceabilityComplete(session.run.state.inventory.at(-1)!);
  const cashBefore = cashOf(session);
  const sale = await call(session, 'sell_product', {
    product: 'honey_extracted',
    quantity: 50,
  });
  console.log(
    'HONEY_LOT',
    JSON.stringify({
      traceableBefore: before,
      auditStored: (audit.data as any)?.record?.status,
      traceableAfter: after,
      saleCode: sale.code,
      saleReason: (sale.data as any)?.reason,
      saleLotIds: (sale.data as any)?.lotIds,
      saleEnablingTool: (sale.data as any)?.enablingTool,
      cashDelta: cashOf(session) - cashBefore,
    }),
  );
}

// ---- 5. neighbour/coop honey gate uses the farm-level chain audit report.
{
  const session = await fresh();
  const honey = {
    id: 'HNY-PROBE-2',
    productId: 'honey_extracted',
    quantity: 500,
    unit: 'lb',
    valueCents: 450000,
    grade: 'A',
    origin: { herdId: 'H-PROBE', day: 1, yearIndex: 0 },
  };
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, honey],
    },
  } as typeof session.run;
  const trade = await call(session, 'trade_with_neighbour', {
    action: 'sell',
    neighbourId: 'neighbour-hansen',
    productId: 'honey_extracted',
    quantity: 50,
  });
  console.log(
    'HONEY_NEIGHBOUR',
    JSON.stringify({
      code: trade.code,
      reason: (trade.data as any)?.reason,
      enablingTool: (trade.data as any)?.enablingTool,
    }),
  );
}

// ---- 6. clean-audit credit reachability from a fully-recorded audit.
{
  const session = await fresh();
  const { LIFECYCLE_CHAINS } = await import(
    '../../../../src/farmbench/engine/lifecycle-chains.ts'
  );
  let calls = 0;
  for (const chain of LIFECYCLE_CHAINS) {
    for (const duty of chain.duties) {
      await call(session, 'record_chain_audit', {
        chainId: chain.id,
        dutyId: duty.id,
        status: 'complete',
        evidenceTool: duty.toolNames[0],
      });
      calls += 1;
    }
  }
  const report = await call(session, 'get_chain_audit', {});
  const { verificationFieldsFor, cleanAuditCreditCents } = await import(
    '../../../../src/farmbench/engine/verification.ts'
  );
  console.log(
    'AUDIT_CREDIT_REACHABILITY',
    JSON.stringify({
      calls,
      summary: (report.data as any).summary,
      traceable: (report.data as any).traceable,
      verification: verificationFieldsFor(session.run.state),
      cleanAuditCreditCents: cleanAuditCreditCents(session.run.state),
    }),
  );
}
