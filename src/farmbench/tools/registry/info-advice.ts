/** Defines the priced advice tool, including lag, subscriptions and fidelity. */

import { uniform } from '../../core/rng.ts';
import {
  advisorAdvice,
  advisorStandingReport,
  standingRating,
} from '../../engine/advisories.ts';
import {
  dealerEquipmentRecommendation,
  dealerFarmNeedsFor,
  equipmentAdvicePrecisionFromNoise,
} from '../../engine/equipment-advice.ts';
import {
  adjustedRiskRate,
  adviceDirectionSign,
  adviceObservation,
  adviceQualityMultiplier,
  adviceSource,
  knowledgeFlagsForSourceKind,
  MIN_ADVICE_ERROR_BAND_MULTIPLIER,
  PUBLISHED_ADVICE_SOURCES,
} from '../../engine/info-network.ts';
import {
  marketSensorMultiplier,
  weatherSensorMultiplier,
} from '../../engine/info-sensors.ts';
import {
  type AdviceRead,
  activeAdviceReads,
  addInfoDays,
  adviceAlerts,
  adviceReadId,
  type InfoDate,
  type InfoEconomyExtension,
  infoNotExpired,
  offsetInfoDays,
  recordAdviceRead,
} from '../../engine/info-state.ts';
import {
  adviceSubscriptionMultiplier,
  advisedLagDays,
  advisedVisitCostCents,
  isSourceCoveredBySubscription,
  SUBSCRIPTION_CATALOG,
} from '../../engine/info-subscriptions.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  ADVICE_COLD_TRIGGER_C,
  ADVICE_HEAT_TRIGGER_C,
  ADVICE_OWNER_HOURS_PER_DAY,
  ADVICE_SALE_PRICE_CAP_BPS,
  ADVICE_SALE_PRICE_CAP_MAX_BPS,
  ADVICE_TOPICS,
  adviceOwnerHoursToday,
  adviceRequestKey,
  adviceSaleDecision,
  adviceSalePriceCapBps,
  adviceTopicTruth,
  chargeAdviceHours,
  deliverDueAdvice,
  isAdviceTopic,
  isAdvisoryOnlyAdviceTopic,
  isPriceDecisionAdviceTopic,
  isWeatherAdviceTopic,
  MAX_ADVICE_DEDUPE_KEYS,
  MAX_PENDING_ADVICE,
  makePendingAdviceRequest,
  resetAdviceVisitsForYear,
  WEATHER_ADVICE_TOPICS,
  type WeatherAdviceTopic,
} from '../../engine/market-advice.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import { frostBufferC } from '../../engine/protected-cultivation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  frostHarvestGate,
  frostPocketOffsetForProfile,
  tightenForecastInterval,
  type WeatherForecast,
  weatherForField,
} from '../../engine/weather.ts';
import { workWindowGate } from '../../engine/work-windows.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Information, advice, and read-only diagnostics]]
/** Published number of days an advice read stays current after purchase. */
export const ADVICE_FRESHNESS_DAYS = 3;

export { ADVICE_COLD_TRIGGER_C, ADVICE_HEAT_TRIGGER_C };

/** Engine-derived weather truth plus topic-specific published fields. */
interface WeatherAdviceGround {
  readonly truth: number;
  readonly forecast?: WeatherForecast;
  readonly topicData: Record<string, unknown>;
}

/**
 * Derives weather-topic truth from seeded weather and cached work windows.
 * Purpose: the paid weather source reports a real forecast/index/alert rather
 * than a masked cash balance. Owner: this tool; sync: forecast fields mirror
 * `get_weather_forecast` so a subscriber's band is comparable to the free read.
 */
function weatherAdviceGround(
  state: FarmState,
  seed: string,
  topic: WeatherAdviceTopic,
  adviceField: FarmState['fields'][number] | undefined,
): WeatherAdviceGround {
  const day = state.clock.day;
  const fieldOptions =
    adviceField === undefined
      ? undefined
      : {
          fieldId: adviceField.id,
          profile: fieldWeatherProfileForField(adviceField),
          ...(state.climate === undefined ? {} : { climate: state.climate }),
          yearIndex: state.clock.yearIndex,
        };
  if (topic === 'storm') {
    const gate = workWindowGate(state, 'outdoor');
    const storm = gate.code === 'LIGHTNING_WINDOW';
    return {
      truth: storm ? 1 : 0,
      topicData: {
        storm,
        workWindowCode: gate.code,
        enablingTool: gate.enablingTool,
      },
    };
  }
  if (topic === 'heat') {
    return {
      truth:
        adviceField === undefined
          ? dailyWeather(seed, day).tMaxC
          : weatherForField({
              seed,
              ...(state.climate === undefined
                ? {}
                : { climate: state.climate }),
              yearIndex: state.clock.yearIndex,
              day,
              fieldId: adviceField.id,
              profile: fieldWeatherProfileForField(adviceField),
            }).tMaxC,
      topicData: {},
    };
  }
  const targetDay = Math.min(365, day + 1);
  const forecast = forecastWeatherWithConfidence(
    seed,
    targetDay,
    targetDay - day,
    day,
    fieldOptions,
  );
  const minTempC = forecast.point.tMinC;
  if (topic === 'frost') {
    const cropId = adviceField?.cropStand?.cropId ?? '';
    const gate = frostHarvestGate({ cropId, forecastMinC: minTempC });
    return {
      truth: minTempC,
      forecast,
      topicData: {
        frostGate: gate.gated,
        frostRequiresOverride: gate.requiresOverride,
        frostQualityRisk: gate.qualityRisk,
        cropId,
      },
    };
  }
  if (topic === 'cold') {
    return {
      truth: minTempC,
      forecast,
      topicData: {
        coldIndex: minTempC,
        coldThresholdC: ADVICE_COLD_TRIGGER_C,
        coldRisk: minTempC <= ADVICE_COLD_TRIGGER_C ? 0.4 : 0,
      },
    };
  }
  return {
    truth: minTempC,
    forecast,
    topicData: {
      coldIndex: minTempC,
      coldThresholdC: ADVICE_COLD_TRIGGER_C,
    },
  };
}

const PUBLISHED_ADVICE_TOPIC_DATA_KEYS = [
  'storm',
  'workWindowCode',
  'enablingTool',
  'frostGate',
  'frostRequiresOverride',
  'frostQualityRisk',
  'cropId',
  'coldIndex',
  'coldThresholdC',
  'coldRisk',
] as const;

const PUBLISHED_FROST_QUALITY_RISKS = [0, 0.15, 0.4] as const;

/** Numeric topic-data keys that carry real values rather than a risk enum. */
const PUBLISHED_NUMERIC_TOPIC_DATA_KEYS = new Set([
  'coldIndex',
  'coldThresholdC',
]);

function sanitizedAdviceTopicData(
  topicData: Record<string, unknown>,
): Record<string, unknown> {
  const published: Record<string, unknown> = {};
  for (const key of PUBLISHED_ADVICE_TOPIC_DATA_KEYS) {
    const value = topicData[key];
    if (value === undefined) continue;
    if (typeof value === 'number') {
      if (PUBLISHED_NUMERIC_TOPIC_DATA_KEYS.has(key)) {
        if (!Number.isFinite(value)) continue;
      } else if (
        !(PUBLISHED_FROST_QUALITY_RISKS as readonly number[]).includes(value)
      ) {
        continue;
      }
    }
    published[key] = value;
  }
  return published;
}

/** Field-scoped offsets that make the published frostGate match the harvest gate. */
interface PublishedFrostContext {
  readonly cropId: string;
  readonly pocketOffsetC: number;
  readonly protectedBufferC: number;
}

/**
 * Builds the provisional (immediate) weather readout from the noisy reported
 * observation, never from the raw engine truth. The concealed truth stays
 * inside the delivered signal and its gate.
 */
function publishedWeatherTopicData(
  topic: WeatherAdviceTopic,
  ground: WeatherAdviceGround | null,
  reported: number,
  errorBand: number,
  frostContext: PublishedFrostContext | undefined,
): Record<string, unknown> {
  if (ground === null) return {};
  // The categorical storm truth must not ride on the provisional read; it is
  // delivered only on the paid signal that the work-order gate consumes.
  if (topic === 'storm' || topic === 'heat') return {};
  if (topic === 'frost') {
    const cropId =
      frostContext?.cropId ??
      (typeof ground.topicData['cropId'] === 'string'
        ? ground.topicData['cropId']
        : '');
    const gate = frostHarvestGate({
      cropId,
      // Mirrors registry-work-orders.ts: field pocket offset and the published
      // error band make the provisional verdict equal the harvest refusal.
      forecastMinC:
        reported + (frostContext?.pocketOffsetC ?? 0) - Math.max(0, errorBand),
      ...(frostContext === undefined
        ? {}
        : { protectedBufferC: frostContext.protectedBufferC }),
    });
    return sanitizedAdviceTopicData({
      frostGate: gate.gated,
      frostRequiresOverride: gate.requiresOverride,
      frostQualityRisk: gate.qualityRisk,
      cropId,
    });
  }
  return sanitizedAdviceTopicData({
    coldIndex: reported,
    coldThresholdC: ADVICE_COLD_TRIGGER_C,
    ...(topic === 'cold'
      ? { coldRisk: reported <= ADVICE_COLD_TRIGGER_C ? 0.4 : 0 }
      : {}),
  });
}

/**
 * Perturbs a published forecast for the paid read: the raw point forecast is
 * the concealed truth for weather/cold/frost, so its reported centre is
 * replaced by the noisy observation and the minimum-temperature band is
 * recentred on that reported value.
 */
function publishedForecast(
  forecast: WeatherForecast,
  fidelity: number,
  reported: number,
): WeatherForecast {
  const scale = Math.max(0, Math.min(1, fidelity));
  const tighten = (interval: Parameters<typeof tightenForecastInterval>[0]) =>
    tightenForecastInterval(interval, scale);
  const tightenBounded = (
    interval: Parameters<typeof tightenForecastInterval>[0],
  ) => tightenForecastInterval(interval, scale, 0);
  const interval = forecast.confidence.tMinC;
  const half = ((interval.p90 - interval.p10) / 2) * scale;
  const round1 = (value: number) => Math.round(value * 10) / 10;
  const p10 = Math.min(reported, round1(reported - half));
  const p90 = Math.max(reported, round1(reported + half));
  return {
    ...forecast,
    point: { ...forecast.point, tMinC: reported },
    confidence: {
      tMinC: {
        ...(interval.variable === undefined
          ? {}
          : { variable: interval.variable }),
        p10,
        p50: reported,
        p90,
      },
      tMaxC: tighten(forecast.confidence.tMaxC),
      precipMm: tightenBounded(forecast.confidence.precipMm),
      et0Mm: tightenBounded(forecast.confidence.et0Mm),
      solarMj: tightenBounded(forecast.confidence.solarMj),
      windMs: tightenBounded(forecast.confidence.windMs),
      relativeHumidityPct: tightenBounded(
        forecast.confidence.relativeHumidityPct,
      ),
      windDirectionDeg: forecast.confidence.windDirectionDeg,
    },
  };
}

/** Returns a retained advice read that is past its published expiry. */
function staleRead(
  info: InfoEconomyExtension,
  readId: string,
  current: InfoDate,
): AdviceRead | undefined {
  if (readId.length === 0) return undefined;
  const read = info.adviceReads?.find((entry) => entry.id === readId);
  if (read === undefined) return undefined;
  return infoNotExpired(
    {
      expiresYearIndex: read.expiresAt.yearIndex,
      expiresDay: read.expiresAt.day,
    },
    current,
  )
    ? undefined
    : read;
}

// @lat: [[information-programs#Information, programs, and insurance#Advice and rumours]]
/** Shared info advice tool entries constant used across info advice calculations. */
export const infoAdviceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 54,
    tool: {
      name: 'get_advice',
      domain: 'observe',
      action: 'get_advice',
      phase: '*',
      // A paid read charges cash and owner time despite its `get_` name.
      readOnly: false,
      // Explicit so the advertised stale-read aliases match the handler; the
      // shared fallback table omits `adviceReadId`/`read_id`.
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          adviceReadId: { type: 'string' },
          read_id: { type: 'string' },
          signalRef: { type: 'string' },
          source: { type: 'string' },
          sourceId: { type: 'string' },
          source_id: { type: 'string' },
          topic: { type: 'string' },
          crop_id: { type: 'string' },
          cropId: { type: 'string' },
          crop: { type: 'string' },
          field_id: { type: 'string' },
          fieldId: { type: 'string' },
          herd_id: { type: 'string' },
          lot_id: { type: 'string' },
          machine_id: { type: 'string' },
          order_id: { type: 'string' },
          worker_id: { type: 'string' },
          work_order_id: { type: 'string' },
          yearIndex: { type: 'number' },
          fromDay: { type: 'number' },
          toDay: { type: 'number' },
        },
      },
      description:
        "Return free farm-status guidance, or buy a source-specific read with source/sourceId. Paid reads cost cash and owner time, stage a signal delivered after the published lag, and carry a noisy observation whose precision improves with sensors, subscriptions and the source advisor's earned reputation standing: an advisor with a weaker reputation publishes a wider error band (standingEffect=advice-error-band) and a more cautious bounded price adjustment. Snapshot-backed signals expose truthObservedAt separately from delivery observedAt; price signals preserve request-day market truth. An active market_news subscription waives the analyst visit fee (state-derived, never caller-set). Buying advice is standing-neutral: it never moves buyer or counterparty reputation; topic=buyer_reputation is an informational read only (advisory, reports an existing standing band as counterpartyStanding without mutating it) and use get_market_standing to act on it. Supported topics: price, yield, basis, hta, supply_shock, buyer_reputation, weather, heat, cold, storm, frost, equipment; advisory-only topics (yield, buyer_reputation) charge owner time only and no cash fee. A supply_shock signal is a price-decision read consumed by sell_spot inside the same bounded capBps band as price. topic=equipment on the dealer returns a persisted new/used recommendation consumed by buy_machine through adviceReadId; recommendation.confidence is accuracy × observation precision × (1 - bias) and newOrUsed draws new with probability equal to the published seller-conflict bias. Unsupported topics are rejected before any charge. Weather topics return a seeded forecast/index/alert with a fidelity-scaled band. Identical source/topic reads on one crop-year day are deduped for every topic, including weather and equipment; a zero-cost read is not blocked by negative cash. Pass signalRef to read a delivered signal or adviceReadId to read back an active retained read without a fresh charge (expired reads return STALE_ADVICE; unknown ids return UNKNOWN_ID). The immediate observation is a provisional same-day read (decisionUsable=false); only the delayed signal delivered at dueAt is decision-usable, and a fresh price signal can move a sell_spot quote only inside the published per-source capBps band (at least ADVICE_SALE_PRICE_CAP_BPS), damped by the observation precision. Delivered signals publish distinct expiresAt (read clock) and signalExpiry (decision clock), the server-owned capBps and source accuracy, and a standingEffect of advice-error-band; every weather read (paid or free) stages a decision-usable signal delivered at dueAt: `storm` and `frost` gate field work and harvest while the signal is current, `heat` refuses harvest/spray/plant at or above ADVICE_HEAT_TRIGGER_C, and `cold` refuses frost-tender harvest at or below ADVICE_COLD_TRIGGER_C; pass field_id to scope the published frostGate to that field's crop, pocket offset and protected buffer, and `heatRisk` is disclosed for context. Any supplied key the handler does not read is echoed in `ignoredArgs`. Basis and HTA signals can be consumed by contract rails through adviceBasisLockDecision and adviceHtaDecision, never from a caller-supplied price. Crop-scoped topics (price, basis, hta, supply_shock) accept crop_id (aliases cropId or crop); the default is corn.",
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const sourceId = stringArgAny(input, 'source', 'sourceId', 'source_id');
        const topic = stringArgAny(input, 'topic') || 'price';
        const requestedCrop = stringArgAny(input, 'crop_id', 'cropId', 'crop');
        const requestedFieldId = stringArgAny(input, 'field_id', 'fieldId');
        const signalRef = stringArgAny(input, 'signalRef');
        const readRef = stringArgAny(input, 'adviceReadId', 'read_id');
        const readArgKeys = new Set([
          'action',
          'adviceReadId',
          'read_id',
          'signalRef',
          'source',
          'sourceId',
          'source_id',
          'topic',
          'crop_id',
          'cropId',
          'crop',
          'field_id',
          'fieldId',
        ]);
        const ignoredEntries = Object.entries(input).filter(
          ([key]) => !readArgKeys.has(key),
        );
        const ignoredEcho =
          ignoredEntries.length === 0
            ? {}
            : { ignoredArgs: Object.fromEntries(ignoredEntries) };
        const info = (state.extendedSystems?.infoNetwork ?? {
          rumours: 0,
        }) as NonNullable<
          NonNullable<FarmState['extendedSystems']>['infoNetwork']
        > &
          InfoEconomyExtension;
        const current = {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        const expired = staleRead(info, readRef, current);
        if (expired !== undefined) {
          return {
            state,
            code: 'STALE_ADVICE',
            data: {
              adviceReadId: expired.id,
              expiresAt: expired.expiresAt,
              enablingTool: 'get_advice',
            },
          };
        }
        if (readRef.length > 0) {
          const retained = (info.adviceReads ?? []).find(
            (entry) => entry.id === readRef,
          );
          if (retained === undefined) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: {
                adviceReadId: readRef,
                reason: 'no retained advice read with that id',
                enablingTool: 'get_advice',
              },
            };
          }
          const terms = adviceSource(retained.sourceId);
          return {
            state,
            code: 'OK',
            data: {
              sourceId: retained.sourceId,
              kind: terms.kind,
              topic: retained.topic,
              adviceReadId: retained.id,
              observedAt: retained.observedAt,
              expiresAt: retained.expiresAt,
              freshnessDays: ADVICE_FRESHNESS_DAYS,
              value: retained.value,
              errorBand: retained.errorBand,
              accuracy: terms.accuracy,
              bias: terms.bias,
              conflictOfInterest: terms.sellsRecommendation,
              costCents: 0,
              ownerHours: 0,
              retainedRead: true,
              decisionUsable: false,
              standingEffect: 'advice-error-band',
              capBps: adviceSalePriceCapBps(retained.sourceId),
              advisoryOnly: !isPriceDecisionAdviceTopic(retained.topic),
              ...ignoredEcho,
              ...(retained.recommendation === undefined
                ? {}
                : {
                    recommendation: retained.recommendation,
                    enablingTool: 'buy_machine',
                  }),
            },
          };
        }
        if (signalRef.length > 0) {
          const resolution = adviceSaleDecision(state, signalRef, current);
          if (!resolution.ok) {
            // A reference that is still in flight is not a typo: name the
            // delivery day and the tool that reads it so the agent can wait
            // instead of guessing.
            const queued = [
              ...(info.pendingAdviceRequests ?? []),
              ...(info.weatherSignalRequests ?? []),
            ].find((request) => request.signalRef === signalRef);
            return {
              state,
              code: resolution.code,
              data: {
                signalRef,
                reason: resolution.reason,
                ...(queued === undefined
                  ? {}
                  : {
                      sourceId: queued.sourceId,
                      topic: queued.topic,
                      requestedAt: queued.requestedAt,
                      dueAt: queued.dueAt,
                      pending: true,
                      enablingTool: 'get_advice',
                    }),
              },
            };
          }
          const signal = resolution.signal;
          return {
            state,
            code: 'OK',
            data: {
              sourceId: signal.sourceId,
              topic: signal.topic,
              signalRef: signal.signalRef,
              value: signal.observation.value,
              errorBand: signal.observation.errorBand,
              ...(signal.truthObservedAt === undefined
                ? {}
                : { truthObservedAt: signal.truthObservedAt }),
              observedAt: signal.observedAt,
              expiresAt: signal.expiresAt ?? {
                yearIndex: signal.expiresYearIndex,
                day: signal.expiresDay,
              },
              signalExpiry: signal.signalExpiry ?? {
                yearIndex: signal.expiresYearIndex,
                day: signal.expiresDay,
              },
              capBps: Math.min(
                ADVICE_SALE_PRICE_CAP_MAX_BPS,
                Math.max(0, signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS),
              ),
              accuracy: signal.accuracy ?? signal.observation.accuracy,
              standingEffect: 'advice-error-band',
              advisoryOnly: !isPriceDecisionAdviceTopic(signal.topic),
              ...ignoredEcho,
              ...(signal.advisorStanding === undefined
                ? {}
                : { advisorStanding: signal.advisorStanding }),
              ...(signal.advisorStandingScore === undefined
                ? {}
                : { advisorStandingScore: signal.advisorStandingScore }),
              ...(signal.advisorStandingWeight === undefined
                ? {}
                : { appliedWeighting: signal.advisorStandingWeight }),
              ...(signal.counterpartyStanding === undefined
                ? {}
                : { counterpartyStanding: signal.counterpartyStanding }),
            },
          };
        }
        const marketTopic = isAdviceTopic(topic);
        const equipmentTopic = topic === 'equipment';
        if (!marketTopic && !isWeatherAdviceTopic(topic) && !equipmentTopic) {
          return {
            state,
            code: 'INVALID_TOPIC',
            data: {
              sourceId,
              topic,
              supported: [
                ...ADVICE_TOPICS,
                ...WEATHER_ADVICE_TOPICS,
                'equipment',
              ],
            },
          };
        }
        const requestedField =
          requestedFieldId.length > 0
            ? state.fields.find((field) => field.id === requestedFieldId)
            : undefined;
        if (requestedFieldId.length > 0 && requestedField === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              fieldId: requestedFieldId,
              available: state.fields.map((field) => field.id),
              enablingTool: 'get_fields',
            },
          };
        }
        const adviceField =
          requestedField ??
          state.fields.find((field) => field.cropStand !== undefined);
        const sources = PUBLISHED_ADVICE_SOURCES.map((source) => ({
          id: source.id,
          kind: source.kind,
          accuracy: source.accuracy,
          bias: source.bias,
          costCents: source.costCents,
          lagDays: source.lagDays,
          ownerHours: source.ownerHours,
          conflictOfInterest: source.sellsRecommendation,
          coveredBySubscription: isSourceCoveredBySubscription(
            info.subscriptionRecords,
            current,
            source.id,
          ),
          priceCapBps: adviceSalePriceCapBps(source.id),
        }));
        const standing = standingRating({
          cashCents: state.finance.cashCents,
          debtCents: state.finance.debtCents,
          operatingLineCents: state.finance.operatingLineCents,
        });
        const report = advisorAdvice({
          cashCents: state.finance.cashCents,
          fieldCount: state.fields.length,
          standing: standing.standing,
        });
        if (sourceId.length === 0) {
          return {
            state,
            code: 'OK',
            data: {
              advice: report.lines.join(' '),
              lines: report.lines,
              cashCents: report.cashCents,
              fieldCount: report.fieldCount,
              creditStanding: report.standing,
              appliedWeighting: report.standingWeight,
              appliedPrecisionBandCents: report.appliedPrecisionBandCents,
              weightApplication: report.weightApplication,
              expiresAt: addInfoDays(current, ADVICE_FRESHNESS_DAYS),
              freshnessDays: ADVICE_FRESHNESS_DAYS,
              standingEffect: 'advice-error-band',
              capBps: ADVICE_SALE_PRICE_CAP_BPS,
              advisoryOnly: true,
              ...ignoredEcho,
              sources,
              adviceReads: activeAdviceReads(info.adviceReads, current),
              alerts: adviceAlerts(info.adviceReads, current),
              ...(() => {
                const expiredIds = (info.subscriptionRecords ?? [])
                  .filter(
                    (record) =>
                      !infoNotExpired(
                        {
                          expiresYearIndex: record.expiresYearIndex,
                          expiresDay: record.expiresDay,
                        },
                        current,
                      ),
                  )
                  .map((record) => record.subscriptionId);
                const renewalOfferId = SUBSCRIPTION_CATALOG.find((offer) =>
                  expiredIds.includes(offer.id),
                )?.id;
                return renewalOfferId === undefined
                  ? {}
                  : {
                      expiredSubscriptionIds: expiredIds,
                      inactiveOfferId: renewalOfferId,
                      enablingTool: 'subscribe',
                    };
              })(),
              enablingTool: 'get_advice',
            },
          };
        }
        let source: ReturnType<typeof adviceSource>;
        try {
          source = adviceSource(sourceId);
        } catch {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { sourceId, available: sources.map((entry) => entry.id) },
          };
        }
        const coveredVisitCostCents = advisedVisitCostCents(
          source.id,
          source.costCents,
          info.subscriptionRecords,
          current,
        );
        // Advisory-only topics (no settlement consumer) never charge a cash
        // fee; they still spend the published owner hours. The per-read fee
        // applies only to actionable reads.
        const advisoryOnlyTopic = isAdvisoryOnlyAdviceTopic(topic);
        const visitCostCents = advisoryOnlyTopic ? 0 : coveredVisitCostCents;
        // Advisor standing is earned through the source's own persisted
        // reputation; it is distinct from the farm's credit posture.
        const advisorStanding = advisorStandingReport(state, source.id);
        const sourceReport = advisorAdvice({
          cashCents: state.finance.cashCents,
          fieldCount: state.fields.length,
          standing: standing.standing,
          advisorStanding,
        });
        const cropScopedTopic =
          topic === 'price' ||
          topic === 'basis' ||
          topic === 'hta' ||
          topic === 'supply_shock';
        const market = state.market ?? createMarketState();
        const subjectId = marketCrop(requestedCrop || 'corn');
        if (
          cropScopedTopic &&
          !Object.hasOwn(market.priceProfiles ?? {}, subjectId)
        ) {
          return {
            state,
            code: 'UNKNOWN_CROP',
            data: {
              cropId: requestedCrop,
              available: Object.keys(market.priceProfiles ?? {}),
            },
          };
        }
        const requestKey = marketTopic
          ? adviceRequestKey(
              source.id,
              topic,
              current,
              cropScopedTopic ? subjectId : undefined,
            )
          : `advice:${source.id}:${topic}:${current.yearIndex}:${current.day}`;
        if ((info.adviceRequestKeys ?? []).includes(requestKey)) {
          return {
            state,
            code: 'DUPLICATE_ADVICE_REQUEST',
            data: { sourceId: source.id, topic, requestKey },
          };
        }
        // A same-day read is also deduped against retained reads, so evicting
        // the bounded key ring cannot re-bill a source/topic already bought.
        const alreadyReadToday = (info.adviceReads ?? []).some(
          (read) =>
            read.sourceId === source.id &&
            read.topic === topic &&
            read.observedAt.yearIndex === current.yearIndex &&
            read.observedAt.day === current.day &&
            (cropScopedTopic ? read.subjectId === subjectId : true),
        );
        if (alreadyReadToday) {
          return {
            state,
            code: 'DUPLICATE_ADVICE_REQUEST',
            data: { sourceId: source.id, topic, requestKey },
          };
        }
        // Refuse a new paid request rather than evicting an already-paid
        // pending request at the bounded cap.
        const pendingCount = (info.pendingAdviceRequests ?? []).length;
        const weatherPendingCount = (info.weatherSignalRequests ?? []).length;
        if (
          pendingCount >= MAX_PENDING_ADVICE ||
          weatherPendingCount >= MAX_PENDING_ADVICE
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              sourceId: source.id,
              topic,
              pendingAdviceRequests: pendingCount,
              weatherSignalRequests: weatherPendingCount,
              limit: MAX_PENDING_ADVICE,
              enablingTool: 'advance_one_day',
            },
          };
        }
        if (visitCostCents > 0 && state.finance.cashCents < visitCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: visitCostCents,
              publishedCostCents: source.costCents,
            },
          };
        }
        const workedHoursToday = adviceOwnerHoursToday(state);
        // A 0-owner-hour read (the paid weather service publishes 0 h) never
        // consumes the owner-hours budget, so a farm that already logged more
        // than the cap is not refused this read.
        if (
          source.ownerHours > 0 &&
          workedHoursToday + source.ownerHours > ADVICE_OWNER_HOURS_PER_DAY
        ) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workedHoursToday,
              requestedHours: source.ownerHours,
              limitHours: ADVICE_OWNER_HOURS_PER_DAY,
              ownerHoursRemainingToday: Math.max(
                0,
                ADVICE_OWNER_HOURS_PER_DAY - workedHoursToday,
              ),
              // The cap is a per-day budget, so it clears on the next rollover.
              enablingTool: 'advance_one_day',
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weatherTopic = isWeatherAdviceTopic(topic) ? topic : null;
        const weather =
          weatherTopic === null
            ? null
            : weatherAdviceGround(state, seed, weatherTopic, adviceField);
        const catalogMachines = context?.catalog?.equipment.machines ?? [];
        const grounded = isAdviceTopic(topic)
          ? adviceTopicTruth(
              state,
              topic,
              cropScopedTopic ? subjectId : undefined,
            )
          : null;
        const truth =
          weather !== null
            ? weather.truth
            : topic === 'price'
              ? (grounded?.truth ?? marketPrice(market, subjectId))
              : topic === 'yield'
                ? state.fields.reduce(
                    (total, field) =>
                      total +
                      (field.cropStand?.cumulativeQuality ?? 0) * field.acres,
                    0,
                  )
                : equipmentTopic
                  ? (catalogMachines[0]?.purchase_price_cents ?? 0) / 100
                  : (grounded?.truth ?? 0);
        const lagDays = advisedLagDays(
          source.lagDays,
          info.subscriptionRecords,
          current,
          source.id,
        );
        const sensorMultiplier =
          weather !== null
            ? weatherSensorMultiplier(info.sensors, current, state.sensors)
            : cropScopedTopic
              ? marketSensorMultiplier(info.sensors, current, state.sensors)
              : 1;
        const subscriptionMultiplier = adviceSubscriptionMultiplier(
          info.subscriptionRecords,
          source.kind,
          current,
          source.id,
        );
        // Every published fidelity signal reaches the actual read: sensor and
        // subscription hardware, the source's published accuracy/bias/conflict
        // quality, and the knowledge flags scoped to this source kind all
        // tighten the noise.
        const fidelityMultiplier = Math.max(
          0.15,
          Math.min(
            1,
            sensorMultiplier *
              subscriptionMultiplier *
              adviceQualityMultiplier(source.id) *
              adjustedRiskRate(
                1,
                knowledgeFlagsForSourceKind(
                  info.knowledgeFlags ?? [],
                  source.kind,
                ),
              ),
          ),
        );
        // The advisor's standing weight scales the published precision only:
        // a weaker advisor earns a wider error band (and a more cautious
        // price adjustment) while the reported value stays untouched.
        const standingFidelity = Math.max(
          MIN_ADVICE_ERROR_BAND_MULTIPLIER,
          Math.min(1, fidelityMultiplier * advisorStanding.weight),
        );
        const recommendation = equipmentTopic
          ? dealerEquipmentRecommendation({
              sourceId: source.id,
              bias: source.bias,
              accuracy: source.accuracy,
              precision: equipmentAdvicePrecisionFromNoise(standingFidelity),
              machines: catalogMachines,
              farmNeeds: dealerFarmNeedsFor(state),
              seed: adviceReadId({
                seed,
                current,
                sourceId: source.id,
                topic,
                ...(cropScopedTopic ? { subjectId } : {}),
              }),
            })
          : null;
        const stalenessMultiplier = 1 + lagDays * 0.15;
        const noise =
          (uniform(
            seed,
            'advice',
            state.clock.day,
            // Day-keyed, matching the day-keyed dedupe: a reread on the same
            // crop-year day must reproduce the same value in every phase.
            `${state.clock.yearIndex}:${source.id}:${topic}:${
              cropScopedTopic ? subjectId : 'farm'
            }`,
            0,
          ) *
            2 -
            1) *
          fidelityMultiplier *
          stalenessMultiplier;
        // Accuracy is the probability the read is directionally right, so the
        // reported value flips sign at the published rate.
        const direction = adviceDirectionSign(
          seed,
          `${state.clock.yearIndex}:${state.clock.day}:${source.id}:${topic}:${
            cropScopedTopic ? subjectId : 'farm'
          }`,
          source.accuracy,
        );
        const observation = adviceObservation(
          source.id,
          truth,
          noise,
          standingFidelity,
          direction,
        );
        const forecast = weather?.forecast;
        const published =
          forecast === undefined
            ? null
            : publishedForecast(forecast, standingFidelity, observation.value);
        // The immediate value is priced from the current day's truth. Its
        // observation date therefore stays the current day; the lag is carried
        // by `dueAt`/`decisionUsableAt`, never by a backdated truth label.
        const observedAt = current;
        const provisionalLabelDay = offsetInfoDays(current, -lagDays);
        const expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS);
        const read: AdviceRead = {
          id: adviceReadId({
            seed,
            current,
            sourceId: source.id,
            topic,
            ...(cropScopedTopic ? { subjectId } : {}),
          }),
          sourceId: source.id,
          topic,
          ...(cropScopedTopic ? { subjectId } : {}),
          value: observation.value,
          errorBand: observation.errorBand,
          observedAt,
          expiresAt,
          // Persist what was actually charged and how long the read took so a
          // later subscription cannot rewrite the audit history of the visit.
          chargedCostCents: visitCostCents,
          deliveredLagDays: lagDays,
          // The immediate read's frost value must agree with the fidelity-
          // scaled observation the delivered gate uses; publishing the raw
          // forecast point here made a paid read contradict its own decision.
          ...(weather === null || weather.forecast === undefined
            ? {}
            : { minTempC: observation.value }),
          ...(recommendation === null ? {} : { recommendation }),
        };
        const ledger =
          visitCostCents <= 0
            ? state.ledger
            : postLedgerEntry(
                state.ledger,
                state.clock,
                `Advice visit: ${source.id}`,
                [
                  {
                    accountId: 'professional_fees',
                    direction: 'debit',
                    amountCents: visitCostCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: visitCostCents,
                  },
                ],
              );
        const pending = marketTopic
          ? makePendingAdviceRequest({
              state,
              sourceId: source.id,
              topic,
              noise,
              fidelity: standingFidelity,
              direction,
              costCents: visitCostCents,
              lagDays,
              current,
              readExpiresAt: expiresAt,
              advisorStanding: advisorStanding.band,
              advisorStandingScore: advisorStanding.score,
              advisorStandingWeight: advisorStanding.weight,
              ...(topic === 'price'
                ? { groundedValue: truth, subjectId }
                : grounded?.subjectId === undefined
                  ? {}
                  : { subjectId: grounded.subjectId }),
            })
          : null;
        // The published lag applies to every topic, not only market reads: a
        // weather or equipment read stages the same delayed signal so its
        // lag is honoured instead of leaving it decision-usable never.
        const weatherPending =
          weather !== null
            ? makePendingAdviceRequest({
                state,
                sourceId: source.id,
                topic,
                noise,
                fidelity: standingFidelity,
                direction,
                costCents: visitCostCents,
                lagDays,
                current,
                readExpiresAt: expiresAt,
                groundedValue: weather.truth,
                advisorStanding: advisorStanding.band,
                advisorStandingScore: advisorStanding.score,
                advisorStandingWeight: advisorStanding.weight,
                // Categorical storm truth rides with the delivered signal so
                // the work-order gate need not threshold noisy observations.
                ...(Object.keys(weather.topicData).length > 0
                  ? { topicData: weather.topicData }
                  : {}),
              })
            : null;
        const equipmentPending = equipmentTopic
          ? makePendingAdviceRequest({
              state,
              sourceId: source.id,
              topic,
              noise,
              fidelity: standingFidelity,
              direction,
              costCents: visitCostCents,
              lagDays,
              current,
              readExpiresAt: expiresAt,
              groundedValue: truth,
              advisorStanding: advisorStanding.band,
              advisorStandingScore: advisorStanding.score,
              advisorStandingWeight: advisorStanding.weight,
            })
          : null;
        const staged = pending ?? weatherPending ?? equipmentPending;
        const visitCounter = resetAdviceVisitsForYear(info, current.yearIndex);
        const charged = chargeAdviceHours(
          {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          source.ownerHours,
        );
        const frostContext: PublishedFrostContext | undefined =
          weatherTopic === 'frost' && adviceField !== undefined
            ? {
                cropId: adviceField.cropStand?.cropId ?? '',
                pocketOffsetC: frostPocketOffsetForProfile(
                  fieldWeatherProfileForField(adviceField),
                ),
                protectedBufferC: frostBufferC(adviceField),
              }
            : undefined;
        const nextStateBase: FarmState = {
          ...charged,
          extendedSystems: {
            ...charged.extendedSystems,
            infoNetwork: {
              ...info,
              rumours: info.rumours,
              knowledgeFlags: info.knowledgeFlags ?? [],
              adviceVisits: visitCounter.adviceVisits + 1,
              lastAdviceYearIndex: visitCounter.lastAdviceYearIndex,
              adviceOwnerHoursToday:
                adviceOwnerHoursToday(state) + source.ownerHours,
              // The dedupe set is day-scoped: keeping only the current
              // crop-year day's keys preserves same-day idempotency without
              // evicting a paid request or accumulating a permanent block.
              adviceRequestKeys: [
                ...(info.adviceRequestKeys ?? []).filter(
                  (key) =>
                    key.startsWith(`${current.yearIndex}:${current.day}:`) ||
                    key.endsWith(`:${current.yearIndex}:${current.day}`),
                ),
                requestKey,
              ].slice(-MAX_ADVICE_DEDUPE_KEYS),
              pendingAdviceRequests: [
                ...(info.pendingAdviceRequests ?? []),
                ...(pending === null ? [] : [pending]),
                ...(equipmentPending === null ? [] : [equipmentPending]),
              ].slice(-MAX_PENDING_ADVICE),
              ...(weatherPending === null
                ? {}
                : {
                    weatherSignalRequests: [
                      ...(info.weatherSignalRequests ?? []),
                      weatherPending,
                    ].slice(-MAX_PENDING_ADVICE),
                  }),
              adviceReads: recordAdviceRead(info.adviceReads, read),
              lastForecastYearIndex: current.yearIndex,
              lastForecastDay: current.day,
            },
          },
        };
        // A zero-lag read is decision-usable immediately, not only after the
        // next Night pass: resolve its due request into deliveredSignals now.
        const nextState =
          staged !== null && lagDays <= 0
            ? deliverDueAdvice(nextStateBase, current)
            : nextStateBase;
        return {
          state: nextState,
          code: 'OK',
          data: {
            sourceId: source.id,
            kind: source.kind,
            topic,
            creditStanding: sourceReport.standing,
            advisorStanding: advisorStanding.band,
            advisorStandingScore: advisorStanding.score,
            advisorStandingWeight: advisorStanding.weight,
            appliedWeighting: sourceReport.standingWeight,
            appliedPrecisionBandCents: sourceReport.appliedPrecisionBandCents,
            weightApplication: sourceReport.weightApplication,
            costCents: visitCostCents,
            publishedCostCents: source.costCents,
            subscriptionWaiver: !advisoryOnlyTopic && visitCostCents === 0,
            ownerHours: source.ownerHours,
            ownerHoursToday: adviceOwnerHoursToday(state) + source.ownerHours,
            ownerHoursRemainingToday: Math.max(
              0,
              ADVICE_OWNER_HOURS_PER_DAY -
                (adviceOwnerHoursToday(state) + source.ownerHours),
            ),
            observedAt,
            // The returned observation is grounded in current-day truth, so it
            // is explicitly provisional and never a decision input. Only the
            // signal delivered on its due day can move a sale.
            decisionUsable: false,
            advisoryOnly: !isPriceDecisionAdviceTopic(topic),
            standingEffect: 'advice-error-band',
            capBps: adviceSalePriceCapBps(source.id),
            ...(staged === null
              ? {}
              : {
                  lagDays,
                  publishedLagDays: source.lagDays,
                  // The Night close that rolls into `dueAt` delivers the
                  // signal, so the due day itself is the first day it is
                  // readable.
                  decisionUsableAt: staged.dueAt,
                  provisionalLabelDay,
                  dueAt: staged.dueAt,
                  signalRef: staged.signalRef,
                  signalExpiry: {
                    yearIndex: staged.expiresYearIndex,
                    day: staged.expiresDay,
                  },
                  provisional: true,
                }),
            adviceReadId: read.id,
            expiresAt,
            alerts: adviceAlerts(info.adviceReads, current),
            freshnessDays: ADVICE_FRESHNESS_DAYS,
            accuracy: source.accuracy,
            bias: source.bias,
            conflictOfInterest: source.sellsRecommendation,
            ...(recommendation === null
              ? {}
              : { recommendation, enablingTool: 'buy_machine' }),
            observationFidelity: Math.round(standingFidelity * 1000) / 1000,
            sensorMultiplier: Math.round(sensorMultiplier * 1000) / 1000,
            ...(weather === null
              ? {
                  marketSensorMultiplier:
                    Math.round(sensorMultiplier * 1000) / 1000,
                }
              : {
                  weatherSensorMultiplier:
                    Math.round(sensorMultiplier * 1000) / 1000,
                }),
            ...(cropScopedTopic
              ? {
                  errorBandBeforeSensor: adviceObservation(
                    source.id,
                    truth,
                    noise,
                    Math.max(
                      MIN_ADVICE_ERROR_BAND_MULTIPLIER,
                      Math.min(
                        1,
                        (fidelityMultiplier / sensorMultiplier) *
                          advisorStanding.weight,
                      ),
                    ),
                  ).errorBand,
                  errorBandAfterSensor: observation.errorBand,
                }
              : {}),
            ...(grounded?.subjectId === undefined
              ? {}
              : { subjectId: grounded.subjectId }),
            ...(grounded?.counterpartyStanding === undefined
              ? {}
              : { counterpartyStanding: grounded.counterpartyStanding }),
            ...sanitizedAdviceTopicData(
              weatherTopic === null || weather === null
                ? {}
                : publishedWeatherTopicData(
                    weatherTopic,
                    weather,
                    observation.value,
                    observation.errorBand,
                    frostContext,
                  ),
            ),
            ...ignoredEcho,
            ...(topic === 'heat'
              ? { heatRisk: observation.value >= ADVICE_HEAT_TRIGGER_C }
              : {}),
            ...(published === null ? {} : { forecast: published }),
            observation,
          },
        };
      },
    },
  },
];
