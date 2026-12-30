import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
session.run = { ...session.run, state: { ...session.run.state, inventory: [...session.run.state.inventory, { id: 'L-G', productId: 'corn', quantity: 600, unit: 'bu', grade: 'No.2', valueCents: 600 * 430, moisturePct: 12 }] } };
const r = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', lotId: 'L-G', quantity: 100 });
console.log(JSON.stringify(r.data));
