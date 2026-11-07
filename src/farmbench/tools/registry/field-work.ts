/** Defines agent tools for field operations and crop work-order management. */

import { clockAtTick } from '../../engine/clock.ts';
import { post } from '../../engine/ledger.ts';
import type { SoilState } from '../../engine/soil.ts';
import { createSoilTestRecord } from '../../engine/soil-test.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { dailyWeather, fieldWeather } from '../../engine/weather.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, stringArgAny } from '../registry-types.ts';
import {
  createFertilizerWorkOrder,
  createHarvestWorkOrder,
  createOperationWorkOrder,
  createPlantingWorkOrder,
} from '../registry-work-orders.ts';

export const fieldWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 11,
    tool: {
      name: 'plant_field',
      domain: 'field_work',
      action: 'plant',
      phase: '*',
      description:
        'Create a full-field planting work order. seed_units is total seed in the first catalog rate unit; machine_id and operator may activate it immediately.',
      invoke: (state, args, context) =>
        createPlantingWorkOrder(state, args, context),
    },
  },
  {
    order: 15,
    tool: {
      name: 'spray_field',
      domain: 'field_work',
      action: 'spray',
      phase: 'M/A/E',
      description: 'Create a spraying work order.',
      invoke: (state, args) => createOperationWorkOrder(state, 'spray', args),
    },
  },
  {
    order: 16,
    tool: {
      name: 'fertilise_field',
      domain: 'field_work',
      action: 'fertilize',
      phase: 'M/A/E',
      description:
        'Create a fertilizer work order using product_id and rate_lb_ac. Product must already be in inventory; acres defaults to the whole field. Fertilizer catalog units are on the named nutrient basis (N, P2O5, or K2O).',
      invoke: (state, args, context) =>
        createFertilizerWorkOrder(state, args, context),
    },
  },
  {
    order: 17,
    tool: {
      name: 'harvest_field',
      domain: 'field_work',
      action: 'harvest',
      phase: '*',
      description: 'Create a full-field harvest work order for a mature crop.',
      invoke: (state, args, context) =>
        createHarvestWorkOrder(state, args, context),
    },
  },
  {
    order: 18,
    tool: {
      name: 'soil_test',
      domain: 'field_work',
      action: 'soil_test',
      phase: '*',
      description:
        'Submit a routine soil test (pH, P/K, nitrate-N, ammonium-N, and organic matter). sampling_mode may be standard or precision_grid (2.5-acre cells); each composite costs $15 and returns seeded results after 1-3 business days.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id is required',
            },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        if (context?.seed === undefined || context.seed.length === 0) {
          throw new TypeError('soil_test requires the run seed');
        }
        const requestedMode =
          input.samplingMode !== undefined
            ? input.samplingMode
            : input.sampling_mode;
        const samplingMode =
          requestedMode === undefined ? 'standard' : requestedMode;
        if (samplingMode !== 'standard' && samplingMode !== 'precision_grid') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'sampling_mode',
              reason: 'sampling mode must be standard or precision_grid',
            },
          };
        }
        const testId = `ST-${field.id}-${state.clock.yearIndex}-${state.clock.day}-${(field.soilTests?.length ?? 0) + 1}`;
        const test = createSoilTestRecord({
          id: testId,
          fieldId: field.id,
          acres: field.acres,
          soil: field.soil,
          clock: state.clock,
          seed: context.seed,
          samplingMode,
          widthM: field.widthM,
          lengthM: field.lengthM,
          samplingConditions: soilTestSamplingConditions(
            state,
            field.id,
            field.soil,
            context.seed,
          ),
        });
        if (state.finance.cashCents < test.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: test.costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = post(state.ledger, state.clock, 'Soil testing', [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: test.costCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: test.costCents,
          },
        ]);
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - test.costCents,
            },
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    soilTests: [...(candidate.soilTests ?? []), test],
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            testId,
            fieldId,
            samplingMode: test.samplingMode,
            compositeCount: test.composites.length,
            compositeAreasAcres: test.composites.map(
              (composite) => composite.areaAcres,
            ),
            coresPerComposite: test.coresPerComposite,
            costCents: test.costCents,
            turnaroundBusinessDays: test.turnaroundBusinessDays,
            availableAt: { ...test.availableAt },
            uncertaintyMultiplier: test.uncertaintyMultiplier,
            invalidatedAnalytes: [...(test.invalidatedAnalytes ?? [])],
            warnings: (test.warnings ?? []).map((warning) => ({
              ...warning,
              invalidatedAnalytes: [...warning.invalidatedAnalytes],
            })),
          },
        };
      },
    },
  },
];

function soilTestSamplingConditions(
  state: FarmState,
  fieldId: string,
  soil: SoilState,
  seed: string,
) {
  const currentAbsoluteDay = state.clock.yearIndex * 365 + state.clock.day - 1;
  const firstHistoryDay = Math.max(0, currentAbsoluteDay - 7);
  let precipitationPastSevenDaysMm = 0;
  for (
    let absoluteDay = firstHistoryDay;
    absoluteDay < currentAbsoluteDay;
    absoluteDay += 1
  ) {
    const day = (absoluteDay % 365) + 1;
    precipitationPastSevenDaysMm += fieldWeather(
      dailyWeather(seed, day),
      seed,
      fieldId,
      day,
    ).precipMm;
  }
  const daysSinceFertilizerApplication = state.workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.operation === 'fertilize' &&
        order.status === 'complete' &&
        order.lastProgressTick !== null &&
        order.effectData?.kind === 'fertilize_soil',
    )
    .map((order) => {
      if (order.lastProgressTick === null) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has no application tick`,
        );
      }
      const appliedAt = clockAtTick(order.lastProgressTick);
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  const daysSinceManureApplication = (
    state.m7?.compliance?.manureApplicationRecords ?? []
  )
    .filter((application) => application.fieldId === fieldId)
    .map((application) => {
      const appliedAt = application.appliedAt;
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  return {
    daysSinceFertilizerApplication: daysSinceFertilizerApplication ?? null,
    daysSinceManureApplication: daysSinceManureApplication ?? null,
    waterContentFraction: soil.waterMm / 1_000,
    saturationFraction: soil.saturation,
    precipitationPastSevenDaysMm,
    precipitationHistoryDays: currentAbsoluteDay - firstHistoryDay,
  };
}
