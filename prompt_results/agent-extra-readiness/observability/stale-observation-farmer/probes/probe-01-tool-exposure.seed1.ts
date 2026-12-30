/**
 * Seed-1 probe: are the imagery tools registered, provider-visible, and
 * callable from a fresh dispatcher run? Also records the day-1 order's dated
 * validity and the field observation slice.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool, providerVisibleTools } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const visible = providerVisibleTools().map((t) => t.name);
const names = ['order_imagery', 'apply_imagery_prescription', 'get_imagery_status'];

const before: any = await invokeTool(session, 'get_imagery_status', {});
const st: any = sessionState(session);
const field = st.fields[0];
const order: any = await invokeTool(session, 'order_imagery', {
  fieldId: field.id,
  productId: 'satellite_ndvi',
});
const after: any = await invokeTool(session, 'get_imagery_status', {});
const obs: any = await invokeTool(session, 'get_observation', {});
const st2: any = sessionState(session);
const fieldObs = obs.data?.fields?.find((f: any) => f.id === field.id) ?? null;
const alertSlice = (obs.data?.alerts ?? []).filter((a: any) => String(a.id).startsWith('imagery:'));

console.log(JSON.stringify({
  seed,
  registry: Object.fromEntries(names.map((n) => [n, {
    registered: findTool(n) !== undefined,
    providerVisible: visible.includes(n),
    phase: findTool(n)?.phase ?? null,
    readOnly: findTool(n)?.readOnly ?? null,
  }])),
  dispatch: {
    statusBefore: { ok: before.ok, code: before.code, orders: before.data?.orders?.length ?? null, alerts: before.data?.alerts?.length ?? null, enablingTool: before.data?.enablingTool },
    order: { ok: order.ok, code: order.code, data: order.data },
    statusAfter: {
      ok: after.ok,
      orders: (after.data?.orders ?? []).map((o: any) => ({
        id: o.id, fieldId: o.fieldId, productId: o.productId,
        orderedYearIndex: o.orderedYearIndex, orderedDay: o.orderedDay,
        validUntilYearIndex: o.validUntilYearIndex, validUntilDay: o.validUntilDay,
        expiresAt: o.expiresAt, daysToExpiry: o.daysToExpiry, fresh: o.fresh,
        confidence: o.confidence, advice: o.advice,
      })),
      stale: after.data?.stale,
      expiringSoon: after.data?.expiringSoon,
      alerts: after.data?.alerts,
    },
  },
  field: {
    id: field.id,
    acres: field.acres,
    managementZones: (field.managementZones ?? []).map((z: any) => ({ id: z.id, acres: z.acres })),
    zones: (field.zones ?? []).map((z: any) => ({ id: z.id, acres: z.acres })),
    observationImagery: fieldObs?.imagery ?? null,
  },
  observation: {
    alertCount: (obs.data?.alerts ?? []).length,
    imageryAlerts: alertSlice,
    fieldIds: (obs.data?.fields ?? []).map((f: any) => f.id),
    cashCentsAfter: st2.finance.cashCents,
  },
}, null, 2));
