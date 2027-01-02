/** Defines the information-economy tools: sensors, scouting, trials, plans and forecasts. */

import { selectStripTrialVarieties } from '../../catalog/varieties.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  advisorStandingReport,
  BASE_ADVICE_PRECISION_BAND_CENTS,
  standingRating,
} from '../../engine/advisories.ts';
import {
  fieldPestQuality,
  pestPressureComponents,
  pestWeatherInputFor,
  weededRecently,
} from '../../engine/agronomy.ts';
import { cropRelevantBeneficialSuppression } from '../../engine/beneficials.ts';
import {
  representativeFieldStand,
  sprayControlRecently,
} from '../../engine/crop-zones.ts';
import { isEventActive } from '../../engine/events.ts';
import {
  eventOfferReadouts,
  FARM_EVENT_OFFERS,
  farmTradeableSubjectIds,
  MIN_ADVICE_ERROR_BAND_MULTIPLIER,
  PUBLISHED_ADVICE_SOURCES,
  seededBriefingRumours,
} from '../../engine/info-network.ts';
import {
  activeSensors,
  createInstalledSensor,
  duplicateActiveSensor,
  marketSensorMultiplier,
  SENSOR_CATALOG,
  scoutingSensorMultiplier,
  sensorDefinition,
  sensorNoiseMultiplier,
  sensorResidualCents,
  sensorServiceStateFor,
  sensorSettlementEffect,
  weatherSensorMultiplier,
} from '../../engine/info-sensors.ts';
import {
  type ForecastVariable,
  infoDate,
  infoNotExpired,
  type MarketingPlanCrop,
} from '../../engine/info-state.ts';
import {
  activeSubscriptions,
  adviceSubscriptionMultiplier,
  createActiveSubscription,
  hasActiveSubscription,
  prepaidSubscriptionResidualCents,
  pruneExpiredSubscriptions,
  SUBSCRIPTION_CATALOG,
  scoutingSubscriptionMultiplier,
  subscriptionCatalogue,
  subscriptionDefinition,
  subscriptionNoiseMultiplier,
} from '../../engine/info-subscriptions.ts';
import { nextMonotonicSequence } from '../../engine/market-system.ts';
import {
  cachedPriceResolver,
  calibratedPriceTargets,
  createForecastSubmission,
  createMarketingPlanRecord,
  evaluateMarketingPlan,
  FORECAST_SUBMISSION_LIMIT,
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
  isPriceForecastSubject,
  MARKETING_PLAN_HISTORY_LIMIT,
  type MarketingPlanEvaluation,
  priceForecastSubjects,
} from '../../engine/marketing-plan.ts';
import { marketPriceUnit } from '../../engine/markets.ts';
import { pestProfileIdsForPressure } from '../../engine/pests.ts';
import {
  appendScoutingRecord,
  createScoutingRecord,
  fieldScoutingHistory,
  nextFieldScoutingId,
  type ScoutingSummary,
  scoutingCostCents,
  scoutingOwnerHours,
  summarizeScoutingHistory,
} from '../../engine/scouting.ts';
import type {
  FarmState,
  ScoutingObservationState,
} from '../../engine/state/types.ts';
import {
  createStripTrialRecord,
  duplicateActiveStripTrial,
  STRIP_TRIAL_MAX_REPLICATES,
  STRIP_TRIAL_MAX_YEARS,
  STRIP_TRIAL_MIN_REPLICATES,
  STRIP_TRIAL_MIN_YEARS,
  stripTrialEstimate,
} from '../../engine/strip-trials.ts';
import { varietiesForCrop } from '../../engine/varieties.ts';
import {
  fieldWeather,
  forecastIntervalCoverage,
  weatherForRunDay,
} from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import {
  pestEpidemiologyAdvice,
  pestProfileForCrop,
} from './field-work-advisory.ts';
import {
  recentGuildSprayActive,
  sprayResistanceDecision,
} from './field-work-resistance.ts';
import {
  addOwnerHours,
  MAX_OWNER_WORK_HOURS_PER_DAY,
  ownerHoursToday,
  payCash,
  readInfo,
  withInfo,
} from './info-common.ts';
import { infoEventsToolEntries } from './info-events.ts';
import {
  appendFieldScoutingObservation,
  paginateScoutingFields,
  toForecastRecordState,
  toMarketingPlanState,
  toScoutingObservationState,
  toSensorState,
  toStripTrialState,
} from './info-records.ts';

export {
  addOwnerHours,
  MAX_OWNER_WORK_HOURS_PER_DAY,
  type NetworkState,
  ownerHoursToday,
  payCash,
  readInfo,
  withInfo,
} from './info-common.ts';

const MAX_SENSORS = 40;
const MAX_STRIP_TRIALS = 12;

/** Owner hours error. */
function ownerHoursError(
  state: FarmState,
  hours: number,
): { readonly code: string; readonly data: unknown } | null {
  if (ownerHoursToday(state) + hours <= MAX_OWNER_WORK_HOURS_PER_DAY) {
    return null;
  }
  return {
    code: 'NO_OPERATOR',
    data: {
      ownerHoursToday: ownerHoursToday(state),
      requestedHours: hours,
      limitHours: MAX_OWNER_WORK_HOURS_PER_DAY,
    },
  };
}

/** Catalogue. */
function catalogue() {
  return {
    sensors: SENSOR_CATALOG.map((sensor) => ({
      ...sensor,
      enablingTool: 'buy_sensor',
    })),
    subscriptions: subscriptionCatalogue(),
    events: FARM_EVENT_OFFERS,
    adviceSources: PUBLISHED_ADVICE_SOURCES,
  };
}

/** Returns the complete information-network snapshot for the observe tool. */
export function informationNetworkSnapshot(
  state: FarmState,
  options?: { readonly seed?: string },
) {
  const info = readInfo(state);
  const seed = options?.seed ?? 'farmbench';
  const current = infoDate(state.clock.yearIndex, state.clock.day);
  const creditStanding = standingRating({
    cashCents: state.finance.cashCents,
    debtCents: state.finance.debtCents,
    operatingLineCents: state.finance.operatingLineCents,
  });
  // Advisor standing is earned through each source's own reputation; publish
  // the weighting the advice read will apply so one call shows band → weight.
  const advisorStandings = PUBLISHED_ADVICE_SOURCES.map((source) => {
    const report = advisorStandingReport(state, source.id);
    return {
      sourceId: report.sourceId,
      counterpartyId: report.counterpartyId,
      score: report.score,
      band: report.band,
      weight: report.weight,
      appliedPrecisionBandCents: Math.round(
        BASE_ADVICE_PRECISION_BAND_CENTS * report.weight,
      ),
    };
  });
  return {
    // Seeded briefing rumours for the current day, matching get_observation;
    // never the dead `info.rumours` counter.
    rumours: seededBriefingRumours(
      seed,
      state.clock.yearIndex,
      state.clock.day,
      undefined,
      state.market,
      farmTradeableSubjectIds(state),
    ),
    knowledgeFlags: [...(info.knowledgeFlags ?? [])],
    knowledgeFlagFidelityFloor: MIN_ADVICE_ERROR_BAND_MULTIPLIER,
    eventOffers: eventOfferReadouts(info.knowledgeFlags ?? []),
    attendance: [...(info.attendance ?? [])],
    adviceVisits: info.adviceVisits ?? 0,
    creditStanding,
    advisorStandings,
    standingEffect: 'advice-error-band',
    sensors: activeSensors(info.sensors, current).map((sensor) => ({
      ...sensor,
      ...sensorServiceStateFor(state.sensors, sensor),
    })),
    installedSensorCount: activeSensors(info.sensors, current).length,
    expiredSensorCount:
      (info.sensors ?? []).length - activeSensors(info.sensors, current).length,
    enablingTool: 'buy_sensor',
    sensorsEnablingTool: 'buy_sensor',
    subscriptions: activeSubscriptions(info.subscriptionRecords, current),
    scouting: (info.scoutingHistory ?? []).map((entry) => ({
      fieldId: entry.fieldId,
      visits: entry.records.length,
      latestObservedAt: entry.records[0]?.observedAt ?? null,
    })),
    stripTrials: (info.stripTrials ?? []).map((trial) => ({
      id: trial.id,
      fieldId: trial.fieldId,
      cropId: trial.cropId,
      varietyA: trial.varietyA,
      varietyB: trial.varietyB,
      durationYears: trial.durationYears,
      completedYears: Math.max(
        0,
        Math.min(
          trial.durationYears,
          state.clock.yearIndex - trial.startYearIndex,
        ),
      ),
    })),
    marketingPlan: info.marketingPlan ?? null,
    marketingPlanEvaluation: evaluateMarketingPlan(
      state,
      info.marketingPlan ?? null,
    ),
    forecastSubmissions: (info.forecastSubmissions ?? []).length,
    catalogue: catalogue(),
  };
}

/** Parse marketing plan crops, or report the caller-input reason it failed. */
function parseMarketingPlanCrops(
  input: Record<string, unknown>,
  state: FarmState,
): { readonly crops: MarketingPlanCrop[] } | { readonly reason: string } {
  const raw = input['crops'] ?? input['targets'];
  if (!Array.isArray(raw) || raw.length === 0) {
    return { reason: 'crops or targets must be a non-empty array' };
  }
  const crops = raw.map((value) => {
    const item = asRecord(value);
    const cropId = stringArgAny(item, 'cropId', 'crop', 'crop_id');
    const plantedAcres = state.fields
      .filter((field) => representativeFieldStand(field)?.cropId === cropId)
      .reduce((total, field) => total + field.acres, 0);
    const target =
      item['targetPriceCentsPerUnit'] ?? item['target_price_cents'];
    const crop: MarketingPlanCrop = {
      cropId,
      plannedAcres: numberArg(
        item,
        'plannedAcres',
        numberArg(
          item,
          'planned_acres',
          numberArg(item, 'acres', Math.max(plantedAcres, 1)),
        ),
      ),
      plannedSalePct: numberArg(
        item,
        'plannedSalePct',
        numberArg(
          item,
          'planned_sale_pct',
          numberArg(
            item,
            'plannedSharePct',
            numberArg(item, 'planned_share_pct', 100),
          ),
        ),
      ),
      contractSharePct: numberArg(
        item,
        'contractSharePct',
        numberArg(item, 'contract_share_pct', 0),
      ),
      ...(typeof target === 'number' && Number.isFinite(target)
        ? { targetPriceCentsPerUnit: target }
        : {}),
    };
    return crop;
  });
  return { crops };
}

/** Parse forecast variable. */
function parseForecastVariable(value: string): ForecastVariable | null {
  if (
    value === 'tMaxC' ||
    value === 'tMinC' ||
    value === 'precipMm' ||
    value === 'rainProbability' ||
    value === 'price'
  ) {
    return value;
  }
  if (value === 'tmax' || value === 'tmax_c') return 'tMaxC';
  if (value === 'tmin' || value === 'tmin_c') return 'tMinC';
  if (value === 'precip' || value === 'rain_mm') return 'precipMm';
  if (value === 'rain_probability' || value === 'rain_probability_pct') {
    return 'rainProbability';
  }
  if (
    value === 'market_price' ||
    value === 'crop_price' ||
    value === 'price_cents' ||
    value === 'priceCentsPerBu' ||
    value === 'price_cents_per_bu'
  ) {
    return 'price';
  }
  return null;
}

/**
 * Exact advice coverage of a feed: the catalog-covered source ids plus every
 * published source the feed leaves uncovered. Purpose: a market feed is
 * source-id bound, so the readout must name what it covers and what keeps its
 * published error band and visit fee.
 */
function subscriptionCoverageReadout(coveredSourceIds: readonly string[]): {
  readonly coveredSourceIds: readonly string[];
  readonly uncoveredSourceIds: readonly string[];
  readonly coverageNote: string;
} {
  const covered = [...coveredSourceIds];
  const coveredSet = new Set(covered);
  const uncoveredSourceIds = PUBLISHED_ADVICE_SOURCES.map(
    (source) => source.id,
  ).filter((id) => !coveredSet.has(id));
  return {
    coveredSourceIds: covered,
    uncoveredSourceIds,
    coverageNote: `covers only ${covered.join(', ') || 'no published advice source'}; uncovered published sources keep their published error band and visit fee: ${uncoveredSourceIds.join(', ')}`,
  };
}

// @lat: [[tool-plumbing#Tool plumbing#System tool groups#Information economy]]
// @lat: [[tool-plumbing#Tool plumbing#System tool groups]]
/** Shared info economy tool entries constant used across info economy calculations. */
export const infoEconomyToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 79,
    tool: {
      name: 'buy_sensor',
      domain: 'observe',
      action: 'buy_sensor',
      phase: '*',
      description:
        'Buy and install observation hardware (rain gauge, soil moisture probe, yield monitor, on-farm weather station, market terminal). Field devices require field_id; each purchase charges cash and owner installation hours.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const sensorId = stringArgAny(input, 'sensorId', 'sensor', 'sensor_id');
        let sensor: ReturnType<typeof sensorDefinition>;
        try {
          sensor = sensorDefinition(sensorId);
        } catch {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              sensorId,
              available: SENSOR_CATALOG.map((entry) => entry.id),
            },
          };
        }
        const quantity = Math.floor(numberArg(input, 'quantity', 1));
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'quantity', reason: 'quantity must be 1 to 10' },
          };
        }
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        if (sensor.coverageAcres !== null && fieldId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: `${sensor.id} requires a field assignment`,
            },
          };
        }
        if (fieldId.length > 0) {
          const field = state.fields.find(
            (candidate) => candidate.id === fieldId,
          );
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
        }
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        // A farm-wide device has no field scope even when the caller passes
        // one; otherwise a later replacement would be refused as a duplicate.
        const fieldScope =
          sensor.coverageAcres === null || fieldId.length === 0
            ? null
            : fieldId;
        const activeInstalled = activeSensors(info.sensors, current);
        // The duplicate guard allows exactly one active unit per sensor and
        // scope, so a multi-unit order is a duplicate by construction.
        if (
          duplicateActiveSensor(
            activeInstalled,
            sensor.id,
            fieldScope,
            current,
          ) !== undefined ||
          quantity > 1
        ) {
          return {
            state,
            code: 'DUPLICATE_SENSOR',
            data: {
              sensorId: sensor.id,
              fieldId: fieldScope,
              quantity,
              reason: 'one active unit per sensor and scope',
            },
          };
        }
        // Expired hardware no longer counts against the cap.
        if (activeInstalled.length + quantity > MAX_SENSORS) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: { limit: MAX_SENSORS, active: activeInstalled.length },
          };
        }
        const costCents = sensor.costCents * quantity;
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
        const installHours = sensor.installOwnerHours * quantity;
        const hoursError = ownerHoursError(state, installHours);
        if (hoursError !== null) {
          return { state, code: hoursError.code, data: hoursError.data };
        }
        const installedAt = infoDate(state.clock.yearIndex, state.clock.day);
        const installed = Array.from({ length: quantity }, (_, index) =>
          createInstalledSensor({
            id: `SEN-${sensor.id}-${state.clock.yearIndex}-${state.clock.day}-${(info.sensors?.length ?? 0) + index + 1}`,
            sensorId: sensor.id,
            fieldId: fieldScope,
            installedAt,
          }),
        );
        const paid = payCash(
          state,
          costCents,
          `Sensor purchase: ${sensor.id}`,
          'equipment',
        );
        const nextState = withInfo(addOwnerHours(paid, installHours), {
          ...info,
          sensors: [...(info.sensors ?? []), ...installed],
        });
        return {
          state: {
            ...nextState,
            sensors: [
              ...(state.sensors ?? []),
              ...installed.map(toSensorState),
            ],
          },
          code: 'OK',
          data: {
            sensor: sensor.id,
            kind: sensor.kind,
            quantity,
            // The persisted scope, never the caller's field id: a farm-wide
            // device is stored with `fieldId: null` even when one was passed.
            fieldId: fieldScope,
            costCents,
            ownerHours: installHours,
            noiseMultiplier: sensor.noiseMultiplier,
            installed,
            catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG',
          },
        };
      },
    },
  },
  {
    order: 79.5,
    tool: {
      name: 'get_sensors',
      domain: 'observe',
      action: 'get_sensors',
      phase: '*',
      readOnly: true,
      description:
        'List installed sensors, their covered fields, expiry dates and published noise multipliers, plus the current observation-noise multiplier by focus. Pass fieldId to scope the sensor list and field-focus multipliers to one field.',
      invoke: (state, args) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const input = asRecord(args);
        const requestedFieldId = stringArgAny(
          input,
          'fieldId',
          'field',
          'field_id',
        );
        // An explicit field scope must resolve; an unknown id never falls back
        // to the unfiltered farm-wide list.
        const requestedField =
          requestedFieldId.length === 0
            ? undefined
            : state.fields.find((field) => field.id === requestedFieldId);
        if (requestedFieldId.length > 0 && requestedField === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId: requestedFieldId,
            },
          };
        }
        // Field-focus multipliers need a field scope; without one the read
        // reports the farm-wide devices that apply everywhere.
        const focusFieldId =
          requestedField === undefined ? '' : requestedField.id;
        const focusFieldAcres = requestedField?.acres;
        const scopedInstalled = (info.sensors ?? []).filter(
          (sensor) =>
            requestedField === undefined ||
            sensor.fieldId === null ||
            sensor.fieldId === requestedField.id,
        );
        const scopedActive = activeSensors(scopedInstalled, current);
        const scopedExpired = scopedInstalled.filter(
          (sensor) => !scopedActive.includes(sensor),
        );
        return {
          state,
          code: 'OK',
          data: {
            sensors: scopedActive.map((sensor) => {
              const effect = sensorSettlementEffect(sensor.kind);
              return {
                ...sensor,
                ...sensorServiceStateFor(state.sensors, sensor),
                settlementEffect: effect,
                ...(effect === 'none'
                  ? { settlementPath: null }
                  : {
                      settlementPath: 'schedule_irrigation.advisedMm',
                    }),
              };
            }),
            expired: scopedExpired,
            activeCount: scopedActive.length,
            expiredCount: scopedExpired.length,
            noiseByFocus: {
              fieldId: focusFieldId.length === 0 ? null : focusFieldId,
              pest: scoutingSensorMultiplier(
                info.sensors,
                'pest',
                focusFieldId,
                current,
                state.sensors,
                focusFieldAcres,
              ),
              weed: scoutingSensorMultiplier(
                info.sensors,
                'weed',
                focusFieldId,
                current,
                state.sensors,
                focusFieldAcres,
              ),
              nutrient: scoutingSensorMultiplier(
                info.sensors,
                'nutrient',
                focusFieldId,
                current,
                state.sensors,
                focusFieldAcres,
              ),
              moisture: scoutingSensorMultiplier(
                info.sensors,
                'moisture',
                focusFieldId,
                current,
                state.sensors,
                focusFieldAcres,
              ),
              stand: scoutingSensorMultiplier(
                info.sensors,
                'stand',
                focusFieldId,
                current,
                state.sensors,
                focusFieldAcres,
              ),
              weather: weatherSensorMultiplier(
                info.sensors,
                current,
                state.sensors,
              ),
              market: marketSensorMultiplier(
                info.sensors,
                current,
                state.sensors,
              ),
            },
            catalogue: SENSOR_CATALOG.map((sensor) => ({
              ...sensor,
              settlementEffect: sensorSettlementEffect(sensor.kind),
              enablingTool: 'buy_sensor',
            })),
            enablingTool: 'buy_sensor',
            catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG',
            // Residual value of each live device, keyed by its catalog id:
            // the install id changes on every replacement while the catalog id
            // is what a buyer is comparing. Valued from the same catalog
            // authority `buy_sensor` debits, never above its purchase cost.
            residualBySensorId: Object.fromEntries(
              activeSensors(info.sensors, current).map((sensor) => [
                sensor.sensorId,
                sensorResidualCents(sensor.kind, sensor.sensorId),
              ]),
            ),
          },
        };
      },
    },
  },
  {
    order: 80,
    tool: {
      name: 'subscribe',
      domain: 'observe',
      action: 'subscribe',
      phase: '*',
      description:
        'Prepay for a year of market, weather, agronomy or advisory information. Subscriptions reduce observation noise, may waive covered advice visit fees, and cost cash plus setup time. Pass action=cancel_subscription with a subscriptionId to end coverage early with no refund.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          subscriptionId: { type: 'string' },
          subscription: { type: 'string' },
          subscription_id: { type: 'string' },
          action: { type: 'string' },
          noiseMultiplier: { type: 'number' },
          noise_multiplier: { type: 'number' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          input['noiseMultiplier'] !== undefined ||
          input['noise_multiplier'] !== undefined
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'noiseMultiplier',
              reason: 'subscription fidelity is catalog-owned, not caller-set',
            },
          };
        }
        const subscriptionId = stringArgAny(
          input,
          'subscriptionId',
          'subscription',
          'subscription_id',
        );
        const action = stringArgAny(input, 'action');
        if (action === 'cancel_subscription' || action === 'cancel') {
          const infoState = readInfo(state);
          const currentDate = infoDate(state.clock.yearIndex, state.clock.day);
          const records = infoState.subscriptionRecords ?? [];
          const match = records.find(
            (record) => record.subscriptionId === subscriptionId,
          );
          if (match === undefined) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: { subscriptionId },
            };
          }
          const stillActive = activeSubscriptions(records, currentDate).some(
            (record) => record.subscriptionId === subscriptionId,
          );
          if (!stillActive) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: { subscriptionId, reason: 'subscription already expired' },
            };
          }
          // Cancellation takes effect immediately: the record keeps its
          // purchased term for the invariant, and `cancelledAt` stops every
          // benefit on the same day the cancellation is reported.
          const cancelledRecords = records.map((record) =>
            record.subscriptionId === subscriptionId
              ? { ...record, cancelledAt: currentDate }
              : record,
          );
          return {
            state: withInfo(state, {
              ...infoState,
              subscriptions: cancelledRecords.map(
                (entry) => entry.subscriptionId,
              ),
              subscriptionRecords: cancelledRecords,
            }),
            code: 'OK',
            data: {
              subscriptionId,
              cancelled: true,
              cancelledAt: currentDate,
              expiresAt: currentDate,
              refundCents: 0,
            },
          };
        }
        let offer: ReturnType<typeof subscriptionDefinition>;
        try {
          offer = subscriptionDefinition(subscriptionId);
        } catch {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              subscriptionId,
              available: SUBSCRIPTION_CATALOG.map((entry) => entry.id),
            },
          };
        }
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const retained = pruneExpiredSubscriptions(
          info.subscriptionRecords,
          current,
        );
        if (
          hasActiveSubscription(
            info.subscriptionRecords,
            subscriptionId,
            current,
          )
        ) {
          return {
            state,
            code: 'ALREADY_ACTIVE',
            data: { subscriptionId },
          };
        }
        // The catalog is the cap: `SUBSCRIPTION_CATALOG` has four offers and
        // `hasActiveSubscription` above refuses any offer already held, so the
        // pre-pruned `retained` list can never itself fill the catalog.
        if (state.finance.cashCents < offer.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: offer.costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const hoursError = ownerHoursError(state, offer.setupOwnerHours);
        if (hoursError !== null) {
          return { state, code: hoursError.code, data: hoursError.data };
        }
        const subscription = createActiveSubscription({
          subscriptionId: offer.id,
          startedAt: current,
        });
        const paid = payCash(
          state,
          offer.costCents,
          `Information subscription: ${offer.id}`,
        );
        const subscriptionRecords = [...retained, subscription];
        return {
          state: withInfo(addOwnerHours(paid, offer.setupOwnerHours), {
            ...info,
            subscriptions: subscriptionRecords.map(
              (entry) => entry.subscriptionId,
            ),
            subscriptionRecords,
          }),
          code: 'OK',
          data: {
            subscription,
            costCents: offer.costCents,
            ownerHours: offer.setupOwnerHours,
            // The persisted record is the authority (inclusive expiry).
            expiresAt: {
              yearIndex: subscription.expiresYearIndex,
              day: subscription.expiresDay,
            },
            // A prepaid feed is an asset for its unexpired term, not a
            // same-day expense: publish the opening residual and the exact
            // source coverage so the buyer sees what is (and is not) covered.
            prepaidResidualCents: prepaidSubscriptionResidualCents(
              subscriptionRecords,
              current,
            ),
            ...subscriptionCoverageReadout(subscription.coveredSourceIds),
          },
        };
      },
    },
  },
  {
    order: 80.5,
    tool: {
      name: 'get_subscriptions',
      domain: 'observe',
      action: 'get_subscriptions',
      phase: '*',
      description:
        'List active information subscriptions, expired subscriptions that have lapsed, covered advice sources, the combined catalog noise multiplier (not per-source) and per-source fidelity multipliers. Re-buy an expired feed with subscribe.',
      invoke: (state) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const active = activeSubscriptions(info.subscriptionRecords, current);
        return {
          state,
          code: 'OK',
          data: {
            subscriptions: active.map((subscription) => ({
              ...subscription,
              settlementEffect: 'none' as const,
              settlementNote:
                'reduces advisory observation noise only; no yield or cash settlement consumes it',
            })),
            expired: (info.subscriptionRecords ?? [])
              .filter(
                (record) =>
                  record.cancelledAt !== undefined ||
                  !infoNotExpired(
                    {
                      expiresYearIndex: record.expiresYearIndex,
                      expiresDay: record.expiresDay,
                    },
                    current,
                  ),
              )
              .map((record) => ({
                ...record,
                state:
                  record.cancelledAt !== undefined ? 'cancelled' : 'expired',
                enablingTool: 'subscribe' as const,
              })),
            expiredNote:
              'expired feeds no longer tighten fidelity or waive fees; re-buy with subscribe',
            enablingTool: 'subscribe',
            catalogue: subscriptionCatalogue().map((offer) => ({
              ...offer,
              settlementEffect: 'none' as const,
              ...subscriptionCoverageReadout(offer.coveredSourceIds),
            })),
            settlementEffectNote:
              'subscriptions are advisory fidelity only; only soil-moisture hardware changes a settlement input (schedule_irrigation advised depth)',
            noiseMultiplier: subscriptionNoiseMultiplier(
              info.subscriptionRecords,
              current,
            ),
            noiseMultiplierNote: 'combined catalog multiplier (not per-source)',
            sourceNoiseMultipliers: Object.fromEntries(
              PUBLISHED_ADVICE_SOURCES.map((source) => [
                source.id,
                adviceSubscriptionMultiplier(
                  info.subscriptionRecords,
                  source.kind,
                  current,
                  source.id,
                ),
              ]),
            ),
            // The exact active coverage relation: covered ids tighten their
            // error band and waive their fee, uncovered ids keep both.
            ...subscriptionCoverageReadout([
              ...new Set(active.flatMap((entry) => entry.coveredSourceIds)),
            ]),
            // Unamortised term of the live prepaid feeds, at par on the
            // balance sheet (`prepaidExpenses` NAV bucket).
            prepaidResidualCents: prepaidSubscriptionResidualCents(
              info.subscriptionRecords,
              current,
            ),
            prepaidResidualNote:
              'unexpired prepaid term carried in NAV under prepaidExpenses; amortises daily and reaches zero on expiry or cancellation',
          },
        };
      },
    },
  },
  {
    order: 81,
    tool: {
      name: 'scout_field_visit',
      domain: 'observe',
      action: 'scout_visit',
      phase: '*',
      description:
        'Buy a scouting visit for one field and focus (pest, weed, nutrient, moisture or stand). Costs cash and owner hours, returns a noisy observation and appends it to per-field scouting history. Sensors and subscriptions reduce noise but never reveal hidden truth.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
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
        const focus = stringArgAny(input, 'focus');
        if (
          focus !== 'pest' &&
          focus !== 'weed' &&
          focus !== 'nutrient' &&
          focus !== 'moisture' &&
          focus !== 'stand'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'focus',
              reason: 'focus must be pest, weed, nutrient, moisture or stand',
            },
          };
        }
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const costCents = scoutingCostCents(field.acres);
        const ownerHours = scoutingOwnerHours(field.acres);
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
        const hoursError = ownerHoursError(state, ownerHours);
        if (hoursError !== null) {
          return { state, code: hoursError.code, data: hoursError.data };
        }
        // Which sensor kinds tighten a focus is published once by
        // `sensorKindsForFocus`; an inline list here silently dropped the
        // rain gauge from a moisture visit.
        const sensorMultiplier = scoutingSensorMultiplier(
          info.sensors,
          focus,
          field.id,
          current,
          state.sensors,
          field.acres,
        );
        const subscriptionMultiplier = scoutingSubscriptionMultiplier(
          info.subscriptionRecords,
          focus,
          current,
        );
        const noiseMultiplier = Math.max(
          0.15,
          sensorMultiplier * subscriptionMultiplier,
        );
        const visitSeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const record = createScoutingRecord({
          id: nextFieldScoutingId(state, field.id, 'visit'),
          field,
          clock: state.clock,
          focus,
          seed: visitSeed,
          noiseMultiplier,
        });
        const treatment = (() => {
          const stand = representativeFieldStand(field);
          if (
            stand === undefined ||
            (record.focus !== 'pest' && record.focus !== 'weed')
          ) {
            return undefined;
          }
          const daysPlanted =
            (state.clock.yearIndex - stand.plantingYear) * 365 +
            (state.clock.day - stand.plantingDay);
          const weather = fieldWeather(
            weatherForRunDay({
              seed: visitSeed,
              climate: state.climate,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
            }),
            visitSeed,
            field.id,
            state.clock.day,
            (
              field as typeof field & {
                readonly microclimate?: Parameters<typeof fieldWeather>[4];
              }
            ).microclimate,
          );
          // IPM-08: the paid visit prices its threshold decision through the
          // same state-derived profile and epidemiology model as the walk
          // (accumulated GDD + persisted infection), so the two paths cannot
          // disagree on which pest is under threshold.
          const stateComponents = pestPressureComponents(
            visitSeed,
            state.clock.day,
            field.id,
            stand.cropId,
            Math.max(0, daysPlanted),
            undefined,
            stand.stage,
            {
              weather: pestWeatherInputFor(weather),
              degreeDays: stand.gddAccrued,
            },
          );
          const pressureComponents = {
            ...stateComponents,
            disease: Math.max(
              stateComponents.disease,
              stand.infectionPressure ?? 0,
            ),
          };
          // Restrict the chosen profile to the focus guild(s): a weed read
          // cannot name a weed profile for a pest focus (which would fail the
          // fungicide/insecticide gate), and vice versa.
          const profile = pestProfileForCrop(stand.cropId, pressureComponents, {
            stage: stand.stage,
            degreeDays: stand.gddAccrued,
            guilds:
              focus === 'weed'
                ? (['weed'] as const)
                : (['insect', 'disease'] as const),
            ...(stand.leafWetnessHours === undefined
              ? {}
              : { leafWetnessHours: stand.leafWetnessHours }),
          });
          if (profile === undefined) return undefined;
          const outbreak = isEventActive(
            state.events,
            'pest_outbreak',
            state.clock.ticks,
          );
          const treated = sprayControlRecently(
            state.workOrders,
            field.id,
            state.clock.ticks,
            profile.kind,
          );
          const recentlyWeeded =
            profile.kind === 'weed' &&
            weededRecently(state.workOrders, field.id, state.clock);
          const resistance = sprayResistanceDecision(state, field.id);
          // IPM-08: the paid visit prices its threshold decision through the
          // same state-derived profile and epidemiology model as the walk
          // (accumulated GDD + persisted infection + field quality), so the
          // two paths cannot disagree on which pest is under threshold.
          const visitPestIds = pestProfileIdsForPressure(
            stand.cropId,
            pressureComponents,
            {
              ...(stand.stage === undefined ? {} : { stage: stand.stage }),
              settledProfileId: profile.id,
            },
          );
          const quality = fieldPestQuality(
            visitSeed,
            state.clock.day,
            field.id,
            stand.cropId,
            Math.max(0, daysPlanted),
            treated,
            recentlyWeeded,
            outbreak,
            false,
            Math.min(0.5, resistance.resistance),
            field.weedSeedbank ?? 0,
            cropRelevantBeneficialSuppression(
              field,
              stand.cropId,
              state.clock,
              visitPestIds,
            ),
            1,
            1,
            1,
            profile,
            stand.stage,
            {
              degreeDays: stand.gddAccrued,
              weather: pestWeatherInputFor(weather),
            },
          );
          const epidemiology = pestEpidemiologyAdvice({
            profile,
            fieldId: field.id,
            cropId: stand.cropId,
            stand,
            weather,
            quality,
            seed: visitSeed,
            state,
            field,
            ...(context?.catalog === undefined
              ? {}
              : { catalog: context.catalog }),
            recentControlActive: recentGuildSprayActive(
              state,
              field.id,
              profile.kind,
            ),
          });
          const economic = epidemiology.treatment;
          return {
            treat: economic.treat,
            economicThreshold: economic.economicThreshold,
            currentPressure: economic.currentPressure,
            profileId: profile.id,
          } satisfies NonNullable<ScoutingObservationState['treatment']>;
        })();
        const paid = payCash(state, costCents, `Scouting visit: ${field.id}`);
        const nextState = withInfo(addOwnerHours(paid, ownerHours), {
          ...info,
          scoutingHistory: appendScoutingRecord(
            info.scoutingHistory ?? [],
            record,
          ),
        });
        return {
          state: {
            ...nextState,
            fields: nextState.fields.map((candidate) =>
              candidate.id === field.id
                ? appendFieldScoutingObservation(
                    candidate,
                    toScoutingObservationState(record, treatment),
                  )
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            record,
            sensorMultiplier,
            subscriptionMultiplier,
          },
        };
      },
    },
  },
  {
    order: 81.5,
    tool: {
      name: 'get_scouting_history',
      domain: 'observe',
      action: 'get_scouting_history',
      phase: '*',
      description:
        "Return paid scouting visits and field-walk observations with a latest-read summary for one field or all fields. The response also carries each field's wildlife sightings and installed wildlife controls.",
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        const info = readInfo(state);
        const fieldIds =
          fieldId.length === 0
            ? [
                ...new Set([
                  ...(info.scoutingHistory ?? []).map((entry) => entry.fieldId),
                  ...state.fields
                    .filter(
                      (field) =>
                        (field.scoutingHistory ?? []).length > 0 ||
                        (field.wildlife?.observations.length ?? 0) > 0,
                    )
                    .map((field) => field.id),
                ]),
              ].sort()
            : [fieldId];
        const fields = fieldIds.map((id) => ({
          fieldId: id,
          records: fieldScoutingHistory(info.scoutingHistory ?? [], id),
        }));
        const fieldObservations = fields.map((entry) => ({
          fieldId: entry.fieldId,
          records:
            state.fields.find((field) => field.id === entry.fieldId)
              ?.scoutingHistory ?? [],
        }));
        const wildlife = fields.map((entry) => {
          const field = state.fields.find(
            (candidate) => candidate.id === entry.fieldId,
          );
          return {
            fieldId: entry.fieldId,
            observations: field?.wildlife?.observations ?? [],
            controls: field?.wildlife?.controls ?? [],
          };
        });
        const summaries: ScoutingSummary[] = fields.flatMap((entry) =>
          summarizeScoutingHistory(
            [{ fieldId: entry.fieldId, records: entry.records }],
            entry.fieldId,
          ),
        );
        const hasPagination =
          input['cursor'] !== undefined || input['limit'] !== undefined;
        if (!hasPagination) {
          return {
            state,
            code: 'OK',
            data: {
              fields: fields.map((entry) => ({
                fieldId: entry.fieldId,
                records: entry.records,
              })),
              fieldObservations,
              wildlife,
              summaries,
            },
          };
        }
        const page = paginateScoutingFields(
          fields,
          numberArg(input, 'cursor', 0),
          numberArg(input, 'limit', 10),
          summaries,
        );
        if ('error' in page) {
          return { state, code: 'VALIDATION_ERROR', data: page.error };
        }
        return {
          state,
          code: 'OK',
          data: { ...page.data, fieldObservations, wildlife },
        };
      },
    },
  },
  {
    order: 82,
    tool: {
      name: 'run_strip_trial',
      domain: 'observe',
      action: 'run_trial',
      phase: '*',
      description:
        'Start an on-farm variety strip trial on a field with two varieties, 2-6 replicates and a 1-3 year duration. Costs cash and owner hours; results arrive after each crop year and are noisy but multi-year.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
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
        const cropId =
          stringArgAny(input, 'cropId', 'crop', 'crop_id') ||
          representativeFieldStand(field)?.cropId ||
          '';
        const selection = selectStripTrialVarieties({
          cropId,
          ...(context?.catalog?.varieties === undefined
            ? {}
            : { catalog: context.catalog.varieties }),
          engineVarietyIds: varietiesForCrop(cropId).map(
            (variety) => variety.id,
          ),
          purchasedProductIds: [
            ...state.inventory.map((lot) => lot.productId),
            ...state.scheduled.map((item) => item.productId ?? ''),
          ],
          requestedA: stringArgAny(input, 'varietyA', 'variety_a'),
          requestedB: stringArgAny(input, 'varietyB', 'variety_b'),
        });
        const { registeredIds, varietyA, varietyB } = selection;
        if (registeredIds.length < 2) {
          return {
            state,
            code: 'UNKNOWN_CROP',
            data: {
              cropId,
              reason: 'crop has fewer than two registered varieties',
            },
          };
        }
        if (
          !registeredIds.includes(varietyA) ||
          !registeredIds.includes(varietyB) ||
          varietyA === varietyB
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'varieties',
              reason: 'choose two different registered varieties for this crop',
            },
          };
        }
        const durationYears = Math.floor(
          numberArg(input, 'durationYears', numberArg(input, 'years', 2)),
        );
        if (
          durationYears < STRIP_TRIAL_MIN_YEARS ||
          durationYears > STRIP_TRIAL_MAX_YEARS
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'durationYears',
              reason: `durationYears must be ${STRIP_TRIAL_MIN_YEARS} to ${STRIP_TRIAL_MAX_YEARS}`,
            },
          };
        }
        const stripAcres = numberArg(
          input,
          'stripAcres',
          numberArg(input, 'strip_acres', field.acres),
        );
        if (!Number.isFinite(stripAcres) || stripAcres <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'stripAcres',
              reason: 'stripAcres must be finite and positive',
            },
          };
        }
        const replicates = Math.floor(
          numberArg(input, 'replicates', numberArg(input, 'reps', 3)),
        );
        if (
          replicates < STRIP_TRIAL_MIN_REPLICATES ||
          replicates > STRIP_TRIAL_MAX_REPLICATES
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'replicates',
              reason: `replicates must be ${STRIP_TRIAL_MIN_REPLICATES} to ${STRIP_TRIAL_MAX_REPLICATES}`,
            },
          };
        }
        const info = readInfo(state);
        if ((info.stripTrials ?? []).length + 1 > MAX_STRIP_TRIALS) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: { limit: MAX_STRIP_TRIALS },
          };
        }
        // One conclusion per design: a duplicate in-flight trial would charge
        // the setup fee twice and publish conflicting confidence intervals.
        const duplicateTrial = duplicateActiveStripTrial(
          info.stripTrials,
          field.id,
          cropId,
          varietyA,
          varietyB,
          state.clock,
        );
        if (duplicateTrial !== undefined) {
          return {
            state,
            code: 'DUPLICATE_TRIAL',
            data: {
              existingTrialId: duplicateTrial.id,
              fieldId: field.id,
              cropId,
              varietyA,
              varietyB,
              enablingTool: 'get_trial_results',
            },
          };
        }
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const noiseMultiplier = Math.max(
          0.15,
          sensorNoiseMultiplier(
            info.sensors,
            ['field_sensor'],
            field.id,
            current,
            state.sensors,
            field.acres,
          ) *
            subscriptionNoiseMultiplier(info.subscriptionRecords, current, [
              'agronomy',
            ]),
        );
        let trial: ReturnType<typeof createStripTrialRecord>;
        try {
          trial = createStripTrialRecord({
            id: `TRIAL-${state.clock.yearIndex}-${state.clock.day}-${(info.stripTrials?.length ?? 0) + 1}`,
            field,
            cropId,
            varietyA,
            varietyB,
            clock: state.clock,
            durationYears,
            replicates,
            noiseMultiplier,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (state.finance.cashCents < trial.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: trial.costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const hoursError = ownerHoursError(state, trial.ownerHours);
        if (hoursError !== null) {
          return { state, code: hoursError.code, data: hoursError.data };
        }
        const paid = payCash(
          state,
          trial.costCents,
          `Strip trial setup: ${field.id}`,
        );
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const nextState = withInfo(addOwnerHours(paid, trial.ownerHours), {
          ...info,
          stripTrials: [...(info.stripTrials ?? []), trial],
        });
        return {
          state: {
            ...nextState,
            stripTrials: [
              ...(state.stripTrials ?? []),
              toStripTrialState(trial, stripAcres),
            ],
          },
          code: 'OK',
          data: {
            trial,
            costCents: trial.costCents,
            ownerHours: trial.ownerHours,
            noiseMultiplier,
            estimate: stripTrialEstimate(trial, state.clock, seed),
          },
        };
      },
    },
  },
  {
    order: 82.5,
    tool: {
      name: 'get_trial_results',
      domain: 'observe',
      action: 'get_trial_results',
      phase: '*',
      description:
        'Return completed yearly results and the pooled variety difference for on-farm strip trials. Results appear after each crop year and carry an 80% confidence interval. Optionally filter by trialId or fieldId.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          trialId: { type: 'string' },
          trial_id: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          field: { type: 'string' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const trialId = stringArgAny(input, 'trialId', 'trial_id', 'id');
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const info = readInfo(state);
        const trials = (info.stripTrials ?? []).filter(
          (trial) =>
            (trialId.length === 0 || trial.id === trialId) &&
            (fieldId.length === 0 || trial.fieldId === fieldId),
        );
        if (trialId.length > 0 && trials.length === 0) {
          return { state, code: 'UNKNOWN_ID', data: { trialId } };
        }
        return {
          state,
          code: 'OK',
          data: {
            trials: trials.map((trial) =>
              stripTrialEstimate(trial, state.clock, seed),
            ),
          },
        };
      },
    },
  },
  {
    order: 83,
    tool: {
      name: 'record_marketing_plan',
      domain: 'observe',
      action: 'record_marketing_plan',
      phase: '*',
      description:
        'Record or revise the marketing plan: strategy plus planned crop acres, sale share, contract share and optional target price. A crop without an explicit target price takes the latest verified price forecast for that crop when its realised error is inside the published tolerance. The plan is graded against planted acres and retained for inspection.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const strategy = stringArgAny(input, 'strategy') || 'mixed';
        if (
          strategy !== 'spot' &&
          strategy !== 'forward' &&
          strategy !== 'hta' &&
          strategy !== 'basis' &&
          strategy !== 'mixed'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'strategy',
              reason: 'strategy must be spot, forward, hta, basis or mixed',
            },
          };
        }
        const notes =
          typeof input['notes'] === 'string' ? input['notes'] : undefined;
        const info = readInfo(state);
        const parsedCrops = parseMarketingPlanCrops(input, state);
        if ('reason' in parsedCrops) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'crops', reason: parsedCrops.reason },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const forecastTargets = calibratedPriceTargets(
          info.forecastSubmissions,
          state.clock,
          seed,
          cachedPriceResolver(state.market?.closeHistory),
        );
        const seededTargets: string[] = [];
        const crops = parsedCrops.crops.map((crop) => {
          if (crop.targetPriceCentsPerUnit !== undefined) return crop;
          const seeded = forecastTargets[crop.cropId];
          if (seeded === undefined) return crop;
          seededTargets.push(crop.cropId);
          return {
            ...crop,
            targetPriceCentsPerUnit: seeded.targetPriceCentsPerUnit,
          };
        });
        let plan: ReturnType<typeof createMarketingPlanRecord>;
        try {
          plan = createMarketingPlanRecord({
            clock: state.clock,
            strategy,
            crops,
            ...(notes === undefined ? {} : { notes }),
            previous: info.marketingPlan ?? null,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const priorHistory = info.marketingPlanHistory ?? [];
        const marketingPlanHistory = [
          ...(priorHistory.length > 0
            ? priorHistory
            : info.marketingPlan == null
              ? []
              : [info.marketingPlan]),
          plan,
        ].slice(-MARKETING_PLAN_HISTORY_LIMIT);
        return {
          state: {
            ...withInfo(state, {
              ...info,
              marketingPlan: plan,
              marketingPlanHistory,
            }),
            marketingPlan: toMarketingPlanState(plan),
          },
          code: 'OK',
          data: {
            plan,
            history: marketingPlanHistory,
            evaluation: evaluateMarketingPlan(state, plan),
            forecastTargets: seededTargets.map((cropId) => ({
              cropId,
              ...forecastTargets[cropId],
            })),
          },
        };
      },
    },
  },
  {
    order: 83.5,
    tool: {
      name: 'get_marketing_plan',
      domain: 'observe',
      action: 'get_marketing_plan',
      phase: '*',
      description:
        'Return the recorded marketing plan, its coherence grade against current planted acres, and the bounded revision history (last 10 revisions, newest last).',
      invoke: (state) => {
        const info = readInfo(state);
        return {
          state,
          code: 'OK',
          data: {
            plan: info.marketingPlan ?? null,
            history: info.marketingPlanHistory ?? [],
            evaluation: evaluateMarketingPlan(
              state,
              info.marketingPlan ?? null,
            ) as MarketingPlanEvaluation | null,
          },
        };
      },
    },
  },
  {
    order: 84,
    tool: {
      name: 'submit_forecast',
      domain: 'observe',
      action: 'submit_forecast',
      phase: '*',
      description:
        'Submit an optional provisional forecast for a future day (tMaxC, tMinC, precipMm, rainProbability or price). A price forecast needs subjectId naming a crop with a positive market quote in this run; it is scored in that crop quote unit after the recorded nightly market close. Forecasts are provisional estimates with horizon-dependent error and never change farm physics.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const subject = stringArgAny(
          input,
          'subjectId',
          'subject_id',
          'subject',
        );
        const cropSubject = stringArgAny(input, 'cropId', 'crop', 'crop_id');
        const variable = parseForecastVariable(
          stringArgAny(input, 'variable') || subject,
        );
        if (variable === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'variable',
              reason:
                'variable must be tMaxC, tMinC, precipMm, rainProbability or price',
            },
          };
        }
        const priceSubject = subject.length > 0 ? subject : cropSubject;
        if (
          variable === 'price' &&
          !isPriceForecastSubject(priceSubject, state.market)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'subjectId',
              reason: 'price forecasts need a crop subject with a market price',
              allowed: priceForecastSubjects(state.market),
            },
          };
        }
        const targetYearIndex = Math.floor(
          numberArg(
            input,
            'targetYearIndex',
            numberArg(input, 'target_year', state.clock.yearIndex),
          ),
        );
        const horizonDays = Math.floor(
          numberArg(input, 'horizonDays', numberArg(input, 'horizon_days', 0)),
        );
        const targetDay = Math.floor(
          numberArg(
            input,
            'targetDay',
            numberArg(
              input,
              'target_day',
              numberArg(
                input,
                'day',
                horizonDays > 0 ? state.clock.day + horizonDays : 0,
              ),
            ),
          ),
        );
        const value = numberArg(
          input,
          'value',
          numberArg(input, 'forecastValue', Number.NaN),
        );
        const info = readInfo(state);
        const p10Arg = input['p10'];
        const p90Arg = input['p90'];
        let interval:
          | { readonly p10: number; readonly p90: number }
          | undefined;
        if (p10Arg !== undefined || p90Arg !== undefined) {
          if (
            typeof p10Arg !== 'number' ||
            !Number.isFinite(p10Arg) ||
            typeof p90Arg !== 'number' ||
            !Number.isFinite(p90Arg)
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'p10/p90',
                reason: 'both finite interval bounds are required',
              },
            };
          }
          interval = { p10: p10Arg, p90: p90Arg };
        }
        let submission: ReturnType<typeof createForecastSubmission>;
        try {
          const existingIds = [
            ...(info.forecastSubmissions ?? []).map((entry) => entry.id),
            ...(state.forecasts ?? []).map((entry) => entry.id),
          ];
          // State-scoped monotonic sequence: a count-based id repeats once the
          // bounded submission list is sliced, and a duplicate id fails the
          // forecast invariant on the next tick.
          const sequence = nextMonotonicSequence('FC-', existingIds);
          const forecastId = `FC-${state.clock.yearIndex}-${state.clock.day}-${sequence}`;
          const base = createForecastSubmission({
            id: forecastId,
            clock: state.clock,
            targetYearIndex,
            targetDay,
            variable,
            value,
            ...(interval ?? {}),
            ...(variable === 'price' ? { subjectId: priceSubject } : {}),
          });
          submission = base;
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const submissions = [
          ...(info.forecastSubmissions ?? []),
          submission,
        ].slice(-FORECAST_SUBMISSION_LIMIT);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const verified = forecastCalibrationReport(
          submissions,
          state.clock,
          seed,
          cachedPriceResolver(state.market?.closeHistory),
          state.climate,
          (subjectId) =>
            marketPriceUnit(subjectId, state.market?.priceProfiles),
        );
        const weatherSubmissions = submissions.filter(
          (entry) => entry.variable !== 'price',
        );
        return {
          state: {
            ...withInfo(state, { ...info, forecastSubmissions: submissions }),
            forecasts: [
              ...(state.forecasts ?? []),
              toForecastRecordState(
                submission,
                variable === 'price'
                  ? marketPriceUnit(priceSubject, state.market?.priceProfiles)
                  : undefined,
              ),
            ].slice(-FORECAST_SUBMISSION_LIMIT),
          },
          code: 'OK',
          data: {
            submission,
            pending: verified.pending,
            calibration: {
              ...verified,
              intervalCoverage: forecastIntervalCoverageAllVariables(
                submissions,
                state.clock,
                seed,
                cachedPriceResolver(state.market?.closeHistory),
                state.climate,
              ),
              legacyIntervalCoverage: forecastIntervalCoverage(
                weatherSubmissions,
                state.clock,
                seed,
                { climate: state.climate },
              ),
              intervalCoverageScope: 'all',
            },
          },
        };
      },
    },
  },
  {
    order: 84.5,
    tool: {
      name: 'get_forecast_calibration',
      domain: 'observe',
      action: 'get_forecast_calibration',
      phase: '*',
      description:
        'Score submitted provisional forecasts: weather variables against the deterministic weather record and price forecasts against recorded market closes. Reports MAE, RMSE, bias, Brier score for rain probabilities and interval coverage.',
      invoke: (state, args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const input = asRecord(args);
        const includeErrors = input['includeErrors'] === true;
        const info = readInfo(state);
        const report = forecastCalibrationReport(
          info.forecastSubmissions,
          state.clock,
          seed,
          cachedPriceResolver(state.market?.closeHistory),
          state.climate,
          (subjectId) =>
            marketPriceUnit(subjectId, state.market?.priceProfiles),
        );
        const weatherSubmissions = (info.forecastSubmissions ?? []).filter(
          (entry) => entry.variable !== 'price',
        );
        return {
          state,
          code: 'OK',
          data: {
            ...report,
            intervalCoverage: forecastIntervalCoverageAllVariables(
              info.forecastSubmissions,
              state.clock,
              seed,
              cachedPriceResolver(state.market?.closeHistory),
              state.climate,
            ),
            legacyIntervalCoverage: forecastIntervalCoverage(
              weatherSubmissions,
              state.clock,
              seed,
              { climate: state.climate },
            ),
            intervalCoverageScope: 'all',
            errors: includeErrors ? report.errors : report.errors.slice(0, 10),
          },
        };
      },
    },
  },
  // Event-attendance tools live in `info-events.ts` (file-size gate split).
  ...infoEventsToolEntries,
];
