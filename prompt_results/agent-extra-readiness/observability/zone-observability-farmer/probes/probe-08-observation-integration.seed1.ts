/**
 * Seed-1 probe: does the briefing observation carry the zone alert cause chain
 * and native severity end-to-end?
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-08-observation-integration.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const field = base.fields[0];
const stressed = {
  ...base,
  fields: [
    {
      ...field,
      zones: field.zones.map((z: any, i: number) =>
        i === 0 ? { ...z, pestLevel: 0.8, lastScoutedDay: 5, lastScoutedYearIndex: 0 } : z,
      ),
    },
  ],
};
const obs: any = buildObservation(stressed, { catalog });
const zoneAlert = obs.alerts.find((a: any) => a.zoneAlertType === 'ZONE_STRESS_ALERT');
console.log(JSON.stringify({
  observationKeys: Object.keys(obs).sort().slice(0, 20),
  zoneAlertInObservation: zoneAlert ?? null,
  alertsWithZoneType: obs.alerts.filter((a: any) => a.zoneAlertType !== undefined).map((a: any) => a.id),
  alertsWithCauseChain: obs.alerts.filter((a: any) => Array.isArray(a.causeChain)).length,
}, null, 2));
