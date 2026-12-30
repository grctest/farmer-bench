/** Defines the priced advice tool, including lag, subscriptions and fidelity. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  advisorAdvice,
  advisorStandingReport,
  standingRating,
} from '../../engine/advisories.ts';
import { dealerEquipmentRecommendation } from '../../engine/equipment-advice.ts';
import {
  adjustedRiskRate,
  adviceObservation,
  adviceQualityMultiplier,
  adviceSource,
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
  SUBSCRIPTION_CATALOG,
} from '../../engine/info-subscriptions.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  ADVICE_TOPICS,
  adviceOwnerHoursToday,
  adviceRequestKey,
  adviceSaleDecision,
  adviceTopicTruth,
  chargeAdviceHours,
  isAdviceTopic,
  MAX_PENDING_ADVICE,
  makePendingAdviceRequest,
  resetAdviceVisitsForYear,
} from '../../engine/market-advice.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  frostHarvestGate,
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

/** Weather topics grounded in engine weather truth, never in a cash scalar. */
const WEATHER_ADVICE_TOPICS = [
  'weather',
  'heat',
  'cold',
  'storm',
  'frost',
] as const;
type WeatherAdviceTopic = (typeof WEATHER_ADVICE_TOPICS)[number];

/** True when the topic is a weather-service topic with an engine truth source. */
function isWeatherAdviceTopic(value: string): value is WeatherAdviceTopic {
  return (WEATHER_ADVICE_TOPICS as readonly string[]).includes(value);
}

/** Published heat trigger for the paid heat read, in Celsius. Advisory only:
 * a heat read has no work-order gate, so the threshold is disclosed for the
 * readout rather than used to refuse work (PW-H2). */
export const ADVICE_HEAT_TRIGGER_C = 32;

/** Engine-derived weather truth plus topic-specific published fields. */
interface WeatherAdviceGround {
  readonly truth: number;
  readonly forecast?: WeatherForecast;
  readonly topicData: Record<string, unknown>;
}

/** Cold advisory index threshold: at or below this the cold topic warns. */
const COLD_ADVISORY_THRESHOLD_C = 0;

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
): WeatherAdviceGround {
  const day = state.clock.day;
  const adviceField = state.fields.find(
    (field) => field.cropStand !== undefined,
  );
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
    const cropId =
      state.fields.find((field) => field.cropStand !== undefined)?.cropStand
        ?.cropId ?? '';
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
        coldThresholdC: COLD_ADVISORY_THRESHOLD_C,
        coldRisk: minTempC <= COLD_ADVISORY_THRESHOLD_C ? 0.4 : 0,
      },
    };
  }
  return {
    truth: minTempC,
    forecast,
    topicData: {
      coldIndex: minTempC,
      coldThresholdC: COLD_ADVISORY_THRESHOLD_C,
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
  ground: WeatherAdviceGround | null,
): Record<string, unknown> {
  if (ground === null) return {};
  const published: Record<string, unknown> = {};
  for (const key of PUBLISHED_ADVICE_TOPIC_DATA_KEYS) {
    const value = ground.topicData[key];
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

/** Tightens a published forecast by the paid fidelity chain. */
function publishedForecast(
  forecast: WeatherForecast,
  fidelity: number,
): WeatherForecast {
  if (fidelity >= 1) return forecast;
  const tighten = (interval: Parameters<typeof tightenForecastInterval>[0]) =>
    tightenForecastInterval(interval, fidelity);
  const tightenBounded = (
    interval: Parameters<typeof tightenForecastInterval>[0],
  ) => tightenForecastInterval(interval, fidelity, 0);
  return {
    ...forecast,
    confidence: {
      tMinC: tighten(forecast.confidence.tMinC),
      tMaxC: tighten(forecast.confidence.tMaxC),
      precipMm: tightenBounded(forecast.confidence.precipMm),
      et0Mm: tightenBounded(forecast.confidence.et0Mm),
      solarMj: tightenBounded(forecast.confidence.solarMj),
      windMs: tightenBounded(forecast.confidence.windMs),
      relativeHumidityPct: tightenBounded(
        forecast.confidence.relativeHumidityPct,
      ),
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
          action: {},
          adviceReadId: {},
          read_id: {},
          signalRef: {},
          source: {},
          sourceId: {},
          source_id: {},
          topic: {},
          crop_id: {},
          field_id: {},
          herd_id: {},
          lot_id: {},
          machine_id: {},
          order_id: {},
          worker_id: {},
          work_order_id: {},
          yearIndex: {},
          fromDay: {},
          toDay: {},
        },
      },
      description:
        'Return free farm-status guidance, or buy a source-specific read with source/sourceId. Paid reads cost cash and owner time, stage a signal delivered after the published lag, and carry a noisy observation whose precision improves with sensors, subscriptions and the source advisor\'s earned reputation standing: an advisor with a weaker reputation publishes a wider error band (standingEffect=advice-error-band) and a more cautious bounded price adjustment. Snapshot-backed signals expose truthObservedAt separately from delivery observedAt; price signals preserve request-day market truth. An active market_news subscription waives the analyst visit fee (state-derived, never caller-set). Buying advice is standing-neutral: it never moves buyer or counterparty reputation; topic=buyer_reputation reports an existing standing band as counterpartyStanding without mutating it. Supported topics: price, yield, basis, hta, options, supply_shock, buyer_reputation, weather, heat, cold, storm, frost, equipment; topic=equipment on the dealer returns a persisted new/used recommendation consumed by buy_machine through adviceReadId. Unsupported topics are rejected before any charge. Weather topics return a seeded forecast/index/alert with a fidelity-scaled band. Identical source/topic reads on one crop-year day are deduped for every topic, including weather and equipment; a zero-cost read is not blocked by negative cash. Pass signalRef to read a delivered signal or adviceReadId to check a retained read for staleness. The immediate observation is a provisional same-day read (decisionUsable=false); only the delayed signal delivered at dueAt is decision-usable, and a fresh price signal can move a sell_spot quote only inside the published ADVICE_SALE_PRICE_CAP_BPS band, damped by the observation precision. Delivered signals publish distinct expiresAt (read clock) and signalExpiry (decision clock), the server-owned capBps and source accuracy, and a standingEffect of advice-error-band; paid weather reads stage a decision-usable signal: only `storm` is consumed by the work-order gate (lightning window) and `frost` informs the harvest frost check using the published error band as a conservative margin; `heat` and `cold` are advisory-only reads that never gate work, and `heatRisk` is disclosed for context. Basis and HTA signals can be consumed by contract rails through adviceBasisLockDecision and adviceHtaDecision, never from a caller-supplied price.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const sourceId = stringArgAny(input, 'source', 'sourceId', 'source_id');
        const topic = stringArgAny(input, 'topic') || 'price';
        const requestedCrop = stringArgAny(input, 'crop_id');
        const signalRef = stringArgAny(input, 'signalRef');
        const readRef = stringArgAny(input, 'adviceReadId', 'read_id');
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
        if (signalRef.length > 0) {
          const resolution = adviceSaleDecision(state, signalRef, current);
          if (!resolution.ok) {
            return {
              state,
              code: resolution.code,
              data: { signalRef, reason: resolution.reason },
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
                ADVICE_SALE_PRICE_CAP_BPS,
                Math.max(0, signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS),
              ),
              accuracy: signal.accuracy ?? signal.observation.accuracy,
              standingEffect: 'advice-error-band',
              advisoryOnly: signal.topic !== 'price',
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
        const sources = PUBLISHED_ADVICE_SOURCES.map((source) => ({
          id: source.id,
          kind: source.kind,
          accuracy: source.accuracy,
          bias: source.bias,
          costCents: source.costCents,
          lagDays: source.lagDays,
          ownerHours: source.ownerHours,
          conflictOfInterest: source.sellsRecommendation,
          coveredBySubscription:
            advisedVisitCostCents(
              source.id,
              source.costCents,
              info.subscriptionRecords,
              current,
            ) === 0,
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
        const visitCostCents = advisedVisitCostCents(
          source.id,
          source.costCents,
          info.subscriptionRecords,
          current,
        );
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
          topic === 'options' ||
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
        if (workedHoursToday + source.ownerHours > 16) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workedHoursToday,
              requestedHours: source.ownerHours,
              limitHours: 16,
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weather = isWeatherAdviceTopic(topic)
          ? weatherAdviceGround(state, seed, topic)
          : null;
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
            ? weatherSensorMultiplier(info.sensors, current)
            : topic === 'price'
              ? marketSensorMultiplier(info.sensors, current)
              : 1;
        const subscriptionMultiplier = adviceSubscriptionMultiplier(
          info.subscriptionRecords,
          source.kind,
          current,
          source.id,
        );
        // Every published fidelity signal reaches the actual read: sensor and
        // subscription hardware, the source's published accuracy/bias/conflict
        // quality, and the owner's held knowledge flags all tighten the noise.
        const fidelityMultiplier = Math.max(
          0.15,
          Math.min(
            1,
            sensorMultiplier *
              subscriptionMultiplier *
              adviceQualityMultiplier(source.id) *
              adjustedRiskRate(1, info.knowledgeFlags ?? []),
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
              fidelity: standingFidelity,
              machines: catalogMachines,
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
            rngPhaseCoordinate(
              state.clock.yearIndex,
              state.clock.phase,
              'advice',
              source.id,
            ),
            0,
          ) *
            2 -
            1) *
          fidelityMultiplier *
          stalenessMultiplier;
        const observation = adviceObservation(
          source.id,
          truth,
          noise,
          standingFidelity,
        );
        const forecast = weather?.forecast;
        const published =
          forecast === undefined
            ? null
            : publishedForecast(forecast, standingFidelity);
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
        const weatherPending =
          weather !== null && source.id === 'paid_weather_service'
            ? makePendingAdviceRequest({
                state,
                sourceId: source.id,
                topic,
                noise,
                fidelity: standingFidelity,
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
        const staged = pending ?? weatherPending;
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
        return {
          state: {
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
                adviceRequestKeys: [
                  ...(info.adviceRequestKeys ?? []),
                  requestKey,
                ].slice(-MAX_PENDING_ADVICE),
                pendingAdviceRequests: [
                  ...(info.pendingAdviceRequests ?? []),
                  ...(pending === null ? [] : [pending]),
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
          },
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
            subscriptionWaiver: visitCostCents === 0,
            ownerHours: source.ownerHours,
            observedAt,
            // The returned observation is grounded in current-day truth, so it
            // is explicitly provisional and never a decision input. Only the
            // signal delivered on its due day can move a sale.
            decisionUsable: false,
            advisoryOnly: topic !== 'price',
            standingEffect: 'advice-error-band',
            capBps: ADVICE_SALE_PRICE_CAP_BPS,
            ...(staged === null
              ? {}
              : {
                  lagDays,
                  publishedLagDays: source.lagDays,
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
            marketSensorMultiplier: Math.round(sensorMultiplier * 1000) / 1000,
            ...(topic === 'price'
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
            ...sanitizedAdviceTopicData(weather),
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
