/** Agent tool for manure storage volume, hauling and composting. */
// biome-ignore-all lint/suspicious/noThenProperty: JSON Schema if/then clauses are plain data, not thenables.

import { PROVISIONAL_FREIGHT_CENTS_PER_KM } from '../../engine/freight.ts';
import { OWNER_OPERATOR_BANDS } from '../../engine/labor.ts';
import {
  MANURE_WINTER_RULES,
  manureSetbackCheck,
  manureSnowCoverCm,
  manureVarianceActive,
  manureWinterSpreadAssessment,
} from '../../engine/manure-application.ts';
import { manureApplicationAnimalUnitCapacity } from '../../engine/manure-management.ts';
import {
  applyFinishedCompost,
  buildCompostPile,
  COMPOST_CURE_DAYS,
  COMPOST_TURN_LABOUR_HOURS,
  dailyManureKg,
  daysToFull,
  discardCompostWindrow,
  haulManure,
  haulsForYear,
  MANURE_KG_PER_LOAD,
  MANURE_PROVISIONAL_CENTS_PER_KG,
  MANURE_STORAGE_KINDS,
  MAX_MANURE_HAULS,
  manureAlerts,
  manureFacilityRegistrationCostCents,
  manureReconciliation,
  manureStorageFor,
  mmpCadenceView,
  registerManureFacility,
  repairManureFacility,
  turnCompost,
} from '../../engine/manure-storage.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { wasteDutySummary } from '../../engine/waste-system.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
const MANURE_OWNER_HOURS = {
  pile: COMPOST_TURN_LABOUR_HOURS,
  turn: COMPOST_TURN_LABOUR_HOURS,
} as const;

/**
 * True when the farm owns a serviceable fertilize-capable spreader. Purpose:
 * a cured windrow is spread through an implement, so the spread path must not
 * silently ignore machinery capacity; absent a catalog the gate fails open so
 * legacy/direct callers still work.
 */
function hasFertilizeSpreader(
  state: FarmState,
  context?: ToolInvocationContext,
): boolean {
  const equipmentRows = context?.catalog?.equipment?.machines;
  if (equipmentRows === undefined) return true;
  const capabilitiesById = new Map(
    equipmentRows.map((row) => [row.id, row.capabilities]),
  );
  return state.machinery.machines.some((machine) => {
    if (machine.condition <= 0 || machine.outOfService === true) return false;
    const capabilities = capabilitiesById.get(
      machine.equipmentId ?? machine.machineId,
    );
    return capabilities?.includes('fertilize') === true;
  });
}

const MANURE_ARG_SCHEMA = {
  action: { type: 'string' },
  verb: { type: 'string' },
  facilityId: { type: 'string', minLength: 1 },
  kind: { type: 'string', enum: ['pit', 'lagoon', 'stockpile'] },
  capacityKg: { type: 'number', minimum: 1 },
  kg: { type: 'integer', minimum: 1 },
  distanceKm: { type: 'number', minimum: 0 },
  feedstockKg: { type: 'integer', minimum: 1 },
  lotId: { type: 'string', minLength: 1 },
  feedstockSpeciesId: { type: 'string', minLength: 1 },
  windrowId: { type: 'string', minLength: 1 },
  fieldId: { type: 'string', minLength: 1 },
  dry_run: { type: 'boolean' },
} as const satisfies Readonly<Record<string, Record<string, unknown>>>;

function manureActionClause(action: string): Record<string, unknown> {
  return {
    anyOf: [
      {
        properties: { action: { const: action } },
        required: ['action'],
      },
      {
        properties: { verb: { const: action } },
        required: ['verb'],
      },
    ],
  };
}

function manureRequiredClause(
  keys: readonly (keyof typeof MANURE_ARG_SCHEMA)[],
): Record<string, unknown> {
  return {
    allOf: keys.map((key) => ({
      properties: { [key]: MANURE_ARG_SCHEMA[key] },
      required: [key],
    })),
  };
}

function manureOwnerHourGate(
  state: FarmState,
  action: keyof typeof MANURE_OWNER_HOURS,
): ToolInvocationResult | undefined {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return undefined;
  const workedHoursToday = wellbeing.workedHoursToday ?? 0;
  const hours = MANURE_OWNER_HOURS[action];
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

function chargeManureOwnerHours(
  state: FarmState,
  action: keyof typeof MANURE_OWNER_HOURS,
): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...wellbeing,
        workedHoursToday:
          (wellbeing.workedHoursToday ?? 0) + MANURE_OWNER_HOURS[action],
      },
    },
  };
}

/** Single entry point for the opt-in manure storage domain. */
export const manureStorageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 19.25,
    tool: {
      name: 'manage_manure',
      domain: 'field_work',
      action: 'manage_manure',
      phase: 'M/A/E',
      description:
        'Manure storage: register a facility, read fill levels and winter gates, haul or sell manure, build and turn compost windrows, apply finished compost through the soil-amendment path, repair a worn facility, retire an empty facility or discard a windrow. Actions: register (facilityId, kind, capacityKg), status, haul/sell (facilityId, kg, distanceKm), pile (facilityId, feedstockKg | lotId for a cull flower lot), turn (windrowId), apply (windrowId, fieldId), repair (facilityId), dispose (facilityId), dispose_windrow (windrowId). Compost spreading requires an owned fertilize-capable spreader; raw-manure labor and machinery are not separately modelled.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: { ...MANURE_ARG_SCHEMA },
        allOf: [
          {
            anyOf: [
              {
                properties: { action: MANURE_ARG_SCHEMA.action },
                required: ['action'],
              },
              {
                properties: { verb: MANURE_ARG_SCHEMA.verb },
                required: ['verb'],
              },
            ],
          },
          {
            if: manureActionClause('register'),
            then: manureRequiredClause(['facilityId', 'kind', 'capacityKg']),
          },
          {
            if: manureActionClause('haul'),
            then: manureRequiredClause(['facilityId', 'kg']),
          },
          {
            if: manureActionClause('sell'),
            then: manureRequiredClause(['facilityId', 'kg']),
          },
          {
            if: manureActionClause('pile'),
            then: {
              allOf: [
                {
                  properties: { facilityId: MANURE_ARG_SCHEMA.facilityId },
                  required: ['facilityId'],
                },
                {
                  anyOf: [
                    {
                      properties: {
                        feedstockKg: MANURE_ARG_SCHEMA.feedstockKg,
                      },
                      required: ['feedstockKg'],
                    },
                    {
                      properties: { lotId: MANURE_ARG_SCHEMA.lotId },
                      required: ['lotId'],
                    },
                  ],
                },
              ],
            },
          },
          {
            if: manureActionClause('turn'),
            then: manureRequiredClause(['windrowId']),
          },
          {
            if: manureActionClause('apply'),
            then: manureRequiredClause(['windrowId', 'fieldId']),
          },
          {
            if: manureActionClause('repair'),
            then: manureRequiredClause(['facilityId']),
          },
          {
            if: manureActionClause('dispose'),
            then: manureRequiredClause(['facilityId']),
          },
          {
            if: manureActionClause('dispose_windrow'),
            then: manureRequiredClause(['windrowId']),
          },
        ],
      },
      invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'register': {
            const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
            const kind = stringArgAny(input, 'kind');
            if (kind !== 'pit' && kind !== 'lagoon' && kind !== 'stockpile') {
              return { state, code: 'VALIDATION_ERROR', data: { kind } };
            }
            const capacityKg = numberArg(input, 'capacityKg', 0);
            const result = registerManureFacility(
              state,
              facilityId,
              kind,
              capacityKg,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    facilityId,
                    costCents: result.data.costCents,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { facilityId },
                };
          }
          case 'status': {
            const alerts = manureAlerts(state);
            const storage = manureStorageFor(state);
            const weatherSeed =
              context?.seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
            const varianceActive = manureVarianceActive(
              state,
              state.clock.yearIndex,
            );
            const animalUnitCapacity = manureApplicationAnimalUnitCapacity(
              state,
              context?.catalog?.animals,
            );
            const fields = state.fields.map((field) => {
              const weather = weatherForField({
                seed: weatherSeed,
                ...(state.climate === undefined
                  ? {}
                  : { climate: state.climate }),
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                fieldId: field.id,
                profile: fieldWeatherProfileForField(field),
              });
              const snowCoverCm = manureSnowCoverCm(weather);
              const groundFrozen =
                weather.tMinC <= 0 || field.soil.temperatureC <= 0;
              const setback = manureSetbackCheck({
                ...(field.distanceToWaterM === undefined
                  ? {}
                  : { distanceToWaterM: field.distanceToWaterM }),
                ...(field.distanceToWellM === undefined
                  ? {}
                  : { distanceToWellM: field.distanceToWellM }),
                ...(field.distanceToHouseM === undefined
                  ? {}
                  : { distanceToHouseM: field.distanceToHouseM }),
                ...(field.waterClass === undefined
                  ? {}
                  : { waterClass: field.waterClass }),
                ...(field.incorporatedWithin24hSameDate === undefined
                  ? {}
                  : {
                      incorporatedWithin24hSameDate:
                        field.incorporatedWithin24hSameDate,
                    }),
                ...(field.permanentVegetatedBufferFt === undefined
                  ? {}
                  : {
                      permanentVegetatedBufferFt:
                        field.permanentVegetatedBufferFt,
                    }),
              });
              const winterAssessment = manureWinterSpreadAssessment({
                cropYearDay: state.clock.day,
                nutrientBasis:
                  MANURE_WINTER_RULES.appliesTo.liquidNutrientBasis,
                animalUnitCapacity,
                snowCoverCm,
                groundFrozen,
                ...(varianceActive ? { emergencyDnrVariance: true } : {}),
              });
              const setbackDistancesUnknown =
                field.distanceToWaterM === undefined ||
                field.distanceToWellM === undefined ||
                field.distanceToHouseM === undefined;
              return {
                fieldId: field.id,
                waterClass: field.waterClass ?? 'ordinary',
                distances: {
                  waterM: field.distanceToWaterM,
                  wellM: field.distanceToWellM,
                  houseM: field.distanceToHouseM,
                },
                setbackBreach: setback.breach || setbackDistancesUnknown,
                setbackWarnings: [
                  ...(setbackDistancesUnknown
                    ? ['setback_unknown:state_distances_required']
                    : []),
                  ...setback.warnings,
                ],
                winterGate: {
                  day: state.clock.day,
                  tMinC: weather.tMinC,
                  precipMm: weather.precipMm,
                  snowCoverCm,
                  groundFrozen,
                  liquidCfoApplicable: winterAssessment.applicable,
                  prohibited: winterAssessment.prohibited,
                  reasons: winterAssessment.reasons,
                  emergencyVariance: winterAssessment.emergencyVariance,
                  basis: winterAssessment.basis,
                },
              };
            });
            return {
              state,
              code: 'OK' as const,
              data: {
                // The Night sweep credits the live-herd delta, not the
                // calibrated per-head estimate. Publish both with labels so a
                // status read cannot be mistaken for the settlement figure.
                dailyGenerationKg: dailyManureKg(state),
                generationEstimator: 'calibrated_per_head',
                nightFillKg: manureReconciliation(state).fillKg,
                nightFillEstimator: 'herd_pool_delta',
                facilities: (storage?.facilities ?? []).map((facility) => ({
                  id: facility.id,
                  kind: facility.kind,
                  capacityKg: facility.capacityKg,
                  levelKg: facility.levelKg,
                  fillFraction:
                    facility.capacityKg > 0
                      ? facility.levelKg / facility.capacityKg
                      : 0,
                  freeboardKg: Math.max(
                    0,
                    facility.capacityKg - facility.levelKg,
                  ),
                  daysToFull: daysToFull(state, facility.id),
                  conditionPct: facility.conditionPct,
                  overflowFineCents:
                    MANURE_STORAGE_KINDS[facility.kind].overflowFineCents,
                  registrationCostCents:
                    facility.registrationCostCents ??
                    manureFacilityRegistrationCostCents(
                      facility.kind,
                      facility.capacityKg,
                    ),
                })),
                windrows: (storage?.windrows ?? []).map((windrow) => {
                  const nowOrdinal =
                    state.clock.yearIndex * 365 + state.clock.day;
                  const builtOrdinal =
                    windrow.builtYearIndex * 365 + windrow.builtDay;
                  return {
                    id: windrow.id,
                    facilityId: windrow.facilityId,
                    feedstockKg: windrow.feedstockKg,
                    finishedKg: windrow.finishedKg,
                    lostKg: windrow.lostKg,
                    turnCount: windrow.turnCount,
                    temperatureC: windrow.temperatureC,
                    cured: windrow.cured,
                    feedstockSpeciesId: windrow.feedstockSpeciesId,
                    ageDays: Math.max(0, nowOrdinal - builtOrdinal),
                    cureTargetDays: COMPOST_CURE_DAYS,
                    curedOnDay: windrow.curedOnDay ?? null,
                    ...(windrow.curedOnYearIndex === undefined
                      ? {}
                      : { curedOnYearIndex: windrow.curedOnYearIndex }),
                  };
                }),
                hauls: storage?.hauls.length ?? 0,
                haulsThisYear: haulsForYear(state, state.clock.yearIndex)
                  .length,
                haulLimitPerYear: MAX_MANURE_HAULS,
                freight: {
                  freightCentsPerKm: PROVISIONAL_FREIGHT_CENTS_PER_KM,
                  kgPerLoad: MANURE_KG_PER_LOAD,
                  maxHaulsPerYear: MAX_MANURE_HAULS,
                },
                winterRules: {
                  snowCovered: MANURE_WINTER_RULES.snowCovered,
                  frozenGround: MANURE_WINTER_RULES.frozenGround,
                  appliesTo: MANURE_WINTER_RULES.appliesTo,
                  exemption: MANURE_WINTER_RULES.exemption,
                },
                fields,
                mmpCadence: mmpCadenceView(state, state.clock),
                wasteDuty: wasteDutySummary(state),
                turnDue: alerts
                  .filter((alert) => alert.id.startsWith('manure:turn_due:'))
                  .map((alert) => alert.id.slice('manure:turn_due:'.length)),
                alertIds: alerts.map((alert) => alert.id),
                alerts: alerts.map((alert) => ({
                  id: alert.id,
                  kind: alert.kind,
                  message: alert.message,
                  severity: alert.severity,
                  enablingTool: alert.enablingTool,
                })),
              },
            };
          }
          case 'haul':
          case 'sell': {
            const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
            const kg = numberArg(input, 'kg', 0);
            const distanceKm = numberArg(input, 'distanceKm', 0);
            const product = context?.catalog?.products.products.find(
              (candidate) => candidate.id === 'manure',
            );
            const fromCatalog =
              product !== undefined && product.base_price.unit === 'kg';
            const priceCentsPerKg = fromCatalog
              ? product.base_price.amount_cents
              : MANURE_PROVISIONAL_CENTS_PER_KG;
            const result = haulManure(
              state,
              facilityId,
              kg,
              distanceKm,
              state.clock,
              action === 'sell',
              priceCentsPerKg,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    priceCentsPerKg,
                    priceSource: fromCatalog ? 'catalog' : 'provisional',
                    freightCents: result.data.freightCents,
                    revenueCents: result.data.revenueCents,
                    netProceedsCents: result.data.netProceedsCents,
                    ...(result.data.lotId === undefined
                      ? {}
                      : { lotId: result.data.lotId }),
                    saleSettled: action === 'sell',
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { facilityId },
                };
          }
          case 'pile': {
            const gated = manureOwnerHourGate(state, 'pile');
            if (gated !== undefined) return gated;
            const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
            const feedstockKg = numberArg(input, 'feedstockKg', 0);
            const lotId = stringArgAny(input, 'lotId', 'lot_id') || undefined;
            const result = buildCompostPile(
              state,
              facilityId,
              feedstockKg,
              state.clock,
              lotId === undefined ? undefined : { lotId },
            );
            return result.ok
              ? {
                  state: chargeManureOwnerHours(result.state, 'pile'),
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    ownerHoursCharged: MANURE_OWNER_HOURS.pile,
                    ...(result.data.lotId === undefined
                      ? {}
                      : { lotId: result.data.lotId }),
                    ...(result.data.disposedBunches === undefined
                      ? {}
                      : { disposedBunches: result.data.disposedBunches }),
                    ...(result.data.feedstockKg === undefined
                      ? {}
                      : { feedstockKg: result.data.feedstockKg }),
                    ...(lotId !== undefined &&
                    ['feedstockKg', 'feedstockSpeciesId'].some(
                      (key) => input[key] !== undefined,
                    )
                      ? {
                          ignoredArgs: [
                            'feedstockKg',
                            'feedstockSpeciesId',
                          ].filter((key) => input[key] !== undefined),
                        }
                      : {}),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { facilityId },
                };
          }
          case 'turn': {
            const gated = manureOwnerHourGate(state, 'turn');
            if (gated !== undefined) return gated;
            const windrowId = stringArgAny(input, 'windrowId', 'windrow_id');
            const result = turnCompost(state, windrowId, state.clock);
            return result.ok
              ? {
                  state: chargeManureOwnerHours(result.state, 'turn'),
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    ownerHoursCharged: MANURE_OWNER_HOURS.turn,
                  },
                }
              : { state: result.state, code: result.code, data: { windrowId } };
          }
          case 'dispose': {
            const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
            const storage = manureStorageFor(state);
            const facility = (storage?.facilities ?? []).find(
              (candidate) => candidate.id === facilityId,
            );
            if (facility === undefined) {
              return { state, code: 'UNKNOWN_ID', data: { facilityId } };
            }
            const attachedWindrows = (storage?.windrows ?? []).filter(
              (windrow) => windrow.facilityId === facilityId,
            );
            if (attachedWindrows.length > 0) {
              const windrow = attachedWindrows[0];
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  facilityId,
                  reason: 'facility still has compost windrows',
                  windrowIds: attachedWindrows.map((row) => row.id),
                  enablingTool: 'manage_manure',
                  enablingArgs: {
                    action: 'apply',
                    windrowId: windrow?.id,
                  },
                  discardArgs: {
                    action: 'dispose_windrow',
                    windrowId: windrow?.id,
                  },
                },
              };
            }
            if (facility.levelKg > 0) {
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  facilityId,
                  reason: 'facility still holds manure',
                  levelKg: facility.levelKg,
                  enablingTool: 'manage_manure',
                  enablingArgs: {
                    action: 'haul',
                    facilityId,
                    kg: facility.levelKg,
                  },
                },
              };
            }
            const referencingWindrows = (storage?.windrows ?? []).filter(
              (windrow) => windrow.facilityId === facilityId,
            );
            if (referencingWindrows.length > 0) {
              // A windrow still names this facility; removing it would leave a
              // dangling reference that the storage invariant rejects.
              const first = referencingWindrows[0];
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  facilityId,
                  reason: 'facility still referenced by compost windrows',
                  windrowIds: referencingWindrows.map((windrow) => windrow.id),
                  enablingTool: 'manage_manure',
                  enablingArgs:
                    first === undefined
                      ? { action: 'turn' }
                      : first.cured
                        ? { action: 'apply', windrowId: first.id }
                        : { action: 'turn', windrowId: first.id },
                },
              };
            }
            if (storage === undefined) {
              return { state, code: 'UNKNOWN_ID', data: { facilityId } };
            }
            return {
              state: {
                ...state,
                extendedSystems: {
                  ...state.extendedSystems,
                  manureStorage: {
                    ...storage,
                    facilities: storage.facilities.filter(
                      (candidate) => candidate.id !== facilityId,
                    ),
                  },
                  // A retired facility cannot keep an overflow episode mark:
                  // the invariant requires every mark to name a live facility.
                  ...(state.extendedSystems?.manureOverflowMarks === undefined
                    ? {}
                    : {
                        manureOverflowMarks:
                          state.extendedSystems.manureOverflowMarks.filter(
                            (id) => id !== facilityId,
                          ),
                      }),
                },
              },
              code: 'OK',
              data: { facilityId, disposed: true, levelKg: 0 },
            };
          }
          case 'dispose_windrow': {
            const windrowId = stringArgAny(input, 'windrowId', 'windrow_id');
            const result = discardCompostWindrow(state, windrowId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { windrowId, disposed: true },
                }
              : { state: result.state, code: result.code, data: { windrowId } };
          }
          case 'apply': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const windrowId = stringArgAny(input, 'windrowId', 'windrow_id');
            if (!hasFertilizeSpreader(state, context)) {
              return {
                state,
                code: 'INSUFFICIENT_CAPACITY',
                data: {
                  windrowId,
                  fieldId,
                  reason: 'no fertilize-capable spreader is owned',
                  enablingTool: 'buy_machine',
                  enablingArgs: {
                    equipmentId: 'lime_capable_spreader',
                    capability: 'fertilize',
                  },
                  alternatives: ['hire_contractor'],
                },
              };
            }
            const result = applyFinishedCompost(
              state,
              windrowId,
              fieldId,
              state.clock,
              context?.seed,
              context?.catalog?.animals,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    costCents: result.data.costCents,
                    ...(result.data.efficacyFactor === undefined
                      ? {}
                      : { efficacyFactor: result.data.efficacyFactor }),
                    ...(result.data.nutrients === undefined
                      ? {}
                      : { nutrients: result.data.nutrients }),
                    ...(result.data.finishedKg === undefined
                      ? {}
                      : { finishedKg: result.data.finishedKg }),
                    ...(result.data.lostKg === undefined
                      ? {}
                      : { lostKg: result.data.lostKg }),
                    ...(result.data.warnings === undefined
                      ? {}
                      : { warnings: result.data.warnings }),
                    ...(result.data.setbackBreach === undefined
                      ? {}
                      : { setbackBreach: result.data.setbackBreach }),
                    ...(result.data.warnings?.some((warning) =>
                      warning.startsWith('setback_unknown'),
                    )
                      ? {
                          enablingTool: 'set_field_setbacks',
                          enablingArgs: { fieldId },
                        }
                      : {}),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { windrowId, fieldId },
                };
          }
          case 'repair': {
            const facilityId = stringArgAny(input, 'facilityId', 'facility_id');
            const result = repairManureFacility(state, facilityId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { facilityId, costCents: result.data.costCents },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { facilityId },
                };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
