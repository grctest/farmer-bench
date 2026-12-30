/**
 * Fixed-seed settlement probe (seed 1): sensor capital under holding and
 * forced-liquidation bases, before and after buying sensors.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-sensor-settlement.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  forcedLiquidationBreakdown,
  terminalSettlementPayout,
} from '../../../../../src/farmbench/engine/scoring.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0].id;

const baseForced = forcedLiquidationBreakdown(session.run.state);
const settleBefore = terminalSettlementPayout(session.run.state, undefined, 365);

const buyProbe: any = await invokeTool(session, 'buy_sensor', {
  sensorId: 'soil_moisture_probe',
  fieldId,
});
const buyStation: any = await invokeTool(session, 'buy_sensor', {
  sensorId: 'farm_weather_station',
});

const afterForced = forcedLiquidationBreakdown(session.run.state);
const settleAfter = terminalSettlementPayout(session.run.state, undefined, 365);
const breakdown: any = await invokeTool(session, 'get_nav_breakdown');

out.purchase = {
  probe: buyProbe.code,
  station: buyStation.code,
  costCents: (buyProbe.data?.costCents ?? 0) + (buyStation.data?.costCents ?? 0),
  cashCents: session.run.state.finance.cashCents,
  stateSensors: session.run.state.sensors?.length ?? 0,
  infoSensors: session.run.state.extendedSystems?.infoNetwork?.sensors?.length ?? 0,
};
out.forced = {
  before: { sensors: baseForced.sensors, total: baseForced.total },
  after: { sensors: afterForced.sensors, total: afterForced.total },
  sensorsDelta: (afterForced.sensors ?? 0) - (baseForced.sensors ?? 0),
  totalDelta: afterForced.total - baseForced.total,
};
out.terminalSettlement = {
  before: { payoutCents: settleBefore.payoutCents, liquidationTotalCents: settleBefore.liquidationTotalCents },
  after: { payoutCents: settleAfter.payoutCents, liquidationTotalCents: settleAfter.liquidationTotalCents },
  payoutDelta: settleAfter.payoutCents - settleBefore.payoutCents,
};
out.navBreakdown = {
  holdingSensors: breakdown.data?.components?.sensors ?? null,
  holdingCash: breakdown.data?.components?.cash ?? null,
  holdingTotal: breakdown.data?.totalCents ?? null,
  balanced: breakdown.data?.reconciliation?.balanced ?? null,
};
console.log(JSON.stringify(out, null, 2));
