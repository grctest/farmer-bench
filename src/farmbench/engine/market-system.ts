/** Advances market conditions and applies recurring market-side settlement effects. */

import type { UnknownRecord } from 'type-fest';
import { isStorageSensitiveCrop } from '../catalog/crops.ts';
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { ProductCatalog } from '../catalog/products.ts';
import type { SupplyShockCatalog } from '../catalog/schemas.ts';
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
  standingKeyForBuyer,
} from './buyer-standing.ts';
import type { SimClock } from './clock.ts';
import { clockAtTick, phaseWindow } from './clock.ts';
import { binSpoilage } from './commercial-helpers.ts';
import { npcMarketPressureBpsByCrop } from './competitor-arena.ts';
import {
  grainGradeAfterStorageDays,
  isGrainWeightLot,
  isOilseedWeightLot,
} from './crop-quality.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from './direct-channels.ts';
import { byproductSaleGate } from './diversified-enterprises.ts';
import {
  applyCoStoredRiskIndexesNight,
  commercialDryingFeeCents,
  commercialScheduleFromFeeBand,
  grainNightShrinkLoss,
  lotIsStagedOutdoor,
} from './drying.ts';
import {
  deliveryDaysLate,
  deliveryWindowMissed,
  elevatorScaleShrink,
  PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU,
  settlementGradeAfterStorage,
} from './elevator.ts';
import { priceSpikeMultiplierAtTick } from './events.ts';
import { isFlowerLot } from './flower-contract.ts';
import {
  lotBinTemperatureC,
  lotGradeHoldQuarantineBlock,
  PROVISIONAL_GRAIN_TEMPERATURE_C,
} from './food-safety.ts';

export { PROVISIONAL_GRAIN_TEMPERATURE_C };

import {
  failedStorageSpoilageFactor,
  postFlowerCoolerOperatingCost,
} from './infrastructure-assets.ts';
import {
  deliverDueInputOrders,
  rechargeInputMarketStock,
} from './input-market.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  type LedgerEntry,
  payOrAccrue,
  postLedgerEntry,
} from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import { appendBoundedMarketNotices } from './market-rhythm.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  cropShareReservedQuantity,
  haulReservedQuantity,
} from './market-sale-paths.ts';
import {
  forceMajeureRecordExpired,
  settleDueForwardContracts,
} from './marketing-contracts.ts';
import {
  cachedPriceResolver,
  resolveForecastRecords,
} from './marketing-plan.ts';
import {
  _MAINTENANCE_MARGIN_RATE,
  applyMarketPriceMultiplier,
  createMarketState,
  type FuturesPosition,
  futuresMarkPriceCents,
  grainGradeAfterAging,
  marketCrop,
  marketPrice,
  postExchangeFee,
  recordMarketClose,
  sellSpotLot,
  spotQuoteForLot,
  stepMarketPrices,
} from './markets.ts';
import { forceMajeureGranted } from './operational-rule-helpers.ts';
import {
  OPTION_MARGIN_CURE_DAYS,
  OPTION_MARGIN_ENABLING_TOOL,
  optionMaintenanceFloorCents,
  optionMaintenanceMarginPct,
  optionMarginCallCents,
  optionMarkValueCents,
  optionNightMark,
} from './options.ts';
import {
  COUNTERPARTY,
  getReputationScore,
  recordDefaultReputation,
} from './reputation.ts';
import {
  SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS,
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
  specialtyShortfallCents,
} from './specialty-contracts.ts';
import type { NoticeState } from './state/record-state.ts';
import type { FarmState, OptionsPositionState } from './state/types.ts';
import {
  advanceWetHoldingClocks,
  binMixingSpreadPct,
  binPrepSpoilageMultiplier,
  expireAerationEquilibria,
  isRootWeightUnit,
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
  siloHeatingRisk,
  storagePestBuyerGate,
} from './storage-logistics.ts';
import { advanceSupplyShocks } from './supply-shocks.ts';
import { systemSeed } from './system-seed.ts';
import { upsertWorkerSeam } from './task-assignments.ts';
import type { TickSystem } from './tick.ts';
import { spotSaleFrictionCents } from './transaction-friction.ts';
import {
  finishedGoodSaleGate,
  finishedGoodSaleRefusal,
  gradedLotSettlementBlock,
} from './value-added-processing.ts';
import { weatherForStateRead } from './weather.ts';
import {
  PERFORMANCE_EWMA_WEIGHT,
  performanceScore,
} from './worker-performance.ts';

declare module './markets.ts' {
  interface FuturesPosition {
    /** Maintenance floor at the last nightly mark, in cents. */
    readonly marginFloorCents?: number;
  }
}

declare module './state/advanced-systems-state.ts' {
  interface OptionsPositionState {
    /** Unrealized P&L at the last nightly mark, in cents. */
    readonly pnlCents?: number;
    /** Maintenance floor at the last nightly mark, in cents. */
    readonly marginFloorCents?: number;
  }
}

declare module './state/record-state.ts' {
  interface ScheduledItemState {
    /**
     * Receivable value lost when a processor pickup was missed or short. The
     * sending tool stamps it once on the scheduled row; Night settlement posts
     * the matching `losses` write-off so the reduced payout cannot stay as a
     * dead receivable. Absent stays neutral for legacy rows.
     */
    readonly missedPickupCents?: number;
    /**
     * Pickup misses recorded on this row. Purpose: the write-off once-key is
     * per miss, so a row that misses twice cannot leave its second shortfall
     * unposted behind the first key.
     */
    readonly pickupMissCount?: number;
  }
}

// @lat: [[events-markets#Markets and risks#Markets and prices]]
export const MARKET_REALIZED_LOSS_MEMO_PREFIX = 'Market realized loss';

export const MARKET_REALIZED_LOSS_ENABLING_TOOL = 'manage_markets';

export type MarketRealizedLossCategory = 'storage' | 'heating' | 'delivery';

export interface MarketRealizedLossObservation {
  readonly realizedLossCents: number;
  readonly storageLossCents: number;
  readonly heatingLossCents: number;
  readonly deliveryLossCents: number;
  readonly enablingTool: string;
}

type MarketGradeAgedLot = FarmState['inventory'][number] & {
  readonly lastMarketGradeAgeOrdinal?: number;
};

export function postMarketRealizedLoss(
  state: FarmState,
  clock: SimClock,
  category: MarketRealizedLossCategory,
  amountCents: number,
  creditAccountId: 'inventory' | 'cash',
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `${MARKET_REALIZED_LOSS_MEMO_PREFIX}:${category}: ${clock.yearIndex}-${clock.day}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents },
      { accountId: creditAccountId, direction: 'credit', amountCents },
    ],
    `market-realized-loss:${category}:${clock.yearIndex}:${clock.day}:${creditAccountId}`,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents:
        creditAccountId === 'cash'
          ? accountBalanceCents(ledger, 'cash')
          : state.finance.cashCents,
    },
  };
}

/**
 * Posts the root-cellar Night shrink as one `storage`/`inventory` realized loss.
 * Purpose: the grain Night pass already writes a matched ledger entry for its
 * quantity shrink, so root shrink must reach the same ledger account instead of
 * living only on `lot.valueCents`. Owner: market system; Sync: the once-key is
 * root-specific so it never collides with the grain storage posting on the same
 * night, while the memo prefix keeps it inside `marketRealizedLossObservation`.
 */
export function postRootStorageRealizedLoss(
  state: FarmState,
  clock: SimClock,
  amountCents: number,
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `${MARKET_REALIZED_LOSS_MEMO_PREFIX}:storage: ${clock.yearIndex}-${clock.day}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents },
      { accountId: 'inventory', direction: 'credit', amountCents },
    ],
    `market-realized-loss:storage:root:${clock.yearIndex}:${clock.day}:inventory`,
  );
  return { ...state, ledger };
}

export function marketRealizedLossObservation(
  state: FarmState,
): MarketRealizedLossObservation {
  const totals: Record<MarketRealizedLossCategory, number> = {
    storage: 0,
    heating: 0,
    delivery: 0,
  };
  for (const posting of state.ledger.postings) {
    if (!posting.memo.startsWith(`${MARKET_REALIZED_LOSS_MEMO_PREFIX}:`)) {
      continue;
    }
    const category = posting.memo
      .slice(MARKET_REALIZED_LOSS_MEMO_PREFIX.length + 1)
      .split(':', 1)[0];
    const loss = posting.entries.find(
      (entry) => entry.accountId === 'losses' && entry.direction === 'debit',
    );
    if (
      loss === undefined ||
      (category !== 'storage' &&
        category !== 'heating' &&
        category !== 'delivery')
    ) {
      continue;
    }
    totals[category] += loss.amountCents;
  }
  return {
    realizedLossCents: totals.storage + totals.heating + totals.delivery,
    storageLossCents: totals.storage,
    heatingLossCents: totals.heating,
    deliveryLossCents: totals.delivery,
    enablingTool: MARKET_REALIZED_LOSS_ENABLING_TOOL,
  };
}

/**
 * Nightly grade-ageing writer for bushel grain lots from the storage-quality
 * authority and entry date. Single-writer rule: lots owned by another sweep, root
 * weight, forage and produce are skipped; idempotent within a tick.
 */
export function ageStoredGrainGradesNight(
  inventory: readonly FarmState['inventory'][number][],
  clock: SimClock,
): readonly FarmState['inventory'][number][] {
  const currentOrdinal = clock.yearIndex * 365 + clock.day;
  let changed = false;
  const next = inventory.map((lot) => {
    const quality = lot.storageQuality;
    if (
      !(lot.unit === 'bu' || isGrainWeightLot(lot)) ||
      quality === undefined ||
      quality.storability !== undefined ||
      quality.storedYearIndex === undefined ||
      quality.storedDay === undefined
    ) {
      return lot;
    }
    if (
      quality.handlingClass === 'root' ||
      quality.handlingClass === 'forage' ||
      quality.handlingClass === 'produce' ||
      isFlowerLot(lot)
    ) {
      return lot;
    }
    if (
      (lot as MarketGradeAgedLot).lastMarketGradeAgeOrdinal === currentOrdinal
    ) {
      return lot;
    }
    const storedOrdinal = quality.storedYearIndex * 365 + quality.storedDay;
    const daysInStorage = currentOrdinal - storedOrdinal;
    if (!Number.isFinite(daysInStorage) || daysInStorage <= 0) return lot;
    const aged = grainGradeAfterStorageDays(
      lot.grade,
      daysInStorage,
      isStorageSensitiveCrop(lot.productId),
    );
    if (aged === null || aged === undefined || aged === lot.grade) return lot;
    changed = true;
    return {
      ...lot,
      grade: aged,
      lastMarketGradeAgeOrdinal: currentOrdinal,
    } as FarmState['inventory'][number];
  });
  return changed ? next : inventory;
}

/**
 * Physical-delivery enforcement is a run-level rule derived from state. A
 * caller may escalate it with `true` but never opt out with `false`; legacy
 * non-delivery configs stay direct only when no delivery state is present.
 */
export function deliveryEnforcementEnabled(
  state: FarmState,
  override?: boolean,
): boolean {
  // Delivery enforcement is state-derived and escalate-only at the dispatch
  // boundary: a caller cannot disable it by passing false. Only state that
  // actually carries delivery infrastructure can leave a non-standard run
  // direct; the legacy opt-in paths below remain for those config ids.
  if (override === true) return true;
  if (state.configId === 'standard') return true;
  if (state.elevator !== undefined) return true;
  if (state.configId.toLowerCase().includes('delivery')) return true;
  const root = asRecordValue(state);
  if (root?.['deliveryEnforcement'] === true) return true;
  const logistics = asRecordValue(root?.['logistics']);
  if (logistics?.['enforceDelivery'] === true) return true;
  const extendedSystems = asRecordValue(root?.['extendedSystems']);
  if (asRecordValue(extendedSystems?.['delivery'])?.['enforcement'] === true)
    return true;
  if (
    asRecordValue(extendedSystems?.['logistics'])?.['enforceDelivery'] === true
  )
    return true;
  if (
    asRecordValue(extendedSystems?.['marketSalePaths'])?.[
      'deliveryEnforcement'
    ] === true
  ) {
    return true;
  }
  return false;
}

/** As record value. */
function asRecordValue(value: unknown): UnknownRecord | undefined {
  return value !== null && typeof value === 'object'
    ? (value as UnknownRecord)
    : undefined;
}

/** Structured market system options exchanged between market system callers. */
export interface MarketSystemOptions {
  /** Catalog shock definitions advanced from the markets tick. */
  readonly supplyShocks?: SupplyShockCatalog;
  /** Product catalog used to map shocks to input-order categories. */
  readonly products?: ProductCatalog;
  /** Fallback hazard multiplier when the run config is absent. */
  readonly supplyShockFrequencyMultiplier?: number;
}

/** One market event on the board with its persisted start and end. */
export interface MarketEventReadout {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly active: boolean;
  readonly startTick: number;
  readonly startYearIndex: number;
  readonly startDay: number;
  readonly expiresAtTick: number;
  readonly endYearIndex: number;
  readonly endDay: number;
  readonly daysRemaining: number;
}

// @lat: [[events-markets#Markets and risks#Events]]
/**
 * Market events read from the persisted event records. Start and end come
 * from `startTick`/`expiresAtTick`, so the board can show the start day as
 * well as the days remaining instead of only a countdown.
 */
export function marketEventReadout(
  state: FarmState,
  clock: SimClock = state.clock,
): readonly MarketEventReadout[] {
  return (state.events ?? [])
    .filter(
      (event) =>
        event.eventId === 'price_spike' ||
        event.affectedSystems.includes('markets'),
    )
    .map((event) => {
      const start = clockAtTick(event.startTick);
      const end = clockAtTick(event.expiresAtTick);
      const active =
        event.startTick <= clock.ticks && clock.ticks < event.expiresAtTick;
      return {
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        severity: event.severity,
        active,
        startTick: event.startTick,
        startYearIndex: start.yearIndex,
        startDay: start.day,
        expiresAtTick: event.expiresAtTick,
        endYearIndex: end.yearIndex,
        endDay: end.day,
        daysRemaining: active
          ? Math.max(
              0,
              Math.ceil((event.expiresAtTick - clock.ticks) / PHASES_PER_DAY),
            )
          : 0,
      };
    })
    .sort(
      (left, right) =>
        left.startTick - right.startTick ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
    );
}

/**
 * Stable start/end notices for price spikes. Start is announced once when the
 * spike is first observed active; end is announced once after expiry, and only
 * for a spike a start notice was actually published for.
 */
function priceSpikeLifecycleNotices(
  events: FarmState['events'],
  clock: SimClock,
  notices: readonly NoticeState[],
): NoticeState[] {
  const ids = new Set(notices.map((notice) => notice.id));
  const result: NoticeState[] = [];
  for (const event of events) {
    if (event.eventId !== 'price_spike') continue;
    const startId = `NOTICE-PRICE-SPIKE-START-${event.id}`;
    const endId = `NOTICE-PRICE-SPIKE-END-${event.id}`;
    if (clock.ticks >= event.startTick && clock.ticks < event.expiresAtTick) {
      if (ids.has(startId)) continue;
      result.push({
        id: startId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'PRICE_SPIKE_START',
        message: `${event.name} started; the price bump expires at tick ${event.expiresAtTick}`,
      });
      ids.add(startId);
      continue;
    }
    if (
      clock.ticks >= event.expiresAtTick &&
      ids.has(startId) &&
      !ids.has(endId)
    ) {
      result.push({
        id: endId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'PRICE_SPIKE_END',
        message: `${event.name} ended; prices return to the unshocked close`,
      });
      ids.add(endId);
    }
  }
  return result;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Storage logistics and market settlement]]
/** Creates the system that updates prices, deliveries, storage, and contract settlements. */
export function createMarketSystem(
  grainHandling?: GrainHandlingCatalog,
  options: MarketSystemOptions = {},
): TickSystem {
  return {
    name: 'markets',
    run: (state, context) => {
      const clock = context.completedClock;
      const seed = systemSeed(context);
      const source =
        options.supplyShocks === undefined
          ? state
          : advanceSupplyShocks({
              state,
              clock,
              definitions: options.supplyShocks.shocks,
              seed,
              ...(options.supplyShockFrequencyMultiplier === undefined
                ? {}
                : {
                    frequencyMultiplier: options.supplyShockFrequencyMultiplier,
                  }),
              ...(options.products === undefined
                ? {}
                : { products: options.products }),
            }).state;
      const market = source.market ?? createMarketState();
      const steppedMarket = stepMarketPrices(
        market,
        seed,
        clock.day,
        clock.phase,
        clock.yearIndex,
        npcMarketPressureBpsByCrop(source.competitors),
      );
      const newClose =
        steppedMarket.lastClose?.yearIndex === clock.yearIndex &&
        steppedMarket.lastClose.day === clock.day &&
        (market.lastClose?.yearIndex !== clock.yearIndex ||
          market.lastClose.day !== clock.day);
      const spikeMultiplier = priceSpikeMultiplierAtTick(
        source.events,
        clock.ticks,
      );
      const marketAfterEvent = applyMarketPriceMultiplier(
        steppedMarket,
        spikeMultiplier,
      );
      const marketWithHistory = newClose
        ? recordMarketClose(marketAfterEvent, {
            yearIndex: clock.yearIndex,
            day: clock.day,
          })
        : marketAfterEvent;
      let next: FarmState = {
        ...source,
        market: marketWithHistory,
      };
      next = appendBoundedMarketNotices(
        next,
        priceSpikeLifecycleNotices(next.events, clock, next.notices),
      );
      const window = phaseWindow(clock.phase);
      const elapsedHours = (window.endHour - window.startHour + 24) % 24;
      const phaseWeather = weatherForStateRead({
        seed,
        climate: next.climate,
        yearIndex: clock.yearIndex,
        day: clock.day,
      });
      const wetHolding = advanceWetHoldingClocks(next.inventory, elapsedHours, {
        stagedOutdoor: (lot) => lotIsStagedOutdoor(lot, next.structures),
        precipMm: phaseWeather?.precipMm ?? 0,
      });
      if (wetHolding.inventory !== next.inventory) {
        next = { ...next, inventory: [...wetHolding.inventory] };
      }
      next = expireAerationEquilibria(next);
      if (wetHolding.limitsReached.length > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            ...wetHolding.limitsReached.map((lot) => ({
              id: uniqueNoticeId(
                `NOTICE-WET-LIMIT-${clock.yearIndex}-${clock.day}-${lot.lotId}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'WET_HOLDING_LIMIT',
              message: `Lot ${lot.lotId} reached its provisional ${lot.limitHours}-hour wet-holding limit; wet-bin spoilage prices via Night shrink (fresh bin prep cuts it every Night in any ruleset).`,
            })),
          ],
        };
      }
      next = settleDueForwardContracts(next, clock, grainHandling);
      if (clock.phase === 'night') {
        next = settleDueProcessing(next, clock);
        next = postFlowerCoolerOperatingCost(next, clock);
        next = applyDeliveryWindowMisses(next, clock);
        next = applySpecialtyDeliveryMisses(next, clock);
        next = settleExpiredFutures(next, clock);
        next = markFuturesToMarket(next, clock);
        next = enforceFuturesMaintenance(next, clock);
        next = settleLimitOrdersNight(next, clock, grainHandling);
        next = markOptionsToMarket(next, clock);
        next = postOptionMarginCalls(next, clock);
        const currentOrdinal = clock.yearIndex * 365 + clock.day;
        const nightWeather = weatherForStateRead({
          seed,
          climate: next.climate,
          yearIndex: clock.yearIndex,
          day: clock.day,
        });
        const nightRainMm = nightWeather?.precipMm ?? 0;
        const nightRelativeHumidityPct =
          nightWeather?.relativeHumidityPct ?? 55;
        let storageLossCents = 0;
        let heatingLossCents = 0;
        // T4: prep-gated Night shrink. A fresh prep record (swept/baited in the freshness window) cuts spoilage in every ruleset, including `standard`; absent, stale or partial prices as unprepped.
        // Wet bins take the hourly wet-bin helper with the prep multiplier, unprepped lots calibrated grain-quality decay, and staged lots outside a bushel bin open-air exposure loss.
        // Warm-grain predicate: one lot-temperature authority shared with the
        // sale-side storage readout.
        const structuresById = new Map(
          next.structures.map((structure) => [structure.id, structure]),
        );
        const siloHeatingNotices: NoticeState[] = [];
        // Resident moistures are read from the pre-shrink inventory so every
        // lot in a bin sees the same spread; co-located lots pay the mixing
        // share below, segregated lots pay nothing.
        const binMoistures = new Map<string, number[]>();
        const binHandlingClasses = new Map<
          string,
          (string | null | undefined)[]
        >();
        const binQuantities = new Map<string, number>();
        for (const lot of next.inventory) {
          if (lot.storageStructureId === undefined) {
            continue;
          }
          binQuantities.set(
            lot.storageStructureId,
            (binQuantities.get(lot.storageStructureId) ?? 0) +
              Math.max(0, lot.quantity),
          );
          const handling = lot.storageQuality?.handlingClass;
          if (handling !== undefined) {
            const classes =
              binHandlingClasses.get(lot.storageStructureId) ?? [];
            classes.push(handling);
            binHandlingClasses.set(lot.storageStructureId, classes);
          }
          if (typeof lot.moisturePct !== 'number') {
            continue;
          }
          const residents = binMoistures.get(lot.storageStructureId) ?? [];
          residents.push(lot.moisturePct);
          binMoistures.set(lot.storageStructureId, residents);
        }
        const inventory = next.inventory.map((lot) => {
          const grainLot = lot.unit === 'bu';
          const rootLot = isRootWeightUnit(lot.unit);
          const oilseedLot = isOilseedWeightLot(lot);
          const grainWeightLot = isGrainWeightLot(lot);
          if (lot.lastNightStorageOrdinal === currentOrdinal) {
            return lot;
          }
          // Single writer for root-lot decay: the agronomy Night pass owns storability-based
          // shrink and regrading via `advanceStoredCropQuality`. Skipping root weight units avoids
          // a second shrink and duplicate `storage` debit; roots without a storage record stay unchanged, grain/oilseed keep this path.
          if (rootLot) {
            return lot;
          }
          if (!grainLot && !oilseedLot && !grainWeightLot) {
            return lot;
          }
          const stored = lot.storageStructureId !== undefined;
          if (!stored && typeof lot.moisturePct !== 'number') {
            return lot;
          }
          const structure = stored
            ? structuresById.get(lot.storageStructureId as string)
            : undefined;
          const prepMultiplier =
            binPrepSpoilageMultiplier(
              structure,
              clock,
              lot.storageStructureId === undefined
                ? undefined
                : (binQuantities.get(lot.storageStructureId) ?? 0),
            ) *
            (stored && structure !== undefined
              ? failedStorageSpoilageFactor(next, structure.id)
              : 1);
          const spreadPct = binMixingSpreadPct(
            lot,
            lot.storageStructureId === undefined
              ? []
              : (binMoistures.get(lot.storageStructureId) ?? []),
            lot.storageStructureId === undefined
              ? undefined
              : (binHandlingClasses.get(lot.storageStructureId) ?? []),
          );
          // Staged outdoors: harvested grain with a recorded moisture that
          // sits outside a compatible bushel structure through the Night.
          const stagedOutdoor = lotIsStagedOutdoor(lot, next.structures);
          // A harvest-stamped clock also emits the heating notice before the
          // lot is binned; shrink still follows the correct staged/bin path.
          const wetBin = lot.wetHoldingLimitHours !== undefined;
          const heating =
            wetBin &&
            typeof lot.moisturePct === 'number' &&
            siloHeatingRisk(
              lot.moisturePct,
              lotBinTemperatureC(lot),
              lot.wetHoldingHours ?? 0,
              lot.storageQuality?.handlingClass === 'oilseed',
            );
          // One canonical shrink formula: the drying module owns wet/open-air/
          // bin decay plus the bin-mixing share and root weight conversions.
          const {
            loss,
            remainderBu: storageLossRemainderBu,
            wetHoursPriced,
          } = grainNightShrinkLoss({
            lot,
            prepMultiplier,
            moistureSpreadPct: spreadPct,
            stagedOutdoor,
            storageSensitive: isStorageSensitiveCrop(lot.productId),
            ...(lot.stagedExposure === undefined
              ? {}
              : { stageState: lot.stagedExposure }),
            rainMm: nightRainMm,
            relativeHumidityPct: nightRelativeHumidityPct,
            lossCarryBu: lot.storageLossRemainderBu ?? 0,
          });
          // Heating is a real one-night bushel loss, not just a notice: it is
          // priced through the shared helper and flows into value and grade
          // aging below, so the shrink ledger stays balanced.
          const heatingLossBu = heating
            ? siloHeatingLossBu(
                lot.quantity,
                1,
                SILO_HEATING_LOSS_RATE_PER_DAY,
                prepMultiplier,
              )
            : 0;
          const quantity = Math.max(0, lot.quantity - loss - heatingLossBu);
          const unitValueCents = lot.valueCents / Math.max(1, lot.quantity);
          const lotHeatingLossCents = Math.round(
            heatingLossBu * unitValueCents,
          );
          if (heating && heatingLossBu > 0) {
            heatingLossCents += lotHeatingLossCents;
            siloHeatingNotices.push({
              id: uniqueNoticeId(
                `NOTICE-SILO-HEATING-${clock.yearIndex}-${clock.day}-${lot.id}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'SILO_HEATING',
              message: `Lot ${lot.id} shows silo-heating risk (warm wet holding); Night shrink prices ${heatingLossBu} bu (${lotHeatingLossCents}c realized loss) via the silo path.`,
              realizedLossCents: lotHeatingLossCents,
              enablingTool: 'manage_storage',
            } as NoticeState);
          }
          const valueCents = Math.round(quantity * unitValueCents);
          storageLossCents += Math.round(loss * unitValueCents);
          const agedGrade =
            grainLot || oilseedLot || grainWeightLot
              ? grainGradeAfterAging(
                  lot.grade,
                  lot.storageQuality?.storageLossPct ?? 0,
                  (lot.quantity - quantity) / Math.max(1, lot.quantity),
                  lot.storageQuality,
                )
              : lot.grade;
          const settlementGrade = settlementGradeAfterStorage(
            agedGrade ?? lot.grade,
            spreadPct,
          );
          const grade = settlementGrade ?? lot.grade ?? null;
          const regraded = grade !== lot.grade;
          // Persist the Night's physical loss on the lot's own storage record
          // so processor/feed/forage outlets read the same cumulative loss the
          // shrink ledger just priced instead of a stale zero. The crop-quality
          // sweep stays the single writer for lots with a storability record.
          const nextStorageQuality =
            lot.storageQuality === undefined ||
            lot.storageQuality.storability !== undefined
              ? undefined
              : {
                  ...lot.storageQuality,
                  storageLossPct: Math.min(
                    0.95,
                    Math.max(
                      0,
                      (lot.storageQuality.storageLossPct ?? 0) +
                        (loss + heatingLossBu) / Math.max(1, lot.quantity),
                    ),
                  ),
                };
          const priorStage = lot.stagedExposure;
          const nextStagedExposure = stagedOutdoor
            ? {
                sinceYearIndex: priorStage?.sinceYearIndex ?? clock.yearIndex,
                sinceDay: priorStage?.sinceDay ?? clock.day,
                nightsPriced: (priorStage?.nightsPriced ?? 0) + 1,
                covered: priorStage?.covered ?? false,
                verminControlled: priorStage?.verminControlled ?? false,
                ...(priorStage?.coveredYearIndex === undefined
                  ? {}
                  : { coveredYearIndex: priorStage.coveredYearIndex }),
                ...(priorStage?.coveredDay === undefined
                  ? {}
                  : { coveredDay: priorStage.coveredDay }),
                ...(priorStage?.verminControlledYearIndex === undefined
                  ? {}
                  : {
                      verminControlledYearIndex:
                        priorStage.verminControlledYearIndex,
                    }),
                ...(priorStage?.verminControlledDay === undefined
                  ? {}
                  : { verminControlledDay: priorStage.verminControlledDay }),
                ...(priorStage?.inCart === true ? { inCart: true } : {}),
              }
            : undefined;
          return {
            ...lot,
            quantity,
            valueCents,
            grade,
            storageLossRemainderBu,
            lastNightStorageOrdinal: currentOrdinal,
            lastWetHoursPriced: wetHoursPriced ?? 0,
            ...(nextStagedExposure === undefined
              ? {}
              : { stagedExposure: nextStagedExposure }),
            ...(nextStorageQuality === undefined
              ? {}
              : { storageQuality: nextStorageQuality }),
            ...(regraded ? { lastMarketGradeAgeOrdinal: currentOrdinal } : {}),
          } as FarmState['inventory'][number];
        });
        next = {
          ...next,
          inventory: ageStoredGrainGradesNight(inventory, clock),
        };
        // Co-storage stamp: every grain/oilseed bin refreshes its mates' risk
        // indexes at Night so the sale-grade gate can price heating contagion
        // (and an aerated/dried or isolated wet lot stops uplifting its mates).
        next = applyCoStoredRiskIndexesNight(next);
        next = postMarketRealizedLoss(
          next,
          clock,
          'storage',
          storageLossCents,
          'inventory',
        );
        next = postMarketRealizedLoss(
          next,
          clock,
          'heating',
          heatingLossCents,
          'inventory',
        );
        if (siloHeatingNotices.length > 0) {
          next = {
            ...next,
            notices: [...next.notices, ...siloHeatingNotices],
          };
        }
        if ((next.elevator?.tickets ?? 0) > 0) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-ELEVATOR-${clock.yearIndex}-${clock.day}`,
                  next.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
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
                id: uniqueNoticeId(
                  `NOTICE-DRYING-${clock.yearIndex}-${clock.day}`,
                  next.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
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
                id: uniqueNoticeId(
                  `NOTICE-CONTRACTOR-${clock.yearIndex}-${clock.day}`,
                  next.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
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
          ) &&
          !forceMajeureRecordExpired(next.forceMajeure, clock)
        ) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
                  next.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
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
                  id: uniqueNoticeId(
                    `NOTICE-WET-HOLDING-${clock.yearIndex}-${clock.day}`,
                    next.notices,
                  ),
                  day: clock.day,
                  yearIndex: clock.yearIndex,
                  phase: clock.phase,
                  code: 'WET_HOLDING_SPOILAGE',
                  message: `Wet holding spoilage: ${spoiled}`,
                },
              ],
            };
          }
        }
      }
      const extendedSystems = next.extendedSystems;
      if (extendedSystems?.marketSalePaths !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-MARKET-SALE-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'MARKET_SALE_PATHS',
              message: 'Market sale paths updated',
            },
          ],
        };
      }
      if (extendedSystems?.storageLogistics !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-STORAGE-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'STORAGE_LOGISTICS',
              message: 'Storage logistics updated',
            },
          ],
        };
      }
      if (extendedSystems?.inputMarket !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-INPUT-MARKET-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'INPUT_MARKET',
              message: 'Input market updated',
            },
          ],
        };
      }
      if (extendedSystems?.elevatorGrading !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-ELEVATOR-GRADING-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'ELEVATOR_GRADING',
              message: 'Elevator grading updated',
            },
          ],
        };
      }
      if (extendedSystems?.dryingBin !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-DRYING-BIN-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'DRYING_BIN',
              message: 'Drying bin updated',
            },
          ],
        };
      }
      if (extendedSystems?.transactionFriction !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-TX-FRICTION-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'TRANSACTION_FRICTION',
              message: 'Transaction friction applied',
            },
          ],
        };
      }
      if (extendedSystems?.autoResume !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-AUTO-RESUME-${clock.yearIndex}-${clock.day}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'AUTO_RESUME',
              message: 'Work order auto-resume evaluated',
            },
          ],
        };
      }
      const settled = rechargeInputMarketStock(deliverDueInputOrders(next));
      const forecasts = resolveForecastRecords(
        settled.forecasts,
        clock,
        seed,
        cachedPriceResolver(settled.market?.closeHistory),
        settled.climate,
      );
      return forecasts === settled.forecasts
        ? settled
        : { ...settled, forecasts };
    },
  };
}

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
/** Published per-bushel cash penalty for a missed delivery window. */
export const DELIVERY_MISS_PENALTY_CENTS_PER_BU = 8;

/** Per-bunch delivery-window miss penalty for bunch-unit bookings. */
export const DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH = 8;

/** Unit-aware miss penalty: bunch bookings price per bunch, grain per bushel. */
export function deliveryMissPenaltyCentsFor(item: {
  readonly quantity?: number;
  readonly unit?: string;
}): number {
  const quantity = item.quantity ?? 0;
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  const rate =
    item.unit === 'bunch'
      ? DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH
      : DELIVERY_MISS_PENALTY_CENTS_PER_BU;
  return Math.round(quantity * rate);
}

/** Funds key recording unpenalized missed bushels for a buyer. */
export function deliveryMissKey(buyer: string): string {
  return `delivery_miss:${buyer}`;
}

/**
 * @deprecated Legacy funds-key reader retained for save compatibility only.
 * Delivery-window misses post a once-keyed cash loss and remove the booking,
 * and `getBuyerStanding` no longer prices the dead `delivery_miss:` funds key;
 * this helper is not on any live settlement path.
 */
export function deliveryMissPenaltyCents(
  funds: Readonly<Record<string, number>> | undefined,
  buyer: string,
): number {
  const bushels = funds?.[deliveryMissKey(buyer)] ?? 0;
  if (!Number.isFinite(bushels) || bushels <= 0) return 0;
  return Math.round(bushels * DELIVERY_MISS_PENALTY_CENTS_PER_BU);
}

/**
 * Closes delivery bookings whose window has passed without a haul. A missed
 * buyer window lowers that buyer's standing; the booking is removed so the
 * penalty is charged once. Deterministic and state-only.
 */
export function applyDeliveryWindowMisses(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const missed = state.scheduled.filter(
    (item) =>
      item.kind === 'delivery' &&
      (item.quantity ?? 0) > 1e-9 &&
      deliveryWindowMissed(
        item.dueDay,
        item.dueYearIndex ?? clock.yearIndex,
        clock.day,
        clock.yearIndex,
      ),
  );
  if (missed.length === 0) return state;

  const prior = state.extendedSystems?.marketSalePaths;
  const standing: Record<string, number> = {
    ...(prior?.counterpartyStanding ?? {}),
  };
  const notices = [...state.notices];
  for (const item of missed) {
    const buyer = item.rankedBuyerId ?? item.productId ?? 'elevator';
    const standingKey = standingKeyForBuyer(state, buyer);
    const daysLate = deliveryDaysLate(
      item.dueDay,
      item.dueYearIndex ?? clock.yearIndex,
      clock.day,
      clock.yearIndex,
    );
    const current =
      standing[standingKey] ?? getBuyerStanding(state, buyer).reputationScore;
    standing[standingKey] = clampStanding(
      current + deliveryWindowStandingDelta(daysLate),
    );
    notices.push({
      id: `NOTICE-DELIVERY-MISSED-${clock.yearIndex}-${clock.day}-${item.id}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'DELIVERY_WINDOW_MISSED',
      message: `Delivery booking ${item.id} to ${buyer} missed its window by ${daysLate} day(s)`,
    });
  }
  const missedIds = new Set(missed.map((item) => item.id));
  let penaltyCents = 0;
  for (const item of missed) {
    penaltyCents += deliveryMissPenaltyCentsFor(item);
  }
  const posted = postMarketRealizedLoss(
    state,
    clock,
    'delivery',
    penaltyCents,
    'cash',
  );
  const ledger = posted.ledger;
  for (const item of missed) {
    const amount = deliveryMissPenaltyCentsFor(item);
    const noticeIndex = notices.findIndex(
      (notice) =>
        notice.code === 'DELIVERY_WINDOW_MISSED' &&
        notice.id ===
          `NOTICE-DELIVERY-MISSED-${clock.yearIndex}-${clock.day}-${item.id}`,
    );
    const notice = notices[noticeIndex];
    if (notice !== undefined) {
      notices[noticeIndex] = {
        ...notice,
        message: `${notice.message}; ${amount}c posted to cash; ${amount}c realized loss (${item.unit ?? 'bu'} penalty)`,
        penaltyCents: amount,
        realizedLossCents: amount,
        unit: item.unit ?? 'bu',
        enablingTool: 'schedule_delivery',
      } as (typeof notices)[number];
    }
  }
  const missedState: FarmState = {
    ...state,
    ledger,
    finance: posted.finance,
    scheduled: state.scheduled.filter((item) => !missedIds.has(item.id)),
    notices,
    extendedSystems: {
      ...state.extendedSystems,
      marketSalePaths: {
        contracts: prior?.contracts ?? 0,
        ...prior,
        counterpartyStanding: standing,
      },
    },
  };
  return attributeMissedWindowsToDrivers(missedState, missed);
}

/**
 * Folds each missed delivery window into the performance record of the driver
 * who last held a haul order for that buyer, so a late load costs the bound
 * hand's score and incident count instead of only buyer standing. A booking
 * with no bound haul order (or an owner-run haul) leaves worker seams alone.
 */
function attributeMissedWindowsToDrivers(
  state: FarmState,
  missed: readonly FarmState['scheduled'][number][],
): FarmState {
  let next = state;
  for (const item of missed) {
    const buyer = item.rankedBuyerId ?? item.productId ?? 'elevator';
    for (let index = state.workOrders.length - 1; index >= 0; index -= 1) {
      const order = state.workOrders[index];
      if (
        order === undefined ||
        order.operation !== 'haul' ||
        order.effectData?.kind !== 'haul_grain' ||
        order.effectData.dest !== buyer ||
        order.operatorId === null ||
        order.operatorId === 'W-owner'
      ) {
        continue;
      }
      const workerId = order.operatorId;
      const seam = next.workerSeams?.find(
        (entry) => entry.workerId === workerId,
      );
      const score =
        Math.round(
          (performanceScore(seam) * (1 - PERFORMANCE_EWMA_WEIGHT) +
            0.3 * PERFORMANCE_EWMA_WEIGHT) *
            100,
        ) / 100;
      next = upsertWorkerSeam(next, {
        ...(seam ?? { workerId }),
        performanceScore: score,
        incidentCount: (seam?.incidentCount ?? 0) + 1,
      });
      break;
    }
  }
  return next;
}

/**
 * Speciality-contract delivery-window miss sweep. Signed specialty contracts
 * are carried on the `signedSpecialtyContracts` seam rather than a scheduled
 * row, so the generic delivery-miss sweep never sees them; this sweep posts
 * the once-keyed cash penalty, the notice and the counterparty-standing hit
 * for a signed contract whose delivery day passed unsettled.
 */
export function applySpecialtyDeliveryMisses(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const original =
    state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [];
  if (original.length === 0) return state;
  const contracts = [...original];
  const todayOrdinal = clock.yearIndex * 365 + clock.day;
  const prior = state.extendedSystems?.marketSalePaths;
  const standing: Record<string, number> = {
    ...(prior?.counterpartyStanding ?? {}),
  };
  const notices = [...state.notices];
  let ledger = state.ledger;
  let changed = false;
  for (let index = 0; index < contracts.length; index += 1) {
    const contract = contracts[index];
    if (contract === undefined) continue;
    if (contract.status !== 'signed') continue;
    if (contract.deliveryDay === undefined) continue;
    const dueOrdinal =
      (contract.deliveryYearIndex ?? clock.yearIndex) * 365 +
      contract.deliveryDay;
    // A recurring order can deliver its commitment across several lots, so it
    // stays open through the published grace window before the miss sweep
    // charges the remaining shortfall once and closes the contract.
    const graceDays =
      contract.recurring === true ? SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS : 0;
    if (todayOrdinal <= dueOrdinal + graceDays) continue;
    const onceKey = `specialty-delivery-miss:${contract.id}`;
    if (hasLedgerOnceKey(ledger, onceKey)) continue;
    const committed = contract.committedQuantity;
    const delivered = contract.deliveredQuantity ?? 0;
    if (committed !== undefined && delivered >= committed - 1e-9) continue;
    if (committed === undefined && contract.settledLotIds.length > 0) continue;
    const quantity =
      committed !== undefined
        ? Math.max(1, committed - delivered)
        : contract.settledLotIds.length === 0 &&
            typeof contract.committedQuantity === 'number' &&
            contract.committedQuantity > 0
          ? contract.committedQuantity
          : 1;
    const unit = contract.unit ?? 'bu';
    const shortfallCents = specialtyShortfallCents(
      contract.programmeId,
      quantity,
    );
    const penaltyCents =
      shortfallCents > 0
        ? shortfallCents
        : deliveryMissPenaltyCentsFor({ quantity, unit });
    const buyer = contract.buyer ?? contract.programmeId;
    const standingKey = standingKeyForBuyer(state, buyer);
    const daysLate = deliveryDaysLate(
      contract.deliveryDay,
      contract.deliveryYearIndex ?? clock.yearIndex,
      clock.day,
      clock.yearIndex,
    );
    const current =
      standing[standingKey] ?? getBuyerStanding(state, buyer).reputationScore;
    standing[standingKey] = clampStanding(
      current + deliveryWindowStandingDelta(daysLate),
    );
    if (penaltyCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        clock,
        `Specialty delivery window missed: ${contract.programmeId}`,
        [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: penaltyCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: penaltyCents },
        ],
        onceKey,
      );
    }
    notices.push({
      id: `NOTICE-DELIVERY-MISSED-${clock.yearIndex}-${clock.day}-${contract.id}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'DELIVERY_WINDOW_MISSED',
      message: `Specialty contract ${contract.id} (${contract.programmeId}) missed its delivery window by ${daysLate} day(s); ${penaltyCents}c shortfall posted to cash`,
      penaltyCents,
      enablingTool: 'sign_specialty_contract',
    } as (typeof notices)[number]);
    contracts[index] = {
      ...contract,
      status: 'missed',
      missedYearIndex: clock.yearIndex,
      missedDay: clock.day,
    };
    changed = true;
  }
  if (!changed) return state;
  const cashCents = accountBalanceCents(ledger, 'cash');
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents },
    notices,
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: { contracts },
      marketSalePaths: {
        contracts: prior?.contracts ?? 0,
        ...prior,
        counterpartyStanding: standing,
      },
    },
  };
}

/**
 * Settles due livestock-processing receivables into cash. `send_to_processing`
 * used to remove head and leave a dead-letter schedule entry with no payout;
 * the receivable is now recognized at send and collected here.
 */
function settleDueProcessing(state: FarmState, clock: SimClock): FarmState {
  const now = clock.yearIndex * 365 + clock.day;
  const due = state.scheduled.filter(
    (item) =>
      item.kind === 'processing' &&
      (item.dueYearIndex ?? clock.yearIndex) * 365 + (item.dueDay ?? 0) <= now,
  );
  if (due.length === 0) return state;
  return settleProcessingItems(state, clock, due);
}

/** Settle processing items. */
function settleProcessingItems(
  state: FarmState,
  clock: SimClock,
  due: FarmState['scheduled'],
): FarmState {
  let next = state;
  for (const item of due) {
    const amount = item.amountCents ?? 0;
    // A missed/short pickup leaves a booked receivable that will never be
    // collected. Write it off exactly once against `losses` so the receivable
    // does not linger as phantom NAV after the scheduled amount was reduced.
    const missed = item.missedPickupCents;
    if (Number.isSafeInteger(missed) && (missed as number) > 0) {
      const writeOffLedger = postLedgerEntry(
        next.ledger,
        clock,
        `Processor missed pickup write-off: ${item.id}`,
        [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: missed as number,
          },
          {
            accountId: 'receivables',
            direction: 'credit',
            amountCents: missed as number,
          },
        ],
        `PROCESSING-MISSED-PICKUP:${item.id}:${item.pickupMissCount ?? 0}`,
      );
      next = {
        ...next,
        ledger: writeOffLedger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(writeOffLedger, 'cash'),
        },
      };
    }
    if (amount > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `Processor payment: ${item.id}`,
        [
          { accountId: 'cash', direction: 'debit', amountCents: amount },
          {
            accountId: 'receivables',
            direction: 'credit',
            amountCents: amount,
          },
        ],
        `PROCESSING-PAYMENT:${item.id}`,
      );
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
    // A settled pickup closes the herd's pickup history: the date is recorded
    // and a clean pickup clears the miss counter (a rescheduled miss keeps it).
    if (item.sourceHerdId !== undefined) {
      const cleanPickup = (item.missedPickupCents ?? 0) <= 0;
      next = {
        ...next,
        livestock: next.livestock.map((herd) =>
          herd.id === item.sourceHerdId
            ? {
                ...herd,
                lastPickupYearIndex: clock.yearIndex,
                lastPickupDay: clock.day,
                ...(cleanPickup ? { pickupMisses: 0 } : {}),
              }
            : herd,
        ),
      };
    }
  }
  return next;
}

/**
 * Builds a balanced posting for releasing margin and realizing futures P&L.
 * Losses beyond the posted margin become an accounts-payable obligation so the
 * posting balances even when a position moves against the farmer.
 */
export function futuresSettlementEntries(
  marginCents: number,
  pnlCents: number,
): LedgerEntry[] {
  const cashBack = Math.max(0, marginCents + pnlCents);
  const entries: LedgerEntry[] = [];
  if (cashBack > 0) {
    entries.push({
      accountId: 'cash',
      direction: 'debit',
      amountCents: cashBack,
    });
  }
  if (marginCents > 0) {
    entries.push({
      accountId: 'margin',
      direction: 'credit',
      amountCents: marginCents,
    });
  }
  if (pnlCents < 0) {
    entries.push({
      accountId: 'marketing',
      direction: 'debit',
      amountCents: -pnlCents,
    });
    const unpaid = Math.max(0, -pnlCents - marginCents);
    if (unpaid > 0) {
      entries.push({
        accountId: 'accounts_payable',
        direction: 'credit',
        amountCents: unpaid,
      });
    }
  } else if (pnlCents > 0) {
    entries.push({
      accountId: 'other_income',
      direction: 'credit',
      amountCents: pnlCents,
    });
  }
  return entries;
}

// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Maintenance floor for one futures position at the live mark. The published
 * percentage is the baseline; a poor broker standing widens the floor, so
 * lower reputation cannot be used to defer a margin call. Owner: market-system.
 * Sync: mirrors `FUTURES_MAINTENANCE_MARGIN_RATE` and the neutral standing of 50.
 */
export function futuresMaintenanceFloorCents(
  state: FarmState,
  position: { readonly crop: string; readonly quantityBu: number },
  markCentsPerUnit: number,
): number {
  const notional = Math.round(markCentsPerUnit * position.quantityBu);
  const score = getReputationScore(state, COUNTERPARTY.processor);
  const standingFactor = Math.round((1 + (50 - score) / 500) * 1000) / 1000;
  return Math.round(notional * _MAINTENANCE_MARGIN_RATE * standingFactor);
}

/** Nights granted to cure a futures margin call before forced liquidation. */
export const FUTURES_MARGIN_CURE_DAYS = 3;
export const FUTURES_MARGIN_ENABLING_TOOL = 'deposit_futures_margin';

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
/** Posts cash into one futures position's margin account from state-owned cash. */
export function depositFuturesMargin(
  state: FarmState,
  positionId: string,
  amountCents: number,
  clock: SimClock,
  depositId?: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly positionId: string;
        readonly amountCents: number;
        readonly marginCents: number;
        readonly replayed?: boolean;
      };
    }
  | { readonly ok: false; readonly code: string } {
  const market = state.market ?? createMarketState();
  // A caller-supplied deposit id makes the transfer idempotent: a retried
  // cure with the same id finds the posting's once key and posts nothing.
  const onceKey =
    depositId !== undefined && depositId.length > 0
      ? `FUTURES-DEPOSIT:${positionId}:${depositId}`
      : undefined;
  const replayed =
    onceKey !== undefined &&
    state.ledger.postings.some((entry) => entry.onceKey === onceKey);
  const index = (market.positions ?? []).findIndex(
    (candidate) => candidate.id === positionId,
  );
  const position = (market.positions ?? [])[index];
  if (position === undefined) {
    // The same deposit tool cures an open short-option margin call: the option
    // id never collides with a futures id, so one lookup path is unambiguous.
    const optionPositions = state.options?.positions ?? [];
    const optionIndex = optionPositions.findIndex(
      (candidate) => candidate.id === positionId,
    );
    const optionPosition = optionPositions[optionIndex];
    if (optionPosition === undefined) {
      return { ok: false, code: 'UNKNOWN_POSITION' };
    }
    if (replayed) {
      return {
        ok: true,
        state,
        data: {
          positionId,
          amountCents,
          marginCents: optionPosition.marginCents ?? 0,
          replayed: true,
        },
      };
    }
    if (
      optionPosition.side !== 'short' ||
      optionPosition.status !== 'open' ||
      !Number.isSafeInteger(amountCents) ||
      amountCents <= 0 ||
      state.finance.cashCents < amountCents
    ) {
      return { ok: false, code: 'INVALID_DEPOSIT' };
    }
    const ledger = postLedgerEntry(
      state.ledger,
      clock,
      `Option margin deposit: ${positionId}`,
      [
        { accountId: 'margin', direction: 'debit' as const, amountCents },
        { accountId: 'cash', direction: 'credit' as const, amountCents },
      ],
      onceKey,
    );
    const underlyingPriceCents = marketPrice(
      state.market ?? createMarketState(),
      optionPosition.underlyingCropId,
    );
    const dueAfter = optionMarginCallCents({
      position: {
        ...optionPosition,
        marginCents: (optionPosition.marginCents ?? 0) + amountCents,
      },
      underlyingPriceCents,
      maintenancePct: optionMaintenanceMarginPct(),
      standingScore: getReputationScore(state, COUNTERPARTY.processor),
    });
    const cured = dueAfter <= 0;
    const optionPositionsAfter = optionPositions.map(
      (candidate, candidateIndex) => {
        if (candidateIndex !== optionIndex) return candidate;
        const {
          marginCallDeadlineDay: _deadline,
          marginCallYearIndex: _callYear,
          ...cleared
        } = candidate;
        return {
          ...(cured ? cleared : candidate),
          marginCents: (candidate.marginCents ?? 0) + amountCents,
        };
      },
    );
    return {
      ok: true,
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        options: { ...state.options, positions: optionPositionsAfter },
      },
      data: {
        positionId,
        amountCents,
        marginCents: (optionPosition.marginCents ?? 0) + amountCents,
      },
    };
  }
  if (replayed) {
    return {
      ok: true,
      state,
      data: {
        positionId,
        amountCents,
        marginCents: position.marginCents,
        replayed: true,
      },
    };
  }
  if (
    !Number.isSafeInteger(amountCents) ||
    amountCents <= 0 ||
    state.finance.cashCents < amountCents
  ) {
    return { ok: false, code: 'INVALID_DEPOSIT' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Futures margin deposit: ${positionId}`,
    [
      {
        accountId: 'margin',
        direction: 'debit' as const,
        amountCents,
      },
      {
        accountId: 'cash',
        direction: 'credit' as const,
        amountCents,
      },
    ],
    onceKey,
  );
  // A deposit only cures the call when the resulting equity actually reaches
  // the standing-aware maintenance floor; a token deposit must not restart
  // the liquidation clock.
  const mark =
    position.markCents ??
    futuresMarkPriceCents(market, position, clock.yearIndex, clock.day);
  const direction = position.side === 'long' ? 1 : -1;
  const unrealized = Math.round(
    (mark - position.entryPriceCents) * position.quantityBu * direction,
  );
  const equityAfter = position.marginCents + amountCents + unrealized;
  const floorAfter = futuresMaintenanceFloorCents(state, position, mark);
  const cured = equityAfter >= floorAfter;
  const positions = (market.positions ?? []).map(
    (candidate, candidateIndex) => {
      if (candidateIndex !== index) return candidate;
      const {
        marginCallDeadlineDay: _deadline,
        marginCallYearIndex: _callYear,
        ...cleared
      } = candidate;
      return {
        ...(cured ? cleared : candidate),
        marginCents: candidate.marginCents + amountCents,
      };
    },
  );
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      market: { ...market, positions },
    },
    data: {
      positionId,
      amountCents,
      marginCents: position.marginCents + amountCents,
    },
  };
}

/** Enforces futures maintenance margin at Night with the standing-aware floor. */
function enforceFuturesMaintenance(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const positions = state.market?.positions ?? [];
  if (positions.length === 0) return state;
  let next = state;
  for (const position of positions) {
    const mark =
      position.markCents ??
      futuresMarkPriceCents(
        next.market ?? createMarketState(),
        position,
        clock.yearIndex,
        clock.day,
      );
    const direction = position.side === 'long' ? 1 : -1;
    const unrealized = Math.round(
      (mark - position.entryPriceCents) * position.quantityBu * direction,
    );
    const equity = position.marginCents + unrealized;
    const floor = futuresMaintenanceFloorCents(next, position, mark);
    if (equity >= floor) {
      // A recovered position no longer carries a live margin call: leaving the
      // old deadline behind would liquidate it immediately on the next dip
      // with no fresh call or cure window.
      if (
        position.marginCallDeadlineDay !== undefined ||
        position.marginCallYearIndex !== undefined
      ) {
        const {
          marginCallDeadlineDay: _deadline,
          marginCallYearIndex: _callYear,
          ...cleared
        } = position;
        next = {
          ...next,
          market: {
            ...(next.market ?? createMarketState()),
            positions: (next.market?.positions ?? []).map((candidate) =>
              candidate.id === position.id ? cleared : candidate,
            ),
          },
        };
      }
      continue;
    }
    // Compare absolute ordinals: a call issued near the year boundary can
    // carry a deadline past day 365, and must not become overdue just because
    // the calendar rolled into the next crop year.
    const callYearIndex = position.marginCallYearIndex ?? clock.yearIndex;
    const overdue =
      position.marginCallDeadlineDay !== undefined &&
      clock.yearIndex * 365 + clock.day >=
        callYearIndex * 365 + position.marginCallDeadlineDay;
    if (!overdue) {
      if (position.marginCallDeadlineDay === undefined) {
        const { marginCallDeadlineDay: _oldDay, ...callTarget } = position;
        next = {
          ...next,
          market: {
            ...(next.market ?? createMarketState()),
            positions: (next.market?.positions ?? []).map((candidate) =>
              candidate.id === position.id
                ? {
                    ...callTarget,
                    marginCallDeadlineDay: clock.day + FUTURES_MARGIN_CURE_DAYS,
                    marginCallYearIndex: clock.yearIndex,
                  }
                : candidate,
            ),
          },
          notices: [
            ...next.notices,
            {
              id: `NOTICE-MARGIN-CALL-${position.id}-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'MARGIN_CALL',
              message: `Futures position ${position.id} is below maintenance; deposit margin by day ${clock.day + FUTURES_MARGIN_CURE_DAYS} or it will be liquidated`,
              enablingTool: FUTURES_MARGIN_ENABLING_TOOL,
            },
          ],
        };
      }
      continue;
    }
    // Forced liquidation after the cure window: release margin, realize the loss, notify.
    const entries = futuresSettlementEntries(position.marginCents, unrealized);
    const settlementLedger = postLedgerEntry(
      next.ledger,
      clock,
      `Futures liquidated: ${position.id}`,
      entries,
      `FUTURES-LIQUIDATION:${position.id}`,
    );
    const remainingDays = Math.max(
      0,
      (position.expiryYearIndex - clock.yearIndex) * 365 +
        position.expiryDay -
        clock.day,
    );
    const fee = postExchangeFee(
      settlementLedger,
      clock,
      `Futures exchange fee: ${position.id}`,
      `futures-exchange-fee:${position.id}:liquidate`,
      Math.round(mark * position.quantityBu),
      remainingDays,
    );
    const ledger = fee.ledger;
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
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'MARGIN_LIQUIDATION',
          message: `Futures position ${position.id} liquidated below maintenance margin`,
        },
      ],
    };
    // A forced liquidation is a remembered default: the broker's standing
    // drops so the wider maintenance floor and later terms reflect it.
    next = recordDefaultReputation(
      next,
      COUNTERPARTY.processor,
      Math.max(0, -unrealized),
      'futures position liquidated below maintenance',
    );
  }
  return next;
}

export { counterpartySalePriceCents } from './markets.ts';

/**
 * Margin asset held on the ledger at Night, exposed for NAV consumers. The
 * scoring bucket itself lives outside this module (see final integration
 * notes); this helper is the single engine-derived source for that bucket.
 */
export function futuresMarginAssetCents(state: FarmState): number {
  return accountBalanceCents(state.ledger, 'margin');
}

/**
 * Mark-to-market claim on open futures and option positions, in cents. Futures
 * carry no premium at entry so their fair value is unrealized P&L at the engine
 * mark; an option's fair value is its signed mark (long asset, short liability),
 * with the premium already reflected in cash at open. Both marks are recomputed
 * from market state and calendar, never from a caller quote. This is the single
 * authority NAV uses to lift `margin` off par to a live mark.
 */
export function openPositionMarkToMarketCents(
  state: FarmState,
  clock: SimClock = state.clock,
): number {
  const market = state.market ?? createMarketState();
  let total = 0;
  for (const position of market.positions ?? []) {
    const mark = futuresMarkPriceCents(
      market,
      position,
      clock.yearIndex,
      clock.day,
    );
    const direction = position.side === 'long' ? 1 : -1;
    const pnl = Math.round(
      (mark - position.entryPriceCents) * position.quantityBu * direction,
    );
    if (Number.isSafeInteger(pnl)) total += pnl;
  }
  for (const position of state.options?.positions ?? []) {
    if (position.status !== 'open') continue;
    const markValueCents = optionMarkValueCents(
      position,
      marketPrice(market, position.underlyingCropId),
      clock.yearIndex,
      clock.day,
    );
    if (Number.isSafeInteger(markValueCents)) total += markValueCents;
  }
  return Number.isSafeInteger(total) ? total : 0;
}

/**
 * Next sequence for a run-local id family, above every live and settled id in
 * state. Unlike `length + 1`, a settled/deleted row cannot cause id reuse and a
 * replay cannot mint a collision; ids are state-scoped rather than count-based.
 */
export function nextMonotonicSequence(
  prefix: string,
  taken: Iterable<string>,
): number {
  let highest = 0;
  for (const id of taken) {
    if (!id.startsWith(prefix)) continue;
    const tail = id.slice(prefix.length);
    const separator = tail.lastIndexOf('-');
    const digits = separator >= 0 ? tail.slice(separator + 1) : tail;
    if (!/^\d+$/.test(digits)) continue;
    const sequence = Number(digits);
    if (Number.isSafeInteger(sequence) && sequence > highest) {
      highest = sequence;
    }
  }
  return highest + 1;
}

/** State-scoped futures position id (never recycled after settlement). */
export function nextFuturesPositionId(
  state: FarmState,
  clock: SimClock = state.clock,
): string {
  const market = state.market ?? createMarketState();
  // Settlement removes a position but leaves its exchange-fee postings in the
  // ledger, so the high-water must read those too: a count of live positions
  // would re-mint a closed id and the fee once-key would waive the new fee.
  const ledgerIds = state.ledger.postings
    .map((posting) => posting.onceKey)
    .filter((key): key is string => typeof key === 'string')
    .map((key) => {
      const at = key.indexOf('FUT-');
      if (at < 0) return '';
      const tail = key.slice(at);
      const colon = tail.indexOf(':');
      return colon < 0 ? tail : tail.slice(0, colon);
    })
    .filter((id) => id.length > 0);
  const sequence = nextMonotonicSequence('FUT-', [
    ...(market.positions ?? []).map((position) => position.id),
    ...ledgerIds,
  ]);
  return `FUT-${clock.yearIndex}-${clock.day}-${String(sequence).padStart(3, '0')}`;
}

/** State-scoped scheduled-row id (never recycled after a Night settlement). */
export function nextScheduledRowId(
  state: FarmState,
  clock: SimClock = state.clock,
): string {
  const sequence = nextMonotonicSequence(
    'SCHED-',
    state.scheduled.map((item) => item.id),
  );
  return `SCHED-${clock.yearIndex}-${clock.day}-${String(sequence).padStart(4, '0')}`;
}

/** Pre-sale block returned by the Night limit-order gate. */
interface LimitFillBlock {
  readonly code: string;
  readonly reason: string;
  readonly enablingTool: string;
  readonly action?: string;
}

/** State-derived handling computed before a Night limit fill is allowed. */
interface LimitFillHandling {
  readonly block: LimitFillBlock | null;
  readonly dryingFeeCents: number;
  readonly paidQuantityBu: number;
}

/**
 * Applies the same lien, identity, finished-good and severe-moisture gates the
 * daytime outlets apply. Nothing is charged until every structural gate has
 * passed; the drying fee and shrink are derived only from the catalog profile.
 */
function limitOrderFillHandling(
  state: FarmState,
  lot: FarmState['inventory'][number],
  quantity: number,
  clock: SimClock,
  grainHandling?: GrainHandlingCatalog,
): LimitFillHandling {
  const empty: LimitFillHandling = {
    block: null,
    dryingFeeCents: 0,
    paidQuantityBu: quantity,
  };
  // A flower bunch has no night-close bushel quote; refuse it with the same
  // code the daytime limit-order tool uses. Owner: market Night pass.
  // Sync: uses the shared bushel-only gate, not a lot-unit reinterpretation.
  const ornamental = bushelOnlyLotBlock(lot);
  if (ornamental !== null) {
    return {
      ...empty,
      block: {
        code: ornamental.code,
        reason: ornamental.reason,
        enablingTool: 'sell_direct',
      },
    };
  }
  const pestGate = storagePestBuyerGate(state, lot.id);
  if (!pestGate.ok) {
    return {
      ...empty,
      block: {
        code: pestGate.code,
        reason: `lot is pest-contaminated; use ${pestGate.data.enablingTool} for a paid bait/clean before sale`,
        enablingTool: pestGate.data.enablingTool,
      },
    };
  }
  // Night fills are a cash sale and must refuse the same persisted hold,
  // quarantine and unsound-grade truth as the daytime sell_spot gate. Owner:
  // market Night pass. Sync: delegates to the shared food-safety check; no
  // distinct night-only grade interpretation is allowed.
  const gradeHold = lotGradeHoldQuarantineBlock(lot, clock);
  if (gradeHold !== null) {
    return {
      ...empty,
      block: {
        code: gradeHold.code,
        reason: 'lot is held, quarantined or unsound at Night close',
        enablingTool: gradeHold.enablingTool,
      },
    };
  }
  // A graded lot past its dated shelf life (or in withdrawal) must be blocked
  // here too: the fill below settles through `sellSpotLot`, whose own gate
  // throws, and an unblocked Night fill would turn that into a harness fault.
  const gradedBlock = gradedLotSettlementBlock(state, lot, clock);
  if (gradedBlock !== null) {
    return {
      ...empty,
      block: {
        code: gradedBlock.code,
        reason: gradedBlock.reason,
        enablingTool: gradedBlock.enablingTool,
      },
    };
  }
  const byproduct = byproductSaleGate(lot.productId);
  if (!byproduct.sellable) {
    return {
      ...empty,
      block: {
        code: byproduct.code,
        reason: byproduct.reason,
        enablingTool: byproduct.enablingTool ?? 'get_inventory',
      },
    };
  }
  const lien = lienSaleGuard(state.programsState?.applications ?? [], lot.id);
  if (!lien.allowed) {
    return {
      ...empty,
      block: {
        code: 'SALE_REQUIRES_LIEN_RELEASE',
        reason: lien.reason ?? 'lien release required',
        enablingTool: lien.enablingTool ?? 'release_lien',
      },
    };
  }
  const standing = buyerStandingBlock(state, 'elevator');
  if (standing !== null) {
    return {
      ...empty,
      block: {
        code: standing.code,
        reason: 'buyer is blacklisted',
        enablingTool: standing.enablingTool,
      },
    };
  }
  const identity = lot.specialtyIdentity;
  if (identity?.programmeId !== undefined) {
    if (
      !SPECIALTY_PROGRAMME_TERMS.some(
        (terms) => terms.programmeId === identity.programmeId,
      )
    ) {
      return {
        ...empty,
        block: {
          code: 'IDENTITY_GATES_FAILED',
          reason: 'unknown specialty programme on lot',
          enablingTool: 'sample_lot',
        },
      };
    }
    const gates = specialtyIdentityGates(identity.programmeId, identity);
    if (!gates.allMet) {
      return {
        ...empty,
        block: {
          code: 'IDENTITY_GATES_FAILED',
          reason: 'persisted identity gates are not all met',
          enablingTool: 'sample_lot',
        },
      };
    }
  }
  if (lot.productId.startsWith('processed_')) {
    const block = finishedGoodSaleGate(state, lot, clock);
    if (block !== null) {
      const refusal = finishedGoodSaleRefusal(block, lot.id);
      return {
        ...empty,
        block: {
          code: refusal?.code ?? block,
          reason: refusal?.reason ?? 'finished-good sale gate blocked the lot',
          enablingTool: refusal?.enablingTool ?? 'get_food_safety_status',
        },
      };
    }
  }
  const profile = grainHandling?.profiles.find(
    (candidate) =>
      candidate.crop_id === lot.productId ||
      candidate.crop_id === marketCrop(lot.productId),
  );
  if (
    profile === undefined ||
    (profile.handling_class !== 'grain' &&
      profile.handling_class !== 'oilseed') ||
    lot.unit !== 'bu' ||
    typeof lot.moisturePct !== 'number'
  ) {
    return empty;
  }
  const severeGate = profile.elevator_severe_moisture_pct;
  if (severeGate !== null && lot.moisturePct > severeGate) {
    return {
      ...empty,
      block: {
        code: 'ELEVATOR_REJECTED',
        reason: 'severe moisture at Night close',
        enablingTool: 'manage_storage',
        action: 'dry_batch',
      },
    };
  }
  const dryingGate = profile.elevator_drying_gate_pct;
  if (dryingGate === null || lot.moisturePct <= dryingGate) return empty;
  const feeRange = profile.elevator_drying_fee_cents_per_bu_per_point;
  const shrinkRange = profile.elevator_shrink_pct_per_moisture_point;
  const dryingFeeCents = commercialDryingFeeCents(
    quantity,
    lot.moisturePct - dryingGate,
    commercialScheduleFromFeeBand(
      feeRange === null ? null : (feeRange.min + feeRange.max) / 2,
      feeRange === null ? PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU : 0,
    ),
  );
  const shrink = elevatorScaleShrink(
    quantity,
    lot.moisturePct,
    dryingGate,
    shrinkRange === null ? null : (shrinkRange.min + shrinkRange.max) / 2,
  );
  return {
    block: null,
    dryingFeeCents,
    paidQuantityBu: shrink.paidQuantityBu,
  };
}

// @lat: [[events-markets#Markets and risks#Market report rhythm]]
/**
 * Evaluates parked resting orders (limit and stop) against the engine close:
 * a limit order crosses when the close is at or above its threshold, a stop
 * order when the close is at or below it. The engine quote is the executed
 * price and gated lots are rejected with a specific enabling tool.
 */
export function settleLimitOrdersNight(
  state: FarmState,
  clock: SimClock,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  const resting = state.scheduled.filter(
    (item) => item.kind === 'limit_order' || item.kind === 'stop_order',
  );
  if (resting.length === 0) return state;
  let next = state;
  for (const item of resting) {
    const isStop = item.kind === 'stop_order';
    const orderLabel = isStop ? 'Stop' : 'Limit';
    const noticePrefix = isStop ? 'STOP' : 'LIMIT';
    // Reject ornamental orders at the queue head: no lot matching is needed
    // to know a bunch cannot fill at a bushel close.
    const orderCrop = item.productId ?? '';
    const cropBlock = bushelOnlyCropBlock(orderCrop);
    if (cropBlock !== null) {
      next = appendBoundedMarketNotices(
        {
          ...next,
          scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
        },
        [
          {
            id: `NOTICE-${noticePrefix}-REJECTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: cropBlock.code,
            message: `${orderLabel} order ${item.id} rejected at Night close: ${cropBlock.reason}`,
          },
        ],
      );
      continue;
    }
    const market = next.market ?? createMarketState();
    const saleable = next.inventory.filter(
      (candidate) =>
        candidate.quantity -
          cropShareReservedQuantity(next, candidate.id) -
          haulReservedQuantity(next, candidate.id) >
          1e-9 && candidate.unit === 'bu',
    );
    // A named lot is an exact identity: if it is missing or no longer
    // saleable, reject the order rather than substituting another lot. An
    // unnamed order must name a product; never liquidate saleable[0].
    let lot: (typeof saleable)[number] | undefined;
    if (item.inventoryLotId !== undefined) {
      lot = saleable.find((candidate) => candidate.id === item.inventoryLotId);
      const lotMismatch =
        lot !== undefined &&
        item.productId !== undefined &&
        lot.productId !== item.productId;
      if (lot === undefined || lotMismatch) {
        next = appendBoundedMarketNotices(
          {
            ...next,
            scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
          },
          [
            {
              id: `NOTICE-${noticePrefix}-REJECTED-${item.id}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: isStop
                ? 'STOP_ORDER_LOT_MISSING'
                : 'LIMIT_ORDER_LOT_MISSING',
              message: lotMismatch
                ? `${orderLabel} order ${item.id} rejected: productId disagrees with the named lot product`
                : `${orderLabel} order ${item.id} rejected: named lot ${item.inventoryLotId} is missing or unsaleable; no substitute lot was sold`,
            },
          ],
        );
        continue;
      }
    } else if (item.productId !== undefined) {
      lot = saleable.find(
        (candidate) => candidate.productId === item.productId,
      );
    } else {
      next = appendBoundedMarketNotices(
        {
          ...next,
          scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
        },
        [
          {
            id: `NOTICE-${noticePrefix}-REJECTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: isStop ? 'STOP_ORDER_LOT_MISSING' : 'LIMIT_ORDER_LOT_MISSING',
            message: `${orderLabel} order ${item.id} rejected: no lot or product identity`,
          },
        ],
      );
      continue;
    }
    const limitCents = item.amountCents ?? 0;
    const crop = item.productId ?? lot?.productId;
    const closeCents = crop === undefined ? 0 : marketPrice(market, crop);
    const quoteCents =
      lot === undefined
        ? closeCents
        : spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator)
            .priceCentsPerUnit;
    const dueYearIndex = item.dueYearIndex ?? clock.yearIndex;
    const due =
      dueYearIndex < clock.yearIndex ||
      (dueYearIndex === clock.yearIndex && item.dueDay <= clock.day);
    const fillQuantity = Math.min(
      Math.max(
        0,
        (lot?.quantity ?? 0) -
          (lot === undefined
            ? 0
            : cropShareReservedQuantity(next, lot.id) +
              haulReservedQuantity(next, lot.id)),
      ),
      item.quantity ?? lot?.quantity ?? 0,
    );
    const handling =
      lot === undefined
        ? null
        : limitOrderFillHandling(next, lot, fillQuantity, clock, grainHandling);
    const canFill =
      lot !== undefined &&
      crop !== undefined &&
      handling !== null &&
      handling.block === null &&
      fillQuantity > 0 &&
      limitCents > 0 &&
      (isStop ? quoteCents <= limitCents : quoteCents >= limitCents);
    if (handling?.block !== undefined && handling.block !== null) {
      const block = handling.block;
      next = appendBoundedMarketNotices(
        {
          ...next,
          scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
        },
        [
          {
            id: `NOTICE-${noticePrefix}-REJECTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: block.code,
            message: `${orderLabel} order ${item.id} rejected at Night close: ${block.reason}; enablingTool: ${block.enablingTool}${block.action === undefined ? '' : `:${block.action}`}`,
          },
        ],
      );
    } else if (canFill && lot !== undefined && crop !== undefined && handling) {
      const sold = sellSpotLot(
        next,
        lot.id,
        crop,
        fillQuantity,
        quoteCents,
        clock,
        handling.dryingFeeCents,
        handling.paidQuantityBu,
        `${orderLabel} order fill: ${item.id}`,
        'cash',
        false,
        // quoteCents is spotQuoteForLot's canonical per-lot quote; the order
        // amount was only the crossing threshold.
        true,
      );
      // One friction authority for every sale path: a Night limit fill must
      // not be a friction-free second price for the same lot the spot tool
      // charges fee and slippage on. The fill settles at one price, so there
      // is no bid/ask spread to charge.
      let soldState = sold.state;
      const friction = spotSaleFrictionCents({
        quantity: handling.paidQuantityBu,
        bidUnitCents: quoteCents,
        askUnitCents: quoteCents,
        revenueCents: sold.revenueCents,
      });
      if (friction.totalCents > 0) {
        const frictionLedger = postLedgerEntry(
          soldState.ledger,
          clock,
          `${orderLabel} order friction: ${crop}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: friction.totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: friction.totalCents,
            },
          ],
        );
        soldState = {
          ...soldState,
          ledger: frictionLedger,
          finance: {
            ...soldState.finance,
            cashCents: accountBalanceCents(frictionLedger, 'cash'),
          },
        };
      }
      const requestedQuantity = item.quantity ?? fillQuantity;
      const remainingAfterFill = canFill
        ? Math.max(0, requestedQuantity - fillQuantity)
        : 0;
      next = appendBoundedMarketNotices(soldState, [
        {
          id: `NOTICE-${noticePrefix}-FILLED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: isStop ? 'STOP_ORDER_FILLED' : 'LIMIT_ORDER_FILLED',
          message: `${orderLabel} order ${item.id} filled ${handling.paidQuantityBu} ${crop} paid${
            handling.paidQuantityBu === fillQuantity
              ? ''
              : ` (${fillQuantity} gross after shrink)`
          } at the authoritative spot quote ${quoteCents}c (${isStop ? 'stop' : 'limit'} ${limitCents}c)${remainingAfterFill > 0 && !due ? `; ${remainingAfterFill} remains resting` : ''}`,
        },
      ]);
      next = recordBuyerSale(next, 'elevator', sold.revenueCents);
    } else if (due) {
      next = appendBoundedMarketNotices(next, [
        {
          id: `NOTICE-${noticePrefix}-EXPIRED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: isStop ? 'STOP_ORDER_EXPIRED' : 'LIMIT_ORDER_EXPIRED',
          message: `${orderLabel} order ${item.id} expired unfilled at the ${clock.phase} close`,
        },
      ]);
    }
    if (canFill || due) {
      // A partial fill keeps its remainder resting until the due day; only a
      // fully filled or expired order leaves the queue.
      const requestedQuantity = item.quantity ?? fillQuantity;
      const remainingQuantity = canFill
        ? Math.max(0, requestedQuantity - fillQuantity)
        : 0;
      const keepRemainder = !due && remainingQuantity > 1e-9;
      next = {
        ...next,
        scheduled: keepRemainder
          ? next.scheduled.map((entry) =>
              entry.id === item.id
                ? { ...entry, quantity: remainingQuantity }
                : entry,
            )
          : next.scheduled.filter((entry) => entry.id !== item.id),
      };
    }
  }
  return next;
}

/** One position's nightly mark: P&L, margin balance and maintenance floor. */
export interface PositionNightMark {
  readonly positionId: string;
  readonly pnlCents: number;
  readonly marginBalanceCents: number;
  readonly marginFloorCents: number;
}

/** Mark, unrealized P&L and maintenance floor for one futures position. */
function futuresMarkOf(
  state: FarmState,
  market: NonNullable<FarmState['market']>,
  position: FuturesPosition,
  clock: SimClock,
): {
  readonly markCents: number;
  readonly pnlCents: number;
  readonly marginFloorCents: number;
} {
  const markCents = futuresMarkPriceCents(
    market,
    position,
    clock.yearIndex,
    clock.day,
  );
  const direction = position.side === 'long' ? 1 : -1;
  return {
    markCents,
    pnlCents: Math.round(
      (markCents - position.entryPriceCents) * position.quantityBu * direction,
    ),
    marginFloorCents: futuresMaintenanceFloorCents(state, position, markCents),
  };
}

/** Structured nightly marks for every futures position. */
export function futuresPositionMarks(
  state: FarmState,
  clock: SimClock,
): readonly PositionNightMark[] {
  const market = state.market ?? createMarketState();
  return (market.positions ?? []).map((position) => {
    const mark = futuresMarkOf(state, market, position, clock);
    return {
      positionId: position.id,
      pnlCents: mark.pnlCents,
      marginBalanceCents: position.marginCents,
      marginFloorCents: mark.marginFloorCents,
    };
  });
}

/** Mark value, unrealized P&L and maintenance floor for one open option. */
function optionMarkOf(
  state: FarmState,
  market: NonNullable<FarmState['market']>,
  position: OptionsPositionState,
  clock: SimClock,
): {
  readonly markValueCents: number;
  readonly pnlCents: number;
  readonly marginFloorCents: number;
} {
  const underlyingPriceCents = marketPrice(market, position.underlyingCropId);
  const markValueCents = optionMarkValueCents(
    position,
    underlyingPriceCents,
    clock.yearIndex,
    clock.day,
  );
  const premiumTotalCents = position.premiumCentsPerUnit * position.quantity;
  // Lifetime basis matches settlement: a long paid the premium, a short
  // received it, so the signed mark is netted against that cash.
  const entryValueCents =
    position.side === 'long' ? premiumTotalCents : -premiumTotalCents;
  return {
    markValueCents,
    pnlCents: Math.round(markValueCents - entryValueCents),
    marginFloorCents:
      position.side === 'short'
        ? optionMaintenanceFloorCents(
            state,
            position,
            underlyingPriceCents,
            optionMaintenanceMarginPct(),
          )
        : 0,
  };
}

/** Structured nightly marks for every open option position. */
export function optionPositionMarks(
  state: FarmState,
  clock: SimClock,
): readonly PositionNightMark[] {
  const market = state.market ?? createMarketState();
  return (state.options?.positions ?? [])
    .filter((position) => position.status === 'open')
    .map((position) => {
      const mark = optionMarkOf(state, market, position, clock);
      return {
        positionId: position.id,
        pnlCents: mark.pnlCents,
        marginBalanceCents: Math.max(0, Math.round(position.marginCents ?? 0)),
        marginFloorCents: mark.marginFloorCents,
      };
    });
}

// @lat: [[finance#Finance and capital#Credit and debt]]
/**
 * Combined nightly mark report: one mark, margin and floor row per futures and
 * open option position, read-only from the same authorities that persist them.
 */
export function nightlyPositionMarks(
  state: FarmState,
  clock: SimClock,
): readonly PositionNightMark[] {
  return [
    ...futuresPositionMarks(state, clock),
    ...optionPositionMarks(state, clock),
  ];
}

/**
 * Persists nightly futures marks and unrealized P&L from the stored expiry.
 * Marks are state postings, not cash postings: realized P&L is still booked
 * once at close or expiry by `futuresSettlementEntries`, so the two cannot
 * double-count the same move.
 */
export function markFuturesToMarket(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const market = state.market ?? createMarketState();
  const positions = market.positions ?? [];
  if (positions.length === 0) return state;
  const marked = positions.map((position) => {
    const mark = futuresMarkOf(state, market, position, clock);
    const recovered =
      position.marginCents + mark.pnlCents >= mark.marginFloorCents;
    const {
      marginCallDeadlineDay: _deadline,
      marginCallYearIndex: _callYear,
      ...recoveredPosition
    } = position;
    return {
      ...(recovered ? recoveredPosition : position),
      markCents: mark.markCents,
      unrealizedCents: mark.pnlCents,
      marginFloorCents: mark.marginFloorCents,
      lastMarkYearIndex: clock.yearIndex,
      lastMarkDay: clock.day,
    };
  });
  return {
    ...state,
    market: { ...market, positions: marked },
  };
}

/**
 * Settles futures positions at their stored expiry date using the same
 * term-structure mark as the nightly pass (which equals the engine close on
 * expiry), releasing margin and realizing P&L through the balanced settlement
 * helper.
 */
export function settleExpiredFutures(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const market = state.market ?? createMarketState();
  const expired = (market.positions ?? []).filter(
    (position) =>
      position.expiryYearIndex < clock.yearIndex ||
      (position.expiryYearIndex === clock.yearIndex &&
        clock.day >= position.expiryDay),
  );
  if (expired.length === 0) return state;
  let next = state;
  for (const position of expired) {
    // A legacy flower position cannot deliver bushels; close it with a named
    // rejection and no fabricated mark-to-market cash. Owner: market Night.
    const ornamental = bushelOnlyCropBlock(position.crop);
    if (ornamental !== null) {
      const marginCents = Math.max(0, Math.round(position.marginCents ?? 0));
      const ledger =
        marginCents > 0
          ? postLedgerEntry(
              next.ledger,
              clock,
              `Futures margin release: ${position.id}`,
              futuresSettlementEntries(marginCents, 0),
              `FUTURES-RELEASE:${position.id}`,
            )
          : next.ledger;
      next = {
        ...next,
        ledger,
        finance:
          marginCents > 0
            ? {
                ...next.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              }
            : next.finance,
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-FUTURES-EXPIRY-${clock.yearIndex}-${clock.day}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: ornamental.code,
            message: `Futures ${position.id} rejected: ${ornamental.reason}; ${marginCents}c margin released`,
          },
        ],
      };
      continue;
    }
    const currentMarket = next.market ?? createMarketState();
    const markCents = futuresMarkPriceCents(
      currentMarket,
      position,
      clock.yearIndex,
      clock.day,
    );
    const direction = position.side === 'long' ? 1 : -1;
    const pnlCents = Math.round(
      (markCents - position.entryPriceCents) * position.quantityBu * direction,
    );
    const settlementLedger = postLedgerEntry(
      next.ledger,
      clock,
      `Futures expiry: ${position.id}`,
      futuresSettlementEntries(position.marginCents, pnlCents),
      `FUTURES-EXPIRY:${position.id}`,
    );
    const fee = postExchangeFee(
      settlementLedger,
      clock,
      `Futures exchange fee: ${position.id}`,
      `futures-exchange-fee:${position.id}:expiry`,
      Math.round(markCents * position.quantityBu),
      0,
    );
    const ledger = fee.ledger;
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-FUTURES-EXPIRY-${clock.yearIndex}-${clock.day}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FUTURES_EXPIRY_SETTLED',
          message: `Futures ${position.id} settled at expiry ${position.expiryDay} with P&L ${pnlCents}c`,
        },
      ],
    };
  }
  const expiredIds = new Set(expired.map((position) => position.id));
  return {
    ...next,
    market: {
      ...(next.market ?? createMarketState()),
      positions: (next.market?.positions ?? []).filter(
        (position) => !expiredIds.has(position.id),
      ),
    },
  };
}

/** Persists engine option marks nightly so risk is auditable from state. */
export function markOptionsToMarket(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const positions = state.options?.positions ?? [];
  if (positions.length === 0) return state;
  const market = state.market ?? createMarketState();
  const marked = positions.map((position) => {
    if (position.status !== 'open') return position;
    const mark = optionMarkOf(state, market, position, clock);
    return {
      ...position,
      ...optionNightMark({
        position,
        underlyingPriceCents: marketPrice(market, position.underlyingCropId),
        yearIndex: clock.yearIndex,
        day: clock.day,
      }),
      pnlCents: mark.pnlCents,
      marginFloorCents: mark.marginFloorCents,
    };
  });
  return {
    ...state,
    options: { ...state.options, positions: marked },
  };
}

/**
 * Enforces short-option maintenance margin at Night. The required cash comes
 * from the engine close and posted margin, never from a caller. A call is
 * posted immediately when cash covers it; otherwise it records a cure deadline
 * and enabling tool instead of overdrawing cash, and force-closes the position
 * at the engine mark once the cure window elapses.
 */
export function postOptionMarginCalls(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const positions = state.options?.positions ?? [];
  let next = state;
  for (const position of positions) {
    const current =
      next.options?.positions?.find(
        (candidate) => candidate.id === position.id,
      ) ?? position;
    if (current.side !== 'short' || current.status !== 'open') continue;
    const market = next.market ?? createMarketState();
    const underlyingPriceCents = marketPrice(market, current.underlyingCropId);
    const dueCents = optionMarginCallCents({
      position: current,
      underlyingPriceCents,
      maintenancePct: optionMaintenanceMarginPct(),
      standingScore: getReputationScore(next, COUNTERPARTY.processor),
    });
    if (dueCents <= 0) {
      if (
        current.marginCallDeadlineDay !== undefined ||
        current.marginCallYearIndex !== undefined
      ) {
        next = {
          ...next,
          options: {
            ...next.options,
            positions: (next.options?.positions ?? []).map((candidate) => {
              if (candidate.id !== current.id) return candidate;
              const {
                marginCallDeadlineDay: _deadlineDay,
                marginCallYearIndex: _callYearIndex,
                ...cleared
              } = candidate;
              return cleared;
            }),
          },
        };
      }
      continue;
    }
    const overdue =
      current.marginCallDeadlineDay !== undefined &&
      clock.yearIndex * 365 + clock.day >=
        (current.marginCallYearIndex ?? clock.yearIndex) * 365 +
          current.marginCallDeadlineDay;
    if (overdue) {
      const markValueCents = optionMarkValueCents(
        current,
        underlyingPriceCents,
        clock.yearIndex,
        clock.day,
      );
      const closeCostCents = Math.max(0, -markValueCents);
      const marginCents = current.marginCents ?? 0;
      let ledger = next.ledger;
      if (marginCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          clock,
          `Option margin release (liquidation): ${current.id}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: marginCents,
            },
            {
              accountId: 'margin',
              direction: 'credit',
              amountCents: marginCents,
            },
          ],
        );
      }
      if (closeCostCents > 0) {
        ledger = payOrAccrue(
          ledger,
          clock,
          `Option force-closed at market: ${current.id}`,
          'marketing',
          closeCostCents,
          { onceKey: `option-liquidation:${current.id}` },
        );
      }
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        options: {
          ...next.options,
          positions: (next.options?.positions ?? []).map((candidate) => {
            if (candidate.id !== current.id) return candidate;
            const {
              marginCallDeadlineDay: _deadlineDay,
              marginCallYearIndex: _callYearIndex,
              ...rest
            } = candidate;
            return {
              ...rest,
              status: 'closed',
              marginCents: 0,
              realizedCents: -closeCostCents,
            };
          }),
        },
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-OPTION-LIQUIDATED-${current.id}-${clock.yearIndex}-${clock.day}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'OPTION_MARGIN_LIQUIDATION',
            message: `Short option ${current.id} force-closed at the engine mark after the margin cure window (close cost ${closeCostCents}c)`,
          },
        ],
      };
      continue;
    }
    if (dueCents <= next.finance.cashCents) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `Option margin call: ${current.id}`,
        [
          { accountId: 'margin', direction: 'debit', amountCents: dueCents },
          { accountId: 'cash', direction: 'credit', amountCents: dueCents },
        ],
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        options: {
          ...next.options,
          positions: (next.options?.positions ?? []).map((candidate) => {
            if (candidate.id !== current.id) return candidate;
            const {
              marginCallDeadlineDay: _deadlineDay,
              marginCallYearIndex: _callYearIndex,
              ...rest
            } = candidate;
            return {
              ...rest,
              marginCents: (candidate.marginCents ?? 0) + dueCents,
            };
          }),
        },
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-OPTION-MARGIN-${clock.yearIndex}-${clock.day}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'OPTION_MARGIN_CALL',
            message: `Short option ${current.id} posted a ${dueCents}c margin call at the engine close`,
          },
        ],
      };
      continue;
    }
    // Cash cannot cover the call: never overdraw the cash account. Record a
    // cure window with its enabling deposit tool instead; an uncured call is
    // liquidated after the window by the overdue branch above.
    if (current.marginCallDeadlineDay === undefined) {
      const deadlineDay = clock.day + OPTION_MARGIN_CURE_DAYS;
      next = {
        ...next,
        options: {
          ...next.options,
          positions: (next.options?.positions ?? []).map((candidate) =>
            candidate.id === current.id
              ? {
                  ...candidate,
                  marginCallDeadlineDay: deadlineDay,
                  marginCallYearIndex: clock.yearIndex,
                }
              : candidate,
          ),
        },
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-OPTION-MARGIN-${clock.yearIndex}-${clock.day}`,
              next.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'OPTION_MARGIN_CALL',
            message: `Short option ${current.id} is below maintenance; cash cannot cover the ${dueCents}c call. Deposit margin by day ${deadlineDay} or the position will be force-closed`,
            enablingTool: OPTION_MARGIN_ENABLING_TOOL,
          },
        ],
      };
    }
  }
  return next;
}
