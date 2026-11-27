import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '/workspace/farmer-bench/src/farmbench/tools/registry.ts';

const out: Record<string, unknown> = {};
const schemas = exportToolSchemas() as Array<{
  name: string;
  domain: string;
  phase: string;
  description?: string;
  inputSchema?: { properties?: Record<string, unknown>; additionalProperties?: boolean };
}>;
out.schemas = ['get_observation', 'attend_event', 'get_info_network', 'get_advice'].map((n) => {
  const s = schemas.find((x) => x.name === n);
  return s
    ? {
        name: s.name,
        domain: s.domain,
        phase: s.phase,
        description: s.description,
        argKeys: s.inputSchema?.properties ? Object.keys(s.inputSchema.properties) : null,
        additionalProperties: s.inputSchema?.additionalProperties,
      }
    : { name: n, missing: true };
});

const run = await createRun({ seed: '1' });
const session = createSession(run);
// wrong-phase: resistance_management_workshop runs in afternoon, current phase morning
const wrong = await invokeTool(session, 'attend_event', { eventId: 'resistance_management_workshop' });
out.wrongPhase = { ok: wrong.ok, code: wrong.ok ? 'OK' : wrong.code, data: wrong.data };
// unknown id
const unknown = await invokeTool(session, 'attend_event', { eventId: 'not_a_real_event' });
out.unknownId = { ok: unknown.ok, code: unknown.ok ? 'OK' : unknown.code, data: unknown.data };
// get_info_network snapshot keys
const info = await invokeTool(session, 'get_info_network', {});
out.infoNetworkKeys = info.ok ? Object.keys(info.data as object).sort() : [];
out.infoNetworkFlags = info.ok ? (info.data as { knowledgeFlags?: unknown }).knowledgeFlags : null;
console.log(JSON.stringify(out, null, 2));
