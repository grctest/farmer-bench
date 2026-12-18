/**
 * Fixed-seed (seed 1) dispatcher probe for the direct-channel audit.
 * It opens a real run, injects two saleable grain lots into the opening
 * inventory, and invokes the real `sell_direct` / `get_market_channels`
 * handlers through the dispatcher. It is not a test and asserts nothing; it
 * only prints what the live tool path does.
 */
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const lot = (id: string, productId: string, quantity: number, valuePerUnit: number) => ({
  id,
  productId,
  quantity,
  unit: 'bu',
  grade: 'US No. 1',
  valueCents: Math.round(quantity * valuePerUnit),
});

(session.run as { state: unknown }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    lot('L-9001', 'corn', 500, 600),
    lot('L-9002', 'soybean', 500, 1300),
  ],
};

const show = (label: string, result: Awaited<ReturnType<typeof invokeTool>>) => {
  const data = result.data as Record<string, unknown>;
  console.log(
    JSON.stringify({
      label,
      ok: result.ok,
      code: result.code,
      priceCentsPerUnit: data['priceCentsPerUnit'],
      basePriceCentsPerUnit: data['basePriceCentsPerUnit'],
      labourCents: data['labourCents'],
      standing: data['standing'],
      nextStanding: data['nextStanding'],
      remainingCapacity: data['remainingCapacity'],
      counterKey: data['counterKey'],
      revenueCents: data['revenueCents'],
      ignoredArgs: data['ignoredArgs'],
      cashAfter: session.run.state.finance.cashCents,
    }),
  );
};

show(
  'sale1 corn 500 bu (capacity counter empty)',
  await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 500,
  }),
);
show(
  'sale2 soybean 500 bu (same channel, different crop)',
  await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'soybean',
    quantity: 500,
  }),
);

(session.run as { state: unknown }).state = {
  ...session.run.state,
  inventory: [...session.run.state.inventory, lot('L-9003', 'corn', 100, 600)],
};

const channels = await invokeTool(session, 'get_market_channels', {});
const rows = (channels.data as { channels: readonly Record<string, unknown>[] })
  .channels;
console.log(
  JSON.stringify({
    label: 'get_market_channels no crop filter',
    directCsa: rows.find((row) => row['id'] === 'direct_csa'),
  }),
);

show(
  'sale3 corn 100 bu after the readout said remainingCapacity 0',
  await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'corn',
    quantity: 100,
    premiumPct: 50,
  }),
);

// Fresh seed-1 run: one crop alone above the channel cap must be refused.
const run2 = await createRun({ seed: '1' });
const session2 = createSession(run2);
(session2.run as { state: unknown }).state = {
  ...session2.run.state,
  inventory: [
    ...session2.run.state.inventory,
    lot('L-9101', 'corn', 700, 600),
  ],
};
const overCap = await invokeTool(session2, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'corn',
  quantity: 601,
});
console.log(
  JSON.stringify({
    label: 'fresh run: corn 601 bu against a 600-unit channel',
    ok: overCap.ok,
    code: overCap.code,
    remainingCapacity: (overCap.data as Record<string, unknown>)['remaining'],
  }),
);
