/**
 * Fixed-seed (seed 1) dispatcher probe: default run vs sell_spot.
 * Exercises the public tool surface: get_observation, sell_spot.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-default.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { deliveryEnforcementEnabled } from '../../../../src/farmbench/engine/market-system.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `default-probe-${seq}`);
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
    clock: clockAtTick((200 - 1) * 4 + 2),
    inventory: [
      ...session.run.state.inventory,
      {
        id: 'L-DEF-PROBE',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'grain_bin_hopper',
      } as any,
    ],
    structures: session.run.state.structures.map((st: any) =>
      st.id === 'grain_bin_hopper' ? { ...st, capacity: 20000 } : st,
    ),
  },
} as typeof session.run;

const st = stateOf(session);
out.run = {
  seed: '1',
  configId: st.configId,
  hasElevatorSeam: st.elevator !== undefined,
  clock: st.clock,
  deliveryEnforcementEnabled: deliveryEnforcementEnabled(st),
};

// Orientation: what does get_observation surface about enforcement?
const obs = await call(session, 'get_observation', {});
out.observationEnforcementGrep = JSON.stringify(obs.data ?? {})
  .match(/.{0,60}(enforc|deliveryRequired|delivery_enforcement).{0,60}/gi)
  ?.slice(0, 10) ?? null;
out.observationSalesKeys = Object.keys((obs.data as any)?.sales ?? {});

// Default sell_spot: no enforceDelivery flag.
const cashBefore = st.finance.cashCents;
const seDirect = await call(session, 'sell_spot', {
  lotId: 'L-DEF-PROBE',
  crop: 'corn',
  quantity: 100,
});
out.defaultSell = {
  code: seDirect.code,
  deliveryEnforcementEnabled: (seDirect.data as any)?.deliveryEnforcementEnabled,
  buyer: (seDirect.data as any)?.buyer ?? null,
  buyerStanding: (seDirect.data as any)?.buyerStanding ?? null,
  deliveredLotId: (seDirect.data as any)?.deliveredLotId ?? null,
  netRevenueCents: (seDirect.data as any)?.netRevenueCents ?? null,
  cashBeforeCents: cashBefore,
  cashAfterCents: stateOf(session).finance.cashCents,
  cashDelta: stateOf(session).finance.cashCents - cashBefore,
  lotQtyAfter: stateOf(session).inventory.find((l: any) => l.id === 'L-DEF-PROBE')?.quantity,
  lotStorageAfter: stateOf(session).inventory.find((l: any) => l.id === 'L-DEF-PROBE')?.storageStructureId,
};

// Same run, escalate with enforceDelivery:true.
const cashBefore2 = stateOf(session).finance.cashCents;
const seEnforced = await call(session, 'sell_spot', {
  lotId: 'L-DEF-PROBE',
  crop: 'corn',
  quantity: 100,
  enforceDelivery: true,
});
out.escalatedSell = {
  code: seEnforced.code,
  data: seEnforced.data,
  cashBeforeCents: cashBefore2,
  cashAfterCents: stateOf(session).finance.cashCents,
  cashDelta: stateOf(session).finance.cashCents - cashBefore2,
};

// caller price must be rejected
const sePrice = await call(session, 'sell_spot', {
  lotId: 'L-DEF-PROBE',
  crop: 'corn',
  quantity: 10,
  priceCentsPerBu: 99999,
});
out.callerPrice = { code: sePrice.code, data: sePrice.data };

console.log(JSON.stringify(out, null, 2));
