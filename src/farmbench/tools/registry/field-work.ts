/** Defines agent tools for field operations and crop work-order management. */

import {
  fieldPestQuality,
  pestPressureComponents,
} from '../../engine/agronomy.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { isEventActive } from '../../engine/events.ts';
import { post } from '../../engine/ledger.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import type { SoilState } from '../../engine/soil.ts';
import { createSoilTestRecord } from '../../engine/soil-test.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  type TileSystem,
  tileInstallationCostCents,
  validateTileSystem,
} from '../../engine/tile-drainage.ts';
import { checkIrrigationFeasibility } from '../../engine/water-rights.ts';
import { dailyWeather, fieldWeather } from '../../engine/weather.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';
import {
  createFertilizerWorkOrder,
  createHarvestWorkOrder,
  createIrrigateWorkOrder,
  createLimeWorkOrder,
  createPlantingWorkOrder,
  createSprayWorkOrder,
  createTerminateWorkOrder,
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
      description:
        'Create a crop-protection spray work order. Requires product_id (crop_protection, per L) in inventory and rate_l_ac; operator needs sprayer_applicator cert at activation.',
      invoke: (state, args, context) =>
        createSprayWorkOrder(state, args, context),
    },
  },
  {
    order: 15.1,
    tool: {
      name: 'irrigate_field',
      domain: 'field_work',
      action: 'irrigate',
      phase: 'M/A/E',
      description:
        'Create an irrigation work order applying mm of water (max 100 mm per order). Requires a water right covering the acres and available well capacity; pumping posts an electricity expense.',
      invoke: (state, args, context) => {
        const created = createIrrigateWorkOrder(state, args);
        if (created.code !== 'OK') return created;
        const order = created.data as WorkOrderState;
        const field = created.state.fields.find(
          (candidate) => candidate.id === order.fieldId,
        );
        const effectData = order.effectData;
        if (field === undefined || effectData?.kind !== 'irrigate_field') {
          return created;
        }
        const features = context?.catalog?.parcels.parcels.find(
          (parcel) => parcel.id === field.parcelId,
        )?.features;
        const feasibility = checkIrrigationFeasibility({
          ...(created.state.water === undefined
            ? {}
            : { water: created.state.water }),
          field,
          mm: effectData.mm,
          acres: order.acres,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          ...(features === undefined ? {} : { parcelFeatures: features }),
        });
        if (!feasibility.ok) {
          return {
            state,
            code: feasibility.code,
            data: feasibility.data,
          };
        }
        return {
          ...created,
          state: { ...created.state, water: feasibility.water },
        };
      },
    },
  },
  {
    order: 15.2,
    tool: {
      name: 'terminate_crop',
      domain: 'field_work',
      action: 'terminate',
      phase: 'M/A/E',
      description:
        'Terminate the standing crop/cover on a field (e.g. failed stand or cover mix) so it can be replanted.',
      invoke: (state, args) => createTerminateWorkOrder(state, args),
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
    order: 16.5,
    tool: {
      name: 'apply_lime',
      domain: 'field_work',
      action: 'lime',
      phase: 'M/A/E',
      description:
        'Create a lime work order using tonsPerAcre of soil-amendment lime (product_id defaults to lime). Lime must already be in inventory; raises pH toward neutral.',
      invoke: (state, args, context) =>
        createLimeWorkOrder(state, args, context),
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
    order: 17.5,
    tool: {
      name: 'scout_field',
      domain: 'field_work',
      action: 'scout',
      phase: '*',
      description:
        'Scout pest pressure (weeds/insects/disease) with a provisional economic threshold: treat when expected yield loss exceeds ~15% and no recent control is active.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const stand = field.cropStand;
        if (stand === undefined) {
          return {
            state,
            code: 'NO_CROP',
            data: { fieldId, reason: 'nothing to scout on bare ground' },
          };
        }
        const daysPlanted =
          (state.clock.yearIndex - stand.plantingYear) * 365 +
          (state.clock.day - stand.plantingDay);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const treated = state.workOrders.some(
          (order) =>
            order.fieldId === fieldId &&
            (order.operation === 'spray' || order.operation === 'weed') &&
            order.status === 'complete',
        );
        const outbreak = isEventActive(
          state.events,
          'pest_outbreak',
          state.clock.ticks,
        );
        const components = pestPressureComponents(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
        );
        const quality = fieldPestQuality(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
          treated,
          false,
          outbreak,
          false,
          Math.min(0.5, (field.sprayApplications ?? 0) * 0.05),
        );
        const expectedLoss = Math.round((1 - quality) * 100);
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            cropId: stand.cropId,
            stage: stand.stage,
            weeds: Math.round(components.weeds * 100) / 100,
            insects: Math.round(components.insects * 100) / 100,
            disease: Math.round(components.disease * 100) / 100,
            pestQuality: Math.round(quality * 1000) / 1000,
            expectedLossPct: expectedLoss,
            recentlyTreated: treated,
            outbreakActive: outbreak,
            advice:
              expectedLoss >= 15 && !treated
                ? 'above threshold: spray or mechanical weeding pays'
                : expectedLoss >= 15
                  ? 'above threshold but recently treated: re-scout before retreating (resistance)'
                  : 'below threshold: hold and re-scout',
          },
        };
      },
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
  {
    order: 19,
    tool: {
      name: 'install_tile',
      domain: 'field_work',
      action: 'install_tile',
      phase: '*',
      description:
        'Install subsurface tile drainage on a field at catalog cost; drained fields reopen sooner when saturated.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'field_id', reason: 'field id is required' },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'field_id', reason: 'field does not exist' },
          };
        }
        if (field.drainage?.tileInstalled === true) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled' },
          };
        }
        if (field.soil.temperatureC <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'frozen ground cannot be trenched' },
          };
        }
        const system: TileSystem = {
          spacingM: numberArg(input, 'spacingM', DEFAULT_TILE_SYSTEM.spacingM),
          depthM: numberArg(input, 'depthM', DEFAULT_TILE_SYSTEM.depthM),
          drainageCoefficientMmPerDay: numberArg(
            input,
            'drainageCoefficientMmPerDay',
            DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
          ),
          installCostCentsPerAcre: DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
        };
        try {
          validateTileSystem(system);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: error instanceof Error ? error.message : String(error),
            },
          };
        }
        const wetSpotFraction = numberArg(input, 'wetSpotFraction', 0);
        const waterwayFraction = numberArg(input, 'waterwayFraction', 0);
        for (const [label, value] of [
          ['wetSpotFraction', wetSpotFraction],
          ['waterwayFraction', waterwayFraction],
        ] as const) {
          if (!Number.isFinite(value) || value < 0 || value > 1) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: label, reason: 'fraction must be within 0-1' },
            };
          }
        }
        const costCents = tileInstallationCostCents(field.acres, system);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = post(state.ledger, state.clock, 'Tile installation', [
          {
            accountId: 'structures',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ]);
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    drainage: {
                      acres: field.acres,
                      tileInstalled: true,
                      tile: { ...system },
                      wetSpotFraction,
                      waterwayFraction,
                    },
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: { fieldId, costCents, system },
        };
      },
    },
  },
  {
    order: 24,
    tool: {
      name: 'manage_pasture',
      domain: 'field_work',
      action: 'pasture',
      phase: 'M/A/E',
      description:
        'Assign acres to pasture (action=assign), read standing forage (status), or cut hay/silage (action=cut, forage=hay|silage). Pasture is grazed by ruminant herds in the livestock tick.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const action = (
          stringArgAny(input, 'action') || 'status'
        ).toLowerCase();
        if (action === 'status') {
          return {
            state,
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: field.pastureAcres ?? 0,
              forageKgHa: field.forageKgHa ?? 0,
              forageKg: (field.forageKgHa ?? 0) * (field.pastureAcres ?? 0),
            },
          };
        }
        if (action === 'assign') {
          const acres = numberArg(input, 'acres', field.acres);
          if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres, fieldAcres: field.acres },
            };
          }
          if (field.cropStand !== undefined) {
            return {
              state,
              code: 'FIELD_HAS_CROP',
              data: { fieldId },
            };
          }
          return {
            state: {
              ...state,
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...candidate,
                      pastureAcres: acres,
                      forageKgHa: candidate.forageKgHa ?? 1_500,
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: acres,
              forageKgHa: field.forageKgHa ?? 1_500,
            },
          };
        }
        if (action === 'cut') {
          const forage = (stringArgAny(input, 'forage') || 'hay').toLowerCase();
          if (forage !== 'hay' && forage !== 'silage') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { forage, allowed: ['hay', 'silage'] },
            };
          }
          const pastureAcres = field.pastureAcres ?? 0;
          const standingKgHa = field.forageKgHa ?? 0;
          const harvestedKg = Math.floor(standingKgHa * pastureAcres * 0.8);
          if (pastureAcres <= 0 || harvestedKg < 100) {
            return {
              state,
              code: 'INSUFFICIENT_FORAGE',
              data: { fieldId, pastureAcres, standingKgHa },
            };
          }
          const price =
            context?.catalog?.products.products.find(
              (product) => product.id === forage,
            )?.base_price.amount_cents ?? (forage === 'hay' ? 18 : 6);
          const lot = {
            id: `L-PASTURE-${state.clock.yearIndex}-${state.clock.day}-${state.inventory.length + 1}`,
            productId: forage,
            quantity: harvestedKg,
            unit: 'kg',
            valueCents: harvestedKg * price,
          };
          return {
            state: {
              ...state,
              inventory: [...state.inventory, lot],
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? { ...candidate, forageKgHa: standingKgHa * 0.2 }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              forage,
              harvestedKg,
              valueCents: lot.valueCents,
              lotId: lot.id,
            },
          };
        }
        return { state, code: 'VALIDATION_ERROR', data: { action } };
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
