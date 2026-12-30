/**
 * Seed-1 probe: buildZoneAlerts cause chains/severity and zoneBriefingAlerts
 * mapping survival into the observation.
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-02-alert-source-briefing.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildZoneAlerts } from '../../../../../src/farmbench/engine/zone-observability.ts';
import { zoneBriefingAlerts } from '../../../../../src/farmbench/engine/realism/zone-observation.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const field = base.fields[0];
const zoneId = field.zones[0].id;

const stressed = {
  ...base,
  fields: [
    {
      ...field,
      zones: [
        { ...field.zones[0], pestLevel: 0.45 },
        { ...field.zones[1], diseaseLevel: 0.75, lastScoutedDay: 12, lastScoutedYearIndex: 0 },
      ],
    },
  ],
};
const critical = {
  ...base,
  workOrders: [
    ...base.workOrders,
    {
      id: 'WO-PROBE-1',
      fieldId: field.id,
      operation: 'spray',
      status: 'active',
      acres: field.acres,
      progressPct: 50,
      zoneProgress: { [zoneId]: 100 },
      pausedReason: null,
      coverage: { doneAcres: 20, doneRuns: 1 },
    },
  ],
};

const alerts = buildZoneAlerts(stressed);
const alert = alerts.find((a) => a.id.startsWith('ZONE_STRESS_ALERT'))!;
const brief = zoneBriefingAlerts(stressed);
const briefAlert = brief.find((a) => a.id === alert.id)!;
const complete = buildZoneAlerts(critical).find((a) => a.type === 'ZONE_COMPLETE');
const briefComplete = zoneBriefingAlerts(critical).find((a) => a.type === 'ZONE_COMPLETE');

console.log(JSON.stringify({
  severityLevels: {
    warnProbe: alerts.find((a) => a.id.includes(field.zones[0].id))?.severity,
    criticalProbe: alerts.find((a) => a.id.includes(field.zones[1].id))?.severity,
  },
  sourceAlert: {
    id: alert.id,
    type: alert.type,
    severity: alert.severity,
    causeChainLength: alert.causeChain.length,
    causeChain: alert.causeChain,
    requires: alert.requires,
    enablingTool: alert.enablingTool,
    zoneId: alert.zoneId,
    fieldId: alert.fieldId,
  },
  briefingAlert: {
    id: briefAlert.id,
    kind: briefAlert.kind,
    severity: briefAlert.severity,
    nativeSeverity: (briefAlert as any).nativeSeverity,
    zoneAlertType: (briefAlert as any).zoneAlertType,
    causeChain: (briefAlert as any).causeChain,
    messageIncludesCause: briefAlert.message?.includes(alert.causeChain[0]) ?? false,
    enablingTool: briefAlert.enablingTool,
  },
  zoneComplete: complete === undefined ? null : {
    id: complete.id,
    severity: complete.severity,
    causeChainLength: complete.causeChain.length,
    causeChain: complete.causeChain,
    briefingNativeSeverity: (briefComplete as any)?.nativeSeverity ?? null,
  },
  mappedCount: brief.length,
  unmappedAlerts: brief.filter((b) => !(b as any).causeChain || !(b as any).nativeSeverity).map((b) => b.id),
  // Live dispatcher route on a patched-state session for the alert tool.
  live: await (async () => {
    const session = createSession({ ...run, state: stressed as any });
    const res: any = await invokeTool(session, 'get_zone_alerts', {});
    return {
      ok: res.ok,
      code: res.code,
      total: res.data?.total,
      firstAlertKeys: Object.keys(res.data?.alerts?.[0] ?? {}).sort(),
      firstAlertCauseChain: res.data?.alerts?.[0]?.causeChain,
    };
  })(),
}, null, 2));
