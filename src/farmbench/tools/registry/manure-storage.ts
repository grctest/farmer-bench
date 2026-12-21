/** Agent tool for manure storage volume, hauling and composting. */
// biome-ignore-all lint/suspicious/noThenProperty: JSON Schema if/then clauses are plain data, not thenables.
import { OWNER_OPERATOR_BANDS } from '../../engine/labor.ts';
import {
  applyFinishedCompost,
  buildCompostPile,
  COMPOST_TURN_LABOUR_HOURS,
  dailyManureKg,
  daysToFull,
  haulManure,
  haulsForYear,
  MANURE_PROVISIONAL_CENTS_PER_KG,
  MAX_MANURE_HAULS,
  manureAlerts,
  manureReconciliation,
  manureStorageFor,
  mmpCadenceView,
  registerManureFacility,
  turnCompost,
} from '../../engine/manure-storage.ts';
import type { FarmState } from '../../engine/state/types.ts';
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

const MANURE_ARG_SCHEMA = {
  action: { type: 'string' },
  verb: { type: 'string' },
  facilityId: { type: 'string', minLength: 1 },
  kind: { type: 'string', enum: ['pit', 'lagoon', 'stockpile'] },
  capacityKg: { type: 'number', minimum: 1 },
  kg: { type: 'integer', minimum: 1 },
  distanceKm: { type: 'number', minimum: 0 },
  feedstockKg: { type: 'integer', minimum: 1 },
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
        enablingTool: 'end_day',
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
    order: 19.1,
    tool: {
      name: 'manage_manure',
      domain: 'field_work',
      action: 'manage_manure',
      phase: 'M/A/E',
      description:
        'Manure storage: register a facility, read fill levels, haul or sell manure, build and turn compost windrows, apply finished compost through the soil-amendment path, or retire an empty facility. Actions: register (facilityId, kind, capacityKg), status, haul/sell (facilityId, kg, distanceKm), pile (facilityId, feedstockKg), turn (windrowId), apply (windrowId, fieldId), dispose (facilityId).',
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
            then: manureRequiredClause(['facilityId', 'feedstockKg']),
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
            if: manureActionClause('dispose'),
            then: manureRequiredClause(['facilityId']),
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
                  data: { facilityId },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { facilityId },
                };
          }
          case 'status': {
            const alerts = manureAlerts(state);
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
                facilities: (manureStorageFor(state)?.facilities ?? []).map(
                  (facility) => ({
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
                  }),
                ),
                windrows: (manureStorageFor(state)?.windrows ?? []).map(
                  (windrow) => ({
                    id: windrow.id,
                    feedstockKg: windrow.feedstockKg,
                    turnCount: windrow.turnCount,
                    temperatureC: windrow.temperatureC,
                    cured: windrow.cured,
                  }),
                ),
                hauls: manureStorageFor(state)?.hauls.length ?? 0,
                haulsThisYear: haulsForYear(state, state.clock.yearIndex)
                  .length,
                haulLimitPerYear: MAX_MANURE_HAULS,
                mmpCadence: mmpCadenceView(state, state.clock),
                turnDue: alerts
                  .filter((alert) => alert.id.startsWith('manure:turn_due:'))
                  .map((alert) => alert.id.slice('manure:turn_due:'.length)),
                alerts: alerts.map((alert) => alert.id),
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
            const result = buildCompostPile(
              state,
              facilityId,
              feedstockKg,
              state.clock,
            );
            return result.ok
              ? {
                  state: chargeManureOwnerHours(result.state, 'pile'),
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    ownerHoursCharged: MANURE_OWNER_HOURS.pile,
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
                },
              },
              code: 'OK',
              data: { facilityId, disposed: true, levelKg: 0 },
            };
          }
          case 'apply': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const windrowId = stringArgAny(input, 'windrowId', 'windrow_id');
            const result = applyFinishedCompost(
              state,
              windrowId,
              fieldId,
              state.clock,
              context?.seed,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { windrowId, fieldId },
                };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
