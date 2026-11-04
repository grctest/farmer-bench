import { isEventActive } from './events.ts';
import { binSpoilage } from './m7-helpers.ts';
import { forceMajeureGranted } from './m7-remaining.ts';
import {
  applyStorageShrink,
  createMarketState,
  stepMarketPrices,
} from './markets.ts';
import type { TickSystem } from './tick.ts';

export function createMarketSystem(): TickSystem {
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
      let next = {
        ...state,
        market: priceSpike
          ? {
              pricesCents: Object.fromEntries(
                Object.entries(steppedMarket.pricesCents).map(
                  ([crop, price]) => [crop, Math.round(price * 1.15)],
                ),
              ),
            }
          : steppedMarket,
      };
      if (clock.phase === 'night') {
        next = {
          ...next,
          inventory: next.inventory.map((lot) => ({
            ...lot,
            quantity: applyStorageShrink(lot.quantity, 0.001),
            valueCents: Math.round(
              applyStorageShrink(lot.quantity, 0.001) *
                (lot.valueCents / Math.max(1, lot.quantity)),
            ),
          })),
        };
        if ((next.elevator?.tickets ?? 0) > 0) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-ELEVATOR-${clock.day}`,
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
                id: `NOTICE-DRYING-${clock.day}`,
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
                id: `NOTICE-CONTRACTOR-${clock.day}`,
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
                id: `NOTICE-FORCE-MAJEURE-${clock.day}`,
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
                  id: `NOTICE-WET-HOLDING-${clock.day}`,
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
              id: `NOTICE-MARKET-SALE-${clock.day}`,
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
              id: `NOTICE-STORAGE-${clock.day}`,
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
              id: `NOTICE-INPUT-MARKET-${clock.day}`,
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
              id: `NOTICE-ELEVATOR-GRADING-${clock.day}`,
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
              id: `NOTICE-DRYING-BIN-${clock.day}`,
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
              id: `NOTICE-TX-FRICTION-${clock.day}`,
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
              id: `NOTICE-AUTO-RESUME-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'AUTO_RESUME',
              message: 'Work order auto-resume evaluated',
            },
          ],
        };
      }
      return next;
    },
  };
}
