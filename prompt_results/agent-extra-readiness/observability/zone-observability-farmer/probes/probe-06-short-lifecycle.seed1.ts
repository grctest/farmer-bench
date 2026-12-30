/**
 * Seed-1 probe: short live lifecycle (one simulated day) and critical-alert
 * wake preview wiring around zone observation.
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-06-short-lifecycle.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { criticalWakeAlerts, quietDayHint, shouldWakeEarlyForAlerts } from '../../../../../src/farmbench/engine/realism/zone-observation.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
const st0: any = session.run.state;
const field = st0.fields[0];
const zoneId = field.zones[0].id;

if (session.run.state.clock.phase !== 'morning') {
  throw new Error(`expected morning start, got ${session.run.state.clock.phase}`);
}

const detailBefore: any = await invokeTool(session, 'get_zone_detail', { fieldId: field.id, zoneId, limit: 5 });
const gridBefore: any = await invokeTool(session, 'get_grid_status', { fieldId: field.id, limit: 5 });
const alertsBefore: any = await invokeTool(session, 'get_zone_alerts', {});
const herdBefore: any = await invokeTool(session, 'get_herd_status', { herdId: st0.livestock[0]?.id, detail: 'individual', limit: 5 });

const t0 = performance.now();
const advanced: any = await invokeTool(session, 'advance_one_day', {});
const elapsedMs = Math.round(performance.now() - t0);

const st1: any = session.run.state;
const detailAfter: any = await invokeTool(session, 'get_zone_detail', { fieldId: field.id, zoneId, limit: 5 });
const alertsAfter: any = await invokeTool(session, 'get_zone_alerts', {});

// Critical-alert wake preview from a stressed copy (pure helpers).
const stressed: any = {
  ...st1,
  fields: [
    {
      ...st1.fields[0],
      zones: st1.fields[0].zones.map((z: any, i: number) =>
        i === 0 ? { ...z, pestLevel: 0.9 } : z,
      ),
    },
  ],
};
const wake = criticalWakeAlerts(stressed);
const wakeIds = wake.map((a) => a.id);
const sleepPreviewSession = createSession({ ...run, state: stressed });
const sleepPreview: any = await invokeTool(sleepPreviewSession, 'end_phase', { wake_in_days: 2, interrupt: 'critical', dry_run: true }).catch((error: unknown) => ({ error: String(error) }));

console.log(JSON.stringify({
  start: {
    clock: st0.clock,
    stateHash: stateHash(st0),
    zoneDetailCode: detailBefore.code,
    zoneCellsTotal: detailBefore.data?.cellsTotal,
    zonePageAudit: detailBefore.data?.pageAudit,
    gridCode: gridBefore.code,
    gridTotal: gridBefore.data?.total,
    alertsTotal: alertsBefore.data?.total,
    herdCode: herdBefore.code,
    herdDetail: herdBefore.data?.herds?.[0]?.detail,
  },
  afterOneDay: {
    clock: st1.clock,
    stateHash: stateHash(st1),
    hashChanged: stateHash(st1) !== stateHash(st0),
    advanceCode: advanced.code,
    advanceMs: elapsedMs,
    zoneDetailCode: detailAfter.code,
    zoneCellsTotal: detailAfter.data?.cellsTotal,
    alertsTotal: alertsAfter.data?.total,
  },
  wakeWiring: {
    criticalWakeAlertIds: wakeIds,
    shouldWakeEarly: shouldWakeEarlyForAlerts(wake, 'critical'),
    shouldWakeNone: shouldWakeEarlyForAlerts(wake, 'none'),
    quietDayHint: quietDayHint(st1),
    endPhasePreview: sleepPreview?.code ?? null,
    endPhasePreviewSleep: sleepPreview?.data?.sleep ?? null,
  },
}, null, 2));
