/** Fixed-seed (seed 1) probe: expired delivery booking -> miss penalty and standing. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { rankHaulDestinations, deriveBuyerTerms } from '../../../../src/farmbench/tools/registry/logistics.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createMarketState } from '../../../../src/farmbench/engine/markets.ts';

type Session = ReturnType<typeof createSession>;
const tick = (s: Session) => {
  s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, { validate: false });
};
const stateOf = (s: Session) => s.run.state as any;

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
session.run = {
  ...session.run,
  state: { ...session.run.state, clock: clockAtTick((200 - 1) * 4) },
} as typeof session.run;

const out: Record<string, unknown> = {};

// Miss on the elevator channel (registered as productId='elevator' by schedule_delivery)
const schedElev = await invokeTool(session, 'schedule_delivery', { dest: 'elevator', bushels: 500, deliveryDay: 200 }, 'miss-1');
out.scheduleElevator = { code: schedElev.code, data: schedElev.data };
// Miss on a coop channel
const schedCoop = await invokeTool(session, 'schedule_delivery', { dest: 'coop_contract', bushels: 500, deliveryDay: 200 }, 'miss-2');
out.scheduleCoop = { code: schedCoop.code, data: schedCoop.data };

const cashBefore = stateOf(session).finance.cashCents;
let steps = 0;
while (steps < 16 && stateOf(session).scheduled.some((x: any) => x.kind === 'delivery')) {
  tick(session);
  steps += 1;
}
out.steps = steps;
out.clockAfter = stateOf(session).clock;
out.cashDelta = stateOf(session).finance.cashCents - cashBefore;
out.remainingScheduled = stateOf(session).scheduled.filter((x: any) => x.kind === 'delivery');
out.missNotices = stateOf(session).notices
  .filter((n: any) => n.code === 'DELIVERY_WINDOW_MISSED')
  .map((n: any) => ({ id: n.id, message: n.message, penaltyCents: n.penaltyCents, enablingTool: n.enablingTool }));
out.counterpartyStanding = stateOf(session).extendedSystems?.marketSalePaths?.counterpartyStanding ?? {};

const catalog = await loadCatalogBundle();
const derive = deriveBuyerTerms(stateOf(session), { catalog } as any, 500);
out.deriveBuyerTerms = derive;
out.standingReads = {
  elevator: getBuyerStanding(stateOf(session), 'elevator'),
  spot_elevator: getBuyerStanding(stateOf(session), 'spot_elevator'),
  coop_contract: getBuyerStanding(stateOf(session), 'coop_contract'),
};
out.rankedAfterMiss = rankHaulDestinations(stateOf(session), { catalog } as any, 'corn', 1000, 15)
  .map((o: any) => ({ buyerId: o.buyerId, basisCents: o.basisCents, netRevenueCents: o.netRevenueCents }));

console.log(JSON.stringify(out, null, 2));
