/** Fixed-seed probe: caller-supplied forage moisture/quality labels. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const session = createSession(await createRun({ seed: '1' }));
await invokeTool(session, 'manage_pasture', { action: 'assign', fieldId: 'F-001', acres: 40 });
const results: Record<string, unknown> = {};
for (const extra of [
  { moisturePct: 12 },
  { moisturePct: 12, qualityPct: 99 },
  { qualityPct: 99 },
  { moisture: 12 },
  { grade: 'premium' },
]) {
  const r = await invokeTool(session, 'manage_forage', {
    action: 'schedule',
    operation: 'mow_forage',
    fieldId: 'F-001',
    cropId: 'cover_mix',
    acres: 40,
    storageId: 'barn',
    ...extra,
  });
  results[JSON.stringify(extra)] = {
    code: r.code,
    id: (r.data as any)?.id ?? null,
    effectData: (r.data as any)?.effectData ?? null,
    ignoredArgs: (r.data as any)?.ignoredArgs ?? null,
    issues: (r.data as any)?.issues ?? null,
  };
  if ((r.data as any)?.id !== undefined) {
    await invokeTool(session, 'cancel_work_order', { workOrderId: (r.data as any).id });
  }
}
console.log(JSON.stringify(results, null, 2));
