/** Water-right acquisition, well testing and status tools. */

import {
  selectWaterSource,
  waterSourceById,
  waterSourceCostCents,
  waterSourceDailyCapacityLpm,
  waterSourceDroughtAvailability,
  waterSourceReliableFlowLpm,
} from '../../catalog/water.ts';
import { errorMessage } from '../../core/errors.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { isManureWaterClass } from '../../engine/manure-application.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  acquireWaterRight,
  burstActive,
  DEFAULT_ELECTRICITY_CENTS_PER_KWH,
  DEFAULT_ENERGY_KWH_PER_ML,
  DEFAULT_PUMP_EFFICIENCY,
  DEFAULT_WELL_FLOW_LPM,
  DROUGHT_ENERGY_UPLIFT_PCT,
  droughtEnergyUpliftFactor,
  droughtSeverityForState,
  ensureFieldWater,
  fieldSetbackDistancesFromFeatures,
  irrigationEnergyCostCents,
  irrigationWindowAdvice,
  LITRES_PER_ACRE_MM,
  LITRES_PER_ML,
  remainingMlForRight,
  resolveDroughtOutlets,
  type WaterSourceLike,
  wellCapacityMm,
  winterisationStatus,
  withFieldSetbacks,
} from '../../engine/water-rights.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationContext,
} from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

const WELL_TEST_COST_CENTS = 25_000;

/**
 * Published ceiling on a single right purchase (crop years).
 * Purpose: keeps the purchase price a safe integer before the ledger call.
 * Owner: tools/registry/water.ts; provisional validation bound, not a
 * calibrated catalog value. Sync: a caller above the bound is rejected with a
 * typed VALIDATION_ERROR instead of reaching `postLedgerEntry`.
 */
export const MAX_WATER_RIGHT_YEARS = 10;

// @lat: [[land-water#Land, leases, and water#Water rights]]
/**
 * Catalog-derived capacity baseline for a field with no recorded well.
 * Purpose: a domestic well bought on a home_yard field must not be reported as
 * a spurious regression against the provisional 3,000 LPM default. Owner:
 * water tool registry. Sync: existing wells stay authoritative, so a real
 * downgrade (for example 420 -> 150 LPM) still trips the regression guard.
 */
export function parityWellCapacityLpm(
  state: FarmState,
  fieldId: string,
  context?: ToolInvocationContext,
): number {
  const existing = state.water?.wells?.find(
    (well) => well.id === `WELL-${fieldId}`,
  )?.capacityLpm;
  if (existing !== undefined) return existing;
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const features =
    context?.catalog?.parcels.parcels.find(
      (parcel) => parcel.id === field?.parcelId,
    )?.features ?? field?.parcelFeatures;
  const sourceId = features?.includes('home_yard')
    ? 'domestic_well'
    : features?.includes('irrigation_pivot')
      ? 'river_surface_right'
      : undefined;
  if (sourceId !== undefined && context?.catalog !== undefined) {
    const source = waterSourceById(context.catalog.water, sourceId);
    // Purchased capacity is the reliability-adjusted catalog flow, so the
    // baseline must use the same authority (domestic_well 150 LPM at its
    // published reliability yields 138 LPM, not a 3,000 LPM default).
    if (source !== undefined) {
      return Math.round(
        waterSourceReliableFlowLpm(source, source.reliability_pct / 100),
      );
    }
  }
  return DEFAULT_WELL_FLOW_LPM;
}

/** Source to engine. */
function sourceToEngine(source: {
  readonly id: string;
  readonly source_type: 'well' | 'surface' | 'reclaimed';
  readonly max_flow_lpm: number;
  readonly annual_limit_ml: number;
  readonly energy_kwh_per_ml: number;
  readonly energy_cost_cents_per_kwh: number;
}): WaterSourceLike {
  return {
    id: source.id,
    sourceType: source.source_type,
    maxFlowLpm: source.max_flow_lpm,
    annualLimitMl: source.annual_limit_ml,
    energyKwhPerMl: source.energy_kwh_per_ml,
    energyCostCentsPerKwh: source.energy_cost_cents_per_kwh,
  };
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Water and advanced systems]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared water tool entries constant used across water calculations. */
export const waterToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 103,
    tool: {
      name: 'get_water_status',
      domain: 'water',
      action: 'get_status',
      phase: '*',
      description:
        'Return water rights, well capacity, annual use and recent irrigation energy. Pass plannedMm (and optional plannedAcres) to price the projected pumping electricity cost before booking irrigation.',
      inputSchema: schemaWithExtraArgs('get_water_status', 'water', {
        plannedMm: { type: 'number', minimum: 0 },
        plannedAcres: { type: 'number', minimum: 0 },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const rights = state.water?.rights ?? [];
        const severity = droughtSeverityForState(state);
        // Resolve the same lazily created field well that `irrigate_field`
        // uses so orientation reports projected capacity and prices the
        // settled energy cost off the real pump efficiency.
        const resolvedFieldWater = new Map(
          state.fields.map((field) => [
            field.id,
            ensureFieldWater(
              state.water,
              field,
              state.clock.yearIndex,
              field.parcelFeatures,
              state.clock.day,
            ),
          ]),
        );
        const orientationPumpEfficiency =
          [...resolvedFieldWater.values()].find(
            (resolved) => resolved !== undefined,
          )?.well.pumpEfficiency ?? DEFAULT_PUMP_EFFICIENCY;
        const plannedMm = numberArg(input, 'plannedMm', Number.NaN);
        const plannedAcresRaw = numberArg(input, 'plannedAcres', Number.NaN);
        // Crop-stage demand is the soil's remaining fill to field capacity,
        // weighted by the published growth-stage value. A farm with no stand
        // keeps the legacy 25 ML planning allowance.
        const cropDemandLitres = state.fields.reduce((sum, field) => {
          if (field.cropStand === undefined) return sum;
          const deficitMm = Math.max(
            0,
            field.soil.fieldCapacityMm - field.soil.waterMm,
          );
          const weight = irrigationWindowAdvice(
            field.cropStand.cropId,
            field.cropStand.stage,
          ).weight;
          return sum + deficitMm * field.acres * LITRES_PER_ACRE_MM * weight;
        }, 0);
        const requiredMl =
          cropDemandLitres > 0
            ? cropDemandLitres / LITRES_PER_ML
            : rights.reduce((sum, right) => sum + right.annualLimitMl, 0) || 25;
        const requiredDailyLpm =
          cropDemandLitres > 0
            ? Math.round(cropDemandLitres / 1440)
            : undefined;
        const recommended =
          context?.catalog === undefined
            ? undefined
            : selectWaterSource({
                catalog: context.catalog.water,
                requiredMl,
                droughtSeverity: severity,
                ...(requiredDailyLpm === undefined ? {} : { requiredDailyLpm }),
              });
        const sources =
          context?.catalog === undefined
            ? []
            : context.catalog.water.sources.map((source) => ({
                id: source.id,
                sourceType: source.source_type,
                reliabilityPct: source.reliability_pct,
                droughtSeverity: severity,
                availabilityFactor: waterSourceDroughtAvailability(
                  source,
                  severity,
                ),
                reliableFlowLpm: waterSourceReliableFlowLpm(
                  source,
                  source.reliability_pct / 100,
                ),
                capacityLpm: waterSourceDailyCapacityLpm(source, severity),
                costCentsPerMl: waterSourceCostCents(source, 1),
                // The catalog tariff is the pump's ideal-energy figure; the
                // settled bill also divides by pump efficiency and applies the
                // active drought uplift.
                pumpEfficiency: orientationPumpEfficiency,
                droughtEnergyUpliftPct: DROUGHT_ENERGY_UPLIFT_PCT,
                settledCostCentsPerMl:
                  Math.round(
                    (source.energy_kwh_per_ml / orientationPumpEfficiency) *
                      droughtEnergyUpliftFactor(severity) *
                      source.energy_cost_cents_per_kwh *
                      100,
                  ) / 100,
                recommended: recommended?.id === source.id,
              }));
        return {
          state,
          code: 'OK',
          data: {
            droughtOutletAdvisory: resolveDroughtOutlets(
              state,
              state.clock,
              {},
              typeof context?.seed === 'string' ? context.seed : undefined,
            ),
            water: state.water ?? {
              rights: [],
              wells: [],
              irrigationEvents: [],
            },
            ...(context?.catalog === undefined
              ? {}
              : {
                  recommendedSourceId: recommended?.id ?? null,
                  ...(recommended === undefined
                    ? {
                        recommendationBlocked: {
                          reason:
                            severity >= 1
                              ? 'no_catalog_source_available_under_drought'
                              : 'no_catalog_source_meets_required_volume',
                          enablingTool: 'buy_water_right',
                        },
                      }
                    : {}),
                  requiredMl,
                  ...(requiredDailyLpm === undefined
                    ? {}
                    : { requiredDailyLpm }),
                  sources,
                }),
            rights: rights.map((right) => ({
              rightId: right.id,
              remainingLitres: Math.round(
                remainingMlForRight(right) * LITRES_PER_ML,
              ),
            })),
            fields: state.fields.map((field) => {
              const resolved = resolvedFieldWater.get(field.id);
              const fieldWells = resolved === undefined ? [] : [resolved.well];
              const fieldRight =
                resolved === undefined
                  ? (state.water?.rights ?? []).find(
                      (right) => right.id === `WR-${field.id}`,
                    )
                  : resolved.right;
              const wellCapacityMmAtAcres = fieldWells.reduce(
                (total, well) =>
                  total +
                  wellCapacityMm(
                    well,
                    field.acres,
                    severity,
                    fieldRight?.sourceType ?? 'well',
                  ),
                0,
              );
              const pumpedTodayMm =
                (state.water?.irrigationEvents ?? [])
                  .filter(
                    (event) =>
                      event.fieldId === field.id &&
                      event.yearIndex === state.clock.yearIndex &&
                      event.day === state.clock.day,
                  )
                  .reduce(
                    (total, event) => total + event.volumeMl * LITRES_PER_ML,
                    0,
                  ) /
                (field.acres * LITRES_PER_ACRE_MM);
              const plannedAcres =
                Number.isFinite(plannedAcresRaw) && plannedAcresRaw > 0
                  ? Math.min(plannedAcresRaw, field.acres)
                  : field.acres;
              const fieldSettledCostCentsPerMl =
                fieldWells[0] === undefined
                  ? undefined
                  : Math.round(
                      ((fieldWells[0].energyKwhPerMl ??
                        DEFAULT_ENERGY_KWH_PER_ML) /
                        (fieldWells[0].pumpEfficiency ??
                          DEFAULT_PUMP_EFFICIENCY)) *
                        droughtEnergyUpliftFactor(severity) *
                        (fieldRight?.energyCostCentsPerKwh ??
                          DEFAULT_ELECTRICITY_CENTS_PER_KWH) *
                        100,
                    ) / 100;
              const projectedEnergyCostCents =
                Number.isFinite(plannedMm) && plannedMm > 0
                  ? irrigationEnergyCostCents({
                      mm: plannedMm,
                      acres: plannedAcres,
                      ...(fieldWells[0] === undefined
                        ? {}
                        : { well: fieldWells[0] }),
                      electricityCentsPerKwh:
                        fieldRight?.energyCostCentsPerKwh ??
                        DEFAULT_ELECTRICITY_CENTS_PER_KWH,
                      droughtSeverity: severity,
                    })
                  : undefined;
              const energyCostCentsPerKwh =
                fieldRight?.energyCostCentsPerKwh ??
                DEFAULT_ELECTRICITY_CENTS_PER_KWH;
              return {
                fieldId: field.id,
                ...(field.cropStand === undefined
                  ? {}
                  : {
                      windowAdvice: irrigationWindowAdvice(
                        field.cropStand.cropId,
                        field.cropStand.stage,
                      ),
                    }),
                winterisation: winterisationStatus({
                  ...(field.winterisedYearIndex === undefined
                    ? {}
                    : { winterisedYearIndex: field.winterisedYearIndex }),
                  ...(field.winterisedDay === undefined
                    ? {}
                    : { winterisedDay: field.winterisedDay }),
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                }),
                burst: burstActive(field, state.clock),
                burstUntilDay: field.burstUntilDay ?? null,
                repairDeadline: field.burstUntilDay ?? null,
                // Same capacity authority the feasibility gate compares
                // against, plus the day's already-pumped depth.
                wellCapacityMmAtAcres:
                  Math.round(wellCapacityMmAtAcres * 1000) / 1000,
                pumpedTodayMm: Math.round(pumpedTodayMm * 1000) / 1000,
                ...(fieldSettledCostCentsPerMl === undefined
                  ? {}
                  : { settledCostCentsPerMl: fieldSettledCostCentsPerMl }),
                energyCostCentsPerKwh,
                ...(projectedEnergyCostCents === undefined
                  ? {}
                  : {
                      projectedEnergyCostCents,
                      projectedEnergyAdvisory: true as const,
                    }),
              };
            }),
          },
        };
      },
    },
  },
  {
    order: 104,
    tool: {
      name: 'buy_water_right',
      domain: 'water',
      action: 'buy_water_right',
      phase: 'M/A/E',
      description:
        'Acquire a whole-field catalog water right/allocation. sourceId, fieldId and optional years; posts the purchase cost.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const sourceId = stringArgAny(input, 'sourceId', 'source_id', 'source');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const source =
          context?.catalog === undefined
            ? undefined
            : waterSourceById(context.catalog.water, sourceId);
        if (source === undefined) {
          return { state, code: 'UNKNOWN_SOURCE', data: { sourceId } };
        }
        const acres = numberArg(input, 'acres', field.acres);
        if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'acres', fieldAcres: field.acres, acres },
          };
        }
        if (input['acres'] !== undefined && acres !== field.acres) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'acres',
              fieldAcres: field.acres,
              acres,
              reason:
                'water rights are whole-field; omit acres or match the field acreage',
            },
          };
        }
        const yearsRaw = Math.max(1, Math.floor(numberArg(input, 'years', 1)));
        if (!Number.isFinite(yearsRaw) || yearsRaw > MAX_WATER_RIGHT_YEARS) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'years',
              reason: `years must be at most ${MAX_WATER_RIGHT_YEARS}`,
              maximum: MAX_WATER_RIGHT_YEARS,
              years: yearsRaw,
            },
          };
        }
        const years = yearsRaw;
        const ignoredArgs = [
          ...(input['energyCostCentsPerKwh'] !== undefined ||
          input['energy_cost_cents_per_kwh'] !== undefined
            ? ['energyCostCentsPerKwh']
            : []),
        ];
        const costCents = Math.round(
          source.annual_limit_ml * 2_500 * years +
            source.max_flow_lpm * 100 * years +
            field.acres * 1_000,
        );
        if (!Number.isSafeInteger(costCents) || costCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'years',
              reason: 'purchase price is not a safe integer',
            },
          };
        }
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const severity = droughtSeverityForState(state);
        const availabilityFactor = waterSourceDroughtAvailability(
          source,
          severity,
        );
        const reliableFlowLpm = waterSourceReliableFlowLpm(
          source,
          source.reliability_pct / 100,
        );
        // Design capacity is permanent state: the drought cut is recorded for
        // advice but applied once, transiently, at settlement. Availability
        // zero is a hard rejection, never a zero-capacity well.
        const deliverableCapacityLpm = waterSourceDailyCapacityLpm(
          source,
          severity,
        );
        if (deliverableCapacityLpm <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              sourceId,
              rejectionCode: 'SOURCE_UNAVAILABLE_DROUGHT',
              droughtSeverity: severity,
              availabilityFactor,
              reason:
                'source has no deliverable capacity under the active drought; wait for the drought to end or choose another source',
            },
          };
        }
        const capacityLpm = Math.round(reliableFlowLpm);
        const priorCapacityLpm = parityWellCapacityLpm(state, fieldId, context);
        const capacityRegression = capacityLpm < priorCapacityLpm;
        if (capacityRegression && input['allowCapacityRegression'] === false) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              sourceId,
              reason:
                'well capacity would regress; buy a higher-flow source or omit allowCapacityRegression:false',
              priorCapacityLpm,
              capacityLpm,
              enablingArg: 'allowCapacityRegression',
            },
          };
        }
        const acquired = acquireWaterRight(
          state.water,
          field,
          sourceToEngine(source),
          state.clock.yearIndex,
          years,
          state.clock.day,
          capacityLpm,
        );
        const rightWithTariff = {
          ...acquired.right,
          energyCostCentsPerKwh: source.energy_cost_cents_per_kwh,
        };
        const waterWithTariff: typeof acquired.water = {
          ...acquired.water,
          rights: (acquired.water.rights ?? []).map((candidate) =>
            candidate.id === acquired.right.id ? rightWithTariff : candidate,
          ),
        };
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Buy water right',
          [
            { accountId: 'land', direction: 'debit', amountCents: costCents },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        return {
          state: {
            ...state,
            water: waterWithTariff,
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
          },
          code: 'OK',
          data: {
            fieldId,
            rightId: acquired.right.id,
            wellId: acquired.well.id,
            years,
            costCents,
            annualLimitMl: acquired.right.annualLimitMl,
            capacityLpm: acquired.well.capacityLpm,
            parityBasisLpm: priorCapacityLpm,
            reliableFlowLpm,
            droughtSeverity: severity,
            availabilityFactor,
            droughtAdjustedCapacityLpm: deliverableCapacityLpm,
            energyCostCentsPerKwh: source.energy_cost_cents_per_kwh,
            ...(input['acres'] === undefined ? {} : { requestedAcres: acres }),
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
            ...(capacityRegression && input['allowCapacityRegression'] !== true
              ? {
                  warnings: [
                    `capacity_regression:${priorCapacityLpm}->${capacityLpm} LPM; pass allowCapacityRegression to accept`,
                  ],
                }
              : input['allowCapacityRegression'] !== true &&
                  !capacityRegression &&
                  capacityLpm < DEFAULT_WELL_FLOW_LPM &&
                  priorCapacityLpm !== DEFAULT_WELL_FLOW_LPM
                ? {
                    warnings: [
                      `capacity_regression:provisional-default-${DEFAULT_WELL_FLOW_LPM}->${capacityLpm} LPM; catalog parity baseline is ${priorCapacityLpm} LPM`,
                    ],
                  }
                : {}),
          },
        };
      },
    },
  },
  {
    order: 105,
    tool: {
      name: 'test_well',
      domain: 'water',
      action: 'test_well',
      phase: 'M/A/E',
      description:
        'Test a well/pump once per crop year, record the test date and improve condition. wellId or fieldId; posts a service fee.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const wellId = stringArgAny(input, 'wellId', 'well_id');
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const targetId =
          wellId.length > 0
            ? wellId
            : fieldId.length > 0
              ? `WELL-${fieldId}`
              : '';
        const wells = state.water?.wells ?? [];
        const well = wells.find((candidate) => candidate.id === targetId);
        if (well === undefined) {
          return { state, code: 'UNKNOWN_WELL', data: { wellId: targetId } };
        }
        if ((well.condition ?? 100) >= 100) {
          return {
            state,
            code: 'ALREADY_CONTAINED',
            data: {
              wellId: well.id,
              condition: well.condition ?? 100,
              reason:
                'well condition is already at 100; no service needed and no fee charged',
            },
          };
        }
        if (well.lastTestYearIndex === state.clock.yearIndex) {
          return {
            state,
            code: 'ALREADY_CONTAINED',
            data: {
              wellId: well.id,
              lastTestYearIndex: well.lastTestYearIndex,
              ...(well.lastTestDay === undefined
                ? {}
                : { lastTestDay: well.lastTestDay }),
              reason: 'well was already tested this crop year',
            },
          };
        }
        if (state.finance.cashCents < WELL_TEST_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: WELL_TEST_COST_CENTS,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(state.ledger, state.clock, 'Well test', [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: WELL_TEST_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: WELL_TEST_COST_CENTS,
          },
        ]);
        const updated = {
          ...well,
          condition: Math.min(100, (well.condition ?? 100) + 5),
          lastTestYearIndex: state.clock.yearIndex,
          lastTestDay: state.clock.day,
        };
        return {
          state: {
            ...state,
            water: {
              ...(state.water ?? {}),
              wells: wells.map((candidate) =>
                candidate.id === well.id ? updated : candidate,
              ),
            },
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - WELL_TEST_COST_CENTS,
            },
          },
          code: 'OK',
          data: { well: updated, costCents: WELL_TEST_COST_CENTS },
        };
      },
    },
  },
  {
    order: 105.2,
    tool: {
      name: 'set_field_setbacks',
      domain: 'water',
      action: 'set_field_setbacks',
      phase: 'M/A/E',
      description:
        'Record bounded distances to water, well and house for one field; omitted distances default to the parcel catalog.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const catalogFeatures =
          context?.catalog?.parcels.parcels.find(
            (parcel) => parcel.id === field.parcelId,
          )?.features ?? field.parcelFeatures;
        const catalog = fieldSetbackDistancesFromFeatures(catalogFeatures);
        const keys = [
          'distanceToWaterM',
          'distanceToWellM',
          'distanceToHouseM',
        ] as const;
        for (const key of keys) {
          const value = input[key];
          if (value !== undefined && typeof value !== 'number') {
            return { state, code: 'VALIDATION_ERROR', data: { fieldId, key } };
          }
        }
        const requestedWaterClass = input['waterClass'] ?? input['water_class'];
        const waterClass = isManureWaterClass(requestedWaterClass)
          ? requestedWaterClass
          : undefined;
        if (requestedWaterClass !== undefined && waterClass === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              field: 'waterClass',
              reason:
                'water class must be ordinary, high_quality or outstanding_iowa_water',
            },
          };
        }
        const requestedBufferFt =
          input['permanentVegetatedBufferFt'] ??
          input['permanent_vegetated_buffer_ft'];
        const bufferFt =
          typeof requestedBufferFt === 'number' &&
          Number.isFinite(requestedBufferFt) &&
          requestedBufferFt >= 0
            ? requestedBufferFt
            : undefined;
        if (requestedBufferFt !== undefined && bufferFt === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              field: 'permanentVegetatedBufferFt',
              reason: 'vegetated buffer must be a finite non-negative number',
            },
          };
        }
        const classification = {
          ...(waterClass === undefined ? {} : { waterClass }),
          ...(bufferFt === undefined
            ? {}
            : { permanentVegetatedBufferFt: bufferFt }),
        };
        const distances = {
          distanceToWaterM: catalog.distanceToWaterM,
          distanceToWellM: catalog.distanceToWellM,
          distanceToHouseM: catalog.distanceToHouseM,
        };
        const ignoredOverrides = keys.filter((key) => input[key] !== undefined);
        try {
          const updated = {
            ...withFieldSetbacks(field, distances),
            ...classification,
          };
          return {
            state: {
              ...state,
              fields: state.fields.map((item) =>
                item.id === fieldId ? updated : item,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              ...distances,
              ...classification,
              source: 'parcel_catalog',
              ...(ignoredOverrides.length === 0
                ? {}
                : { ignoredArgs: ignoredOverrides }),
            },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, message: errorMessage(error) },
          };
        }
      },
    },
  },
];
