/** Fixed-seed --seed 1 opportunity-rotation audit. Public tool surface only. */
import { activeDomains } from '../../../../src/farmbench/engine/active-domains.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  PROFIT_OPPORTUNITIES,
  visibleProfitOpportunities,
} from '../../../../src/farmbench/engine/profit-opportunities.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  TOOL_REGISTRY,
  availableToolsForState,
  exportToolSchemas,
} from '../../../../src/farmbench/tools/registry.ts';

type Session = ReturnType<typeof createSession>;
const out: Record<string, unknown> = {};
const names = TOOL_REGISTRY.map((t) => t.name);
const top = (s: Session) =>
  (buildObservation(s.run.state).opportunities ?? []).map((o) => o.id);
const visIds = (s: Session) => visibleProfitOpportunities(s.run.state).map((o) => o.id);
const dom = (s: Session) => [...activeDomains(s.run.state)];
const cash = (s: Session) => s.run.state.finance.cashCents;
async function call(s: Session, tool: string, args: Record<string, unknown>) {
  const r = await invokeTool(s, tool, args);
  return { ok: r.ok, code: r.code, data: r.data };
}

const s = createSession(await createRun({ seed: '1' }));

out.stage1_exposure = {
  seed: '1',
  toolCount: TOOL_REGISTRY.length,
  get_observation_registered: names.includes('get_observation'),
  get_profit_levers_registered: names.includes('get_profit_levers'),
  schemas: exportToolSchemas().length,
  get_profit_levers_focus_in_schema: Object.keys(
    (exportToolSchemas().find((x) => x.name === 'get_profit_levers') as any)
      ?.inputSchema?.properties ?? {},
  ).includes('focus'),
  availableMorning: availableToolsForState(s.run.state, 'morning')
    .map((t) => t.name)
    .filter((n) => ['get_observation', 'get_profit_levers'].includes(n)),
  obs_call: ((r) => ({ ok: r.ok, code: r.code }))(await invokeTool(s, 'get_observation', {})),
  levers_call: ((r) => ({ ok: r.ok, code: r.code, count: (r.data as any)?.levers?.length }))(
    await invokeTool(s, 'get_profit_levers', {}),
  ),
};

out.stage2_source = {
  catalog_levers: PROFIT_OPPORTUNITIES.length,
  visible_now: visIds(s).length,
  observation_top: top(s),
  levers_first_12: visIds(s).slice(0, 12),
  focus_bees_before: await call(s, 'get_profit_levers', { focus: 'bees' }).then(
    (r) => (r.data as any)?.levers?.length,
  ),
};

const trace: Record<string, unknown>[] = [];
function snap(label: string) {
  trace.push({ label, day: s.run.state.clock.day, domains: dom(s), top8: top(s) });
}
snap('opening');
const actions: [string, Record<string, unknown>][] = [
  ['manage_bees', { action: 'establish' }],
  ['buy_livestock', { speciesId: 'dairy_cow', head: 2 }],
  ['build_processing_line', { kind: 'cheese' }],
  ['build_fish_pond', { fieldId: 'F-001', acres: 1 }],
  ['build_protected_structure', { fieldId: 'F-001', structureKind: 'greenhouse' }],
  ['establish_perennial_block', { fieldId: 'F-001', cropId: 'apple' }],
  ['offer_agritourism', { offeringId: 'u_pick' }],
];
const results: Record<string, unknown> = {};
for (const [tool, args] of actions) {
  const r = await call(s, tool, args);
  results[tool] = { ok: r.ok, code: r.code };
  snap(`after:${tool}`);
}
out.stage3_4_rotation = {
  actions: results,
  trace,
  final_visible_count: visIds(s).length,
  final_levers_count: (await call(s, 'get_profit_levers', {}).data as any)?.levers?.length,
  perennial_in_top8_after_orchard: top(s).includes('perennial'),
  bees_in_top8_after_establish: trace.some((t: any) =>
    t.label === 'after:manage_bees' && t.top8.includes('bees'),
  ),
};

const lotBefore = s.run.state.inventory.length;
const direct = await call(s, 'sell_direct', { channel: 'direct', crop: 'diesel' });
const valBatch = await call(s, 'process_value_added_batch', {
  lineId: s.run.state.extendedSystems?.valueAdded?.lines?.[0]?.id ?? '',
  lotId: s.run.state.inventory.find((l: any) => l.productId === 'milk')?.id ?? '',
});
out.stage6_action = {
  cash_start: 10000000,
  cash_after_pivot: cash(s),
  inventory_lots_before: lotBefore,
  direct_sale_on_input_inventory: {
    ok: direct.ok,
    code: direct.code,
    advertised_lever_visible: visIds(s).includes('direct_sale'),
  },
  value_added_batch_without_raw_lot: {
    ok: valBatch.ok,
    code: valBatch.code,
    advertised_lever_visible: visIds(s).includes('value_added_batch'),
  },
};

out.stage5_count = {
  doc_claim: 'up to four',
  source_cap_MAX_OBSERVED_OPPORTUNITIES: 8,
  observed_observation_max: 8,
  catalog_levers: PROFIT_OPPORTUNITIES.length,
  get_profit_levers_returns: (await call(s, 'get_profit_levers', {}).data as any)?.levers?.length,
};

const s2 = createSession(await createRun({ seed: '1' }));
await call(s2, 'manage_bees', { action: 'establish' });
const samples: Record<string, unknown>[] = [];
for (let d = 1; d <= 365; d += 1) {
  if (d === 180) await call(s2, 'manage_bees', { action: 'establish' });
  const r = await invokeTool(s2, 'advance_one_day', {});
  if (!r.ok) {
    samples.push({ day: d, aborted: r.code });
    break;
  }
  if ([1, 90, 180, 181, 270, 365].includes(d)) {
    const o = buildObservation(s2.run.state);
    samples.push({
      day: o.day,
      yearIndex: o.yearIndex,
      phase: o.phase,
      ticks: o.tick,
      domains: dom(s2),
      top8: top(s2),
      visible_count: visIds(s2).length,
      apiary_honey_kg: s2.run.state.apiary[0]?.colony?.honeyKg ?? null,
    });
  }
}
for (let i = 0; i < 2; i += 1) await invokeTool(s2, 'end_phase', {});
const harvest = await call(s2, 'manage_bees', { action: 'harvest' });
out.stage7_8_season = {
  samples,
  harvest_in_evening: { ok: harvest.ok, code: harvest.code },
  final_clock: s2.run.state.clock,
  final_cash: cash(s2),
};

console.log(JSON.stringify(out, null, 2));
