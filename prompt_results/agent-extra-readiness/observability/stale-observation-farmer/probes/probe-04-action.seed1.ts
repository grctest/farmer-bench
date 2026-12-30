/**
 * Seed-1 probe: does a fresh imagery reading drive a real state mutation
 * (per-zone variable irrigation), settle cash, and reject an unzoned field
 * while naming the enabling tool?
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-04-action.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { settleVariableIrrigation, variableIrrigationZoneFactors } from '../../../../../src/farmbench/engine/variable-irrigation.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;

const cashBefore = (sessionState(session) as any).finance.cashCents;
const order: any = await invokeTool(session, 'order_imagery', { fieldId: 'F-001', productId: 'drone_thermal' });
const orderId = order.data?.orderId;
const status: any = await invokeTool(session, 'get_imagery_status', {});
const advice = status.data?.orders?.[0]?.advice;
const cashBeforePrescription = (sessionState(session) as any).finance.cashCents;

const apply: any = await invokeTool(session, 'apply_imagery_prescription', { orderId });
const st: any = sessionState(session);
const field = st.fields.find((f: any) => f.id === 'F-001');
const factors = variableIrrigationZoneFactors(field);
const settlement = settleVariableIrrigation(field, 10);

// Unzoned-field branch: strip both zone seams on the same state and retry.
const stripped = {
  ...st,
  fields: st.fields.map((f: any) =>
    f.id === 'F-001' ? { ...f, zones: [], managementZones: [] } : f,
  ),
};
session.run = { ...session.run, state: stripped };
const applyUnzoned: any = await invokeTool(session, 'apply_imagery_prescription', { orderId });

console.log(JSON.stringify({
  seed,
  order: { ok: order.ok, code: order.code, data: order.data },
  advice,
  cash: { before: cashBefore, beforePrescription: cashBeforePrescription, after: st.finance.cashCents, debit: cashBeforePrescription - st.finance.cashCents },
  applyPrescription: { ok: apply.ok, code: apply.code, data: apply.data },
  fieldState: {
    variableIrrigation: field.variableIrrigation,
    zoneFactors: factors,
    settlementWith10Mm: settlement,
  },
  ledger: {
    entryCount: st.ledger.postings.length,
    lastEntries: st.ledger.postings.slice(-2).map((e: any) => ({ description: e.description, lines: e.lines })),
  },
  unzonedBranch: { ok: applyUnzoned.ok, code: applyUnzoned.code, data: applyUnzoned.data },
}, null, 2));
