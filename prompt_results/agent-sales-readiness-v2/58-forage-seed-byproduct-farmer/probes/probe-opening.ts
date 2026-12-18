/**
 * Fixed-seed opening probe: what the forage/seed/byproduct persona starts with.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-opening.ts
 * No test suite, no provider: createRun(seed 1) + session reads only.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
const state = session.run.state;
const observation = buildObservation(state, {
  seed: SEED,
  catalog: run.catalog,
  round: 0,
  maxRounds: 10,
  roundsLeft: 10,
  yesterdayResult: null,
});
const toolNames = availableToolsForState(state, state.clock.phase).map((tool) => tool.name);

console.log(
  JSON.stringify(
    {
      seed: SEED,
      clock: state.clock,
      cashCents: state.finance.cashCents,
      fields: state.fields.map((field) => ({
        id: field.id,
        acres: field.acres,
        crop: field.cropStand?.cropId ?? null,
        stage: field.cropStand?.stage ?? null,
        pastureAcres: field.pastureAcres ?? 0,
        forageKgHa: field.forageKgHa ?? 0,
      })),
      herds: state.livestock.map((herd) => ({
        id: herd.id,
        species: herd.speciesId,
        head: herd.head,
      })),
      inventory: state.inventory.map((lot) => ({
        id: lot.id,
        productId: lot.productId,
        quantity: lot.quantity,
        unit: lot.unit,
        valueCents: lot.valueCents,
      })),
      machinery: state.machinery.machines.map((machine) => ({
        id: machine.machineId,
        kind: machine.kind,
      })),
      forageSeamPresent: state.extendedSystems?.forage !== undefined,
      apiaryColonies: state.apiary.length,
      tools: {
        sell_forage: toolNames.includes('sell_forage'),
        sell_product: toolNames.includes('sell_product'),
        sell_spot: toolNames.includes('sell_spot'),
        sell_direct: toolNames.includes('sell_direct'),
        sell_bulk_lot: toolNames.includes('sell_bulk_lot'),
        manage_forage: toolNames.includes('manage_forage'),
        manage_pasture: toolNames.includes('manage_pasture'),
        order_input: toolNames.includes('order_input'),
      },
      observationForage: observation.forage,
      saleableLots: observation.sales?.saleableLots ?? [],
    },
    null,
    2,
  ),
);
