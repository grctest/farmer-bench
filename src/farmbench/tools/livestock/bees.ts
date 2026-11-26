/** Defines agent tools for bee-colony care, pollination, and honey-related actions. */
import {
  apiarySaleBlocked,
  honeyLotHoldUntilTick,
  lotHoldActive,
} from '../../engine/food-safety.ts';
import {
  forcedTreatmentCondemnsLot,
  forcedTreatmentStandingHit,
} from '../../engine/operational-rule-helpers.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Shared bees tool entries constant used across bees calculations. */
export const beesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 41,
    tool: {
      name: 'get_bee_treatment_guard',
      domain: 'bees',
      action: 'get_bee_guard',
      phase: '*',
      description:
        'State-aware treatment guard for a colony: reports live mite load, honey on the hive, treatment withdrawal status and whether a forced treatment would condemn the supers. Honey from a treated hive is held off sale until the withdrawal window clears. Pass colonyId; without it the first honey-bearing colony is used. Explicit supersOn remains available for dry-run previews.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const colonyId = stringArgAny(input, 'colonyId', 'colony_id', 'hiveId');
        const entry =
          colonyId.length > 0
            ? state.apiary.find((candidate) => candidate.colony.id === colonyId)
            : state.apiary.find((candidate) => candidate.colony.honeyKg > 0);
        if (entry === undefined) {
          const supersOn =
            input['supersOn'] === true ||
            (typeof input['honeyKg'] === 'number' && input['honeyKg'] > 0);
          return {
            state,
            code: 'NOT_FOUND',
            data: {
              colonyId,
              condemns: forcedTreatmentCondemnsLot(supersOn),
              enablingTool: 'manage_bees action:establish',
            },
          };
        }
        const honeyKg = entry.colony.honeyKg;
        const supersOn =
          input['supersOn'] === undefined
            ? honeyKg > 0
            : input['supersOn'] === true;
        const condemns = forcedTreatmentCondemnsLot(supersOn);
        const withdrawalUntil = entry.honeyWithdrawalUntilTick;
        const lotHoldUntil = honeyLotHoldUntilTick(withdrawalUntil);
        const inWithdrawal =
          withdrawalUntil !== undefined && withdrawalUntil > state.clock.ticks;
        const honeySaleBlocked = apiarySaleBlocked(state, 'honey_extracted');
        const withdrawalDaysRemaining = inWithdrawal
          ? Math.ceil(((withdrawalUntil as number) - state.clock.ticks) / 4)
          : 0;
        return {
          state,
          code: 'OK',
          data: {
            colonyId: entry.colony.id,
            miteLevel: entry.colony.miteLevel,
            healthPct: entry.colony.healthPct,
            honeyKg,
            supersOn,
            condemns,
            inWithdrawal,
            withdrawalDaysRemaining,
            honeySaleBlocked,
            lotHoldActive: lotHoldActive(
              lotHoldUntil === undefined
                ? {}
                : { lotHoldUntilTick: lotHoldUntil },
              state.clock.ticks,
            ),
            standingHit: condemns ? forcedTreatmentStandingHit() : 0,
            enablingTool: condemns
              ? 'manage_bees action:harvest honey before a forced treatment'
              : 'manage_bees action:treat with a mite-treatment dose',
          },
        };
      },
    },
  },
];
