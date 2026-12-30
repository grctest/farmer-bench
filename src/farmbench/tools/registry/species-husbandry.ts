/** Tools for species-specific husbandry chores. */
import {
  contaminatedEggLots,
  disposeContaminatedEggs,
} from '../../engine/food-safety.ts';
import { stockOperatorQualified } from '../../engine/routine-husbandry.ts';
import {
  isSpeciesChoreId,
  performSpeciesChore,
  registerSpeciesDetail,
  speciesChoreAlerts,
} from '../../engine/species-husbandry.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[livestock-systems#Livestock systems#Species-specific husbandry]]
/** Tool entries for the species-husbandry surface. */
export const speciesHusbandryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 94.6,
    tool: {
      name: 'register_species_detail',
      domain: 'livestock',
      action: 'register_species_detail',
      phase: 'M/A/E',
      description:
        'Enable species-specific chores for a poultry, small-ruminant or guardian-dog herd. Free; repeat registration returns PRECONDITION_FAILED. Performing a chore also enables the seam.',
      invoke: (state, args) => {
        const herdId = stringArgAny(asRecord(args), 'herdId', 'herd_id');
        const result = registerSpeciesDetail(state, herdId);
        return result.ok
          ? { state: result.state, code: 'OK', data: { herdId } }
          : { state, code: result.code, data: { herdId } };
      },
    },
  },
  {
    order: 94.7,
    tool: {
      name: 'perform_species_chore',
      domain: 'livestock',
      action: 'perform_species_chore',
      phase: 'M/A/E',
      description:
        'Perform one paid species chore: check_brooder, manage_litter, collect_eggs (collects eggs into one saleable egg lot; once per day), hoof_check, parasite_check, walk_guardian_dogs or mortality_pickup (any registered species, once per day). Rejected on incompatible species.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const choreId = stringArgAny(input, 'choreId', 'chore');
        const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
        const ignoredArgs = input['skill'] === undefined ? [] : ['skill'];
        if (!stockOperatorQualified(state, operatorId)) {
          return {
            state,
            code: 'OPERATOR_NOT_QUALIFIED',
            data: {
              operatorId,
              herdId,
              choreId,
              enablingTool: 'manage_workforce',
              ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
            },
          };
        }
        if (!isSpeciesChoreId(choreId)) {
          return { state, code: 'UNKNOWN_TASK', data: { choreId } };
        }
        const result = performSpeciesChore(state, herdId, choreId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { herdId, choreId } };
      },
    },
  },
  {
    order: 94.8,
    tool: {
      name: 'get_species_status',
      domain: 'livestock',
      action: 'get_species_status',
      phase: '*',
      readOnly: true,
      description:
        'Report species detail, due chores and collected egg units for herds. Read-only.',
      invoke: (state) => {
        const contaminated = contaminatedEggLots(state);
        return {
          state,
          code: 'OK',
          data: {
            herds: state.livestock
              .filter((herd) => herd.speciesDetail !== undefined)
              .map((herd) => ({
                herdId: herd.id,
                speciesId: herd.speciesId,
                ...herd.speciesDetail,
              })),
            due: speciesChoreAlerts(state).length,
            ...(contaminated.length === 0
              ? {}
              : { contaminatedEggLots: contaminated }),
          },
        };
      },
    },
  },
  {
    order: 94.9,
    tool: {
      name: 'dispose_contaminated_eggs',
      domain: 'livestock',
      action: 'dispose_contaminated_eggs',
      phase: 'M/A/E',
      description:
        'Dispose of one contaminated egg lot at the posted once-keyed loss. Removes the lot and clears the consumption block; a missing or clean lot is rejected.',
      invoke: (state, args) => {
        const lotId = stringArgAny(asRecord(args), 'lotId', 'lot_id');
        const result = disposeContaminatedEggs(state, lotId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { lotId } };
      },
    },
  },
];
