import { createRun } from './src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from './src/farmbench/tools/registry.ts';

const brief = (r: any) => ({ ok: r.ok, code: r.ok ? 'OK' : r.code });
const out: Record<string, unknown> = {};

out.toolNames = TOOL_REGISTRY.map((t: any) => t.name).filter((n: string) =>
  /fertil|spray|zone|grid|field_status|observation|work_order/i.test(n),
);

function scan(text: string) {
  return {
    mentionsCellM: /cellM/.test(text),
    mentionsNutrient: /nitrogenKgHa|nutrientQuality|burnFactor|N_BURN/i.test(text),
    mentionsSprayDamage: /sprayDamage|SPRAY_OVER|phytotox/i.test(text),
    mentionsQDay: /qDay|fieldQDay|qDayByZone/i.test(text),
  };
}

for (const ruleset of ['standard', 'realism_v1'] as const) {
  const run = await createRun({ seed: '1', ...(ruleset === 'realism_v1' ? { rulesetId: 'realism_v1', spatial: { cellM: 1 } } : {}) });
  const s = createSession(run);
  const fieldId = run.state.fields[0]!.id;
  const rec: Record<string, unknown> = {
    ruleset: (run.state as any).runConfig?.rulesetId ?? 'standard',
    fieldGrid: (run.state.fields[0] as any).gridRef ?? null,
    zones: (run.state.fields[0] as any).zones?.length ?? 0,
  };
  for (const tool of ['get_observation', 'get_field_status', 'get_zone_status', 'get_grid_status']) {
    const r: any = await invokeTool(s, tool, tool === 'get_zone_status' ? { fieldId, zoneId: (run.state.fields[0] as any).zones?.[0]?.id } : { fieldId });
    rec[tool] = { ...brief(r), scan: scan(JSON.stringify(r.data ?? {})), dataKeys: r.data && typeof r.data === 'object' ? Object.keys(r.data).slice(0, 25) : [] };
  }
  out[ruleset] = rec;
}
console.log(JSON.stringify(out, null, 2));
