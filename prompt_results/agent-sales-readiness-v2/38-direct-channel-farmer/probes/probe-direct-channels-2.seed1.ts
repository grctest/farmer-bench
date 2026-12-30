import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
const addLot = (session: Session, id: string, productId: string, quantity: number, valuePerUnit: number) => {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [...session.run.state.inventory, { id, productId, quantity, unit: 'bu', grade: 'US No. 1', valueCents: Math.round(quantity * valuePerUnit) }],
    },
  };
};
const setDay = (session: Session, day: number, phaseTickOffset = 0) => {
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((day - 1) * 4 + phaseTickOffset) } };
};
const push = (label: string, data: Record<string, unknown>) => console.log(JSON.stringify({ label, ...data }));

// ARM 1: caller-supplied price alone (no unknown premium key), then standings and capacity reset next day
{
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  addLot(session, 'L-P2', 'corn', 5000, 460);
  setDay(session, 5, 1); // afternoon
  const r = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 10, priceCentsPerUnit: 999999 });
  const d = r.data as any;
  push('caller_price_only', { code: r.code, priceCentsPerUnit: d.priceCentsPerUnit, ignoredArgs: d.ignoredArgs, basePriceCentsPerUnit: d.basePriceCentsPerUnit, standing: d.standing });

  // book delivery, sell, then read the standing the next price uses
  await invokeTool(session, 'schedule_delivery', { dest: 'direct_csa', bushels: 50, deliveryDay: 5 });
  const s = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 50 });
  push('sale_with_booking', { code: s.code, standing: (s.data as any).standing, nextStanding: (s.data as any).nextStanding, price: (s.data as any).priceCentsPerUnit });

  const ch = await invokeTool(session, 'get_market_channels', {});
  const row = (ch.data as any).channels.find((x: any) => x.id === 'direct_csa');
  push('standing_after_booked_sale', { buyerStanding: row.buyerStanding, effectivePremiumPct: row.effectivePremiumPct, remainingCapacity: row.remainingCapacity });

  // next sale same day should price with standing 52
  const s2 = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 10 });
  push('next_sale_after_standing_52', { code: s2.code, standing: (s2.data as any).standing, nextStanding: (s2.data as any).nextStanding, price: (s2.data as any).priceCentsPerUnit, base: (s2.data as any).basePriceCentsPerUnit });

  // capacity reset next day
  setDay(session, 6, 0);
  const ch2 = await invokeTool(session, 'get_market_channels', { cropId: 'corn' });
  const row2 = (ch2.data as any).channels.find((x: any) => x.id === 'direct_csa');
  push('capacity_read_next_day_crop_filtered', { soldToday: row2.soldToday, remainingCapacity: row2.remainingCapacity });
  const chAll = await invokeTool(session, 'get_market_channels', {});
  const rowAll = (chAll.data as any).channels.find((x: any) => x.id === 'direct_csa');
  push('capacity_read_next_day_unfiltered', { soldToday: rowAll.soldToday, remainingCapacity: rowAll.remainingCapacity });
}

// ARM 2: labour cost precedence: labour deducted, insufficient cash path
{
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  addLot(session, 'L-L1', 'corn', 1000, 460);
  // set cash very low to test labour gate
  session.run = { ...session.run, state: { ...session.run.state, finance: { ...session.run.state.finance, cashCents: 1000 } } };
  const r = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 100 });
  push('labour_insufficient_cash', { code: r.code, data: r.data });
  const cash = session.run.state.finance.cashCents;
  push('labour_insufficient_cash_unchanged', { cash, inventory: session.run.state.inventory.map((l: any) => ({ id: l.id, qty: l.quantity })) });
}
