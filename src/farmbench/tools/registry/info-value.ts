/** Defines the descriptive value-of-information portfolio tool. */

import { activeSensors, SENSOR_CATALOG } from '../../engine/info-sensors.ts';
import { infoDate, isPriceForecastVariable } from '../../engine/info-state.ts';
import {
  activeSubscriptions,
  SUBSCRIPTION_CATALOG,
} from '../../engine/info-subscriptions.ts';
import {
  cachedPriceResolver,
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
  realizedMarketPriceCents,
} from '../../engine/marketing-plan.ts';
import {
  scoutingCostCents,
  scoutingOwnerHours,
} from '../../engine/scouting.ts';
import { stripTrialEstimate } from '../../engine/strip-trials.ts';
import { forecastIntervalCoverage } from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolDefinition,
} from '../registry-types.ts';
import { infoEconomyToolEntries, readInfo } from './info-economy.ts';

/** Implemented tool. */
function implementedTool(name: string): ToolDefinition {
  const entry = infoEconomyToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) {
    throw new Error(`information-economy tool ${name} is not registered`);
  }
  return entry.tool;
}

const listSensors = implementedTool('get_sensors');
const getTrialResults = implementedTool('get_trial_results');
const recordMarketingPlan = implementedTool('record_marketing_plan');

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Information, advice, and read-only diagnostics]]
/** Shared info value tool entries constant used across info value calculations. */
export const infoValueToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 96,
    tool: {
      ...listSensors,
      name: 'list_sensors',
      action: 'list_sensors',
      description:
        'List purchased sensors/stations and their coverage, accuracy and outage state.',
    },
  },
  {
    order: 99,
    tool: {
      ...getTrialResults,
      name: 'get_strip_trials',
      action: 'get_strip_trials',
      description:
        'Return recorded strip trials and their latest multi-year results.',
    },
  },
  {
    order: 100,
    tool: {
      ...recordMarketingPlan,
      name: 'set_marketing_plan',
      action: 'set_marketing_plan',
      description:
        'Create or update the marketing plan targets used for coherence scoring.',
    },
  },
  {
    order: 85.5,
    tool: {
      name: 'get_value_of_information',
      domain: 'observe',
      action: 'get_value_of_information',
      phase: '*',
      description:
        'Summarize the information portfolio: installed sensors, active subscriptions, latest scouting precision by field and focus, trial confidence and forecast calibration, plus published costs and enabling tools per row. This is descriptive only.',
      invoke: (state, args, context) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const fieldId = stringArgAny(
          args ? asRecord(args) : {},
          'fieldId',
          'field',
          'field_id',
        );
        const fieldsById = new Map(
          state.fields.map((field) => [field.id, field] as const),
        );
        if (fieldId.length > 0 && !fieldsById.has(fieldId)) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              fieldId,
              reason:
                'field no longer exists; it may have been sold with its parcel',
              enablingTool: 'get_fields',
            },
          };
        }
        const histories = (info.scoutingHistory ?? []).filter(
          (entry) =>
            fieldsById.has(entry.fieldId) &&
            (fieldId.length === 0 || entry.fieldId === fieldId),
        );
        const currentAbsolute = state.clock.yearIndex * 365 + state.clock.day;
        const priceForecasts = (info.forecastSubmissions ?? []).filter(
          (entry) =>
            isPriceForecastVariable(entry.variable) &&
            entry.targetYearIndex * 365 + entry.targetDay <= currentAbsolute,
        );
        const latestPriceForecast = priceForecasts[priceForecasts.length - 1];
        const realizedPrice =
          latestPriceForecast === undefined
            ? null
            : realizedMarketPriceCents(
                latestPriceForecast.subjectId ?? latestPriceForecast.variable,
                latestPriceForecast.targetYearIndex,
                latestPriceForecast.targetDay,
                seed,
                state.market?.closeHistory,
              );
        const sensors = activeSensors(info.sensors, current);
        const subscriptions = activeSubscriptions(
          info.subscriptionRecords,
          current,
        );
        const scouting = histories.map((entry) => ({
          fieldId: entry.fieldId,
          visits: entry.records.length,
          latest: entry.records[0] ?? null,
        }));
        const trialEstimates = (info.stripTrials ?? []).map((trial) =>
          stripTrialEstimate(trial, state.clock, seed),
        );
        // The inbox keeps only primitive top-level details, so the nested
        // portfolio below is unreadable there. This one-line summary is the
        // readable projection: counts only, no hidden yields or prices.
        const summary =
          `Information portfolio: ${sensors.length} sensor(s) active, ` +
          `${subscriptions.length} subscription(s) active, ` +
          `${scouting.length} field(s) scouted, ` +
          `${trialEstimates.length} strip trial(s) recorded. ` +
          'Forecast calibration and per-row pricing are in the structured fields.';
        return {
          state,
          code: 'OK',
          data: {
            summary,
            sensors,
            subscriptions,
            scouting,
            trialEstimates,
            forecastCalibration: {
              ...forecastCalibrationReport(
                info.forecastSubmissions,
                state.clock,
                seed,
                cachedPriceResolver(state.market?.closeHistory),
              ),
              intervalCoverage: forecastIntervalCoverageAllVariables(
                info.forecastSubmissions,
                state.clock,
                seed,
                cachedPriceResolver(state.market?.closeHistory),
              ),
              legacyIntervalCoverage: forecastIntervalCoverage(
                (info.forecastSubmissions ?? []).filter(
                  (entry) => !isPriceForecastVariable(entry.variable),
                ),
                state.clock,
                seed,
              ),
              ...(realizedPrice === null ? {} : { actual: realizedPrice }),
            },
            pricing: {
              sensors: SENSOR_CATALOG.map((sensor) => ({
                id: sensor.id,
                costCents: sensor.costCents,
                ownerHours: sensor.installOwnerHours,
                enablingTool: 'buy_sensor',
              })),
              subscriptions: SUBSCRIPTION_CATALOG.map((offer) => ({
                id: offer.id,
                costCents: offer.costCents,
                ownerHours: offer.setupOwnerHours,
                durationDays: offer.durationDays,
                enablingTool: 'subscribe',
              })),
              scouting: state.fields
                .filter((field) => fieldId.length === 0 || field.id === fieldId)
                .flatMap((field) => {
                  const acres = field.acres;
                  if (!Number.isFinite(acres) || acres <= 0) return [];
                  return [
                    {
                      fieldId: field.id,
                      costCentsPerVisit: scoutingCostCents(acres),
                      ownerHoursPerVisit: scoutingOwnerHours(acres),
                      enablingTool: 'scout_field_visit',
                    },
                  ];
                }),
              trials: (info.stripTrials ?? []).map((trial) => ({
                trialId: trial.id,
                costCents: trial.costCents,
                ownerHours: trial.ownerHours,
                enablingTool: 'run_strip_trial',
              })),
              forecast: { enablingTool: 'submit_forecast' },
            },
          },
        };
      },
    },
  },
];
