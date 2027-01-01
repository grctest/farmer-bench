/** Tools for species-specific husbandry chores. */
import {
  contaminatedEggLots,
  disposeContaminatedEggs,
} from '../../engine/food-safety.ts';
import {
  HERD_CHORE_PHASE_CAP,
  recordDirectHerdChore,
} from '../../engine/herd-work.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import { stockOperatorQualified } from '../../engine/routine-husbandry.ts';
import {
  isSpeciesChoreId,
  performSpeciesChore,
  registerSpeciesDetail,
  SPECIES_CHORE_CARE_TASKS,
  SPECIES_CHORES,
  speciesChoreAlerts,
  speciesChoreProjection,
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
      actions: Object.keys(SPECIES_CHORES),
      phase: 'M/A/E',
      description:
        "Perform one paid species chore: check_brooder, manage_litter, collect_eggs (collects eggs into one saleable egg lot; once per day), hoof_check, parasite_check, walk_guardian_dogs, repair_yard, water_yard or mortality_pickup (any herd with undisposed mortalities, once per day). Run intervals are enforced at execution; rejected on incompatible species and before a chore's interval has elapsed.",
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
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: { herdId, choreId, ...(result.data ?? {}) },
          };
        }
        // Species chores consume the same direct phase allowance as routine
        // livestock work: each chore over HERD_CHORE_PHASE_CAP is priced as
        // overtime through the shared herd-work ledger path. Chores that
        // already write a care task claim their crew hours through that ledger,
        // so only the rest book a direct-chore hour row.
        const choreHours =
          SPECIES_CHORE_CARE_TASKS[choreId] === undefined
            ? SPECIES_CHORES[choreId].hours
            : 0;
        const usage = recordDirectHerdChore(
          result.state,
          herdId,
          state.clock,
          choreHours,
        );
        return {
          state: usage.state,
          code: 'OK',
          data: {
            ...result.data,
            directCharge: true,
            choreCount: usage.count,
            chorePhaseCap: HERD_CHORE_PHASE_CAP,
            choreCapacityBound: usage.count > HERD_CHORE_PHASE_CAP,
            overtimeCents: usage.overtimeCents,
          },
        };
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
        const alerts = speciesChoreAlerts(state);
        return {
          state,
          code: 'OK',
          data: {
            herds: state.livestock.map((herd) => ({
              herdId: herd.id,
              speciesId: herd.speciesId,
              registered: herd.speciesDetail !== undefined,
              ...(herd.speciesDetail ?? {}),
            })),
            due: speciesChoreProjection(state),
            dueCount: alerts.length,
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
        // A pledged egg lot cannot be destroyed without a recorded release,
        // exactly like every other lot-consuming outlet.
        const lien = lienSaleStatusForLot(state, lotId);
        if (lien.saleBlocked) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              lotId,
              enablingTool: lien.enablingTool ?? 'pay_off_lien',
              payoffReady: lien.payoffReady,
            },
          };
        }
        const result = disposeContaminatedEggs(state, lotId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { lotId } };
      },
    },
  },
];
