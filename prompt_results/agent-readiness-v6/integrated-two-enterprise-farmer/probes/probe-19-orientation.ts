/**
 * Fixed-seed public-dispatcher probe: stage 1 orientation (seed 1).
 *
 * In-memory only; no live model provider.
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-orientation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  availableToolsForState,
  providerVisibleTools,
} from '../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession({
  ...run,
  state: {
    ...run.state,
    clock: { ...run.state.clock, phase: 'evening', ticks: 2 },
  },
});
const state = session.run.state;
const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));

show('OPENING', {
  seed: run.seed,
  day: state.clock.day,
  yearIndex: state.clock.yearIndex,
  phase: state.clock.phase,
  cashCents: state.finance.cashCents,
  operatingLineCents: state.finance.operatingLineCents,
  fields: state.fields.map((field) => ({
    id: field.id,
    acres: field.acres,
    cropStand: field.cropStand?.cropId ?? null,
    stage: field.cropStand?.stage ?? null,
  })),
  herd: state.livestock.map((herd) => ({
    id: herd.id,
    speciesId: herd.speciesId,
    head: herd.head,
  })),
  apiary: state.apiary.map((entry) => entry.colony.id),
  machines: state.machinery.machines.map((machine) => machine.equipmentId),
  activeDomains: availableToolsForState(state, 'evening').length,
  inventoryLots: state.inventory
    .filter((lot) => lot.quantity > 0)
    .map((lot) => ({
      id: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      valueCents: lot.valueCents,
    })),
  apiaryCatalog: run.catalog.apiary.colony,
  runConfig: run.state.runConfig,
});

const providerNames = providerVisibleTools().map((tool) => tool.name);
const interest = /field_status|herd_status|apiary|profit_levers|observation|bees|forage|livestock|manure|work_order|capacity|sell_|spot/;
show('PROVIDER_TOOLS', {
  count: providerNames.length,
  matching: providerNames.filter((name) => interest.test(name)).sort(),
});

const available = availableToolsForState(state, 'evening')
  .map((tool) => tool.name)
  .filter((name) => interest.test(name));
show('AVAILABLE_TOOLS', available.sort());

const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

for (const [name, args] of [
  ['get_field_status', {}],
  ['get_herd_status', {}],
  ['get_apiary_quality', {}],
  ['get_profit_levers', {}],
  ['get_observation', {}],
] as const) {
  const result = await call(name, args as Record<string, unknown>);
  const data = (result.data ?? {}) as Record<string, unknown>;
  show(`CALL ${name}`, {
    ok: result.ok,
    code: result.code,
    keys: Object.keys(data).sort(),
  });
}
