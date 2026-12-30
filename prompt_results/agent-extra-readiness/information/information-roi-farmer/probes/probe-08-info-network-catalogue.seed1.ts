/**
 * Seed-1 probe: get_info_network is a free day-1 read that does surface the
 * full information catalogue and costs before any spend.
 *
 * Run: bun probe-08-info-network-catalogue.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);
const r: any = await invokeTool(session, 'get_info_network');
const out = {
  seed,
  code: r.code,
  keys: Object.keys(r.data ?? {}),
  sensorsCatalogueCount: r.data?.catalogue?.sensors?.length ?? null,
  sensorFirst: r.data?.catalogue?.sensors?.[0] ?? null,
  subscriptionsCatalogueCount: r.data?.catalogue?.subscriptions?.length ?? null,
  subscriptionFirst: r.data?.catalogue?.subscriptions?.[0] ?? null,
  adviceSourcesCount: r.data?.catalogue?.adviceSources?.length ?? null,
  sensorsActive: r.data?.sensors?.length ?? null,
  subscriptionsActive: r.data?.subscriptions?.length ?? null,
  cash: session.run.state.finance.cashCents,
};
console.log(JSON.stringify(out, null, 2));
