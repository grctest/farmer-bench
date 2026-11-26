/** Tools for establishing and managing orchard and vineyard blocks. */
// @lat: [[crops#Orchard and perennial husbandry]]
import {
  establishBlock,
  FAST_BEARING_PERENNIAL_PROVISIONAL,
  harvestBlock,
  isPerennialCropId,
  isTrainingSystem,
  PERENNIAL_PROFILES,
  perennialBlockAlerts,
  perennialBlockValueCents,
  pruneBlock,
  recordBlockYield,
  removeBlock,
  sellPerennialFruitLot,
  TRAINING_SYSTEM_FACTORS,
  type TrainingSystem,
  thinFruit,
} from '../../engine/perennial-blocks.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Care-window disclosure attached to care successes and rejections. */
function careWindowData(
  state: FarmState,
  fieldId: string,
  kind: 'prune' | 'thin',
): Record<string, unknown> {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const block = field?.perennialBlock;
  if (block === undefined) return {};
  const profile =
    PERENNIAL_PROFILES[block.cropId as keyof typeof PERENNIAL_PROFILES];
  if (profile === undefined) return {};
  const startDay =
    kind === 'prune' ? profile.dormantStartDay : profile.thinStartDay;
  const endDay = kind === 'prune' ? profile.dormantEndDay : profile.thinEndDay;
  const day = state.clock.day;
  const open =
    startDay <= endDay
      ? day >= startDay && day <= endDay
      : day >= startDay || day <= endDay;
  return {
    expectedWindow: { startDay, endDay },
    windowOpen: open,
    nextOpenDay: open ? null : startDay,
  };
}

/** Tool entries for the perennial-block surface. */
export const perennialBlockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 147,
    tool: {
      name: 'establish_perennial_block',
      domain: 'field_work',
      action: 'establish_perennial_block',
      phase: 'M/A/E',
      description:
        'Establish a priced apple, grape, peach, cherry or first-year-bearing strawberry block with a training system. Orchard ids are block-level and never enter the annual crop catalog.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropId = stringArgAny(input, 'cropId', 'crop');
        const trainingSystem = stringArgAny(
          input,
          'trainingSystem',
          'training_system',
        );
        if (!isPerennialCropId(cropId) || !isTrainingSystem(trainingSystem)) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: {
              cropId,
              validKinds: Object.keys(PERENNIAL_PROFILES),
              trainingSystems: Object.keys(TRAINING_SYSTEM_FACTORS),
            },
          };
        }
        const result = establishBlock(
          state,
          fieldId,
          cropId,
          trainingSystem,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId, cropId } };
      },
    },
  },
  {
    order: 148,
    tool: {
      name: 'prune_perennial_block',
      domain: 'field_work',
      action: 'prune_perennial_block',
      phase: 'M/A/E',
      description:
        'Perform one dormant-season pruning pass on a perennial block. Paid, annual and rejected outside the crop dormancy window.',
      invoke: (state, args) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const result = pruneBlock(state, fieldId, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                ...result.data,
                ...careWindowData(state, fieldId, 'prune'),
              },
            }
          : {
              state,
              code: result.code,
              data: { fieldId, ...careWindowData(state, fieldId, 'prune') },
            };
      },
    },
  },
  {
    order: 149,
    tool: {
      name: 'thin_perennial_fruit',
      domain: 'field_work',
      action: 'thin_perennial_fruit',
      phase: 'M/A/E',
      description:
        'Set a fruit-thinning crop-load percentage on a perennial block within its thinning window. Overloading the block lowers fruit quality.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropLoadPct = numberArg(input, 'cropLoadPct', 0);
        const result = thinFruit(state, fieldId, cropLoadPct, state.clock);
        const window = careWindowData(state, fieldId, 'thin');
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { ...result.data, ...window },
            }
          : {
              state,
              code: result.code,
              data: { fieldId, cropLoadPct, ...window },
            };
      },
    },
  },
  {
    order: 150.5,
    tool: {
      name: 'harvest_perennial_block',
      domain: 'field_work',
      action: 'harvest_perennial_block',
      phase: 'M/A/E',
      description:
        'Harvest a bearing orchard or vineyard block into a value-bearing fruit lot, recording one annual yield observation for biennial-bearing decisions. Rejected while juvenile or after this year’s harvest.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const result = harvestBlock(
          state,
          fieldId,
          state.clock,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId } };
      },
    },
  },
  {
    order: 150.55,
    tool: {
      name: 'sell_perennial_fruit',
      domain: 'field_work',
      action: 'sell_perennial_fruit',
      phase: 'M/A/E',
      description:
        'Settle a harvested fruit lot for cash at its recorded quality-adjusted book value. Fruit ids have no external quote, so the lot value is authoritative.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const result = sellPerennialFruitLot(state, lotId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { lotId } };
      },
    },
  },
  {
    order: 150.6,
    tool: {
      name: 'record_block_yield',
      domain: 'field_work',
      action: 'record_block_yield',
      phase: 'M/A/E',
      description:
        'Record one bounded annual yield observation on a perennial block so biennial-bearing quality effects can fire. Duplicate-year and invalid scores are ignored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const yieldScore = numberArg(input, 'yieldScore', Number.NaN);
        const next = recordBlockYield(
          state,
          fieldId,
          yieldScore,
          state.clock,
          true,
        );
        return {
          state: next,
          code: next === state ? 'PRECONDITION_FAILED' : 'OK',
          data: { fieldId, yieldScore },
        };
      },
    },
  },
  {
    order: 150.7,
    tool: {
      name: 'remove_perennial_block',
      domain: 'field_work',
      action: 'remove_perennial_block',
      phase: 'M/A/E',
      description:
        'Remove an established block, release its NAV-bearing structure and recover an age-based salvage cash payment. The only capital exit for an orchard investment.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const result = removeBlock(state, fieldId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId } };
      },
    },
  },
  {
    order: 150.85,
    tool: {
      name: 'get_perennial_profiles',
      domain: 'field_work',
      action: 'get_perennial_profiles',
      phase: '*',
      readOnly: true,
      description:
        'Pre-commitment disclosure for every orchard/vineyard profile: bearing age, care windows, establishment cost, yield and price bands, and whether the block can monetize inside the 365-day horizon. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          profiles: Object.entries(PERENNIAL_PROFILES).map(
            ([cropId, profile]) => ({
              cropId,
              label: profile.label,
              bearingAgeYears: profile.bearingAgeYears,
              careWindows: {
                dormantPrune: {
                  startDay: profile.dormantStartDay,
                  endDay: profile.dormantEndDay,
                },
                fruitThin: {
                  startDay: profile.thinStartDay,
                  endDay: profile.thinEndDay,
                },
              },
              establishmentCostCentsPerAcre:
                profile.establishmentCostCentsPerAcre,
              yieldLbPerAcreAtBearing: profile.yieldLbPerAcreAtBearing,
              priceCentsPerLb: profile.priceCentsPerLb,
              realizableValueCentsPerAcre: Math.round(
                profile.yieldLbPerAcreAtBearing * profile.priceCentsPerLb,
              ),
              noMonetizationPath: profile.bearingAgeYears > 1,
              yearsToBearing: profile.bearingAgeYears,
              ...(cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
                ? { provisional: FAST_BEARING_PERENNIAL_PROVISIONAL }
                : {}),
              trainingSystems: Object.entries(TRAINING_SYSTEM_FACTORS).map(
                ([system, factors]) => ({
                  system,
                  trainingSystemYieldFactor: factors.yieldFactor,
                  trainingSystemCostFactor: factors.costFactor,
                }),
              ),
            }),
          ),
        },
      }),
    },
  },
  {
    order: 150.8,
    tool: {
      name: 'get_perennial_status',
      domain: 'field_work',
      action: 'get_perennial_status',
      phase: '*',
      readOnly: true,
      description:
        'Report perennial blocks, their training systems, crop load and overdue care. Read-only.',
      invoke: (state) => {
        const blocks = state.fields
          .filter((field) => field.perennialBlock !== undefined)
          .map((field) => {
            const block = field.perennialBlock;
            if (block === undefined) return null;
            const profile = Object.hasOwn(PERENNIAL_PROFILES, block.cropId)
              ? PERENNIAL_PROFILES[
                  block.cropId as keyof typeof PERENNIAL_PROFILES
                ]
              : undefined;
            const ageYears =
              state.clock.yearIndex - block.establishedYearIndex + 1;
            const yearsToBearing =
              profile === undefined
                ? null
                : Math.max(0, profile.bearingAgeYears - ageYears);
            const trainingFactors =
              TRAINING_SYSTEM_FACTORS[block.trainingSystem as TrainingSystem];
            const salvageValueCents =
              profile === undefined
                ? null
                : perennialBlockValueCents(
                    field,
                    block.cropId as keyof typeof PERENNIAL_PROFILES,
                    block.trainingSystem as TrainingSystem,
                  );
            const costVsRealizableValue =
              profile === undefined
                ? null
                : Math.round(
                    field.acres *
                      profile.yieldLbPerAcreAtBearing *
                      profile.priceCentsPerLb,
                  ) - (salvageValueCents ?? 0);
            const beyondHorizon =
              (yearsToBearing !== null && yearsToBearing > 0) ||
              (costVsRealizableValue !== null && costVsRealizableValue <= 0);
            return {
              fieldId: field.id,
              ...block,
              trainingSystemYieldFactor: trainingFactors?.yieldFactor ?? null,
              trainingSystemCostFactor: trainingFactors?.costFactor ?? null,
              yearsToBearing,
              salvageValueCents,
              costVsRealizableValue,
              paybackBeyondHorizon: beyondHorizon,
              ...(beyondHorizon
                ? {
                    warning: `Not bearing for ${String(yearsToBearing ?? 0)} more year(s); realizable value minus establishment cost is ${String(costVsRealizableValue ?? 0)} cents, so a new block cannot repay within the 365-day scored year.`,
                  }
                : {}),
            };
          })
          .filter((block) => block !== null);
        return {
          state,
          code: 'OK',
          data: {
            blocks,
            alerts: perennialBlockAlerts(state).length,
            horizonWarning: blocks.some((block) => block?.paybackBeyondHorizon)
              ? 'Perennial establishment may not pay back within the 365-day horizon.'
              : null,
          },
        };
      },
    },
  },
];
