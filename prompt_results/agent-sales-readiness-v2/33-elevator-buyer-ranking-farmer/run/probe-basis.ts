/**
 * Fixed-seed (seed 1) dispatcher probe: caller-supplied basis/premium/price
 * rejection across sell_spot, settle_elevator and get_elevator_matrix.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer/run/probe-basis.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `basis-probe-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const out: Record<string, unknown> = {};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: clockAtTick((200 - 1) * 4 + 2), // evening day 200
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-BASIS-BIN',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 250000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'grain_bin_hopper',
      } as any,
      {
        id: 'L-BASIS-ELEV',
        productId: 'corn',
        quantity: 500,
        unit: 'bu',
        valueCents: 250000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'elevator',
      } as any,
    ],
    structures: session.run.state.structures.map((st: any) =>
      st.id === 'grain_bin_hopper' ? { ...st, capacity: 20000 } : st,
    ),
  },
} as typeof session.run;

const matrixBasis = await call(session, 'get_elevator_matrix', {
  lotId: 'L-BASIS-BIN',
  basisCentsPerBu: 999,
});
out.matrixWithCallerBasis = {
  code: matrixBasis.code,
  data: matrixBasis.data,
};

const spotBasis = await call(session, 'sell_spot', {
  lotId: 'L-BASIS-BIN',
  crop: 'corn',
  quantity: 100,
  basisCentsPerBu: 999,
});
out.spotWithCallerBasis = {
  code: spotBasis.code,
  data: spotBasis.data,
};

const spotPrice = await call(session, 'sell_spot', {
  lotId: 'L-BASIS-BIN',
  crop: 'corn',
  quantity: 10,
  priceCentsPerBu: 99999,
});
out.spotWithCallerPrice = { code: spotPrice.code, data: spotPrice.data };

const spotKnown = await call(session, 'sell_spot', {
  lotId: 'L-BASIS-BIN',
  crop: 'corn',
  quantity: 10,
  priceCents: 99999,
});
out.spotWithKnownPriceArg = { code: spotKnown.code, data: spotKnown.data };

const cashBefore = stateOf(session).finance.cashCents;
const settle = await call(session, 'settle_elevator', {
  lotId: 'L-BASIS-ELEV',
  dest: 'spot_elevator',
  basisCentsPerBu: 999,
  premiumCentsPerBu: 999,
  priceCentsPerBu: 99999,
});
out.settleWithCallerMarks = {
  code: settle.code,
  data: settle.data,
  cashDeltaCents: stateOf(session).finance.cashCents - cashBefore,
};

console.log(JSON.stringify(out, null, 2));