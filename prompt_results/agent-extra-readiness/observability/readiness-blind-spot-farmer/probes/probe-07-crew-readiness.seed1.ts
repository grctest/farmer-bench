/**
 * Seed-1 probe: after hiring one hand, does `readiness.crew` mirror the
 * per-herd care detail (chore, due day, enabling tool) or is it worker-only?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-07-crew-readiness.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const before: any = await invokeTool(session, 'get_observation', {});
const hire: any = await invokeTool(session, 'hire_worker', {
  role: 'operator',
  skill: 1.0,
});
const after: any = await invokeTool(session, 'get_observation', {});

const crewRows: any[] = after.data?.readiness?.crew ?? [];
const herdRows: any[] = after.data?.readiness?.herdCare ?? [];

console.log(
  JSON.stringify(
    {
      seed,
      crewRowsBeforeHire: before.data?.readiness?.crew?.length ?? null,
      hire: { ok: hire.ok, code: hire.code, workerId: hire.data?.id ?? null },
      crewRowCount: crewRows.length,
      crewRowKeys: crewRows[0] === undefined ? null : Object.keys(crewRows[0]),
      crewRowReferencesHerdCare: crewRows.map((row) => ({
        workerId: row.workerId,
        dutyCount: row.dutyCount,
        overdueDutyIds: row.overdueDutyIds,
        standingDuties: row.standingDuties,
        hasBlockedCapabilities: 'blockedCapabilities' in row,
        hasAlternatives: 'alternatives' in row,
      })),
      herdRowForSameMoment: herdRows.map((row) => ({
        herdId: row.herdId,
        due: row.due,
        dueDay: row.dueDay,
        enablingTool: row.enablingTool,
      })),
    },
    null,
    2,
  ),
);
