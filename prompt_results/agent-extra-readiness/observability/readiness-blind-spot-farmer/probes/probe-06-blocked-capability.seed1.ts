/**
 * Seed-1 probe: when the water capability is blocked (water system removed),
 * does the readiness row name an alternative tool, or does the agent only find
 * out by calling the chore and reading the error?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-06-blocked-capability.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const base: any = run.state;

const blockedState: any = {
  ...base,
  structures: base.structures.filter((structure: any) => structure.id !== 'water_system'),
};
const session = createSession({ ...run, state: blockedState });

const obs: any = await invokeTool(session, 'get_observation', {});
const row = obs.data?.readiness?.herdCare?.find((r: any) => r.herdId === 'H-001');

const waterCall: any = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'water',
});

const crewRows = obs.data?.readiness?.crew ?? [];

console.log(
  JSON.stringify(
    {
      seed,
      readinessRow: row,
      readinessRowKeys: row === null ? null : Object.keys(row),
      hasBlockedCapabilitiesField: row !== null && 'blockedCapabilities' in row,
      hasAlternativesField: row !== null && 'alternatives' in row,
      blockedWaterChoreCall: {
        ok: waterCall.ok,
        code: waterCall.code,
        data: waterCall.data,
      },
      crewRowsAtStart: crewRows.length,
      crewFieldsUsedForHerdCare: crewRows.some(
        (crew: any) => crew.herdCare !== undefined || crew.herdId !== undefined,
      ),
    },
    null,
    2,
  ),
);
