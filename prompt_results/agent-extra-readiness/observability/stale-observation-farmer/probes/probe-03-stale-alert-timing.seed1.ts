/**
 * Seed-1 probe (clock-injected state): when does imagery freshness flip and
 * when do `imageryAlerts` fire? Checks the warning lead, the expiry day
 * boundary, the stale severity, the observation slice and the prescription
 * rejection envelope.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-03-stale-alert-timing.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const injectDay = (day: number, yearIndex = 0) => {
  const st = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...st,
      clock: { ...st.clock, yearIndex, day, phase: 'morning', ticks: (yearIndex * 365 + day - 1) * 4 },
    },
  };
};

const order: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'satellite_ndvi' });
const orderId = order.data?.orderId;

const rows: any[] = [];
for (const day of [1, 12, 13, 14, 15, 16, 17]) {
  injectDay(day);
  const status: any = await invokeTool(session, 'get_imagery_status', {});
  const obs: any = await invokeTool(session, 'get_observation', {});
  const row: any = {
    day,
    order: (status.data?.orders ?? []).map((o: any) => ({
      daysToExpiry: o.daysToExpiry, fresh: o.fresh,
      expiresAt: o.expiresAt, confidence: o.confidence,
    })),
    statusCounts: { stale: status.data?.stale, expiringSoon: status.data?.expiringSoon },
    alerts: (status.data?.alerts ?? []).map((a: any) => ({
      id: a.id, severity: a.severity, daysToExpiry: a.daysToExpiry,
      enablingTool: a.enablingTool, message: a.message,
    })),
    observationImagery: (obs.data?.fields ?? []).find((f: any) => f.id === 'F-001')?.imagery ?? null,
    observationImageryAlerts: (obs.data?.alerts ?? []).filter((a: any) => String(a.id).startsWith('imagery:')),
  };
  if ([14, 15, 16].includes(day)) {
    const apply: any = await invokeTool(session, 'apply_imagery_prescription', { orderId });
    row.applyPrescription = { ok: apply.ok, code: apply.code, data: apply.data };
  }
  rows.push(row);
}

console.log(JSON.stringify({ seed, orderId, rows }, null, 2));
