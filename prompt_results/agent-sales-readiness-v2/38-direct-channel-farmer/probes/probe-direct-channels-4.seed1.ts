import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
const push = (label: string, data: Record<string, unknown>) => console.log(JSON.stringify({ label, ...data }));

const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
session.run = { ...session.run, state: { ...session.run.state, inventory: [...session.run.state.inventory, { id: 'L-EGG1', productId: 'eggs', quantity: 1000, unit: 'egg', grade: 'A', valueCents: 1000 * 20 }] } };
const s = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'eggs', quantity: 10 });
push('livestock_direct_sale', {
  code: s.code,
  data: s.code === 'OK' ? {
    standing: (s.data as any).standing,
    nextStanding: (s.data as any).nextStanding,
    channelPremiumPct: (s.data as any).channelPremiumPct,
    grossChannelRevenueCents: (s.data as any).grossChannelRevenueCents,
    revenueCents: (s.data as any).revenueCents,
    labourCents: (s.data as any).labourCents,
  } : s.data,
});
// same call after boosting standing via a booked direct sale? compare the premium
push('note', { remark: 'direct_csa crop_ids excludes eggs, yet the sale was reached through the direct channel' });
