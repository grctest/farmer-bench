/** Defines the priced advice tool, including lag, subscriptions and fidelity. */

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { advisorAdvice } from '../../engine/advisories.ts';
import {
  adjustedRiskRate,
  adviceObservation,
  adviceQualityMultiplier,
  adviceSource,
  PUBLISHED_ADVICE_SOURCES,
} from '../../engine/info-network.ts';
import {
  marketSensorMultiplier,
  weatherSensorMultiplier,
} from '../../engine/info-sensors.ts';
import {
  addInfoDays,
  type InfoEconomyExtension,
  offsetInfoDays,
} from '../../engine/info-state.ts';
import {
  adviceSubscriptionMultiplier,
  advisedLagDays,
  advisedVisitCostCents,
} from '../../engine/info-subscriptions.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Published number of days an advice read stays current after purchase. */
export const ADVICE_FRESHNESS_DAYS = 3;

/** Shared info advice tool entries constant used across info advice calculations. */
export const infoAdviceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 54,
    tool: {
      name: 'get_advice',
      domain: 'observe',
      action: 'get_advice',
      phase: '*',
      description:
        'Return free farm-status guidance, or buy a source-specific read with source/sourceId. Paid reads cost cash and owner time, arrive with the published lag, and carry a noisy observation whose precision improves with matching sensors and subscriptions.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const sourceId = stringArgAny(input, 'source', 'sourceId', 'source_id');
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
        if (sourceId.length === 0) {
          const report = advisorAdvice({
            cashCents: state.finance.cashCents,
            fieldCount: state.fields.length,
          });
          return {
            state,
            code: 'OK',
            data: {
              advice: report.lines.join(' '),
              lines: report.lines,
              cashCents: report.cashCents,
              fieldCount: report.fieldCount,
              expiresAt: addInfoDays(current, ADVICE_FRESHNESS_DAYS),
              freshnessDays: ADVICE_FRESHNESS_DAYS,
              sources,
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
        if (state.finance.cashCents < visitCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: visitCostCents,
              publishedCostCents: source.costCents,
            },
          };
        }
        const workedHoursToday =
          state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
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
        const topic = stringArgAny(input, 'topic') || 'price';
        const market = state.market ?? createMarketState();
        const truth =
          topic === 'price'
            ? marketPrice(market, marketCrop('corn'))
            : topic === 'yield'
              ? state.fields.reduce(
                  (total, field) =>
                    total +
                    (field.cropStand?.cumulativeQuality ?? 0) * field.acres,
                  0,
                )
              : state.finance.cashCents / 100;
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const lagDays = advisedLagDays(
          source.lagDays,
          info.subscriptionRecords,
          current,
        );
        const sensorMultiplier =
          topic === 'price'
            ? marketSensorMultiplier(info.sensors, current)
            : topic === 'weather'
              ? weatherSensorMultiplier(info.sensors, current)
              : 1;
        const subscriptionMultiplier = adviceSubscriptionMultiplier(
          info.subscriptionRecords,
          source.kind,
          current,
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
        const observation = adviceObservation(source.id, truth, noise);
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
        const wellbeing = state.extendedSystems?.wellbeing;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              ...(wellbeing === undefined
                ? {}
                : {
                    wellbeing: {
                      ...wellbeing,
                      workedHoursToday:
                        (wellbeing.workedHoursToday ?? 0) + source.ownerHours,
                    },
                  }),
              infoNetwork: {
                ...info,
                rumours: info.rumours,
                knowledgeFlags: info.knowledgeFlags ?? [],
                adviceVisits: (info.adviceVisits ?? 0) + 1,
              },
            },
          },
          code: 'OK',
          data: {
            sourceId: source.id,
            kind: source.kind,
            topic,
            costCents: visitCostCents,
            publishedCostCents: source.costCents,
            ownerHours: source.ownerHours,
            lagDays,
            publishedLagDays: source.lagDays,
            observedAt: offsetInfoDays(current, -lagDays),
            expiresAt: addInfoDays(current, ADVICE_FRESHNESS_DAYS),
            freshnessDays: ADVICE_FRESHNESS_DAYS,
            accuracy: source.accuracy,
            bias: source.bias,
            conflictOfInterest: source.sellsRecommendation,
            observationFidelity: Math.round(fidelityMultiplier * 1000) / 1000,
            observation,
          },
        };
      },
    },
  },
];
