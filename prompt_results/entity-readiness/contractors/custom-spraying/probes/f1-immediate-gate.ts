/** Probe: immediate contractor spraying shares the spray_field scouting-threshold gate. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../../../src/farmbench/engine/clock.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
let state = buildStartingState(catalog);
const field = state.fields.find((candidate) => candidate.energyUse === undefined);
if (field === undefined) throw new Error('no hireable field');
state = {
  ...state,
  inventory: [
    ...state.inventory,
    { id: 'L-PROBE-HERB', productId: 'herbicide-broadleaf', quantity: 1000, unit: 'L', valueCents: 100000 },
  ],
  fields: state.fields.map((candidate) =>
    candidate.id === field.id
      ? {
          ...candidate,
          cropStand: {
            cropId: 'corn',
            plantingYear: 0,
            plantingDay: 1,
            stage: 'vegetative',
            gddAccrued: 200,
            gddTarget: 1200,
            baseTempC: 10,
          } as never,
        }
      : candidate,
  ),
  clock: clockAtTick((state.clock.yearIndex * 365 + 1) * 4 + PHASES.indexOf('morning')),
};
const ctx = { catalog, seed: 'probe-f1' };
const hire = findTool('hire_contractor');
const spray = findTool('spray_field');
if (hire === undefined || spray === undefined) throw new Error('missing tool');
const immediate = hire.invoke(state, { service: 'spraying', fieldId: field.id, acres: 10, productId: 'herbicide-broadleaf', rateLPerAcre: 1 }, ctx);
const booked = spray.invoke(state, { fieldId: field.id, productId: 'herbicide-broadleaf', rateLPerAc: 1 }, ctx);
console.log('immediate', immediate.code, JSON.stringify(immediate.data));
console.log('spray_field', booked.code, JSON.stringify(booked.data));
