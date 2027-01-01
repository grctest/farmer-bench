/** Defines the descriptive value-of-information portfolio tool. */

import {
  activeSensors,
  SENSOR_CATALOG,
  sensorSettlementEffect,
} from '../../engine/info-sensors.ts';
import { infoDate, isPriceForecastVariable } from '../../engine/info-state.ts';
import {
  activeSubscriptions,
  SUBSCRIPTION_CATALOG,
} from '../../engine/info-subscriptions.ts';
import {
  adviceSalePriceMultiplier,
  adviceSaleSharePct,
  freshestPriceSignalForCrop,
} from '../../engine/market-advice.ts';
import {
  cachedPriceResolver,
  forecastCalibrationReport,
  forecastIntervalCoverageAllVariables,
  realizedMarketPriceCents,
} from '../../engine/marketing-plan.ts';
import {
  createMarketState,
  marketPrice,
  marketPriceUnit,
} from '../../engine/markets.ts';
import {
  scoutingCostCents,
  scoutingOwnerHours,
} from '../../engine/scouting.ts';
import { BASE_MOISTURE_ERROR_MM } from '../../engine/sensor-irrigation.ts';
import {
  recommendedVarietyForCrop,
  STRIP_TRIAL_BASE_FEE_CENTS,
  STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE,
  stripTrialCostCents,
  stripTrialEstimate,
  stripTrialOwnerHours,
} from '../../engine/strip-trials.ts';
import { irrigationEnergyCostCents } from '../../engine/water-rights.ts';
import { forecastIntervalCoverage } from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { readInfo } from './info-economy.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Information, advice, and read-only diagnostics]]
/** Shared info value tool entries constant used across info value calculations. */
export const infoValueToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 85.5,
    tool: {
      name: 'get_value_of_information',
      domain: 'observe',
      action: 'get_value_of_information',
      phase: '*',
      description:
        'Summarize the information portfolio: installed sensors, active subscriptions, latest scouting precision by field and focus, trial confidence and forecast calibration, plus published costs and enabling tools per row. Also names the concrete decision consumers (sell_spot signalRef, plant_field useTrialRecommendation) and the bounded expected-return delta of the freshest price signal. This is descriptive only: it never settles a sale or work order.',
      invoke: (state, args, context) => {
        const info = readInfo(state);
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const input = args ? asRecord(args) : {};
        const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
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
        const farmAcres = state.fields
          .filter((field) => fieldId.length === 0 || field.id === fieldId)
          .reduce((total, field) => total + field.acres, 0);
        const sensorRows = sensors.map((sensor) => {
          const settlementEffect = sensorSettlementEffect(sensor.kind);
          if (settlementEffect === 'none') {
            return {
              ...sensor,
              settlementEffect,
              valuation: {
                expectedBenefitCents: null,
                payback: null,
                basis: 'no_published_settlement_band',
              },
            };
          }
          const coveredAcres = Math.min(
            farmAcres,
            sensor.coverageAcres ??
              (sensor.fieldId === null
                ? farmAcres
                : (state.fields.find((field) => field.id === sensor.fieldId)
                    ?.acres ?? farmAcres)),
          );
          const fidelityGain = Math.max(
            0,
            Math.min(1, 1 - sensor.noiseMultiplier),
          );
          const avoidedErrorMm = BASE_MOISTURE_ERROR_MM * 0.5 * fidelityGain;
          const expectedBenefitCents =
            avoidedErrorMm > 0 && coveredAcres > 0
              ? Math.round(
                  irrigationEnergyCostCents({
                    mm: avoidedErrorMm,
                    acres: coveredAcres,
                  }),
                )
              : 0;
          return {
            ...sensor,
            settlementEffect,
            valuation: {
              expectedBenefitCents:
                expectedBenefitCents > 0 ? expectedBenefitCents : null,
              payback:
                expectedBenefitCents > 0
                  ? {
                      costCents: sensor.costCents,
                      expectedAnnualBenefitCents: expectedBenefitCents,
                      paybackDays: Math.ceil(
                        (sensor.costCents / expectedBenefitCents) * 365,
                      ),
                    }
                  : null,
              basis: 'moisture_error_band_x_pump_energy',
            },
          };
        });
        const subscriptionRows = subscriptions.map((subscription) => ({
          ...subscription,
          settlementEffect: 'none' as const,
          valuation: {
            expectedBenefitCents: null,
            payback: null,
            basis: 'advisory_only_no_settlement_band',
          },
        }));
        const scouting = histories.map((entry) => ({
          fieldId: entry.fieldId,
          visits: entry.records.length,
          latest: entry.records[0] ?? null,
        }));
        const trialEstimates = (info.stripTrials ?? []).map((trial) =>
          stripTrialEstimate(trial, state.clock, seed),
        );
        // Name the concrete decision consumers and their bounded payoff so the
        // portfolio's expected return is visible, never settled, here.
        const decisionCrop =
          stringArgAny(input, 'cropId', 'crop', 'crop_id') ||
          state.fields.find((field) => field.cropStand?.cropId !== undefined)
            ?.cropStand?.cropId ||
          'corn';
        const engineQuote = marketPrice(
          state.market ?? createMarketState(),
          decisionCrop,
        );
        const freshSignal = freshestPriceSignalForCrop(state, decisionCrop);
        const priceMultiplier =
          freshSignal === undefined || engineQuote <= 0
            ? 1
            : adviceSalePriceMultiplier(freshSignal, engineQuote);
        const expectedPriceDeltaCentsPerUnit = Math.round(
          engineQuote * (priceMultiplier - 1),
        );
        const saleSharePct =
          freshSignal === undefined || engineQuote <= 0
            ? 100
            : adviceSaleSharePct(freshSignal, engineQuote);
        const trialRecommendation = recommendedVarietyForCrop(
          state,
          decisionCrop,
        );
        const decision = {
          settlementInput: false as const,
          cropId: decisionCrop,
          engineQuoteCentsPerUnit: engineQuote,
          priceSignal:
            freshSignal === undefined
              ? null
              : {
                  signalRef: freshSignal.signalRef,
                  observationValue: freshSignal.observation.value,
                  observationErrorBand: freshSignal.observation.errorBand,
                  priceMultiplier,
                  expectedPriceDeltaCentsPerUnit,
                  expectedReturnCents: Math.round(
                    expectedPriceDeltaCentsPerUnit *
                      (state.inventory
                        .filter((lot) => lot.productId === decisionCrop)
                        .reduce((total, lot) => total + lot.quantity, 0) ?? 0),
                  ),
                  saleSharePct,
                  consumer: 'sell_spot',
                  consumerArg: 'signalRef',
                },
          trialRecommendation:
            trialRecommendation === undefined
              ? null
              : {
                  trialId: trialRecommendation.trialId,
                  varietyId: trialRecommendation.varietyId,
                  basis: trialRecommendation.basis,
                  consumer: 'plant_field',
                  consumerArg: 'useTrialRecommendation',
                },
          consumers: [
            {
              tool: 'sell_spot',
              arg: 'signalRef',
              effect:
                'bounded unit-price multiplier and bounded sale-share decision',
            },
            {
              tool: 'plant_field',
              arg: 'useTrialRecommendation',
              effect: 'plants the settled strip-trial winning variety',
            },
          ],
        };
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
            valuationBasis:
              'per-row expected benefit uses published catalog costs and the published moisture error band valued at default pumping energy; null means no published settlement band',
            sensors: sensorRows,
            subscriptions: subscriptionRows,
            scouting,
            trialEstimates,
            decision,
            forecastCalibration: {
              ...forecastCalibrationReport(
                info.forecastSubmissions,
                state.clock,
                seed,
                cachedPriceResolver(state.market?.closeHistory),
                state.climate,
                (subjectId) =>
                  marketPriceUnit(subjectId, state.market?.priceProfiles),
              ),
              intervalCoverage: forecastIntervalCoverageAllVariables(
                info.forecastSubmissions,
                state.clock,
                seed,
                cachedPriceResolver(state.market?.closeHistory),
                state.climate,
              ),
              legacyIntervalCoverage: forecastIntervalCoverage(
                (info.forecastSubmissions ?? []).filter(
                  (entry) => !isPriceForecastVariable(entry.variable),
                ),
                state.clock,
                seed,
                { climate: state.climate },
              ),
              ...(realizedPrice === null ? {} : { actual: realizedPrice }),
            },
            pricing: {
              sensors: SENSOR_CATALOG.map((sensor) => ({
                id: sensor.id,
                costCents: sensor.costCents,
                ownerHours: sensor.installOwnerHours,
                settlementEffect: sensorSettlementEffect(sensor.kind),
                valuation: {
                  expectedBenefitCents: null,
                  payback: null,
                  basis: 'not_installed',
                },
                enablingTool: 'buy_sensor',
              })),
              subscriptions: SUBSCRIPTION_CATALOG.map((offer) => ({
                id: offer.id,
                costCents: offer.costCents,
                ownerHours: offer.setupOwnerHours,
                durationDays: offer.durationDays,
                settlementEffect: 'none' as const,
                valuation: {
                  expectedBenefitCents: null,
                  payback: null,
                  basis: 'not_subscribed',
                },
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
              trials: [
                ...(info.stripTrials ?? []).map((trial) => ({
                  trialId: trial.id,
                  fieldId: trial.fieldId,
                  costCents: trial.costCents,
                  ownerHours: trial.ownerHours,
                  enablingTool: 'run_strip_trial',
                })),
                // Quote the trial offer before the first purchase so an agent
                // can price it from the catalogue constants and its own fields.
                ...state.fields
                  .filter(
                    (field) => fieldId.length === 0 || field.id === fieldId,
                  )
                  .map((field) => ({
                    fieldId: field.id,
                    costCents: stripTrialCostCents(field.acres, 3),
                    ownerHours: stripTrialOwnerHours(field.acres, 3),
                    replicates: 3,
                    baseFeeCents: STRIP_TRIAL_BASE_FEE_CENTS,
                    centsPerAcreReplicate: STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE,
                    enablingTool: 'run_strip_trial',
                  })),
              ],
              forecast: {
                costCents: 0,
                ownerHours: 0,
                enablingTool: 'submit_forecast',
              },
            },
          },
        };
      },
    },
  },
];
