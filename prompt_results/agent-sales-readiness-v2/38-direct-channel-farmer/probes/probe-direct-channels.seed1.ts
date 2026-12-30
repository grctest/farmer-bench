/**
 * Fixed-seed (seed 1) dispatcher probe for the direct-channel farmer lens.
 *
 * Each arm creates a real seed-1 run, injects one saleable corn lot to model a
 * harvested crop (documented precondition), then drives the public tool
 * surface through the real dispatcher: get_market_channels, get_observation,
 * sell_direct, schedule_delivery, apply_certification, log_certification_record.
 * Nothing is asserted; the script prints what the live path does.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/probes/probe-direct-channels.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;

function addLot(session: Session, id: string, productId: string, quantity: number, valuePerUnit: number, unit = 'bu') {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        { id, productId, quantity, unit, grade: 'US No. 1', valueCents: Math.round(quantity * valuePerUnit) },
      ],
    },
  };
}

function setDay(session: Session, day: number, phaseTickOffset = 0) {
  session.run = {
    ...session.run,
    state: { ...session.run.state, clock: clockAtTick((day - 1) * 4 + phaseTickOffset) },
  };
}

const out: Record<string, unknown>[] = [];
const push = (label: string, data: Record<string, unknown>) => {
  const row = { label, ...data };
  out.push(row);
  console.log(JSON.stringify(row));
};

async function armOrientationPremiumLabourStanding() {
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  addLot(session, 'L-P1', 'corn', 3000, 460);

  const chAll = await invokeTool(session, 'get_market_channels', {});
  const rows = (chAll.data as any).channels as any[];
  const directCsa = rows.find((r) => r.id === 'direct_csa');
  push('channels_all', {
    code: chAll.code,
    directCsa: {
      headlinePremiumPct: directCsa.headlinePremiumPct,
      effectivePremiumPct: directCsa.effectivePremiumPct,
      buyerStanding: directCsa.buyerStanding,
      soldToday: directCsa.soldToday,
      capacity: directCsa.capacity,
      remainingCapacity: directCsa.remainingCapacity,
      gateSatisfied: directCsa.gateSatisfied,
      saleUnit: directCsa.saleUnit,
      counterKey: directCsa.counterKey,
    },
    foodHub: rows.find((r) => r.id === 'food_hub') && {
      requires_certification: rows.find((r) => r.id === 'food_hub').requires_certification,
      gateSatisfied: rows.find((r) => r.id === 'food_hub').gateSatisfied,
      effectivePremiumPct: rows.find((r) => r.id === 'food_hub').effectivePremiumPct,
    },
  });

  const obs = await invokeTool(session, 'get_observation', {});
  const obsData = obs.data as any;
  push('observation', {
    code: obs.code,
    hasSalesSlice: obsData.sales !== undefined,
    salesKeys: Object.keys(obsData.sales ?? {}),
    opportunitiesWithSellDirect: (obsData.opportunities ?? [])
      .filter((o: any) => o.tool === 'sell_direct' || o.id.includes('direct'))
      .map((o: any) => ({ id: o.id, tool: o.tool, enablingTool: o.enablingTool, requires: o.requires })),
    channelCatalogueFields: Object.keys(obsData.catalogues?.channels?.[0] ?? {}),
    channelCatalogueHasPremiumOrCapacity: JSON.stringify(obsData.catalogues?.channels ?? []).includes('premium_pct') ||
      JSON.stringify(obsData.catalogues?.channels ?? []).includes('daily_capacity_units'),
  });

  const cashBefore = session.run.state.finance.cashCents;
  const sale1 = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 100 });
  const d1 = sale1.data as any;
  push('sale_100bu', {
    code: sale1.code,
    priceCentsPerUnit: d1.priceCentsPerUnit,
    basePriceCentsPerUnit: d1.basePriceCentsPerUnit,
    standing: d1.standing,
    nextStanding: d1.nextStanding,
    labourCents: d1.labourCents,
    revenueCents: d1.revenueCents,
    remainingCapacity: d1.remainingCapacity,
    counterKey: d1.counterKey,
    cashDelta: session.run.state.finance.cashCents - cashBefore,
    cashDeltaMinusRevenuePlusLabour: session.run.state.finance.cashCents - cashBefore - (d1.revenueCents + d1.labourCents),
  });

  const readCrop = await invokeTool(session, 'get_market_channels', { cropId: 'corn' });
  const cropRow = (readCrop.data as any).channels.find((r: any) => r.id === 'direct_csa');
  push('read_after_sale_crop_filtered', {
    soldToday: cropRow.soldToday,
    remainingCapacity: cropRow.remainingCapacity,
    buyerStanding: cropRow.buyerStanding,
    counterKey: cropRow.counterKey,
  });

  const readAll = await invokeTool(session, 'get_market_channels', {});
  const allRow = (readAll.data as any).channels.find((r: any) => r.id === 'direct_csa');
  push('read_after_sale_unfiltered', {
    soldToday: allRow.soldToday,
    remainingCapacity: allRow.remainingCapacity,
    buyerStanding: allRow.buyerStanding,
  });

  // Caller-supplied price and premium: what does the handler echo?
  const caller = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa', crop: 'corn', quantity: 10,
    priceCentsPerUnit: 999999, priceCents: 12345, premiumPct: 75, premiumPercent: 75,
  });
  const cd = caller.data as any;
  push('caller_supplied_price', {
    code: caller.code,
    priceCentsPerUnit: cd.priceCentsPerUnit,
    basePriceCentsPerUnit: cd.basePriceCentsPerUnit,
    ignoredArgs: cd.ignoredArgs,
    standing: cd.standing,
    nextStanding: cd.nextStanding,
  });

  // Second-day sale: does the blended standing move at all?
  setDay(session, 2);
  const s2 = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 100 });
  const d2 = s2.data as any;
  push('day2_sale_100bu', {
    code: s2.code,
    priceCentsPerUnit: d2.priceCentsPerUnit,
    standing: d2.standing,
    nextStanding: d2.nextStanding,
    remainingCapacity: d2.remainingCapacity,
    buyerStandingAfter: (session.run.state.extendedSystems as any)?.marketSalePaths?.counterpartyStanding?.['direct_csa'],
  });

  // Capacity: fill the 600-unit day and attempt one more.
  const fill = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 500 });
  const over = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 1 });
  push('capacity_after_600', {
    fillCode: fill.code,
    fillRemaining: (fill.data as any).remainingCapacity,
    overCode: over.code,
    overData: over.data,
  });
}

async function armCertGate() {
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  addLot(session, 'L-C1', 'corn', 500, 460);
  setDay(session, 90);

  const blocked = await invokeTool(session, 'sell_direct', { channel: 'food_hub', crop: 'corn', quantity: 10 });
  push('food_hub_before_cert', { code: blocked.code, data: blocked.data });

  const apply = await invokeTool(session, 'apply_certification', { certification: 'local_csa', acres: 40 });
  push('apply_local_csa', { code: apply.code, data: apply.data });

  const chans = await invokeTool(session, 'get_market_channels', { cropId: 'corn' });
  const hub = (chans.data as any).channels.find((r: any) => r.id === 'food_hub');
  push('food_hub_gate_after_apply', {
    gateSatisfied: hub.gateSatisfied,
    requires_certification: hub.requires_certification,
    effectivePremiumPct: hub.effectivePremiumPct,
  });

  const after = await invokeTool(session, 'sell_direct', { channel: 'food_hub', crop: 'corn', quantity: 10 });
  push('food_hub_sale_after_apply', {
    code: after.code,
    data: after.code === 'OK'
      ? {
          priceCentsPerUnit: (after.data as any).priceCentsPerUnit,
          basePriceCentsPerUnit: (after.data as any).basePriceCentsPerUnit,
          certificationPremiumPct: (after.data as any).certificationPremiumPct,
          premiumWithheldReason: (after.data as any).premiumWithheldReason,
          standing: (after.data as any).standing,
        }
      : after.data,
  });

  const appId = (session.run.state.extendedSystems as any)?.certifications?.applications?.[0]?.id;
  const rec = await invokeTool(session, 'log_certification_record', {
    applicationId: appId, fieldId: 'F-001', kind: 'field_work', day: 90, yearIndex: 0,
  });
  push('log_cert_record_field', { applicationId: appId, code: rec.code, data: rec.data });
}

async function armDeliveryBookingStanding() {
  const run = await createRun({ seed: '1', competitors: false, spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  addLot(session, 'L-B1', 'corn', 500, 460);
  setDay(session, 5, 1); // afternoon

  const booked = await invokeTool(session, 'schedule_delivery', {
    dest: 'direct_csa', bushels: 50, deliveryDay: 5,
  });
  push('schedule_delivery_direct_csa', { code: booked.code, data: booked.data });

  const sale = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 50 });
  const d = sale.data as any;
  push('sale_with_today_delivery_booking', {
    code: sale.code,
    standing: d.standing,
    nextStanding: d.nextStanding,
    priceCentsPerUnit: d.priceCentsPerUnit,
  });

  // A later booking (due in the future) must not count as late.
  setDay(session, 6, 0);
  const booked2 = await invokeTool(session, 'schedule_delivery', {
    dest: 'direct_csa', bushels: 25, deliveryDay: 9,
  });
  const sale2 = await invokeTool(session, 'sell_direct', { channel: 'direct_csa', crop: 'corn', quantity: 25 });
  const d2 = sale2.data as any;
  push('sale_with_future_delivery_booking', {
    bookCode: booked2.code,
    code: sale2.code,
    standing: d2.standing,
    nextStanding: d2.nextStanding,
  });
}

await armOrientationPremiumLabourStanding();
await armCertGate();
await armDeliveryBookingStanding();
console.log(`TOTAL_ROWS ${out.length}`);
