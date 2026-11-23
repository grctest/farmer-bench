import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1' });
const s = createSession(run);
const info = await invokeTool(s, 'get_info_network', {});
const d = (info.ok ? info.data : {}) as Record<string, unknown>;
const obs = await invokeTool(s, 'get_observation', {});
const o = (obs.ok ? obs.data : {}) as Record<string, unknown>;
await invokeTool(s, 'attend_event', { eventId: 'grain_rescue_training' });
for (let i=0;i<8;i++) await invokeTool(s, 'end_phase', {});
const flags = (s.run.state.extendedSystems?.infoNetwork as {knowledgeFlags?: string[]} | undefined)?.knowledgeFlags;
const info2 = await invokeTool(s, 'get_info_network', {});
const d2 = (info2.ok ? info2.data : {}) as Record<string, unknown>;
console.log(JSON.stringify({
  infoNetworkRumoursValue: d.rumours,
  infoNetworkRumoursType: typeof d.rumours,
  observationRumoursType: Array.isArray(o.rumours) ? 'array' : typeof o.rumours,
  observationRumoursCount: Array.isArray(o.rumours) ? (o.rumours as unknown[]).length : null,
  flagsAfter8Phases: flags,
  infoNetworkFlagsAfter8Phases: d2.knowledgeFlags,
}, null, 2));
