/**
 * Seed-1 probe: is get_observation exposed by the dispatcher, and which
 * actionable slices does it publish at the start of a run?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-01-start-surface.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const ob: any = await invokeTool(session, 'get_observation', {});
const data: any = ob.data ?? {};
const st: any = (session as any).run.state;

console.log(JSON.stringify({
  seed,
  toolOk: ob.ok,
  code: ob.code,
  observationKeys: Object.keys(data).sort(),
  domains: data.domains,
  capabilities: data.capabilities,
  systems: data.systems,
  cashCents: data.cashCents,
  cashFlow: data.cashFlow,
  pendingInputs: data.pendingInputs,
  readiness: {
    crewCount: data.readiness?.crew?.length ?? null,
    crewKeys: Object.keys(data.readiness?.crew?.[0] ?? {}).sort(),
    herdCare: data.readiness?.herdCare,
  },
  stateTruth: {
    livestockCount: st.livestock?.length ?? 0,
    livestockIds: (st.livestock ?? []).map((h: any) => h.id),
    scheduledCount: st.scheduled?.length ?? 0,
    scheduledKinds: [...new Set((st.scheduled ?? []).map((s: any) => s.kind))],
    workers: (st.labour?.workers ?? []).map((w: any) => ({
      id: w.id, employed: w.employed, role: w.role, skill: w.skill,
      fatigue: w.fatigue,
    })),
    cashCents: st.finance?.cashCents,
    apiary: st.apiary?.length ?? 0,
    ponds: st.extendedSystems?.aquaculture?.ponds?.length ?? 0,
    structures: st.structures?.length ?? 0,
    machines: st.machinery?.machines?.length ?? 0,
  },
}, null, 2));
