import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
const push = (label: string, data: Record<string, unknown>) => console.log(JSON.stringify({ label, ...data }));
const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const mk = (id: string, productId: string, qty: number) => ({ id, productId, quantity: qty, unit: 'bu', grade: 'US No. 1', valueCents: qty * 500 });
session.run = { ...session.run, state: { ...session.run.state, inventory: [...session.run.state.inventory, mk('L-C1','corn',500), mk('L-S1','soybean',500)] } };
const a = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 500 });
const b = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'soybean', quantity: 500 });
const c = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'soybean', quantity: 100 });
push('cross_crop_capacity', {
  corn500: { code: a.code, remaining: (a.data as any)?.remainingCapacity },
  soybean500: { code: b.code, data: b.data },
  soybean100: { code: c.code, remaining: (c.data as any)?.remainingCapacity },
});
