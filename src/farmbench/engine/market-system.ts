/** Advances market conditions and applies recurring market-side settlement effects. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { SimClock } from './clock.ts';
import { phaseWindow } from './clock.ts';
import { binSpoilage } from './commercial-helpers.ts';
import { isEventActive } from './events.ts';
import { deliverDueInputOrders } from './input-market.ts';
import { accountBalanceCents, post } from './ledger.ts';
import { settleDueForwardContracts } from './marketing-contracts.ts';
import {
  applyStorageShrink,
  createMarketState,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  marketPrice,
  stepMarketPrices,
} from './markets.ts';
import { forceMajeureGranted } from './operational-rule-helpers.ts';
import { getReputationScore, reputationPriceMultiplier } from './reputation.ts';
import type { FarmState } from './state/types.ts';
import { advanceWetHoldingClocks } from './storage-logistics.ts';
import type { TickSystem } from './tick.ts';

/** Creates the system that updates prices, deliveries, storage, and contract settlements. */
export function createMarketSystem(
  grainHandling?: GrainHandlingCatalog,
): TickSystem {
  return {
    name: 'markets',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const market = state.market ?? createMarketState();
      const priceSpike = isEventActive(
        state.events,
        'price_spike',
        clock.ticks,
      );
      const steppedMarket = stepMarketPrices(
        market,
        seed,
        clock.day,
        clock.phase,
        clock.yearIndex,
      );
      const newClose =
        steppedMarket.lastClose?.yearIndex === clock.yearIndex &&
        steppedMarket.lastClose.day === clock.day &&
        (market.lastClose?.yearIndex !== clock.yearIndex ||
          market.lastClose.day !== clock.day);
      const marketAfterEvent =
        priceSpike && newClose
          ? {
              ...steppedMarket,
              pricesCents: Object.fromEntries(
                Object.entries(steppedMarket.pricesCents).map(
                  ([crop, price]) => [crop, Math.round(price * 1.15)],
                ),
              ),
            }
          : steppedMarket;
      let next: FarmState = {
        ...state,
        market: marketAfterEvent,
      };
      const window = phaseWindow(clock.phase);
      const elapsedHours = (window.endHour - window.startHour + 24) % 24;
      const wetHolding = advanceWetHoldingClocks(next.inventory, elapsedHours);
      if (wetHolding.inventory !== next.inventory) {
        next = { ...next, inventory: [...wetHolding.inventory] };
      }
      if (wetHolding.limitsReached.length > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            ...wetHolding.limitsReached.map((lot) => ({
              id: `NOTICE-WET-LIMIT-${clock.yearIndex}-${clock.day}-${lot.lotId}`,
              day: clock.day,
              phase: clock.phase,
              code: 'WET_HOLDING_LIMIT',
              message: `Lot ${lot.lotId} reached its provisional ${lot.limitHours}-hour wet-holding limit; spoilage is not modeled yet.`,
            })),
          ],
        };
      }
      next = settleDueForwardContracts(next, clock, grainHandling);
      if (clock.phase === 'night') {
        next = settleDueProcessing(next, clock);
        next = enforceFuturesMaintenance(next, clock);
        let shrinkageCents = 0;
        const inventory = next.inventory.map((lot) => {
          if (lot.storageStructureId === undefined || lot.unit !== 'bu') {
            return lot;
          }
          const quantity = applyStorageShrink(lot.quantity, 0.001);
          const valueCents = Math.round(
            quantity * (lot.valueCents / Math.max(1, lot.quantity)),
          );
          shrinkageCents += lot.valueCents - valueCents;
          return { ...lot, quantity, valueCents };
        });
        next = {
          ...next,
          inventory,
        };
        if (shrinkageCents > 0) {
          next = {
            ...next,
            ledger: post(next.ledger, clock, 'Inventory storage shrink', [
              {
                accountId: 'storage',
                direction: 'debit',
                amountCents: shrinkageCents,
              },
              {
                accountId: 'inventory',
                direction: 'credit',
                amountCents: shrinkageCents,
              },
            ]),
          };
        }
        if ((next.elevator?.tickets ?? 0) > 0) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-ELEVATOR-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'ELEVATOR_QUEUE',
                message: 'Elevator queue is active',
              },
            ],
          };
        }
        if ((next.drying?.bins ?? 0) > 0) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-DRYING-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'DRYING_ACTIVE',
                message: 'Drying bins are active',
              },
            ],
          };
        }
        if ((next.contractorCapacityPct ?? 100) <= 0) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-CONTRACTOR-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'CONTRACTOR_UNAVAILABLE',
                message: 'Contractor capacity is exhausted',
              },
            ],
          };
        }
        if (
          next.forceMajeure !== undefined &&
          forceMajeureGranted(
            next.forceMajeure.zeroTicks,
            next.forceMajeure.windowTicks,
            next.forceMajeure.filed,
          )
        ) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'FORCE_MAJEURE_GRANTED',
                message: 'Force majeure extension granted',
              },
            ],
          };
        }
        if (next.wetHolding !== undefined) {
          const spoiled = binSpoilage(
            next.wetHolding.quantity,
            next.wetHolding.hours,
            next.wetHolding.spoilageRatePerHour,
          );
          if (spoiled > 0) {
            next = {
              ...next,
              notices: [
                ...next.notices,
                {
                  id: `NOTICE-WET-HOLDING-${clock.yearIndex}-${clock.day}`,
                  day: clock.day,
                  phase: clock.phase,
                  code: 'WET_HOLDING_SPOILAGE',
                  message: `Wet holding spoilage: ${spoiled}`,
                },
              ],
            };
          }
        }
      }
      const m7 = next.m7;
      if (m7?.marketSalePaths !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-MARKET-SALE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'MARKET_SALE_PATHS',
              message: 'Market sale paths updated',
            },
          ],
        };
      }
      if (m7?.storageLogistics !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-STORAGE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'STORAGE_LOGISTICS',
              message: 'Storage logistics updated',
            },
          ],
        };
      }
      if (m7?.inputMarket !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-INPUT-MARKET-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'INPUT_MARKET',
              message: 'Input market updated',
            },
          ],
        };
      }
      if (m7?.elevatorGrading !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-ELEVATOR-GRADING-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'ELEVATOR_GRADING',
              message: 'Elevator grading updated',
            },
          ],
        };
      }
      if (m7?.dryingBin !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-DRYING-BIN-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'DRYING_BIN',
              message: 'Drying bin updated',
            },
          ],
        };
      }
      if (m7?.transactionFriction !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TX-FRICTION-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'TRANSACTION_FRICTION',
              message: 'Transaction friction applied',
            },
          ],
        };
      }
      if (m7?.autoResume !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-AUTO-RESUME-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'AUTO_RESUME',
              message: 'Work order auto-resume evaluated',
            },
          ],
        };
      }
      return deliverDueInputOrders(next);
    },
  };
}

/**
 * Settles due livestock-processing receivables into cash. `send_to_processing`
 * used to remove head and leave a dead-letter schedule entry with no payout;
 * the receivable is now recognized at send and collected here.
 */
function settleDueProcessing(state: FarmState, clock: SimClock): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === 'processing' &&
      (item.dueYearIndex ?? 0) < clock.yearIndex &&
      (item.dueYearIndex ?? 0) * 365 + (item.dueDay ?? 0) <=
        clock.yearIndex * 365 + clock.day,
  );
  if (due.length === 0) {
    // Same-year items become due by day as well.
    const dueSameYear = state.scheduled.filter(
      (item) =>
        item.kind === 'processing' &&
        (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
        (item.dueDay ?? 0) <= clock.day,
    );
    if (dueSameYear.length === 0) return state;
    return settleProcessingItems(state, clock, dueSameYear);
  }
  return settleProcessingItems(state, clock, due);
}

function settleProcessingItems(
  state: FarmState,
  clock: SimClock,
  due: FarmState['scheduled'],
): FarmState {
  let next = state;
  for (const item of due) {
    const amount = item.amountCents ?? 0;
    if (amount > 0) {
      const ledger = post(next.ledger, clock, `Processor payment: ${item.id}`, [
        { accountId: 'cash', direction: 'debit', amountCents: amount },
        {
          accountId: 'receivables',
          direction: 'credit',
          amountCents: amount,
        },
      ]);
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    next = {
      ...next,
      scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
    };
  }
  return next;
}

/**
 * Enforces futures maintenance margin at Night. Positions whose equity falls
 * below 4% of notional are force-liquidated at the mark with a notice; the
 * 8% initial deposit was taken at `buy_futures`.
 */
function enforceFuturesMaintenance(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const positions = state.market?.positions ?? [];
  if (positions.length === 0) return state;
  let next = state;
  for (const position of positions) {
    const mark =
      marketPrice(next.market ?? createMarketState(), position.crop) ??
      position.entryPriceCents;
    const direction = position.side === 'long' ? 1 : -1;
    const unrealized = Math.round(
      (mark - position.entryPriceCents) * position.quantityBu * direction,
    );
    const notional = Math.round(mark * position.quantityBu);
    const equity = position.marginCents + unrealized;
    const floor = Math.round(notional * FUTURES_MAINTENANCE_MARGIN_RATE);
    if (equity >= floor) continue;
    // Forced liquidation: release margin, realize the loss, notify.
    const loss = Math.max(0, position.marginCents + Math.min(0, unrealized));
    const gain = Math.max(0, unrealized);
    const cashBack = position.marginCents - loss + gain;
    const entries = [
      ...(cashBack > 0
        ? [
            {
              accountId: 'cash',
              direction: 'debit' as const,
              amountCents: cashBack,
            },
          ]
        : []),
      {
        accountId: 'margin',
        direction: 'credit' as const,
        amountCents: position.marginCents,
      },
    ];
    if (unrealized < 0) {
      entries.push({
        accountId: 'marketing',
        direction: 'debit' as const,
        amountCents: -unrealized,
      });
    } else if (unrealized > 0) {
      entries.push({
        accountId: 'other_income',
        direction: 'credit' as const,
        amountCents: unrealized,
      });
    }
    const ledger = post(
      next.ledger,
      clock,
      `Futures liquidated: ${position.id}`,
      entries,
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      market: {
        ...(next.market ?? createMarketState()),
        positions: (next.market?.positions ?? []).filter(
          (candidate) => candidate.id !== position.id,
        ),
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-MARGIN-${position.id}`,
          day: clock.day,
          phase: clock.phase,
          code: 'MARGIN_LIQUIDATION',
          message: `Futures position ${position.id} liquidated below maintenance margin`,
        },
      ],
    };
  }
  return next;
}

/**
 * Applies a counterparty's reputation to a quoted sale price. A neutral
 * counterparty leaves the price unchanged; trusted buyers pay a small premium
 * and blacklisted ones discount or refuse elsewhere.
 */
export function counterpartySalePriceCents(
  basePriceCents: number,
  state: FarmState,
  counterpartyId: string,
): number {
  if (!Number.isSafeInteger(basePriceCents) || basePriceCents < 0) {
    throw new RangeError('base price must be non-negative whole cents');
  }
  const score = getReputationScore(state, counterpartyId);
  return Math.max(
    0,
    Math.round(basePriceCents * reputationPriceMultiplier(score)),
  );
}
