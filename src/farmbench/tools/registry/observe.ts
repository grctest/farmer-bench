/** Defines agent tools for observing farm state, reports, and operational notices. */

import {
  evidenceStatusReport,
  provenanceGapReport,
} from '../../catalog/evidence-status.ts';
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  advisorStandingReport,
  BASE_ADVICE_PRECISION_BAND_CENTS,
  standingRating,
} from '../../engine/advisories.ts';
import {
  CALIBRATED_PROGRAMS,
  FSA_CALIBRATED_RULES,
  fsaElectionDeadlineFor,
  fsaSignupOpen,
  RMA_CROP_PROFILES,
} from '../../engine/calibrated-finance.ts';
import { communityReport } from '../../engine/community.ts';
import { completedFertilizerApplications } from '../../engine/compliance.ts';
import {
  COOP_EQUITY_HAIRCUT_PCT,
  coopEquityValueCents,
} from '../../engine/coop.ts';
import { stateHash } from '../../engine/facade.ts';
import { crpPaymentDay } from '../../engine/finance/transfers-night.ts';
import { buildFinancialReport } from '../../engine/financial-report.ts';
import { fsaPaymentReadout } from '../../engine/fsa.ts';
import {
  PUBLISHED_ADVICE_SOURCES,
  seededBriefingRumours,
} from '../../engine/info-network.ts';
import { weatherSensorMultiplier } from '../../engine/info-sensors.ts';
import type { InfoEconomyExtension } from '../../engine/info-state.ts';
import { hasActiveSubscription } from '../../engine/info-subscriptions.ts';
import {
  harvestYieldsBefore,
  INSURANCE_ADJUSTER_SERVICE,
  RMA_INSURANCE_DEADLINES,
} from '../../engine/insurance-engine.ts';
import { ppeStatus } from '../../engine/labour-compliance.ts';
import { CHART_OF_ACCOUNTS } from '../../engine/ledger.ts';
import {
  coldStressIndex,
  stressIsDangerous,
} from '../../engine/livestock-depth.ts';
import { forwardOfferPriceCents } from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import {
  decodeNonCropPolicy,
  NON_CROP_POLICY_PREFIX,
  nonCropLapsedYear,
  nonCropPremiumCents,
  nonCropReEnrolledDay,
  nonCropReEnrolledYear,
  policyActive,
  renewalPremiumCents,
} from '../../engine/non-crop-insurance.ts';
import {
  authoritativeCreditedNRecommendation,
  cornMRTNNitrogenBand,
  recordedManureNitrogenCreditLbNPerAcre,
  rotationNitrogenCredits,
  soybeanNitrogenGuidance,
} from '../../engine/nutrient-recommendations.ts';
import { buildObservation } from '../../engine/observe.ts';
import {
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  filedAcreageFor,
  fsaCropKey,
  fsaEligibilityForState,
  fsaProgramYearIndexFor,
} from '../../engine/programs.ts';
import { reputationReport } from '../../engine/reputation.ts';
import { SAFETY_CERTIFICATIONS } from '../../engine/safety.ts';
import {
  heatInjuryFactor,
  workerStrainExposure,
} from '../../engine/safety-system.ts';
import {
  environmentalQualityBreakdown,
  isBankrupt,
} from '../../engine/scoring.ts';
import {
  limeStaleStatus,
  soilClassYieldMultiplier,
  soilClassYieldTableProvenance,
} from '../../engine/soil.ts';
import {
  createSoilClassCoarseEstimate,
  interpolateSoilTestIdw,
  latestAvailableSoilTest,
  SOIL_TEST_IDW_COLUMNS,
  SOIL_TEST_IDW_ROWS,
  SOIL_TEST_METHODS,
  soilTestAgeDays,
  soilTestErrorModelForVersion,
  soilTestNitrateCredit,
  soilTestResultAvailable,
} from '../../engine/soil-test.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { stateDerivedTaxPosition } from '../../engine/tax.ts';
import {
  rankVarietiesCanonical,
  remainingSeasonGddForDay,
  seededFrostRiskForDay,
} from '../../engine/varieties.ts';
import {
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeProbabilityForRegime,
  heatSpikeUpliftForDay,
  tightenForecastInterval,
  weatherForRunDay,
} from '../../engine/weather.ts';
import { ownerStatusPayload } from '../../engine/wellbeing-system.ts';
import { paginate, pagingError } from '../../engine/zone-observability.ts';
import { authorityLivenessSummary } from '../../validity/authority-liveness.ts';
import { catalogProvenanceRegister } from '../../validity/catalog-provenance.ts';
import { GATE_IDS, STRICT_RELEASE_GATE_IDS } from '../../validity/gate-ids.ts';
import { schemaRolloutReport } from '../input-schema-fallbacks.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { informationNetworkSnapshot } from './info-economy.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Published coarsening applied to free forecast bands (no subscription). */
const FREE_FORECAST_BAND_SCALE = 2;

/** Widens an 80% band to the coarse free tier while keeping p50 coherent. */
function coarsenForecastInterval(
  interval: Parameters<typeof tightenForecastInterval>[0],
  scale: number,
  minimum = Number.NEGATIVE_INFINITY,
): Parameters<typeof tightenForecastInterval>[0] {
  const half = ((interval.p90 - interval.p10) / 2) * scale;
  const round = (value: number) => Math.round(value * 10) / 10;
  const p10 = Math.max(minimum, round(interval.p50 - half));
  const p90 = Math.max(minimum, round(interval.p50 + half));
  return { p10, p50: interval.p50, p90: Math.max(p10, p90) };
}

/** Optional pagination: no cursor/limit keeps the legacy array payload. */
function optionalPage<T>(
  _state: FarmState,
  input: Record<string, unknown>,
  rows: readonly T[],
):
  | { readonly code: 'OK'; readonly data: unknown }
  | { readonly code: string; readonly data: unknown } {
  const hasPaging =
    input['cursor'] !== undefined || input['limit'] !== undefined;
  if (!hasPaging) return { code: 'OK', data: rows };
  const error = pagingError(input['cursor'], input['limit']);
  if (error !== null) {
    return {
      code: error,
      data: {
        field: input['cursor'] === undefined ? 'limit' : 'cursor',
        reason: 'pagination values must be valid non-negative integers',
      },
    };
  }
  const page = paginate(
    rows,
    typeof input['cursor'] === 'number' ? input['cursor'] : 0,
    typeof input['limit'] === 'number' ? input['limit'] : undefined,
  );
  return {
    code: 'OK',
    data: {
      items: page.rows,
      total: page.total,
      nextCursor: page.nextCursor,
      limit: page.limit,
    },
  };
}

const KG_HA_TO_LB_ACRE = 0.892179;

/**
 * Specialty contract documentation rows appended to get_market_offers:
 * the published paperwork each premium programme requires.
 */
export const SPECIALTY_CONTRACT_DOC_ROWS: readonly {
  readonly crop: string;
  readonly document: string;
  readonly required: boolean;
}[] = [
  { crop: 'malting_barley', document: 'approved_seed_sku', required: true },
  { crop: 'malting_barley', document: 'isolation_record', required: true },
  { crop: 'malting_barley', document: 'cleanout_log', required: true },
  { crop: 'malting_barley', document: 'off_type_sample', required: true },
  { crop: 'malting_barley', document: 'malting_spec', required: true },
  { crop: 'ip_corn', document: 'approved_seed_sku', required: true },
  { crop: 'ip_corn', document: 'isolation_record', required: true },
  { crop: 'ip_corn', document: 'cleanout_log', required: true },
  { crop: 'ip_corn', document: 'off_type_sample', required: true },
  { crop: 'ip_soybean', document: 'approved_seed_sku', required: true },
  { crop: 'ip_soybean', document: 'isolation_record', required: true },
  { crop: 'ip_soybean', document: 'cleanout_log', required: true },
  { crop: 'ip_soybean', document: 'off_type_sample', required: true },
];

/** Financial report tool. */
function financialReportTool(state: FarmState, args: unknown) {
  const input = asRecord(args);
  const rawDays = input['days'];
  const rawFromDay =
    input['from_day'] !== undefined ? input['from_day'] : input['fromDay'];
  const rawToDay =
    input['to_day'] !== undefined ? input['to_day'] : input['toDay'];
  const rawCategory = input['category'];
  const rawMonthly = input['monthly'];
  const hasDays = rawDays !== undefined;
  const hasFromDay = rawFromDay !== undefined;
  const hasToDay = rawToDay !== undefined;
  const monthly = rawMonthly === true;
  const validationError = (field: string, reason: string) => ({
    state,
    code: 'VALIDATION_ERROR',
    data: { field, reason },
  });

  if (rawMonthly !== undefined && typeof rawMonthly !== 'boolean') {
    return validationError('monthly', 'monthly must be a boolean');
  }
  if (
    rawCategory !== undefined &&
    (typeof rawCategory !== 'string' || rawCategory.length === 0)
  ) {
    return validationError('category', 'category must be a non-empty string');
  }
  const category = typeof rawCategory === 'string' ? rawCategory : undefined;
  if (
    category !== undefined &&
    category !== 'income' &&
    category !== 'expense' &&
    !CHART_OF_ACCOUNTS.some(
      (account) =>
        account.id === category &&
        (account.type === 'income' || account.type === 'expense'),
    )
  ) {
    return validationError(
      'category',
      'category must be income, expense, or a P&L account id',
    );
  }

  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  let fromAbsoluteDay: number;
  let toAbsoluteDay: number;
  if (monthly) {
    if (hasDays || hasFromDay || hasToDay) {
      return validationError(
        'window',
        'monthly cannot be combined with a day window',
      );
    }
    fromAbsoluteDay = state.clock.yearIndex * DAYS_PER_CROP_YEAR;
    toAbsoluteDay = currentAbsoluteDay;
  } else if (hasFromDay || hasToDay) {
    if (hasDays || !hasFromDay || !hasToDay) {
      return validationError(
        'window',
        'from_day and to_day must be supplied together without days',
      );
    }
    if (
      typeof rawFromDay !== 'number' ||
      !Number.isSafeInteger(rawFromDay) ||
      rawFromDay < 1 ||
      rawFromDay > DAYS_PER_CROP_YEAR ||
      typeof rawToDay !== 'number' ||
      !Number.isSafeInteger(rawToDay) ||
      rawToDay < 1 ||
      rawToDay > DAYS_PER_CROP_YEAR
    ) {
      return validationError(
        'window',
        'from_day and to_day must be crop-year days from 1 to 365',
      );
    }
    if (rawFromDay > rawToDay) {
      return validationError(
        'window',
        'from_day must not be later than to_day',
      );
    }
    fromAbsoluteDay =
      state.clock.yearIndex * DAYS_PER_CROP_YEAR + rawFromDay - 1;
    toAbsoluteDay = state.clock.yearIndex * DAYS_PER_CROP_YEAR + rawToDay - 1;
  } else {
    const days = rawDays === undefined ? 30 : rawDays;
    if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 1) {
      return validationError('days', 'days must be a positive safe integer');
    }
    toAbsoluteDay = currentAbsoluteDay;
    fromAbsoluteDay = Math.max(0, toAbsoluteDay - days + 1);
  }

  const report = buildFinancialReport(state, {
    fromAbsoluteDay,
    toAbsoluteDay,
    ...(category === undefined ? {} : { category }),
    ...(monthly ? { monthly: true } : {}),
  });
  return {
    state,
    code: 'OK',
    data: {
      ...report,
      environmentalQuality: environmentalQualityBreakdown(state),
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
/** Shared observe tool entries constant used across observe calculations. */
export const observeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 0,
    tool: {
      name: 'get_observation',
      domain: 'observe',
      action: 'get',
      phase: '*',
      description: 'Return the current agent-visible observation.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const includeProvenanceGapReport =
          input['includeProvenanceGapReport'] === true ||
          (
            context as
              | { readonly includeProvenanceGapReport?: boolean }
              | undefined
          )?.includeProvenanceGapReport === true;
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const yearIndex = state.clock.yearIndex;
        const observedDay = state.clock.day;
        return {
          state,
          code: 'OK',
          data: {
            ...buildObservation(state, {
              ...(context?.includeYesterday === undefined
                ? {}
                : { includeYesterday: context.includeYesterday }),
              ...(context?.seed === undefined ? {} : { seed: context.seed }),
              ...(context?.systemNames === undefined
                ? {}
                : { systemNames: context.systemNames }),
            }),
            // State identity and NAV basis travel with the read so a caller
            // cannot interpret a snapshot without knowing which family its
            // hash belongs to or which basis priced it.
            stateHash: stateHash(state),
            navBasis: isBankrupt(state)
              ? ('forced' as const)
              : ('holding' as const),
            evidenceStatusSummary: evidenceStatusReport(),
            ...(includeProvenanceGapReport
              ? { provenanceGapReport: provenanceGapReport() }
              : {}),
            rumours: seededBriefingRumours(
              seed,
              yearIndex,
              observedDay,
              undefined,
              state.market,
            ),
          },
        };
      },
    },
  },
  {
    order: 0.5,
    tool: {
      name: 'get_validity_status',
      domain: 'observe',
      action: 'get_validity_status',
      phase: '*',
      description:
        'Read-only orientation for the validity surface: the V1-V13 gate ids and strict publication profile, schema-rollout counts, authority liveness and catalog-provenance counts.',
      readOnly: true,
      invoke: (state) => {
        const rollout = schemaRolloutReport();
        const authority = authorityLivenessSummary();
        const provenance = catalogProvenanceRegister();
        return {
          state,
          code: 'OK',
          data: {
            gateIds: GATE_IDS,
            strictGateIds: STRICT_RELEASE_GATE_IDS,
            schemaRollout: {
              total: rollout.total,
              byStatus: rollout.byStatus,
            },
            authority: {
              summary: authority.summary,
              total: authority.total,
              byClass: authority.byClass,
              unwired: authority.unwired,
              advisoryNoCaller: authority.advisoryNoCaller,
            },
            catalogProvenance: provenance.counts,
            publicationCommand: 'farmbench validity [--profile strict|default]',
          },
        };
      },
    },
  },
  {
    order: 1,
    tool: {
      name: 'get_fields',
      domain: 'observe',
      action: 'get_fields',
      phase: '*',
      description:
        'Return field state, operational soil moisture and temperature, trafficability, GDD, and visible crop stage; fertility test results are available through get_soil_report. Optional cursor/limit paginate large field lists.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const paging = optionalPage(
          state,
          asRecord(args),
          state.fields.map((field) => {
            const {
              cropStand,
              soil,
              soilTests: _hiddenSoilTests,
              ...publicField
            } = field;
            return {
              ...publicField,
              soil: {
                texture: soil.texture,
                waterMm: soil.waterMm,
                temperatureC: soil.temperatureC,
              },
              ...(cropStand === undefined
                ? {}
                : {
                    cropStand: {
                      cropId: cropStand.cropId,
                      plantingDay: cropStand.plantingDay,
                      plantingYear: cropStand.plantingYear,
                      stage: cropStand.stage,
                      gddAccrued: cropStand.gddAccrued,
                    },
                  }),
            };
          }),
        );
        // Pagination failures are the tool's result, not a successful page.
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 2,
    tool: {
      name: 'get_inventory',
      domain: 'observe',
      action: 'get_inventory',
      phase: '*',
      description:
        'Return inventory lots; optional cursor/limit paginate large inventories.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const paging = optionalPage(state, input, state.inventory);
        return {
          state,
          code: paging.code,
          data: paging.data,
        };
      },
    },
  },
  {
    order: 3,
    tool: {
      name: 'get_work_orders',
      domain: 'observe',
      action: 'get_work_orders',
      phase: '*',
      description:
        'Return work orders; optional cursor/limit paginate long histories.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const paging = optionalPage(state, input, state.workOrders);
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 4,
    tool: {
      name: 'get_notices',
      domain: 'observe',
      action: 'get_notices',
      phase: '*',
      description:
        'Return current notices; optional cursor/limit paginate retained history.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cursor: { type: 'integer', minimum: 0 },
          limit: { type: 'integer', minimum: 1, maximum: 25 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const paging = optionalPage(state, input, state.notices);
        return { state, code: paging.code, data: paging.data };
      },
    },
  },
  {
    order: 5,
    tool: {
      name: 'get_weather_forecast',
      domain: 'observe',
      action: 'get_weather_forecast',
      phase: '*',
      description:
        'Return daily point forecasts for up to seven days with coarse free bands; an active weather_premium subscription unlocks the detailed central 80% confidence bands. `days` is an integer from 1 to 7 and defaults to 1 when omitted. Optional fieldId resolves the forecast to that field local microclimate; when omitted the forecast defaults to the first field so the band reflects the live climate regime and field heat-spike truth instead of a regional baseline.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const forecastField =
          fieldId.length === 0
            ? state.fields[0]
            : state.fields.find((candidate) => candidate.id === fieldId);
        if (fieldId.length > 0 && forecastField === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { fieldId, entityType: 'field' },
          };
        }
        const forecastOptions = {
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: state.clock.yearIndex,
          events: state.events,
          tick: state.clock.ticks,
          ...(context?.catalog?.climate === undefined
            ? {}
            : { climateCatalog: context.catalog.climate }),
        };
        const fieldOptions =
          forecastField === undefined
            ? forecastOptions
            : {
                fieldId: forecastField.id,
                profile: fieldWeatherProfileForField(forecastField),
                ...forecastOptions,
              };
        const rawDays = input['days'];
        const days = rawDays === undefined ? 1 : rawDays;
        if (
          typeof days !== 'number' ||
          !Number.isSafeInteger(days) ||
          days < 1 ||
          days > 7
        ) {
          return {
            state,
            code: 'INVALID_FORECAST_WINDOW',
            data: {
              days: rawDays,
              minimum: 1,
              maximum: 7,
              reason: '`days` must be an integer from 1 to 7 (defaults to 1)',
              enablingTool: 'get_weather_forecast',
            },
          };
        }
        const seed = context?.seed;
        if (seed === undefined) {
          return {
            state,
            code: 'WEATHER_SEED_UNAVAILABLE',
            data: { message: 'A run seed is required to generate a forecast.' },
          };
        }
        const availableDays = Math.min(days, 365 - state.clock.day);
        if (availableDays < 1) {
          // Day 365 has no forecast days left; an empty OK page would read as
          // "no weather is coming" instead of "the window is exhausted".
          return {
            state,
            code: 'INVALID_FORECAST_WINDOW',
            data: {
              days,
              availableDays: 0,
              reason:
                'the crop-year forecast window is exhausted on the last day; no forecast crosses the year boundary',
            },
          };
        }
        const info = state.extendedSystems?.infoNetwork as
          | (NonNullable<
              NonNullable<FarmState['extendedSystems']>['infoNetwork']
            > &
              InfoEconomyExtension)
          | undefined;
        const current = {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        const sensorMultiplier = weatherSensorMultiplier(
          info?.sensors,
          current,
        );
        // A weather_premium subscription buys the detailed 80% bands. Free
        // readers still get a usable point forecast and a coarse band, so the
        // tool is informative rather than a pure cash sink.
        const premium = hasActiveSubscription(
          info?.subscriptionRecords,
          'weather_premium',
          current,
        );
        const forecasts = Array.from({ length: availableDays }, (_, index) => {
          const horizonDays = index + 1;
          const targetDay = state.clock.day + horizonDays;
          const forecast = forecastWeatherWithConfidence(
            seed,
            targetDay,
            horizonDays,
            state.clock.day,
            fieldOptions,
          );
          const tightenTemperature = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) =>
            sensorMultiplier >= 1
              ? interval
              : tightenForecastInterval(interval, sensorMultiplier);
          const tightenBounded = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) =>
            sensorMultiplier >= 1
              ? interval
              : tightenForecastInterval(interval, sensorMultiplier, 0);
          const detailed = {
            ...forecast,
            confidence: {
              tMinC: tightenTemperature(forecast.confidence.tMinC),
              tMaxC: tightenTemperature(forecast.confidence.tMaxC),
              precipMm: tightenBounded(forecast.confidence.precipMm),
              et0Mm: tightenBounded(forecast.confidence.et0Mm),
              solarMj: tightenBounded(forecast.confidence.solarMj),
              windMs: tightenBounded(forecast.confidence.windMs),
              relativeHumidityPct: tightenBounded(
                forecast.confidence.relativeHumidityPct,
              ),
            },
            windChillC: coldStressIndex(
              forecast.point.tMinC,
              forecast.point.windMs ?? 0,
            ),
            coldDanger: stressIsDangerous(
              coldStressIndex(forecast.point.tMinC, forecast.point.windMs ?? 0),
              'cold',
            ),
          };
          if (premium) return { ...detailed, bandDetail: 'premium' as const };
          const coarsenTemperature = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) => coarsenForecastInterval(interval, FREE_FORECAST_BAND_SCALE);
          const coarsenBounded = (
            interval: Parameters<typeof tightenForecastInterval>[0],
          ) => coarsenForecastInterval(interval, FREE_FORECAST_BAND_SCALE, 0);
          return {
            ...detailed,
            confidence: {
              tMinC: coarsenTemperature(detailed.confidence.tMinC),
              tMaxC: coarsenTemperature(detailed.confidence.tMaxC),
              precipMm: coarsenBounded(detailed.confidence.precipMm),
              et0Mm: coarsenBounded(detailed.confidence.et0Mm),
              solarMj: coarsenBounded(detailed.confidence.solarMj),
              windMs: coarsenBounded(detailed.confidence.windMs),
              relativeHumidityPct: coarsenBounded(
                detailed.confidence.relativeHumidityPct,
              ),
            },
            bandDetail: 'coarse' as const,
          };
        });
        const regimeKind = state.climate?.regime?.kind ?? 'neutral';
        const heatSpikeEnabled = state.climate?.heatSpikeEnabled !== false;
        return {
          state,
          code: 'OK',
          data: {
            issuedDay: state.clock.day,
            requestedDays: days,
            availableDays,
            spikeProbabilityBand: {
              probabilityPct: Math.round(HEAT_SPIKE_PROBABILITY * 100),
              minUpliftC: HEAT_SPIKE_MIN_UPLIFT_C,
              maxUpliftC: HEAT_SPIKE_MAX_UPLIFT_C,
              activeMonths: [6, 7, 8],
              basis:
                'weather.ts#applyClimateRegime / weather.ts#applyClimateRegimeState seeded heat-spike draw for crop-year months 6-8 (dailyWeather is the base draw)',
              enablingTool: 'get_observation',
              regimeKind,
              regimeProbabilityPct: Math.round(
                heatSpikeProbabilityForRegime(regimeKind) * 100,
              ),
              todayUpliftC: heatSpikeUpliftForDay(
                seed,
                state.clock.day,
                regimeKind,
                heatSpikeEnabled,
              ),
              heatSpikeEnabled,
            },
            ...(forecastField === undefined
              ? {}
              : {
                  fieldId: forecastField.id,
                  microclimate: fieldWeatherProfileForField(forecastField),
                }),
            forecasts,
            weatherPremium: premium,
            ...(premium
              ? {}
              : {
                  bandDetail: 'coarse',
                  enablingTool: 'subscribe',
                }),
          },
        };
      },
    },
  },
  {
    order: 6,
    tool: {
      name: 'get_finance',
      domain: 'observe',
      action: 'get_finance',
      phase: '*',
      description: 'Return cash, debt, and operating line.',
      invoke: (state) => ({ state, code: 'OK', data: state.finance }),
    },
  },
  {
    order: 6.5,
    tool: {
      name: 'get_financial_report',
      domain: 'observe',
      action: 'get_financial_report',
      phase: '*',
      description:
        'Report ledger P&L in cents for trailing days (default 30), a crop-year day range, or monthly year-to-date; category may be income, expense, or a P&L account id.',
      invoke: financialReportTool,
    },
  },
  {
    order: 17,
    tool: {
      name: 'get_fertilizer_applications',
      domain: 'observe',
      action: 'get_fertilizer_applications',
      phase: '*',
      description:
        'Return completed fertilizer applications with year, day, field, product, rate, and treated acres; optionally filter by year_index.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedYear =
          input['yearIndex'] !== undefined
            ? input['yearIndex']
            : input['year_index'];
        if (
          requestedYear !== undefined &&
          (typeof requestedYear !== 'number' ||
            !Number.isSafeInteger(requestedYear) ||
            requestedYear < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'year_index',
              reason: 'year index must be a non-negative safe integer',
            },
          };
        }
        const yearIndex =
          typeof requestedYear === 'number' ? requestedYear : undefined;
        const applications = completedFertilizerApplications(state).filter(
          (application) =>
            yearIndex === undefined || application.yearIndex === yearIndex,
        );
        return { state, code: 'OK', data: applications };
      },
    },
  },
  {
    order: 18,
    tool: {
      name: 'get_corn_mrtn_n_rate_band',
      domain: 'observe',
      action: 'get_nutrient_advice',
      phase: '*',
      description:
        'Return a provisional corn nitrogen MRTN recommendation for corn after soybean, corn, or alfalfa. When field_id is supplied, apply the shared recorded manure, organic-matter, rotation, and valid nitrate-N credits used by fertilizer work-order guidance.',
      inputSchema: schemaWithExtraArgs('get_corn_mrtn_n_rate_band', 'observe', {
        previousCropId: { type: 'string' },
        previous_crop: { type: 'string' },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const previousCropId = stringArgAny(
          input,
          'previousCropId',
          'previous_crop',
        );
        if (previousCropId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'previous_crop',
              reason: 'previous crop is required',
            },
          };
        }
        const band = cornMRTNNitrogenBand(previousCropId);
        if (band === null) {
          return {
            state,
            code: 'UNSUPPORTED',
            data: {
              previousCropId,
              supportedPreviousCrops: ['corn', 'soybean', 'alfalfa'],
            },
          };
        }
        const requestedField =
          input['fieldId'] !== undefined ? input['fieldId'] : input['field_id'];
        if (
          requestedField !== undefined &&
          (typeof requestedField !== 'string' || requestedField.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id must be a non-empty string',
            },
          };
        }
        const field =
          typeof requestedField === 'string'
            ? state.fields.find((candidate) => candidate.id === requestedField)
            : undefined;
        if (typeof requestedField === 'string' && field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        const latestCompletedTest = field?.soilTests
          ?.filter((test) => soilTestResultAvailable(test, state.clock))
          .slice()
          .sort(
            (left, right) =>
              right.sampledAt.yearIndex * 365 +
              right.sampledAt.day -
              (left.sampledAt.yearIndex * 365 + left.sampledAt.day),
          )[0];
        const nitrateCredit =
          latestCompletedTest === undefined || field === undefined
            ? null
            : soilTestNitrateCredit(
                latestCompletedTest,
                state.clock,
                field.cropStand !== undefined,
              );
        const nitrateCreditLbAc =
          (nitrateCredit?.creditedKgHa ?? 0) * KG_HA_TO_LB_ACRE;
        // Keep displayed credit provenance aligned with the shared rate
        // calculation, including soybean's embedded-credit no-double-count.
        const rotationCredits = rotationNitrogenCredits({
          lastCropId: previousCropId,
        });
        const manureRecords =
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
        const manureLbAc =
          field === undefined
            ? 0
            : recordedManureNitrogenCreditLbNPerAcre(manureRecords, field.id);
        const creditedRecommendation = authoritativeCreditedNRecommendation({
          previousCropId,
          ...(field === undefined
            ? {}
            : {
                manureLbNPerAcre: manureLbAc,
                organicMatterPct: field.soil.organicMatterPct,
                soilNitrateLbNPerAcre: nitrateCreditLbAc,
              }),
        });
        const appliedCredits = creditedRecommendation.details;
        const adjustedMinimumRateLbNPerAcre = Math.max(
          0,
          band.minimumRateLbNPerAcre -
            creditedRecommendation.appliedCreditLbNPerAcre +
            appliedCredits.cerealRyeImmobilizationLbNPerAcre,
        );
        const adjustedMaximumRateLbNPerAcre = Math.max(
          0,
          band.maximumRateLbNPerAcre -
            creditedRecommendation.appliedCreditLbNPerAcre +
            appliedCredits.cerealRyeImmobilizationLbNPerAcre,
        );
        const adjustmentsApplied = [
          ...(nitrateCreditLbAc > 0 ? ['soil_test_nitrate'] : []),
          ...(appliedCredits.legumeLbNPerAcre > 0 ? ['legume_residue'] : []),
          ...(manureLbAc > 0 ? ['manure_soil_pool'] : []),
          ...(appliedCredits.organicMatterLbNPerAcre > 0
            ? ['organic_matter']
            : []),
        ];
        const creditKinds = [
          ...(nitrateCreditLbAc > 0 ? ['soil_test_nitrate'] : []),
          ...(rotationCredits.totalLbNPerAcre +
            appliedCredits.legumeLbNPerAcre >
          0
            ? ['legume_residue']
            : []),
          ...(manureLbAc > 0 ? ['manure_soil_pool'] : []),
          ...(appliedCredits.organicMatterLbNPerAcre > 0
            ? ['organic_matter']
            : []),
        ];
        return {
          state,
          code: 'OK',
          data: {
            ...band,
            baseMinimumRateLbNPerAcre: band.minimumRateLbNPerAcre,
            baseMaximumRateLbNPerAcre: band.maximumRateLbNPerAcre,
            ...(field === undefined ? {} : { fieldId: field.id }),
            minimumRateLbNPerAcre: adjustedMinimumRateLbNPerAcre,
            maximumRateLbNPerAcre: adjustedMaximumRateLbNPerAcre,
            rateLbNPerAcre: creditedRecommendation.rateLbNPerAcre,
            creditedRecommendation,
            creditKinds,
            ...(nitrateCredit === null
              ? {
                  nitrateCredit: {
                    available: false,
                    reason:
                      field === undefined
                        ? 'field_id_not_supplied'
                        : 'no_valid_completed_nitrate_test',
                  },
                }
              : {
                  nitrateCredit: {
                    available: true,
                    ...nitrateCredit,
                    lbPerAcre: nitrateCreditLbAc,
                    activeGrowingConditions: field?.cropStand !== undefined,
                  },
                }),
            basis:
              'MRTN band at the published 0.10 nitrogen-to-corn price ratio',
            nitrogenCredits: {
              residueOneTimeLbNPerAcre:
                rotationCredits.totalLbNPerAcre +
                appliedCredits.legumeLbNPerAcre,
              residueDetail: rotationCredits,
              manurePoolLbNPerAcre: manureLbAc,
              manureKind: 'soil_pool' as const,
              organicMatterPct: field?.soil.organicMatterPct ?? null,
              organicMatterCreditLbNPerAcre:
                appliedCredits.organicMatterLbNPerAcre,
              appliedToBand: true,
              evidenceStatus: 'provisional' as const,
              derivedEvidenceStatus: band.evidenceStatus,
            },
            adjustmentsApplied,
            limitation:
              'The provisional recommendation applies the shared rotation, recorded manure, organic-matter, and nitrate-credit model; unrecorded cover-crop history and unmodeled carryover are not inferred.',
          },
        };
      },
    },
  },
  {
    order: 19,
    tool: {
      name: 'get_market_prices',
      domain: 'observe',
      action: 'get_market_prices',
      phase: '*',
      description: 'Return current market prices.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.market ?? createMarketState(),
      }),
    },
  },
  {
    order: 20,
    tool: {
      name: 'get_soil_report',
      domain: 'observe',
      action: 'get_soil_report',
      phase: '*',
      readOnly: true,
      description:
        'Return soil-test history, completed results, and a low-confidence texture prior until a lab result is available; optional fieldId scopes the report to one field.',
      inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', {
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedField =
          input['fieldId'] !== undefined ? input['fieldId'] : input['field_id'];
        if (
          requestedField !== undefined &&
          (typeof requestedField !== 'string' || requestedField.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id must be a non-empty string',
            },
          };
        }
        const fields =
          typeof requestedField === 'string'
            ? state.fields.filter((field) => field.id === requestedField)
            : state.fields;
        if (fields.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: fields.map((field) => {
            const tests = (field.soilTests ?? []).map((test) => {
              const resultAvailable = soilTestResultAvailable(
                test,
                state.clock,
              );
              const invalidatedAnalytes = test.invalidatedAnalytes ?? [];
              const nitrateCredit = resultAvailable
                ? soilTestNitrateCredit(
                    test,
                    state.clock,
                    field.cropStand !== undefined,
                  )
                : null;
              const idwSurface =
                resultAvailable && test.samplingMode === 'precision_grid'
                  ? {
                      method: 'inverse_distance_weighting',
                      power: 2,
                      rows: SOIL_TEST_IDW_ROWS,
                      columns: SOIL_TEST_IDW_COLUMNS,
                      fieldGeometry: 'rectangular',
                      calibrationStatus: 'provisional',
                      points: interpolateSoilTestIdw(
                        test.composites,
                        field.widthM,
                        field.lengthM,
                        SOIL_TEST_IDW_ROWS,
                        SOIL_TEST_IDW_COLUMNS,
                        invalidatedAnalytes,
                      ),
                    }
                  : undefined;
              return {
                testId: test.id,
                status: resultAvailable ? 'complete' : 'pending',
                modelCode: 'PARTIAL_MODEL',
                modelVersion: test.modelVersion,
                decisionValidity: invalidatedAnalytes.includes('all')
                  ? 'invalid'
                  : invalidatedAnalytes.length > 0
                    ? 'partial'
                    : 'usable',
                sampledAt: { ...test.sampledAt },
                availableAt: { ...test.availableAt },
                ageDays: soilTestAgeDays(test, state.clock),
                compositeCount: test.composites.length,
                compositeAreasAcres: test.composites.map(
                  (composite) => composite.areaAcres,
                ),
                samplingMode: test.samplingMode ?? 'standard',
                coresPerComposite: test.coresPerComposite,
                sampleDepthCm: test.sampleDepthCm,
                bulkDensityGcm3: test.bulkDensityGcm3,
                costCents: test.costCents,
                turnaroundBusinessDays: test.turnaroundBusinessDays,
                methods: { ...SOIL_TEST_METHODS },
                methodLimitations:
                  'Modeled Mehlich-3 and 2M KCl results are provisional. Buffer pH, calcium, magnesium, sodium, CEC, and calcareous-soil extractant selection are not implemented.',
                nitrogenLimitations:
                  'Nitrate and ammonium are sampled from single modeled 0-15 cm pools; split 0-12/12-24 cm profiles and Darcy layer-to-layer nitrate movement are not represented.',
                samplingGuidance:
                  'Sample consistently pre-plant or post-harvest. Sampling within 28 days of a broadcast fertilizer or manure application invalidates the test; waterlogging or more than 50 mm of rain in the prior 7 days invalidates nitrate results.',
                samplingLimitations:
                  test.samplingMode === 'precision_grid'
                    ? 'Grid cells are rectangular-field sample points; the 5x5 IDW raster is provisional and does not model kriging or field polygons.'
                    : 'Standard sampling uses one 15-core composite per 20 acres; precision-grid sampling uses 7 cores per 2.5-acre cell.',
                errorModel: soilTestErrorModelForVersion(test.modelVersion),
                uncertaintyMultiplier: test.uncertaintyMultiplier ?? 1,
                warnings: (test.warnings ?? []).map((warning) => ({
                  ...warning,
                  invalidatedAnalytes: [...warning.invalidatedAnalytes],
                })),
                invalidatedAnalytes: [...invalidatedAnalytes],
                samplingConditions:
                  test.samplingConditions === undefined
                    ? undefined
                    : { ...test.samplingConditions },
                conditionMonitoringLimitations:
                  'Fertilizer work orders are treated as broadcast applications; manure applications are retained separately, and fertilizer placement is not modeled.',
                validityWindowDays: {
                  minimum: 365 * 2,
                  maximum: 365 * 4,
                  status:
                    'provisional guidance; age is reported without expiry enforcement',
                },
                ...(resultAvailable
                  ? {
                      composites: test.composites.map((composite) => ({
                        compositeIndex: composite.compositeIndex,
                        areaAcres: composite.areaAcres,
                        analytes: { ...composite.analytes },
                        ...(composite.location === undefined
                          ? {}
                          : { location: { ...composite.location } }),
                      })),
                      ...(nitrateCredit === null
                        ? {
                            nitrateCredit: {
                              available: false,
                              reason:
                                invalidatedAnalytes.includes('all') ||
                                invalidatedAnalytes.includes(
                                  'nitrateNitrogenPpm',
                                )
                                  ? 'sampling_conditions_invalidated_nitrate'
                                  : 'nitrate_not_measured_or_unavailable',
                            },
                          }
                        : {
                            nitrateCredit: {
                              available: true,
                              ...nitrateCredit,
                              activeGrowingConditions:
                                field.cropStand !== undefined,
                            },
                          }),
                      ...(idwSurface === undefined ? {} : { idwSurface }),
                    }
                  : {}),
                notMeasured: [
                  'buffer pH',
                  'calcium',
                  'magnesium',
                  'sodium',
                  'CEC',
                ],
                turnaroundLimitations:
                  'Turnaround starts on the sample date; shipping, receipt cutoffs, lab holidays, and seasonal closures are not modeled.',
              };
            });
            const hasCompletedTest = tests.some(
              (test) => test.status === 'complete',
            );
            const coarseEstimate = hasCompletedTest
              ? null
              : createSoilClassCoarseEstimate(field.soil.texture, state.clock);
            return {
              fieldId: field.id,
              status:
                tests.length === 0
                  ? 'untested'
                  : tests[tests.length - 1]?.status,
              soilClass: field.soilClass ?? null,
              soilClassYieldMultiplier: soilClassYieldMultiplier(
                field.soilClass,
              ),
              soilClassCeilingProvenance: soilClassYieldTableProvenance(),
              lime: (() => {
                const lastTest = latestAvailableSoilTest(
                  field.soilTests,
                  state.clock,
                );
                return {
                  status: field.lime?.status ?? 'none',
                  ...(field.lime?.spreaderId === undefined
                    ? {}
                    : { spreaderId: field.lime.spreaderId }),
                  ...limeStaleStatus({
                    status: field.lime?.status,
                    ...(field.lime?.appliedYearIndex === undefined
                      ? {}
                      : { appliedYearIndex: field.lime.appliedYearIndex }),
                    ...(field.lime?.appliedDay === undefined
                      ? {}
                      : { appliedDay: field.lime.appliedDay }),
                    ...(lastTest === undefined
                      ? {}
                      : {
                          lastSoilTestYearIndex: lastTest.availableAt.yearIndex,
                          lastSoilTestDay: lastTest.availableAt.day,
                        }),
                    clockYearIndex: state.clock.yearIndex,
                    clockDay: state.clock.day,
                  }),
                };
              })(),
              coarseEstimate,
              ...(coarseEstimate === null
                ? {}
                : {
                    limitation:
                      'This low-confidence texture prior is not a lab result; nitrate and ammonium are omitted, and the prior has no calibrated confidence interval.',
                  }),
              tests,
            };
          }),
        };
      },
    },
  },
  {
    order: 21,
    tool: {
      name: 'get_manure_applications',
      domain: 'observe',
      action: 'get_manure_applications',
      phase: '*',
      description:
        'Return retained manure application records; optionally filter by year_index.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedYear =
          input['yearIndex'] !== undefined
            ? input['yearIndex']
            : input['year_index'];
        if (
          requestedYear !== undefined &&
          (typeof requestedYear !== 'number' ||
            !Number.isSafeInteger(requestedYear) ||
            requestedYear < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'year_index',
              reason: 'year index must be a non-negative safe integer',
            },
          };
        }
        const applications =
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [];
        return {
          state,
          code: 'OK',
          data:
            typeof requestedYear === 'number'
              ? applications.filter(
                  (application) =>
                    application.appliedAt.yearIndex === requestedYear,
                )
              : applications,
        };
      },
    },
  },
  {
    order: 29,
    tool: {
      name: 'get_insurance_status',
      domain: 'observe',
      action: 'get_insurance',
      phase: '*',
      description:
        'Return the adjuster service descriptor, calibrated RMA deadlines, crop policies (including the projected 7-day hold), premium totals, decoded non-crop policies, active status and recorded claim counts. The adjuster is standing-neutral by design.',
      invoke: (state) => {
        const applications = state.programsState?.applications ?? [];
        const policies = (state.insurance?.policies ?? []).map((policy) => ({
          ...policy,
          holdActive:
            policy.claimReportedDay !== undefined &&
            policy.adjusterHoldUntilDay !== undefined &&
            state.clock.day < policy.adjusterHoldUntilDay,
          holdCleared:
            policy.claimReportedDay !== undefined &&
            policy.adjusterHoldUntilDay !== undefined &&
            state.clock.day >= policy.adjusterHoldUntilDay,
        }));
        const nonCropPolicies = applications
          .map((application) =>
            application.startsWith(NON_CROP_POLICY_PREFIX)
              ? decodeNonCropPolicy(application)
              : null,
          )
          .filter((policy) => policy !== null)
          .map((policy) => {
            const claims =
              state.programsState?.funds?.[
                `noncrop_claims_${policy.policyId}`
              ] ?? 0;
            const basePremiumCents = nonCropPremiumCents(
              policy.sumInsuredCents,
              policy.rate,
            );
            return {
              ...policy,
              active: policyActive(
                policy.renewalDay,
                state.clock.day,
                nonCropReEnrolledDay(applications, policy.policyId),
                {
                  yearIndex: state.clock.yearIndex,
                  lapsedYearIndex: nonCropLapsedYear(
                    applications,
                    policy.policyId,
                  ),
                  reEnrolledYearIndex: nonCropReEnrolledYear(
                    applications,
                    policy.policyId,
                  ),
                },
              ),
              claims,
              basePremiumCents,
              renewalPremiumCents: renewalPremiumCents(
                basePremiumCents,
                claims,
              ),
            };
          });
        return {
          state,
          code: 'OK',
          data: {
            adjusterService: INSURANCE_ADJUSTER_SERVICE,
            rmaDeadlines: RMA_INSURANCE_DEADLINES,
            policies,
            policyCount: policies.length,
            totalPremiumCents: policies.reduce(
              (total, policy) => total + policy.premiumCents,
              0,
            ),
            nonCropPolicies,
            nonCropPolicyCount: nonCropPolicies.length,
            coverageBasis: {
              policyCount: policies.length,
              coverageLadder: Object.keys(
                RMA_CROP_PROFILES.corn.producerPremiumCentsPerAcre,
              ).map(Number),
              quotes: Object.entries(RMA_CROP_PROFILES).map(
                ([cropId, profile]) => ({
                  cropId,
                  projectedPriceCentsPerBu: profile.projectedPriceCentsPerBu,
                  harvestPriceCentsPerBu: profile.harvestPriceCentsPerBu,
                  aphBuPerAcre: profile.aphBuPerAcre,
                  premiumCentsPerAcreByCoverage:
                    profile.producerPremiumCentsPerAcre,
                  guaranteeBuPerAcreByCoverage: Object.fromEntries(
                    Object.keys(profile.producerPremiumCentsPerAcre).map(
                      (level) => [
                        level,
                        profile.aphBuPerAcre * (Number(level) / 100),
                      ],
                    ),
                  ),
                }),
              ),
              note: 'APH uses the retained harvest history (up to 10 years) when at least four prior yields exist; otherwise the catalog crop profile constant.',
              policies: policies.map((policy) => {
                const cropId = policy.cropId ?? 'corn';
                const calibrated = Object.hasOwn(RMA_CROP_PROFILES, cropId)
                  ? RMA_CROP_PROFILES[cropId as keyof typeof RMA_CROP_PROFILES]
                  : undefined;
                const history = harvestYieldsBefore(
                  state,
                  cropId,
                  state.clock.yearIndex,
                );
                const historyYears = policy.aphHistoryYears ?? history.length;
                return {
                  policyId: policy.policyId,
                  cropId,
                  coverageLevelPct: Math.round(policy.coverageLevel * 100),
                  guaranteeBuPerAcre: policy.aph * policy.coverageLevel,
                  aph: policy.aph,
                  // Provenance comes from the policy itself: an APH backed by
                  // harvest history is not the RMA profile default.
                  aphSource:
                    historyYears > 0
                      ? 'harvest_history'
                      : calibrated === undefined
                        ? 'policy_term'
                        : 'rma_profile',
                  aphHistoryYears: historyYears,
                  aphHistory: history,
                  subsidyPct: policy.subsidyPct,
                  subsidySource: 'policy_term',
                  premiumRateSource:
                    calibrated === undefined
                      ? 'policy_term'
                      : 'rma_catalog_premium',
                };
              }),
            },
          },
        };
      },
    },
  },
  {
    order: 30,
    tool: {
      name: 'get_programs',
      domain: 'observe',
      action: 'get_programs',
      phase: '*',
      description:
        'Return program applications and funds plus a derived readout: FSA eligibility, filed acreage, payment, dated deadlines and enabling tools, and the calibrated CRP contract term and payment month.',
      invoke: (state) => {
        const applications = state.programsState?.applications ?? [];
        const fsaYearIndex = fsaProgramYearIndexFor(
          state.clock.yearIndex,
          state.clock.day,
        );
        const electionCrops = Array.from(
          new Set(
            applications
              .filter((entry) => entry.startsWith('arc_plc:'))
              .map((entry) => {
                const crop = entry.split(':')[2];
                return typeof crop === 'string' ? fsaCropKey(crop) : crop;
              })
              .filter(
                (crop): crop is string =>
                  typeof crop === 'string' && crop.length > 0,
              ),
          ),
        ).sort();
        const fsaPrograms = electionCrops.map((crop) => {
          const eligibility = fsaEligibilityForState(state, crop, fsaYearIndex);
          const payment = fsaPaymentReadout(state, { crop });
          return {
            programId: 'arc_plc',
            crop,
            eligible: eligibility.eligible && payment.documentsComplete,
            eligibilityReasons: [
              ...eligibility.reasons,
              ...(payment.documentsComplete
                ? []
                : ['MISSING_PROGRAM_DOCUMENTS']),
            ],
            baseAcres: state.programs.baseAcres[crop] ?? 0,
            filedAcreage: filedAcreageFor(applications, fsaYearIndex, crop),
            payment,
            deadlines: [
              {
                id: 'fsa_election',
                dueDay: fsaElectionDeadlineFor(state.clock.day),
                enablingTool: 'apply_grant',
              },
              {
                id: 'fsa_acreage_report',
                dueDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                enablingTool: 'file_acreage_report',
              },
              {
                id: 'fsa_payment',
                dueDay: FSA_PAYMENT_DAY,
                enablingTool: 'close_program_documents',
              },
            ],
            signupWindow: {
              startDay: FSA_CALIBRATED_RULES.signupStartDay,
              endDay: FSA_CALIBRATED_RULES.signupEndDay,
              open: fsaSignupOpen(state.clock.day),
            },
            enablingTools: [
              'apply_grant',
              'file_acreage_report',
              'close_program_documents',
            ],
          };
        });
        const crpParcels = applications
          .filter((entry) => entry.startsWith('crp:'))
          .map((entry) => entry.slice('crp:'.length));
        const eligibleCrops = Object.keys(state.programs.baseAcres)
          .filter((crop) => (state.programs.baseAcres[crop] ?? 0) > 0)
          .sort();
        return {
          state,
          code: 'OK',
          data: {
            ...(state.programsState ?? { applications: [], funds: {} }),
            baseAcres: state.programs.baseAcres,
            aph: state.programs.aph,
            eligibleCrops,
            programs: [
              ...fsaPrograms,
              ...(crpParcels.length > 0
                ? [
                    {
                      programId: 'crp',
                      parcels: crpParcels,
                      contractLengthYears: {
                        min: CALIBRATED_PROGRAMS.crp.minContractYears,
                        max: CALIBRATED_PROGRAMS.crp.maxContractYears,
                      },
                      paymentMonth: CALIBRATED_PROGRAMS.crp.paymentMonth,
                      paymentDay: crpPaymentDay(),
                      annualCapCents: CALIBRATED_PROGRAMS.crp.annualCapCents,
                      deadlines: [
                        {
                          id: 'crp_rental',
                          dueDay: crpPaymentDay(),
                          enablingTool: 'get_programs',
                        },
                      ],
                      enablingTool: 'enroll_crp',
                    },
                  ]
                : []),
            ],
          },
        };
      },
    },
  },
  {
    order: 55,
    tool: {
      name: 'get_standing',
      domain: 'observe',
      action: 'get_standing',
      phase: '*',
      description:
        'Return counterparty standing: the farm credit band, the advisor standing band and weighting of every advice source, and the per-counterparty reputation records.',
      invoke: (state) => {
        const standing = standingRating({
          cashCents: state.finance.cashCents,
          debtCents: state.finance.debtCents,
          operatingLineCents: state.finance.operatingLineCents,
        });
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
          state,
          code: 'OK',
          data: {
            standing: standing.standing,
            creditStanding: standing.standing,
            cashCents: standing.cashCents,
            debtCents: standing.debtCents,
            operatingLineCents: standing.operatingLineCents,
            advisorStandings,
            standingEffect: 'advice-error-band',
            reputation: reputationReport(state),
            community: communityReport(state),
          },
        };
      },
    },
  },
  {
    order: 56,
    tool: {
      name: 'get_safety_status',
      domain: 'observe',
      action: 'get_safety',
      phase: '*',
      description:
        'Return required safety certifications, worker certification coverage, the safety incident count and the most recent safety/regulatory notices.',
      invoke: (state, _args, context) => {
        const safety = state.safety as
          | { readonly incidents: number }
          | undefined;
        const ppe = ppeStatus(state);
        const ppeStock = ppe.lines.reduce(
          (total, line) => total + line.quantity,
          0,
        );
        const ppeFactor = ppe.factor;
        const todayWeather = weatherForRunDay({
          seed: context?.seed ?? state.runConfig?.weatherSeed ?? 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        const temperatureC = todayWeather.tMaxC;
        const humidityPct = todayWeather.relativeHumidityPct;
        return {
          state,
          code: 'OK',
          data: {
            hazards: safety?.incidents ?? 0,
            ppeStock,
            ppe,
            heatFactor: heatInjuryFactor(temperatureC, humidityPct),
            strainExposure: (state.labour?.workers ?? []).map((worker) =>
              workerStrainExposure(
                state,
                worker.id,
                temperatureC,
                ppeFactor,
                humidityPct,
              ),
            ),
            enablingTool: 'buy_ppe',
            requiredCertifications: [...SAFETY_CERTIFICATIONS],
            workers: (state.labour?.workers ?? []).map((worker) => ({
              id: worker.id,
              role: worker.role,
              certifications: SAFETY_CERTIFICATIONS.filter((certification) =>
                (worker.certifications ?? []).includes(certification),
              ),
            })),
            recentNotices: state.notices
              .filter(
                (notice) =>
                  notice.code === 'SAFETY_INCIDENT' ||
                  notice.code === 'ROAD_RESTRICTED' ||
                  notice.code === 'LABEL_VIOLATION' ||
                  notice.code === 'REGULATORY_BLOCK',
              )
              .slice(-5),
          },
        };
      },
    },
  },
  {
    order: 58,
    tool: {
      name: 'get_wellbeing_status',
      domain: 'observe',
      action: 'get_wellbeing',
      phase: '*',
      description:
        'Return operator workload status: fatigue, stress, sleep debt and recommended rest.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: ownerStatusPayload({
          wellbeing: state.extendedSystems?.wellbeing,
        }),
      }),
    },
  },
  {
    order: 60,
    tool: {
      name: 'get_info_network',
      domain: 'observe',
      action: 'get_info_network',
      phase: '*',
      description:
        'Return information network status, including sensors, subscriptions, scouting, trials, the marketing plan and forecast calibration state.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: informationNetworkSnapshot(state),
      }),
    },
  },
  {
    order: 61,
    tool: {
      name: 'get_coop_status',
      domain: 'observe',
      action: 'get_coop',
      phase: '*',
      description:
        'Return co-op equity, membership shares, patronage and capital-call status with the NAV haircut applied.',
      invoke: (state) => {
        const coop = state.extendedSystems?.coop;
        // A non-member has no co-op economics: say so instead of publishing
        // OK zeros that read like a real zero-balance membership.
        if (coop === undefined) {
          return {
            state,
            code: 'OK',
            data: {
              member: false,
              reason: 'farm holds no co-op membership',
              enablingTool: 'join_coop',
            },
          };
        }
        const equityCents = coop.equityCents ?? 0;
        return {
          state,
          code: 'OK',
          data: {
            member: true,
            equityCents,
            equityValueCents: coopEquityValueCents(
              equityCents,
              COOP_EQUITY_HAIRCUT_PCT,
            ),
            haircutPct: COOP_EQUITY_HAIRCUT_PCT,
            membershipShares: coop.membershipShares ?? 0,
            cashPatronageCents: coop.cashPatronageCents ?? 0,
            capitalCallCents: coop.capitalCallCents ?? 0,
            lastPatronageYearIndex: coop.lastPatronageYearIndex,
          },
        };
      },
    },
  },
  {
    order: 65,
    tool: {
      name: 'get_soybean_nitrogen_guidance',
      domain: 'observe',
      action: 'get_soybean_nitrogen_guidance',
      phase: '*',
      description:
        'Return provisional Plan 04 guidance that soybeans normally need no N; exceptional needs and other nutrient recommendations are not modeled.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: soybeanNitrogenGuidance(),
      }),
    },
  },
  {
    order: 70,
    tool: {
      name: 'get_variety_ranking',
      domain: 'observe',
      action: 'get_variety_ranking',
      phase: '*',
      description:
        'Rank registered and catalog seed varieties for a crop by maturity and frost risk. Remaining GDD and frost risk default to the current day; optional fieldId applies its soil-class yield multiplier, while supplied remainingGdd/frostRisk override those assumptions.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const cropId = stringArgAny(input, 'crop', 'cropId', 'crop_id');
        const remainingGddProvided = input['remainingGdd'] !== undefined;
        const frostRiskProvided = input['frostRisk'] !== undefined;
        const remainingGdd = numberArg(input, 'remainingGdd', NaN);
        const frostRisk = numberArg(input, 'frostRisk', NaN);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (cropId.length === 0) {
          return { state, code: 'VALIDATION_ERROR', data: { cropId } };
        }
        if (
          (remainingGddProvided &&
            (!Number.isFinite(remainingGdd) || remainingGdd < 0)) ||
          (frostRiskProvided &&
            (!Number.isFinite(frostRisk) || frostRisk < 0 || frostRisk > 1))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              ...(remainingGddProvided ? { remainingGdd } : {}),
              ...(frostRiskProvided ? { frostRisk } : {}),
              reason:
                'remainingGdd must be non-negative and frostRisk must be between 0 and 1',
            },
          };
        }
        const field =
          fieldId.length === 0
            ? undefined
            : state.fields.find((candidate) => candidate.id === fieldId);
        if (fieldId.length > 0 && field === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { fieldId, entityType: 'field' },
          };
        }
        try {
          const fieldOptions =
            field === undefined
              ? undefined
              : {
                  fieldId: field.id,
                  profile: fieldWeatherProfileForField(field),
                  ...(state.climate === undefined
                    ? {}
                    : { climate: state.climate }),
                  yearIndex: state.clock.yearIndex,
                };
          const ranked = rankVarietiesCanonical({
            cropId,
            ...(context?.catalog?.varieties === undefined
              ? {}
              : { catalog: context.catalog.varieties }),
            seed: context?.seed ?? 'farmbench',
            day: state.clock.day,
            ...(fieldOptions === undefined ? {} : { field: fieldOptions }),
            ...(remainingGddProvided
              ? { remainingSeasonGdd: remainingGdd }
              : {}),
            ...(frostRiskProvided ? { frostRisk } : {}),
          });
          const soilMultiplier = soilClassYieldMultiplier(field?.soilClass);
          const ranking = ranked.map((choice) => ({
            ...choice,
            expectedYieldFactor:
              Math.round(choice.expectedYieldFactor * soilMultiplier * 1000) /
              1000,
          }));
          if (ranking.length === 0) {
            return {
              state,
              code: 'UNKNOWN_CROP',
              data: { cropId, reason: 'no registered varieties' },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              cropId,
              ranking,
              assumptions: {
                remainingGdd: remainingGddProvided
                  ? remainingGdd
                  : remainingSeasonGddForDay(state.clock.day),
                frostRisk: frostRiskProvided
                  ? frostRisk
                  : seededFrostRiskForDay(
                      context?.seed ?? 'farmbench',
                      state.clock.day,
                      fieldOptions,
                    ),
                ...(field === undefined
                  ? {}
                  : {
                      fieldId: field.id,
                      soilClass: field.soilClass ?? null,
                    }),
                soilClassYieldMultiplier: soilMultiplier,
                catalogVarietiesIncluded:
                  (context?.catalog?.varieties?.varieties.length ?? 0) > 0,
              },
            },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 71,
    tool: {
      name: 'get_owner_status',
      domain: 'observe',
      action: 'get_owner',
      phase: '*',
      description: 'Return current operator workload status.',
      invoke: (state) => ({
        state,
        code: 'OK' as const,
        data: ownerStatusPayload({
          wellbeing: state.extendedSystems?.wellbeing,
        }),
      }),
    },
  },
  {
    order: 71,
    tool: {
      name: 'get_market_offers',
      domain: 'observe',
      action: 'get_market_offers',
      phase: '*',
      description:
        'Return spot/forward prices and buyer delivery slots by crop.',
      invoke: (state, _args, context) => {
        const market = state.market ?? createMarketState();
        const forwardOffers = (context?.catalog?.crops.crops ?? [])
          .filter(
            (crop) =>
              crop.base_price !== null && crop.base_price.unit !== 'acre',
          )
          .map((crop) => {
            const base = crop.base_price;
            if (base === null) {
              throw new TypeError(`crop ${crop.id} is missing a base price`);
            }
            const spotPriceCents =
              marketPrice(market, marketCrop(crop.id)) || base.amount_cents;
            const channels = (context?.catalog?.markets.channels ?? []).filter(
              (channel) =>
                channel.channel_type !== 'direct' &&
                (channel.crop_ids.includes(crop.id) ||
                  channel.crop_ids.includes('*')),
            );
            return {
              crop: crop.id,
              unit: base.unit,
              spotPriceCents,
              forwardPriceCents: forwardOfferPriceCents(spotPriceCents),
              buyers: channels.map((channel) => channel.id),
              deliverySlotsByBuyer: Object.fromEntries(
                channels.map((channel) => [channel.id, channel.delivery_slots]),
              ),
            };
          });
        return {
          state,
          code: 'OK',
          data: {
            ...market,
            forwardOffers,
            // Specialty contract documentation rows: the paperwork a
            // premium programme pays for (seed SKU, isolation, cleanout,
            // sampling, malting spec).
            specialtyContractDocs: SPECIALTY_CONTRACT_DOC_ROWS,
          },
        };
      },
    },
  },
  {
    order: 76,
    tool: {
      name: 'get_tax_status',
      domain: 'observe',
      action: 'get_tax',
      phase: '*',
      description: 'Return tax status.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rateBps = numberArg(input, 'rateBps', 2000);
        const readout =
          rateBps === 2000
            ? stateDerivedTaxPosition(state)
            : stateDerivedTaxPosition(state, rateBps);
        return { state, code: 'OK', data: readout };
      },
    },
  },
];
