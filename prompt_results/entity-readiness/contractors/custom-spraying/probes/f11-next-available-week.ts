/** Probe: nextAvailableWeek skips a week that cannot absorb the requested field crew-days. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import { contractorWeekQuote } from '../../../../../src/farmbench/engine/contractor-capacity.ts';
import { contractorMarketView } from '../../../../../src/farmbench/tools/registry/machinery.ts';

const catalog = await loadCatalogBundle();
const state = buildStartingState(catalog);
const field = state.fields.find((candidate) => candidate.energyUse === undefined);
if (field === undefined) throw new Error('no hireable field');
const poolCrewDays = contractorWeekQuote('probe-f11', 'spraying', 0, state.clock.yearIndex).poolCrewDays;
const constrained = {
  ...state,
  programsState: {
    ...(state.programsState ?? { applications: [] }),
    funds: {
      ...(state.programsState?.funds ?? {}),
      [`hire_contractor_crew:${state.clock.yearIndex}:0:spraying`]: Math.max(0, poolCrewDays - 2),
    },
  },
};
const view = contractorMarketView(constrained, 'probe-f11', 8, { fieldId: field.id });
const row = view.rows.find((candidate) => candidate.service === 'spraying');
console.log('weeks0available', row?.weeks[0]?.availableCrewDays, 'required', Math.max(1, Math.ceil(field.acres / 10)), 'nextAvailableWeek', row?.nextAvailableWeek);
