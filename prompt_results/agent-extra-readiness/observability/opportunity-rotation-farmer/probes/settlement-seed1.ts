/** Fixed-seed settlement + advertised-lever probes. Public dispatcher only. */
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  PROFIT_OPPORTUNITIES,
  visibleProfitOpportunities,
} from '../../../../src/farmbench/engine/profit-opportunities.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
const out: Record<string, unknown> = {};
const visIds = (s: Session) => visibleProfitOpportunities(s.run.state).map((o) => o.id);
const top = (s: Session) =>
  (buildObservation(s.run.state).opportunities ?? []).map((o) => o.id);
async function call(s: Session, tool: string, args: Record<string, unknown>) {
  const r = await invokeTool(s, tool, args);
  return { ok: r.ok, code: r.code, data: r.data };
}

const a = createSession(await createRun({ seed: '1' }));
out.advertised_direct_sale = {
  lever_visible_at_opening: visIds(a).includes('direct_sale'),
  opening_inventory: a.run.state.inventory.map((l: any) => ({
    id: l.id,
    productId: l.productId,
    quantity: l.quantity,
  })),
  sell_direct_diesel: await call(a, 'sell_direct', {
    channel: 'direct_local',
    crop: 'diesel',
  }).then((r) => ({ ok: r.ok, code: r.code })),
};

await call(a, 'manage_bees', { action: 'establish' });
for (let d = 0; d < 180; d += 1) await invokeTool(a, 'advance_one_day', {});
await invokeTool(a, 'end_phase', {});
await invokeTool(a, 'end_phase', {});
const before = {
  clock: { ...a.run.state.clock },
  cashCents: a.run.state.finance.cashCents,
  honeyKg: a.run.state.apiary[0]?.colony?.honeyKg ?? null,
  postings: a.run.state.ledger.postings.length,
  top8: top(a),
  beesLeverVisible: visIds(a).includes('bees'),
};
const harvest = await call(a, 'manage_bees', { action: 'harvest' });
const cashAfterHarvest = a.run.state.finance.cashCents;
const sale = await call(a, 'sell_product', {
  product: 'honey_extracted',
  lotId: (harvest.data as any)?.lotId ?? '',
  quantity: 1,
});
out.honey_settlement = {
  before,
  harvest: { ok: harvest.ok, code: harvest.code },
  harvest_data: harvest.data,
  afterHarvest: {
    cashCents: cashAfterHarvest,
    honeyKg: a.run.state.apiary[0]?.colony?.honeyKg ?? null,
    postings: a.run.state.ledger.postings.length,
    top8: top(a),
    beesLeverVisible: visIds(a).includes('bees'),
  },
  harvestCashDeltaCents: cashAfterHarvest - before.cashCents,
  sale: { ok: sale.ok, code: sale.code, data: sale.data },
  finalCashCents: a.run.state.finance.cashCents,
  saleCashDeltaCents: a.run.state.finance.cashCents - cashAfterHarvest,
};

const b = createSession(await createRun({ seed: '1' }));
const orchard = await call(b, 'establish_perennial_block', {
  fieldId: 'F-001',
  cropId: 'apple',
  trainingSystem: 'open_center',
});
out.perennial_rotation = {
  establish: { ok: orchard.ok, code: orchard.code },
  blocks: b.run.state.extendedSystems?.perennialBlocks ?? null,
  catalog_has_lever: PROFIT_OPPORTUNITIES.some((l) => l.id === 'perennial'),
  visible_after_orchard: visIds(b).includes('perennial'),
  in_top8_after_orchard: top(b).includes('perennial'),
  top8: top(b),
};

console.log(JSON.stringify(out, null, 2));
