/** Defines the information-economy tools: sensors, scouting, trials, plans and forecasts. */

import { selectStripTrialVarieties } from '../../catalog/varieties.ts';
import { errorMessage } from '../../core/errors.ts';

import {
  advisorStandingReport,
  BASE_ADVICE_PRECISION_BAND_CENTS,
  standingRating,
} from '../../engine/advisories.ts';
import {
  FARM_EVENT_OFFERS,
  PUBLISHED_ADVICE_SOURCES,
} from '../../engine/info-network.ts';
import {
  activeSensors,
  createInstalledSensor,
  duplicateActiveSensor,
  SENSOR_CATALOG,
  sensorDefinition,
  sensorNoiseMultiplier,
} from '../../engine/info-sensors.ts';
import {
  type ForecastVariable,
  infoDate,
  type MarketingPlanCrop,
} from '../../engine/info-state.ts';
import {
  activeSubscriptions,
  adviceSubscriptionMultiplier,
  createActiveSubscription,
  hasActiveSubscription,
  pruneExpiredSubscriptions,
  SUBSCRIPTION_CATALOG,
  scoutingSubscriptionMultiplier,
  subscriptionDefinition,
  subscriptionNoiseMultiplier,
} from '../../engine/info-subscriptions.ts';
import {
  cachedPriceResolver,
  createForecastSubmission,
  createMarketingPlanRecord,
  evaluateMarketingPlan,
  FORECAST_SUBMISSION_LIMIT,
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
  isPriceForecastSubject,
  type MarketingPlanEvaluation,
  priceForecastSubjects,
} from '../../engine/marketing-plan.ts';
import { marketPriceUnit } from '../../engine/markets.ts';
import {
  pestCropValueCentsPerAcre,
  pestTreatmentDecision,
  profileForCropState,
} from '../../engine/pests.ts';
import {
  appendScoutingRecord,
  createScoutingRecord,
  fieldScoutingHistory,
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
  STRIP_TRIAL_MAX_REPLICATES,
  STRIP_TRIAL_MAX_YEARS,
  STRIP_TRIAL_MIN_REPLICATES,
  STRIP_TRIAL_MIN_YEARS,
  stripTrialEstimate,
} from '../../engine/strip-trials.ts';
import { varietiesForCrop } from '../../engine/varieties.ts';
import { forecastIntervalCoverage } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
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
// The catalog itself bounds how many distinct subscriptions can be active.
const MAX_SUBSCRIPTIONS = SUBSCRIPTION_CATALOG.length;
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
    sensors: SENSOR_CATALOG,
    subscriptions: SUBSCRIPTION_CATALOG,
    events: FARM_EVENT_OFFERS,
    adviceSources: PUBLISHED_ADVICE_SOURCES,
  };
}

/** Returns the complete information-network snapshot for the observe tool. */
export function informationNetworkSnapshot(state: FarmState) {
  const info = readInfo(state);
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
    rumours: info.rumours,
    knowledgeFlags: [...(info.knowledgeFlags ?? [])],
    adviceVisits: info.adviceVisits ?? 0,
    creditStanding,
    advisorStandings,
    standingEffect: 'advice-error-band',
    sensors: activeSensors(info.sensors, current),
    installedSensorCount: (info.sensors ?? []).length,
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
      .filter((field) => field.cropStand?.cropId === cropId)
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
              data: { fieldId },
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
            fieldId: fieldId.length === 0 ? null : fieldId,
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
      description:
        'List installed sensors, their covered fields, expiry dates and published noise multipliers, plus the current observation-noise multiplier by focus.',
      invoke: (state) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        return {
          state,
          code: 'OK',
          data: {
            sensors: activeSensors(info.sensors, current),
            expired: (info.sensors ?? []).filter(
              (sensor) => !activeSensors([sensor], current).includes(sensor),
            ),
            catalogue: SENSOR_CATALOG,
            catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG',
            residualBySensorId: Object.fromEntries(
              (info.sensors ?? []).map((sensor) => [
                sensor.id,
                (() => {
                  try {
                    return sensorDefinition(sensor.sensorId).costCents;
                  } catch {
                    return 0;
                  }
                })(),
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
          if (
            match.expiresYearIndex === currentDate.yearIndex &&
            match.expiresDay === currentDate.day
          ) {
            return {
              state,
              code: 'OK',
              data: {
                subscriptionId,
                cancelled: true,
                expiresAt: currentDate,
                refundCents: 0,
              },
            };
          }
          const cancelledRecords = records.map((record) =>
            record.subscriptionId === subscriptionId
              ? {
                  ...record,
                  expiresYearIndex: currentDate.yearIndex,
                  expiresDay: currentDate.day,
                }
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
        if (retained.length + 1 > MAX_SUBSCRIPTIONS) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: { limit: MAX_SUBSCRIPTIONS },
          };
        }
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
        'List active information subscriptions, covered advice sources, the combined catalog noise multiplier (not per-source) and per-source fidelity multipliers.',
      invoke: (state) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        return {
          state,
          code: 'OK',
          data: {
            subscriptions: activeSubscriptions(
              info.subscriptionRecords,
              current,
            ),
            catalogue: SUBSCRIPTION_CATALOG,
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
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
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
        const sensorMultiplier = sensorNoiseMultiplier(
          info.sensors,
          focus === 'nutrient'
            ? ['soil_probe']
            : focus === 'moisture'
              ? ['weather_station', 'soil_probe']
              : ['field_sensor'],
          field.id,
          current,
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
        const record = createScoutingRecord({
          id: `SCOUT-${field.id}-${state.clock.yearIndex}-${state.clock.day}-${(info.scoutingHistory ?? []).reduce((total, entry) => total + entry.records.length, 0) + 1}`,
          field,
          clock: state.clock,
          focus,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          noiseMultiplier,
        });
        const treatment = (() => {
          const stand = field.cropStand;
          if (
            stand === undefined ||
            (record.focus !== 'pest' && record.focus !== 'weed')
          ) {
            return undefined;
          }
          const values = record.observation.values;
          const components = {
            weeds:
              record.focus === 'weed'
                ? Math.max(0, Math.min(1, values['weedPressure'] ?? 0))
                : 0,
            insects:
              record.focus === 'pest'
                ? Math.max(0, Math.min(1, values['insects'] ?? 0))
                : 0,
            disease:
              record.focus === 'pest'
                ? Math.max(0, Math.min(1, values['disease'] ?? 0))
                : 0,
          };
          const profile = profileForCropState(stand.cropId, components, {
            stage: stand.stage,
            includeProvisional: true,
          });
          if (profile === undefined) return undefined;
          const pressure =
            profile.kind === 'weed'
              ? components.weeds
              : profile.kind === 'insect'
                ? components.insects
                : components.disease;
          const crop = context?.catalog?.crops.crops.find(
            (candidate) => candidate.id === stand.cropId,
          );
          const cropValueCentsPerAcre = pestCropValueCentsPerAcre(crop);
          const economic = pestTreatmentDecision({
            profile,
            pressure,
            cropValueCentsPerAcre: cropValueCentsPerAcre ?? 0,
            stageSusceptible:
              profile.susceptibleStages === undefined ||
              profile.susceptibleStages.includes(stand.stage),
          });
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
        'Return paid scouting visits and field-walk observations with a latest-read summary for one field or all fields.',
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
                    .filter((field) => (field.scoutingHistory ?? []).length > 0)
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
          data: { ...page.data, fieldObservations },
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
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const cropId =
          stringArgAny(input, 'cropId', 'crop', 'crop_id') ||
          field.cropStand?.cropId ||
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
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const noiseMultiplier = Math.max(
          0.15,
          sensorNoiseMultiplier(
            info.sensors,
            ['field_sensor'],
            field.id,
            current,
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
        'Return completed yearly results and the pooled variety difference for on-farm strip trials. Results appear after each crop year and carry an 80% confidence interval.',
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
        'Record or revise the marketing plan: strategy plus planned crop acres, sale share, contract share and optional target price. The plan is graded against planted acres and retained for inspection.',
      invoke: (state, args) => {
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
        let plan: ReturnType<typeof createMarketingPlanRecord>;
        try {
          plan = createMarketingPlanRecord({
            clock: state.clock,
            strategy,
            crops: parsedCrops.crops,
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
        return {
          state: {
            ...withInfo(state, { ...info, marketingPlan: plan }),
            marketingPlan: toMarketingPlanState(plan),
          },
          code: 'OK',
          data: {
            plan,
            evaluation: evaluateMarketingPlan(state, plan),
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
        'Return the recorded marketing plan and its coherence grade against current planted acres.',
      invoke: (state) => {
        const info = readInfo(state);
        return {
          state,
          code: 'OK',
          data: {
            plan: info.marketingPlan ?? null,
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
        'Submit an optional provisional forecast for a future day (tMaxC, tMinC, precipMm, rainProbability or price). A price forecast needs subject_id naming a crop with a positive market quote in this run; it is scored in that crop quote unit after the recorded nightly market close. Forecasts are provisional estimates with horizon-dependent error and never change farm physics.',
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
          const base = createForecastSubmission({
            id: `FC-${state.clock.yearIndex}-${state.clock.day}-${(info.forecastSubmissions?.length ?? 0) + 1}`,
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
            pending: submissions.length,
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
