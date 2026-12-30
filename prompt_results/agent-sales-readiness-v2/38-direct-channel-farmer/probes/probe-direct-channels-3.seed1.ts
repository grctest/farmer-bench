import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
const push = (label: string, data: Record<string, unknown>) => console.log(JSON.stringify({ label, ...data }));

// (A) capacity-exceeded advice: is the cited enablingTool usable?
{
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  session.run = { ...session.run, state: { ...session.run.state, inventory: [...session.run.state.inventory, { id: 'L-X1', productId: 'corn', quantity: 700, unit: 'bu', grade: 'US No. 1', valueCents: 700 * 460 }] } };
  const over = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 601 });
  push('capacity_exceeded_enabling', { code: over.code, data: over.data });
  const advice = await invokeTool(session, 'end_day', {});
  push('advice_tool_end_day_attempt', { code: advice.code, data: advice.data });
  const real = await invokeTool(session, 'advance_one_day', {});
  push('real_day_advance', { code: real.code, day: session.run.state.clock.day });
}

// (B) livestock product through a direct channel: crop_ids gate + standing scaling
{
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  session.run = { ...session.run, state: { ...session.run.state, inventory: [...session.run.state.inventory, { id: 'L-EGG1', productId: 'eggs', quantity: 1000, unit: 'dozen', grade: 'A', valueCents: 1000 * 200 }] } };
  const s = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'eggs', quantity: 10 });
  push('livestock_direct_sale', {
    code: s.code,
    channelAcceptsEggs: true,
    data: s.code === 'OK' ? {
      standing: (s.data as any).standing,
      nextStanding: (s.data as any).nextStanding,
      channelPremiumPct: (s.data as any).channelPremiumPct,
      baseRevenue: (s.data as any).baseRevenueCents,
      grossChannelRevenueCents: (s.data as any).grossChannelRevenueCents,
      revenueCents: (s.data as any).revenueCents,
      labourCents: (s.data as any).labourCents,
    } : s.data,
  });
}
