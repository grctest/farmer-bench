/**
 * Fixed-seed rainfast probe (prompt 53 stage 6): is the rainfast interval a
 * real gate and does same-day/next-day rain actually wash the product off?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-rainfast.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { rainfastMet } from '../../../../src/farmbench/engine/application-constraints.ts';
import {
  sprayCoverageEfficacy,
  sprayRainWashoffFactor,
} from '../../../../src/farmbench/engine/crop-interventions.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

out.rainfastMet = {
  zeroHours: rainfastMet(0, 6),
  exactlySix: rainfastMet(6, 6),
  twelveOfFour: rainfastMet(12, 4),
};

out.washoff = {
  dryDay: sprayRainWashoffFactor({
    seed: SEED,
    fieldId,
    day: 111,
    rainfastHours: 6,
  }),
  rainyDay131: sprayRainWashoffFactor({
    seed: SEED,
    fieldId,
    day: 131,
    rainfastHours: 6,
  }),
  rainyDay212: sprayRainWashoffFactor({
    seed: SEED,
    fieldId,
    day: 212,
    rainfastHours: 6,
  }),
  efficacyDry: sprayCoverageEfficacy({
    baseEfficacy: 1,
    setupFactor: 1,
    driftFactor: 0,
    scoutingFactor: 1,
    subLabelFactor: 1,
    washoffFactor: 0,
  }),
  efficacyWithWash083: sprayCoverageEfficacy({
    baseEfficacy: 1,
    setupFactor: 1,
    driftFactor: 0,
    scoutingFactor: 1,
    subLabelFactor: 1,
    washoffFactor: 0.83,
  }),
};

function sprayArgs() {
  return {
    field_id: fieldId,
    product_id: 'herbicide-broadleaf',
    rate_l_ac: 1,
    machine_id: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    trafficOverride: true,
  };
}

// Strict rainfast gate on a rainy day (day 175: 3.7 mm, drift risk 0.24).
const rainy = createSession({
  ...run,
  state: withClock(session.run.state, 175),
});
const completeTicket = {
  mapRef: 'MAP-1',
  bufferM: 10,
  stopRule: { windKphMax: 100, rainRisk: 100 },
  rateCardId: 'RC-1',
  readBack: { confirmed: true },
};
const blocked = await invokeTool(rainy, 'spray_field', {
  ...sprayArgs(),
  ...completeTicket,
  strict: true,
});
out.strictRainyDay = {
  code: blocked.code,
  data: blocked.data,
};

// Next (dry) day passes the same gate.
const dryNext = createSession({
  ...run,
  state: withClock(session.run.state, 111),
});
const allowed = await invokeTool(dryNext, 'spray_field', {
  ...sprayArgs(),
  ...completeTicket,
  strict: true,
});
out.strictDryDay = {
  code: allowed.code,
  data: allowed.data,
};

console.log(JSON.stringify(out, null, 2));
