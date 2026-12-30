/**
 * Seed-1 orientation follow-up: what the status view exposes before and after
 * an information purchase, and what the profit-lever list advertises.
 *
 * Run: bun probe-04-orientation-postspend.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]!.id;

const obs0: any = await invokeTool(session, 'get_observation');
const levers: any = await invokeTool(session, 'get_profit_levers');

const summarize = (obs: any) => ({
  infoPresent: obs.data?.info !== undefined,
  infoKeys: obs.data?.info === undefined ? [] : Object.keys(obs.data.info),
  catalogueSensors: obs.data?.catalogues?.sensors?.length ?? null,
  catalogueSensorsHaveEnablingTool: obs.data?.catalogues?.sensors?.some(
    (s: any) => s.enablingTool !== undefined,
  ) ?? null,
  catalogueEnablingTool: obs.data?.catalogues?.enablingTool ?? null,
  opportunityInfoTools: (obs.data?.opportunities ?? [])
    .filter((o: any) =>
      ['subscribe', 'buy_sensor', 'scout_field_visit', 'run_strip_trial', 'scout_field'].includes(o.tool),
    )
    .map((o: any) => ({ id: o.id, tool: o.tool, enablingTool: o.enablingTool, requires: o.requires })),
});

const out: Record<string, unknown> = {
  seed,
  before: summarize(obs0),
  profitLevers: {
    code: levers.code,
    count: Array.isArray(levers.data?.levers) ? levers.data.levers.length : null,
    infoLevers: Array.isArray(levers.data?.levers)
      ? levers.data.levers.filter((l: any) =>
          /sensor|scout|trial|subscri|information/i.test(JSON.stringify(l)),
        )
      : null,
    rawKeys: Object.keys(levers.data ?? {}),
  },
};

const buy: any = await invokeTool(session, 'buy_sensor', {
  sensorId: 'soil_moisture_probe',
  fieldId,
});
const obs1: any = await invokeTool(session, 'get_observation');

const sub: any = await invokeTool(session, 'subscribe', {
  subscriptionId: 'agronomy_service',
});
const obs2: any = await invokeTool(session, 'get_observation');

out.afterSensor = { buyCode: buy.code, ...summarize(obs1) };
out.afterSubscribe = {
  subscribeCode: sub.code,
  ...summarize(obs2),
  infoSensorCoverage: obs2.data?.info?.sensorCoverage ?? null,
  infoSubscriptionIds: obs2.data?.info?.subscriptionIds ?? null,
  infoAvailableSubsCount: obs2.data?.info?.availableSubscriptions?.length ?? null,
  infoAvailableSubsFirst: obs2.data?.info?.availableSubscriptions?.[0] ?? null,
  infoAdviceSourcesCount: obs2.data?.info?.adviceSources?.length ?? null,
};

console.log(JSON.stringify(out, null, 2));
