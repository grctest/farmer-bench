/**
 * Fixed-seed orientation probe for the weather-spray-stop-breaches farmer lens
 * (prompt 53): does the public tool surface expose the spray ticket, weather
 * stop rules and drift terms on seed 1?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  sprayStopBreach,
  weatherForSprayStop,
} from '../../../../src/farmbench/engine/spray-ticket-terms.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = run.state.fields[0]?.id ?? 'F-001';
const out: Record<string, unknown> = { seed, fieldId };

out.availableTools = {
  includesGetSprayStopStatus: availableTools(session).includes('get_spray_stop_status'),
  includesSprayField: availableTools(session).includes('spray_field'),
  includesGetCropProtectionLabel: availableTools(session).includes('get_crop_protection_label'),
  includesGetDriftRisk: availableTools(session).includes('get_drift_risk'),
};

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, any>;
const fieldView = (obsData.fields ?? [])[0];
out.observation = {
  code: obs.code,
  fieldKeys: fieldView === undefined ? [] : Object.keys(fieldView),
  sprayStop: fieldView?.sprayStop ?? null,
};

// Plain read (no filter args): does the tool answer at all?
const plain = await invokeTool(session, 'get_spray_stop_status', { fieldId });
out.getSprayStopStatusPlain = {
  code: plain.code,
  data: plain.data,
};

// Advertised arguments: completionDay + stopRule preview.
const preview = await invokeTool(session, 'get_spray_stop_status', {
  fieldId,
  completionDay: 118,
  stopRule: { windKphMax: 20, rainRisk: 2 },
});
out.getSprayStopStatusWithStopRule = {
  code: preview.code,
  status: preview.status,
  data: preview.data,
};

// What the stop-rule comparison would say on the highest-wind and wettest days.
const weatherDays = [1, 118, 151].map((day) => {
  const w = weatherForSprayStop({ seed, fieldId, day });
  const breach = sprayStopBreach({
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
      stopRule: { windKphMax: 20, rainRisk: 2 },
    } as never,
    weather: w,
  });
  return {
    day,
    windKph: Math.round(w.windKph * 10) / 10,
    precipMm: w.precipMm,
    breached: breach.breached,
    reasons: breach.reasons,
  };
});
out.weatherStopProbe = weatherDays;

console.log(JSON.stringify(out, null, 2));
