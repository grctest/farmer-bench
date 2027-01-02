/** Tools for establishing and managing orchard and vineyard blocks. */

import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { OWNER_OPERATOR_BANDS } from '../../engine/labor.ts';
import {
  blockStructureId,
  disposePerennialFruitLot,
  establishBlock,
  FAST_BEARING_PERENNIAL_PROVISIONAL,
  FIRST_BEARING_QUALITY_FACTOR,
  fastBearingProvisionalHaircutPct,
  harvestBlock,
  isPerennialCropId,
  isTrainingSystem,
  PERENNIAL_PROFILES,
  perennialBearsWithinHorizon,
  perennialBlockAcres,
  perennialBlockAlerts,
  perennialRunHorizonYears,
  pruneBlock,
  recordBlockYield,
  removeBlock,
  sellPerennialFruitLot,
  TRAINING_SYSTEM_FACTORS,
  type TrainingSystem,
  thinFruit,
} from '../../engine/perennial-blocks.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { frostHarvestGateForField } from '../../engine/water-operations.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Orchard and perennial husbandry#Block profiles and paid care]]
/** Published owner hours charged by each paid perennial action. */
export const PERENNIAL_OWNER_HOURS: Readonly<
  Record<'establish' | 'prune' | 'thin' | 'harvest' | 'remove', number>
> = { establish: 4, prune: 2, thin: 2, harvest: 3, remove: 2 };

/**
 * Enforces the shared owner-hour cap for synchronous perennial actions.
 * Purpose: paid care must not bypass the scheduler's daily capacity just
 * because it does not create a work order. Owner: perennial tool registry.
 * Sync: uses `OWNER_OPERATOR_BANDS` from the labour catalog and the persisted
 * `workedHoursToday` seam; absent seam keeps legacy no-cap behaviour.
 */
function perennialCapacityGate(
  state: FarmState,
  action: keyof typeof PERENNIAL_OWNER_HOURS,
): ToolInvocationResult | undefined {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return undefined;
  const workedHoursToday = wellbeing.workedHoursToday ?? 0;
  const hours = PERENNIAL_OWNER_HOURS[action];
  if (workedHoursToday + hours > OWNER_OPERATOR_BANDS.maxHoursPerDay) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        action,
        workedHoursToday,
        requestedHours: hours,
        maxHoursPerDay: OWNER_OPERATOR_BANDS.maxHoursPerDay,
        enablingTool: 'advance_one_day',
      },
    };
  }
  return undefined;
}

/** Charges owner hours once after a paid perennial action succeeds. */
function chargePerennialHours(
  result: ToolInvocationResult,
  action: keyof typeof PERENNIAL_OWNER_HOURS,
): ToolInvocationResult {
  const wellbeing = result.state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return result;
  const workedHoursToday = wellbeing.workedHoursToday ?? 0;
  return {
    ...result,
    state: {
      ...result.state,
      extendedSystems: {
        ...result.state.extendedSystems,
        wellbeing: {
          ...wellbeing,
          workedHoursToday: workedHoursToday + PERENNIAL_OWNER_HOURS[action],
        },
      },
    },
  };
}

function ownerHourGateDisclosure(state: FarmState): Record<string, unknown> {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) {
    return {
      ownerHourGate: 'advisory',
      enforced: false,
      reason: 'wellbeing seam absent; owner hours are not capped',
      ownerHoursPerAction: PERENNIAL_OWNER_HOURS,
      maxHoursPerDay: OWNER_OPERATOR_BANDS.maxHoursPerDay,
    };
  }
  return {
    ownerHourGate: 'enforced',
    enforced: true,
    workedHoursToday: wellbeing.workedHoursToday ?? 0,
    ownerHoursPerAction: PERENNIAL_OWNER_HOURS,
    maxHoursPerDay: OWNER_OPERATOR_BANDS.maxHoursPerDay,
  };
}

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

// @lat: [[tool-catalog#Tool catalog#Crop and animal expansion]]
/** Tool entries for the perennial-block surface. */
export const perennialBlockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 146.6,
    tool: {
      name: 'establish_perennial_block',
      domain: 'field_work',
      action: 'establish_perennial_block',
      phase: 'M/A/E',
      description:
        'Establish a priced apple, grape, peach, cherry or first-year-bearing strawberry block with a training system. Orchard ids are block-level and never enter the annual crop catalog. Omit acres to plant the whole field; pass acres (up to the field area) to scale the block to available capital.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          cropId: { type: 'string' },
          crop: { type: 'string' },
          crop_id: { type: 'string' },
          trainingSystem: { type: 'string' },
          training_system: { type: 'string' },
          acres: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
          {
            anyOf: [
              {
                required: ['cropId'],
                properties: { cropId: { type: 'string' } },
              },
              { required: ['crop'], properties: { crop: { type: 'string' } } },
              {
                required: ['crop_id'],
                properties: { crop_id: { type: 'string' } },
              },
            ],
          },
          {
            anyOf: [
              {
                required: ['trainingSystem'],
                properties: { trainingSystem: { type: 'string' } },
              },
              {
                required: ['training_system'],
                properties: { training_system: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropId = stringArgAny(input, 'cropId', 'crop', 'crop_id');
        const trainingSystem = stringArgAny(
          input,
          'trainingSystem',
          'training_system',
        );
        const acresArg = input['acres'];
        const acres =
          typeof acresArg === 'number' && Number.isFinite(acresArg)
            ? acresArg
            : undefined;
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
        const gated = perennialCapacityGate(state, 'establish');
        if (gated !== undefined) return gated;
        const result = establishBlock(
          state,
          fieldId,
          cropId,
          trainingSystem,
          state.clock,
          acres,
        );
        return result.ok
          ? chargePerennialHours(
              { state: result.state, code: 'OK', data: result.data },
              'establish',
            )
          : {
              state,
              code: result.code,
              data: { fieldId, cropId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 146.7,
    tool: {
      name: 'prune_perennial_block',
      domain: 'field_work',
      action: 'prune_perennial_block',
      phase: 'M/A/E',
      description:
        'Perform one dormant-season pruning pass on a perennial block. Paid, annual and rejected outside the crop dormancy window.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const gated = perennialCapacityGate(state, 'prune');
        if (gated !== undefined) return gated;
        const result = pruneBlock(state, fieldId, state.clock);
        return result.ok
          ? chargePerennialHours(
              {
                state: result.state,
                code: 'OK',
                data: {
                  ...result.data,
                  ...careWindowData(state, fieldId, 'prune'),
                },
              },
              'prune',
            )
          : {
              state,
              code: result.code,
              data: { fieldId, ...careWindowData(state, fieldId, 'prune') },
            };
      },
    },
  },
  {
    order: 146.8,
    tool: {
      name: 'thin_perennial_fruit',
      domain: 'field_work',
      action: 'thin_perennial_fruit',
      phase: 'M/A/E',
      description:
        'Set a fruit-thinning crop-load percentage on a perennial block within its thinning window. Overloading the block lowers fruit quality.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          cropLoadPct: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
          {
            required: ['cropLoadPct'],
            properties: { cropLoadPct: { type: 'number' } },
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropLoadPct = numberArg(input, 'cropLoadPct', Number.NaN);
        const gated = perennialCapacityGate(state, 'thin');
        if (gated !== undefined) return gated;
        const result = thinFruit(state, fieldId, cropLoadPct, state.clock);
        const window = careWindowData(state, fieldId, 'thin');
        return result.ok
          ? chargePerennialHours(
              {
                state: result.state,
                code: 'OK',
                data: { ...result.data, ...window },
              },
              'thin',
            )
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
        'Harvest a bearing orchard or vineyard block into a value-bearing fruit lot, recording one annual yield observation for biennial-bearing decisions. Rejected while juvenile, on the establishment day, or after this year’s harvest.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          override: { type: 'boolean' },
          frost_override: { type: 'boolean' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const override =
          input['override'] === true || input['frost_override'] === true;
        const gated = perennialCapacityGate(state, 'harvest');
        if (gated !== undefined) return gated;
        // Perennial blocks face the same frost-at-harvest rule as annual
        // stands. Derive the forecast from the run seed and clock and gate on
        // season-scoped hardiness; an explicit caller override is honoured but
        // discounts the settled lot rather than bypassing the risk silently.
        const blockField = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        let frostQualityRisk = 0;
        if (blockField !== undefined) {
          const block = blockField.perennialBlock;
          const profile =
            block !== undefined &&
            Object.hasOwn(PERENNIAL_PROFILES, block.cropId)
              ? PERENNIAL_PROFILES[
                  block.cropId as keyof typeof PERENNIAL_PROFILES
                ]
              : undefined;
          const age =
            block === undefined
              ? 0
              : state.clock.yearIndex - block.establishedYearIndex + 1;
          const harvestEligible =
            block !== undefined &&
            profile !== undefined &&
            age >= profile.bearingAgeYears &&
            !(
              state.clock.yearIndex === block.establishedYearIndex &&
              state.clock.day <= block.establishedDay
            );
          if (harvestEligible) {
            const forecastMinC = weatherForField({
              seed:
                typeof context?.seed === 'string' ? context.seed : 'farmbench',
              ...(state.climate === undefined
                ? {}
                : { climate: state.climate }),
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              fieldId: blockField.id,
              profile: fieldWeatherProfileForField(blockField),
            }).tMinC;
            const frost = frostHarvestGateForField(
              blockField,
              forecastMinC,
              override,
              state.clock.day,
            );
            if (frost.gated && frost.requiresOverride) {
              return {
                state,
                code: 'FROST_BEFORE_COMPLETION',
                data: {
                  fieldId,
                  qualityRisk: frost.qualityRisk,
                  warnings: frost.warnings,
                  requiresOverride: true,
                  overrideArg: 'override',
                },
              };
            }
            frostQualityRisk = frost.gated ? frost.qualityRisk : 0;
          }
        }
        const result = harvestBlock(
          state,
          fieldId,
          state.clock,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
        );
        if (!result.ok) {
          return {
            state,
            code:
              result.code === 'DUPLICATE_LOT'
                ? 'PRECONDITION_FAILED'
                : result.code,
            data: {
              fieldId,
              ...(result.code === 'DUPLICATE_LOT'
                ? { reason: 'DUPLICATE_LOT' }
                : {}),
            },
          };
        }
        let nextState = result.state;
        let data = result.data;
        if (frostQualityRisk > 0) {
          const lotId = result.data['lotId'] as string;
          const lot = nextState.inventory.find((entry) => entry.id === lotId);
          if (lot !== undefined) {
            const discounted = Math.max(
              1,
              Math.round(lot.valueCents * (1 - frostQualityRisk)),
            );
            nextState = {
              ...nextState,
              inventory: nextState.inventory.map((entry) =>
                entry.id === lotId
                  ? { ...entry, valueCents: discounted }
                  : entry,
              ),
            };
            data = {
              ...result.data,
              valueCents: discounted,
              frostQualityRisk,
              frostOverride: true,
            };
          }
        }
        return chargePerennialHours(
          { state: nextState, code: 'OK', data },
          'harvest',
        );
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['lotId'],
                properties: { lotId: { type: 'string' } },
              },
              {
                required: ['lot_id'],
                properties: { lot_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const result = sellPerennialFruitLot(state, lotId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: { lotId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 150.56,
    tool: {
      name: 'dispose_perennial_fruit',
      domain: 'field_work',
      action: 'dispose_perennial_fruit',
      phase: 'M/A/E',
      description:
        'Lawfully dispose of a refused perennial fruit lot at the published flat disposal cost (2,500 cents, posted to losses) and remove it from inventory. Refused fruit clears only through paid disposal; a pledged lot needs its lien released first.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['lotId'],
                properties: { lotId: { type: 'string' } },
              },
              {
                required: ['lot_id'],
                properties: { lot_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const disposed = disposePerennialFruitLot(state, lotId, state.clock);
        return disposed.ok
          ? { state: disposed.state, code: 'OK', data: disposed.data }
          : {
              state,
              code: disposed.code,
              data: { lotId, ...(disposed.data ?? {}) },
            };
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
        'Record one bounded annual advisory yield observation on a perennial block. Advisory only: it never changes biennial bearing and never consumes the year’s real harvest record. A duplicate year for the same kind or a score outside 0..1 is rejected with PRECONDITION_FAILED.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          yieldScore: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const yieldScore = numberArg(input, 'yieldScore', Number.NaN);
        if (!Number.isFinite(yieldScore) || yieldScore < 0 || yieldScore > 1) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              fieldId,
              yieldScore,
              advisory: true,
              reason: 'yieldScore must be a finite value between 0 and 1',
            },
          };
        }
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
          data: { fieldId, yieldScore, advisory: true },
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
        'Remove an established block, release its NAV-bearing structure and recover its current structure resale value as cash (no age adjustment). The only capital exit for an orchard investment.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['fieldId'],
                properties: { fieldId: { type: 'string' } },
              },
              {
                required: ['field_id'],
                properties: { field_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const gated = perennialCapacityGate(state, 'remove');
        if (gated !== undefined) return gated;
        const result = removeBlock(state, fieldId, state.clock);
        return result.ok
          ? chargePerennialHours(
              { state: result.state, code: 'OK', data: result.data },
              'remove',
            )
          : {
              state,
              code: result.code,
              data: { fieldId, ...(result.data ?? {}) },
            };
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
        'Pre-commitment disclosure for every orchard/vineyard profile: bearing age, care windows, bloom window, establishment cost, yield and price bands, and whether the block can monetize inside the run horizon. Read-only.',
      invoke: (state) => {
        const horizonYears = perennialRunHorizonYears(state);
        const availableLiquidityCents =
          state.finance.cashCents +
          Math.max(
            0,
            state.finance.operatingLineCents - state.finance.debtCents,
          );
        const openFields = state.fields.filter(
          (field) =>
            field.perennialBlock === undefined &&
            field.cropStand === undefined &&
            field.enterpriseUse === undefined &&
            field.energyUse === undefined &&
            (field.intercrop === undefined ||
              field.intercrop.terminatedYearIndex !== undefined),
        );
        const largestOpenFieldAcres = openFields.reduce(
          (largest, field) => Math.max(largest, field.acres),
          0,
        );
        const cheapestCostFactor = Math.min(
          ...Object.values(TRAINING_SYSTEM_FACTORS).map(
            (factors) => factors.costFactor,
          ),
        );
        return {
          state,
          code: 'OK',
          data: {
            ...ownerHourGateDisclosure(state),
            horizonYears,
            availableLiquidityCents,
            largestOpenFieldAcres,
            profiles: Object.entries(PERENNIAL_PROFILES).map(
              ([cropId, profile]) => {
                const firstHarvestYearIndex = profile.bearingAgeYears - 1;
                const bearsWithinHorizon =
                  firstHarvestYearIndex <= horizonYears - 1;
                const cheapestCostCentsPerAcre = Math.round(
                  profile.establishmentCostCentsPerAcre * cheapestCostFactor,
                );
                const provisionalHaircutPct =
                  cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
                    ? fastBearingProvisionalHaircutPct()
                    : 0;
                const firstBearingQualityFactor =
                  cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
                    ? FIRST_BEARING_QUALITY_FACTOR
                    : 1;
                const grossBearingRevenueCentsPerAcre = Math.round(
                  profile.yieldLbPerAcreAtBearing * profile.priceCentsPerLb,
                );
                const affordableAcresForLiquidity =
                  cheapestCostCentsPerAcre > 0
                    ? Math.max(
                        0,
                        Math.floor(
                          availableLiquidityCents / cheapestCostCentsPerAcre,
                        ),
                      )
                    : 0;
                return {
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
                  bloomWindow: {
                    startDay: profile.bloomStartDay,
                    endDay: profile.bloomEndDay,
                  },
                  establishmentCostCentsPerAcre:
                    profile.establishmentCostCentsPerAcre,
                  cheapestEstablishmentCostCentsPerAcre:
                    cheapestCostCentsPerAcre,
                  minBlockCostCents: Math.round(
                    cheapestCostCentsPerAcre *
                      Math.min(1, largestOpenFieldAcres),
                  ),
                  affordableAcresForLiquidity,
                  noAffordableBlock:
                    largestOpenFieldAcres <= 0 ||
                    affordableAcresForLiquidity < 1,
                  yieldLbPerAcreAtBearing: profile.yieldLbPerAcreAtBearing,
                  priceCentsPerLb: profile.priceCentsPerLb,
                  grossBearingRevenueCentsPerAcre,
                  firstBearingQualityFactor,
                  provisionalHaircutPct,
                  realizableValueCentsPerAcre: Math.round(
                    grossBearingRevenueCentsPerAcre *
                      firstBearingQualityFactor *
                      (1 - provisionalHaircutPct / 100),
                  ),
                  firstHarvestYearIndex,
                  firstHarvestDay:
                    firstHarvestYearIndex * DAYS_PER_CROP_YEAR + 1,
                  bearsWithinHorizon,
                  noMonetizationPath: !bearsWithinHorizon,
                  inHorizonSaleOutlet: bearsWithinHorizon
                    ? 'sell_perennial_fruit'
                    : null,
                  yearsToBearing: firstHarvestYearIndex,
                  yearsToBearingAtEstablishment: firstHarvestYearIndex,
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
                };
              },
            ),
          },
        };
      },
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
        const horizonYears = perennialRunHorizonYears(state);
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
            const profileKnown = profile !== undefined;
            const ageYears =
              state.clock.yearIndex - block.establishedYearIndex + 1;
            const yearsToBearing =
              profile === undefined
                ? null
                : Math.max(0, profile.bearingAgeYears - ageYears);
            const bearsWithinHorizon =
              profile === undefined || yearsToBearing === null
                ? null
                : perennialBearsWithinHorizon(
                    block,
                    profile,
                    horizonYears,
                    state.clock.yearIndex,
                  );
            const trainingFactors =
              TRAINING_SYSTEM_FACTORS[block.trainingSystem as TrainingSystem];
            const blockAcres = perennialBlockAcres(field, block);
            const structureId = blockStructureId(field.id);
            const salvageValueCents =
              state.structures.find((structure) => structure.id === structureId)
                ?.resaleValueCents ?? null;
            const provisionalHaircutPct =
              block.cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
                ? fastBearingProvisionalHaircutPct()
                : 0;
            const firstBearingQualityFactor =
              block.cropId === FAST_BEARING_PERENNIAL_PROVISIONAL.cropId
                ? FIRST_BEARING_QUALITY_FACTOR
                : 1;
            const realizableValueCents =
              profile === undefined
                ? null
                : Math.round(
                    blockAcres *
                      profile.yieldLbPerAcreAtBearing *
                      profile.priceCentsPerLb *
                      (trainingFactors?.yieldFactor ?? 1) *
                      firstBearingQualityFactor *
                      (1 - provisionalHaircutPct / 100),
                  );
            const establishmentCostCents =
              profile === undefined
                ? null
                : Math.round(
                    blockAcres *
                      profile.establishmentCostCentsPerAcre *
                      (trainingFactors?.costFactor ?? 1),
                  );
            // Salvage is the exit value, establishment cost is the committed
            // capital: keep both comparisons separately labelled so a worn
            // structure cannot make the payback figure look better.
            const realizableMinusSalvageCents =
              realizableValueCents === null
                ? null
                : realizableValueCents - (salvageValueCents ?? 0);
            const realizableValueMinusEstablishmentCostCents =
              realizableValueCents === null || establishmentCostCents === null
                ? null
                : realizableValueCents - establishmentCostCents;
            const beyondHorizon =
              !profileKnown ||
              (yearsToBearing !== null && !bearsWithinHorizon) ||
              (realizableValueMinusEstablishmentCostCents !== null &&
                realizableValueMinusEstablishmentCostCents <= 0);
            return {
              fieldId: field.id,
              ...block,
              trainingSystemYieldFactor: trainingFactors?.yieldFactor ?? null,
              trainingSystemCostFactor: trainingFactors?.costFactor ?? null,
              profileKnown,
              yearsToBearing,
              horizonYears,
              bearsWithinHorizon,
              acres: blockAcres,
              salvageValueCents,
              realizableValueCents,
              provisionalHaircutPct,
              firstBearingQualityFactor,
              establishmentCostCents,
              realizableMinusSalvageCents,
              realizableValueMinusEstablishmentCostCents,
              paybackBeyondHorizon: beyondHorizon,
              ...(beyondHorizon
                ? {
                    warning: profileKnown
                      ? `Not bearing for ${String(yearsToBearing ?? 0)} more year(s); realizable value minus establishment cost is ${String(realizableValueMinusEstablishmentCostCents ?? 0)} cents, so a new block cannot repay within the ${horizonYears}-year run horizon.`
                      : `Unknown perennial profile for crop ${block.cropId}; bearing age and payback cannot be projected.`,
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
            horizonYears,
            horizonWarning: blocks.some((block) => block?.paybackBeyondHorizon)
              ? `Perennial establishment may not pay back within the ${horizonYears}-year horizon.`
              : null,
          },
        };
      },
    },
  },
];
