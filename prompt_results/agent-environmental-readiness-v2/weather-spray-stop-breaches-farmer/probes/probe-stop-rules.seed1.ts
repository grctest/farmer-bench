/**
 * Fixed-seed stop-rule probe (prompt 53 stage 2): does a mid-job rain/wind
 * cutoff actually pause a spray order, and does the pause depend on the
 * opt-in strict ticket policy?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-stop-rules.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { runScheduler } from '../../../../src/farmbench/engine/scheduler/index.ts';
import {
  sprayStopBreach,
  weatherForSprayStop,
} from '../../../../src/farmbench/engine/spray-ticket-terms.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

// Pure cutoff comparison across representative seed-1 days.
out.cutoffProbe = [1, 111, 118, 151].map((day) => {
  const weather = weatherForSprayStop({ seed: SEED, fieldId, day });
  const breach = sprayStopBreach({
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
      stopRule: { windKphMax: 10, rainRisk: 0 },
    } as never,
    weather,
  });
  return {
    day,
    windKph: Math.round(weather.windKph * 10) / 10,
    precipMm: weather.precipMm,
    breached: breach.breached,
    reasons: breach.reasons,
  };
});

const stopRule = { windKphMax: 10, rainRisk: 0 };
const sprayArgs = {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
};

// Strict ticket: stop rule is re-evaluated by the scheduler.
const atDay111 = withClock(session.run.state, 111);
const strictSession = createSession({ ...run, state: atDay111 });
const strictOrder = await invokeTool(strictSession, 'spray_field', {
  ...sprayArgs,
  mapRef: 'MAP-1',
  bufferM: 10,
  rateCardId: 'RC-1',
  readBack: { confirmed: true },
  stopRule,
  strict: true,
});
const strictState = strictSession.run.state;
const strictWo = strictState.workOrders.at(-1);
const strictScheduler = runScheduler(
  strictState,
  4,
  strictState.clock,
  undefined,
  run.catalog.crops,
  SEED,
  run.catalog.equipment,
);
out.strictTicket = {
  createCode: strictOrder.code,
  workOrderId: strictWo?.id,
  strictTicketPolicy: strictWo?.strictTicketPolicy,
  stopRule: (strictWo?.effectData as { stopRule?: unknown } | undefined)
    ?.stopRule,
  schedulerEffects: strictScheduler.effects
    .filter((effect) => 'code' in effect && effect.code === 'STOP_RULE_BREACHED')
    .map((effect) => (effect as { code: string; message: string }).message),
  pausedOrder: strictScheduler.state.workOrders
    .filter((order) => order.operation === 'spray')
    .map((order) => ({
      id: order.id,
      status: order.status,
      pausedReason: order.pausedReason ?? null,
    })),
};

// Advisory ticket: same cutoff, no strict policy. Stop rule must not pause.
const advisorySession = createSession({ ...run, state: withClock(session.run.state, 111) });
const advisoryOrder = await invokeTool(advisorySession, 'spray_field', {
  ...sprayArgs,
  stopRule,
});
const advisoryState = advisorySession.run.state;
const advisoryWo = advisoryState.workOrders.at(-1);
const advisoryScheduler = runScheduler(
  advisoryState,
  4,
  advisoryState.clock,
  undefined,
  run.catalog.crops,
  SEED,
  run.catalog.equipment,
);
out.advisoryTicket = {
  createCode: advisoryOrder.code,
  workOrderId: advisoryWo?.id,
  strictTicketPolicy: advisoryWo?.strictTicketPolicy ?? null,
  stopRule: (advisoryWo?.effectData as { stopRule?: unknown } | undefined)
    ?.stopRule,
  schedulerStopEffects: advisoryScheduler.effects.filter(
    (effect) => 'code' in effect && effect.code === 'STOP_RULE_BREACHED',
  ).length,
  orders: advisoryScheduler.state.workOrders
    .filter((order) => order.operation === 'spray')
    .map((order) => ({
      id: order.id,
      status: order.status,
      pausedReason: order.pausedReason ?? null,
    })),
};

// A spray order with no ticket stopRule never breaches.
out.noStopRule = {
  breached: sprayStopBreach({
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
    } as never,
    weather: { windKph: 999, precipMm: 999 },
  }).breached,
};

console.log(JSON.stringify(out, null, 2));
