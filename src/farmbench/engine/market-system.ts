/** Advances market conditions and applies recurring market-side settlement effects. */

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
} from './buyer-standing.ts';
import type { SimClock } from './clock.ts';
import { clockAtTick, phaseWindow } from './clock.ts';
import { binSpoilage } from './commercial-helpers.ts';
import {
  grainGradeAfterStorageDays,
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
} from './drying.ts';
import {
  deliveryDaysLate,
  deliveryWindowMissed,
  elevatorScaleShrink,
  PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU,
  settlementGradeAfterStorage,
} from './elevator.ts';
import { eventSeverityMagnitude, isEventActive } from './events.ts';
import { EVENT_MAGNITUDE_CEILING, eventMagnitude } from './events-breadth.ts';
import { isFlowerLot } from './flower-contract.ts';
import { lotGradeHoldQuarantineBlock } from './food-safety.ts';
import {
  failedStorageSpoilageFactor,
  postFlowerCoolerOperatingCost,
} from './infrastructure-assets.ts';
import { deliverDueInputOrders } from './input-market.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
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
import { settleDueForwardContracts } from './marketing-contracts.ts';
import {
  _MAINTENANCE_MARGIN_RATE,
  createMarketState,
  type FuturesPosition,
  futuresMarkPriceCents,
  grainGradeAfterAging,
  marketCrop,
  marketPrice,
  marketPriceUnit,
  recordMarketClose,
  sellSpotLot,
  spotQuoteForLot,
  stepMarketPrices,
} from './markets.ts';
import { forceMajeureGranted } from './operational-rule-helpers.ts';
import {
  optionMaintenanceMarginPct,
  optionMarginCallCents,
  optionMarkValueCents,
  optionNightMark,
} from './options.ts';
import { COUNTERPARTY, getReputationScore } from './reputation.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
} from './specialty-contracts.ts';
import type { NoticeState } from './state/record-state.ts';
import type { FarmState, OptionsPositionState } from './state/types.ts';
import {
  advanceWetHoldingClocks,
  binMixingSpreadPct,
  binPrepSpoilageMultiplier,
  isRootWeightUnit,
  SILO_HEATING_LOSS_RATE_PER_DAY,
  siloHeatingLossBu,
  siloHeatingRisk,
} from './storage-logistics.ts';
import { advanceSupplyShocks } from './supply-shocks.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';
import { finishedGoodSaleGate } from './value-added-processing.ts';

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

// @lat: [[events-markets#Markets and risks#Markets and prices]]
export const MARKET_REALIZED_LOSS_MEMO_PREFIX = 'Market realized loss';

// @lat: [[events-markets#Markets and risks#Markets and prices]]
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

// @lat: [[events-markets#Markets and risks#Markets and prices]]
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

// @lat: [[events-markets#Markets and risks#Markets and prices]]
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
 * Nightly grade-ageing writer for bushel grain lots (DRYER-007). Grades follow
 * the storage-quality authority `grainGradeAfterStorageDays` and the lot's
 * persisted storage entry date. Single-writer rule: lots whose storability is
 * owned by the crop-quality sweep, root weight units, forage and produce lots
 * are skipped so no second writer regrades them in the same tick. The function
 * is idempotent within a tick because the grade is a pure function of elapsed
 * days. Owner: market Night pass; Sync: shrunk quantities flow in, so the aged
 * grade rides the same canonical inventory write.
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
      lot.unit !== 'bu' ||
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
function asRecordValue(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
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

// @lat: [[events-markets#Markets and risks#Markets and prices]]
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
      const activeSpikes = (source.events ?? []).filter(
        (event) =>
          event.eventId === 'price_spike' &&
          event.startTick <= clock.ticks &&
          clock.ticks < event.expiresAtTick,
      );
      const priceSpike =
        activeSpikes.length > 0 ||
        isEventActive(source.events, 'price_spike', clock.ticks);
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
      const severityMagnitude = activeSpikes.reduce(
        (largest, event) => Math.max(largest, eventSeverityMagnitude(event)),
        0,
      );
      const rawMagnitude =
        eventMagnitude('price_spike', 'low') * severityMagnitude;
      const spikeMultiplier = priceSpike
        ? Math.round(
            (1 +
              Math.min(
                Math.max(0, EVENT_MAGNITUDE_CEILING - 1),
                rawMagnitude,
              )) *
              1000,
          ) / 1000
        : 1;
      const basePrices =
        steppedMarket.basePricesCents ?? steppedMarket.pricesCents;
      const marketAfterEvent = {
        ...steppedMarket,
        pricesCents:
          spikeMultiplier > 1
            ? Object.fromEntries(
                Object.entries(basePrices).map(([crop, price]) => [
                  crop,
                  Math.max(1, Math.round(price * spikeMultiplier)),
                ]),
              )
            : steppedMarket.pricesCents,
        spikeMultiplier,
      };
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
        next = settleExpiredFutures(next, clock);
        next = markFuturesToMarket(next, clock);
        next = enforceFuturesMaintenance(next, clock);
        next = settleLimitOrdersNight(next, clock, grainHandling);
        next = markOptionsToMarket(next, clock);
        next = postOptionMarginCalls(next, clock);
        const currentOrdinal = clock.yearIndex * 365 + clock.day;
        let storageLossCents = 0;
        let heatingLossCents = 0;
        // T4: prep-gated Night shrink. A fresh prep record (swept/baited within
        // the freshness window) cuts spoilage in every ruleset, including
        // `standard`; an absent, stale or partial record prices as unprepped.
        // Wet bins take the hourly wet-bin spoilage helper with the bin prep
        // multiplier, unprepped lots take calibrated grain-quality decay, and
        // staged lots outside a bushel bin take open-air exposure loss.
        // Warm-grain predicate: the lot's bin-entry temperature is the
        // authority when recorded; otherwise use the provisional assumption.
        const PROVISIONAL_WARM_GRAIN_TEMP_C = 25;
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
          // Single writer for root-lot decay: the agronomy Night pass owns
          // storability-based shrink and regrading through
          // `advanceStoredCropQuality`. Skipping root weight units here avoids
          // a second market shrink and a duplicate `storage` ledger debit in
          // the same tick. Root lots without a storage record stay unchanged;
          // grain and oilseed lots keep this canonical shrink path.
          if (rootLot) {
            return lot;
          }
          if (!grainLot && !oilseedLot) {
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
          // sits unstored through the Night waits out a staging delay and
          // degrades via open-air exposure. Unstored lots without moisture
          // data keep the legacy skip (nothing staged to price).
          const stagedOutdoor =
            !stored ||
            structure === undefined ||
            (structure.capacityUnit !== lot.unit &&
              !(oilseedLot && structure.capacityUnit === 'bu'));
          // A harvest-stamped clock also emits the heating notice before the
          // lot is binned; shrink still follows the correct staged/bin path.
          const wetBin = lot.wetHoldingLimitHours !== undefined;
          const heating =
            wetBin &&
            typeof lot.moisturePct === 'number' &&
            siloHeatingRisk(
              lot.moisturePct,
              lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C,
              lot.wetHoldingHours ?? 0,
              lot.storageQuality?.handlingClass === 'oilseed',
            );
          // One canonical shrink formula: the drying module owns wet/open-air/
          // bin decay plus the bin-mixing share and root weight conversions.
          const { loss } = grainNightShrinkLoss({
            lot,
            prepMultiplier,
            moistureSpreadPct: spreadPct,
            stagedOutdoor,
            storageSensitive: isStorageSensitiveCrop(lot.productId),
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
          if (heating) {
            heatingLossCents += lotHeatingLossCents;
            siloHeatingNotices.push({
              id: `NOTICE-SILO-HEATING-${clock.yearIndex}-${clock.day}-${lot.id}`,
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
            grainLot || oilseedLot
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
          return {
            ...lot,
            quantity,
            valueCents,
            grade,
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
                id: `NOTICE-ELEVATOR-${clock.yearIndex}-${clock.day}`,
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
                id: `NOTICE-DRYING-${clock.yearIndex}-${clock.day}`,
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
                id: `NOTICE-CONTRACTOR-${clock.yearIndex}-${clock.day}`,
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
          )
        ) {
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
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
                  id: `NOTICE-WET-HOLDING-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-STORAGE-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-INPUT-MARKET-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-ELEVATOR-GRADING-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-DRYING-BIN-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-TX-FRICTION-${clock.yearIndex}-${clock.day}`,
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
              id: `NOTICE-AUTO-RESUME-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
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

/** Published per-bushel cash penalty for a missed delivery window. */
export const DELIVERY_MISS_PENALTY_CENTS_PER_BU = 8;

/** Funds key recording unpenalized missed bushels for a buyer. */
export function deliveryMissKey(buyer: string): string {
  return `delivery_miss:${buyer}`;
}

/** Cash penalty still owed to a buyer from missed delivery windows. */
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
    const daysLate = deliveryDaysLate(
      item.dueDay,
      item.dueYearIndex ?? clock.yearIndex,
      clock.day,
      clock.yearIndex,
    );
    const current = standing[buyer] ?? 70;
    standing[buyer] = clampStanding(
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
  const missFunds = { ...(state.programsState?.funds ?? {}) };
  let penaltyCents = 0;
  for (const item of missed) {
    const buyer = item.rankedBuyerId ?? item.productId ?? 'elevator';
    const key = deliveryMissKey(buyer);
    const bushels = item.quantity ?? 0;
    penaltyCents += Math.round(bushels * DELIVERY_MISS_PENALTY_CENTS_PER_BU);
    missFunds[key] = (missFunds[key] ?? 0) + bushels;
  }
  const posted = postMarketRealizedLoss(
    state,
    clock,
    'delivery',
    penaltyCents,
    'cash',
  );
  const ledger = posted.ledger;
  const settledFunds = { ...missFunds };
  for (const item of missed) {
    const buyer = item.rankedBuyerId ?? item.productId ?? 'elevator';
    const key = deliveryMissKey(buyer);
    const amount = Math.round(
      (item.quantity ?? 0) * DELIVERY_MISS_PENALTY_CENTS_PER_BU,
    );
    settledFunds[key] = Math.max(
      0,
      (settledFunds[key] ?? 0) - (item.quantity ?? 0),
    );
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
        message: `${notice.message}; ${amount}c posted to cash; ${amount}c realized loss`,
        penaltyCents: amount,
        realizedLossCents: amount,
        enablingTool: MARKET_REALIZED_LOSS_ENABLING_TOOL,
      } as (typeof notices)[number];
    }
  }
  return {
    ...state,
    ledger,
    finance: posted.finance,
    scheduled: state.scheduled.filter((item) => !missedIds.has(item.id)),
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: settledFunds,
    },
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

/** Posts cash into one futures position's margin account from state-owned cash. */
export function depositFuturesMargin(
  state: FarmState,
  positionId: string,
  amountCents: number,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly positionId: string;
        readonly amountCents: number;
        readonly marginCents: number;
      };
    }
  | { readonly ok: false; readonly code: string } {
  const market = state.market ?? createMarketState();
  const index = (market.positions ?? []).findIndex(
    (candidate) => candidate.id === positionId,
  );
  const position = (market.positions ?? [])[index];
  if (position === undefined) return { ok: false, code: 'UNKNOWN_POSITION' };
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
    if (equity >= floor) continue;
    const overdue =
      position.marginCallDeadlineDay !== undefined &&
      (clock.yearIndex !== position.marginCallYearIndex ||
        clock.day >= position.marginCallDeadlineDay);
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
    const ledger = postLedgerEntry(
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
          yearIndex: clock.yearIndex,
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
 * Applies a counterparty's reputation to the state-derived market quote for a
 * crop. The base always comes from market state, never from a caller, so a
 * trusted buyer's premium and a blacklisted buyer's discount cannot be forged.
 */
export function counterpartySalePriceCents(
  state: FarmState,
  counterpartyId: string,
  crop: string,
  expectedUnit?: string,
): number {
  const market = state.market ?? createMarketState();
  // Fail closed when the caller's booked unit differs from the quote unit;
  // never let a caller turn a bunch quote into a bushel settlement.
  if (
    expectedUnit !== undefined &&
    marketPriceUnit(crop, market.priceProfiles) !== expectedUnit
  ) {
    return 0;
  }
  const basePriceCents = marketPrice(market, crop);
  if (!Number.isSafeInteger(basePriceCents) || basePriceCents <= 0) {
    return 0;
  }
  const standing = getBuyerStanding(state, counterpartyId);
  return Math.max(1, Math.round(basePriceCents * standing.priceMultiplier));
}

/**
 * Margin asset held on the ledger at Night, exposed for NAV consumers. The
 * scoring bucket itself lives outside this module (see final integration
 * notes); this helper is the single engine-derived source for that bucket.
 */
export function futuresMarginAssetCents(state: FarmState): number {
  return accountBalanceCents(state.ledger, 'margin');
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
        enablingTool: 'release_lien',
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
      return {
        ...empty,
        block: {
          code: block,
          reason: 'finished-good sale gate blocked the lot',
          enablingTool: 'process_value_added_batch',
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

/**
 * Evaluates parked `limit_order` queue rows against the engine close. The
 * caller-supplied `amountCents` is only the crossing threshold; the executed
 * price is always the engine quote, so a forged limit price cannot mint cash.
 * Lots failing lien, identity, finished-good or severe-moisture gates are
 * rejected before `sellSpotLot` is called, with a specific enabling tool.
 * Filled orders settle through `sellSpotLot` and unfilled orders expire with a
 * notice on their due day. All other scheduled-item kinds are left untouched.
 */
export function settleLimitOrdersNight(
  state: FarmState,
  clock: SimClock,
  grainHandling?: GrainHandlingCatalog,
): FarmState {
  const resting = state.scheduled.filter((item) => item.kind === 'limit_order');
  if (resting.length === 0) return state;
  let next = state;
  for (const item of resting) {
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
            id: `NOTICE-LIMIT-REJECTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: cropBlock.code,
            message: `Limit order ${item.id} rejected at Night close: ${cropBlock.reason}`,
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
    const lot =
      (item.inventoryLotId === undefined
        ? undefined
        : saleable.find((candidate) => candidate.id === item.inventoryLotId)) ??
      (item.productId === undefined
        ? undefined
        : saleable.find(
            (candidate) => candidate.productId === item.productId,
          )) ??
      (item.productId === undefined ? saleable[0] : undefined);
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
      quoteCents >= limitCents;
    if (handling?.block !== undefined && handling.block !== null) {
      const block = handling.block;
      next = appendBoundedMarketNotices(
        {
          ...next,
          scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
        },
        [
          {
            id: `NOTICE-LIMIT-REJECTED-${item.id}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: block.code,
            message: `Limit order ${item.id} rejected at Night close: ${block.reason}; enablingTool: ${block.enablingTool}${block.action === undefined ? '' : `:${block.action}`}`,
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
        `Limit order fill: ${item.id}`,
        'cash',
        false,
        // quoteCents is spotQuoteForLot's canonical per-lot quote; the limit
        // amount was only the crossing threshold.
        true,
      );
      next = appendBoundedMarketNotices(sold.state, [
        {
          id: `NOTICE-LIMIT-FILLED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'LIMIT_ORDER_FILLED',
          message: `Limit order ${item.id} filled ${fillQuantity} ${crop} at the authoritative spot quote ${quoteCents}c (limit ${limitCents}c)`,
        },
      ]);
      next = recordBuyerSale(next, 'elevator', sold.revenueCents);
    } else if (due) {
      next = appendBoundedMarketNotices(next, [
        {
          id: `NOTICE-LIMIT-EXPIRED-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'LIMIT_ORDER_EXPIRED',
          message: `Limit order ${item.id} expired unfilled at the ${clock.phase} close`,
        },
      ]);
    }
    if (canFill || due) {
      next = {
        ...next,
        scheduled: next.scheduled.filter((entry) => entry.id !== item.id),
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
        ? Math.round(
            (underlyingPriceCents *
              position.quantity *
              optionMaintenanceMarginPct()) /
              100,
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
      const mark = optionMarkOf(market, position, clock);
      return {
        positionId: position.id,
        pnlCents: mark.pnlCents,
        marginBalanceCents: Math.max(0, Math.round(position.marginCents ?? 0)),
        marginFloorCents: mark.marginFloorCents,
      };
    });
}

/**
 * Combined nightly mark report: one `{positionId, pnlCents,
 * marginBalanceCents, marginFloorCents}` row per futures and open option
 * position. Purpose: exposes the mark, margin and floor the Night pass
 * persists so a caller can reconcile them without re-deriving the maths.
 * Owner: market-system. Sync: read-only; the same authorities price the
 * persisted marks below.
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
    return {
      ...position,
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
      next = {
        ...next,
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
            message: `Futures ${position.id} rejected: ${ornamental.reason}`,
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
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Futures expiry: ${position.id}`,
      futuresSettlementEntries(position.marginCents, pnlCents),
    );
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
    const mark = optionMarkOf(market, position, clock);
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
 * Posts short-option margin calls at Night using the option-specific
 * maintenance percentage. The required cash comes from the engine close and
 * posted margin, never from a caller, and each call is recorded in the
 * position's margin so it is charged only once per shortfall.
 */
export function postOptionMarginCalls(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const positions = state.options?.positions ?? [];
  let next = state;
  for (const position of positions) {
    if (position.side !== 'short' || position.status !== 'open') continue;
    const market = next.market ?? createMarketState();
    const dueCents = optionMarginCallCents({
      position,
      underlyingPriceCents: marketPrice(market, position.underlyingCropId),
      maintenancePct: optionMaintenanceMarginPct(),
    });
    if (dueCents <= 0) continue;
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Option margin call: ${position.id}`,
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
        positions: (next.options?.positions ?? []).map((candidate) =>
          candidate.id === position.id
            ? {
                ...candidate,
                marginCents: (candidate.marginCents ?? 0) + dueCents,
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
          message: `Short option ${position.id} posted a ${dueCents}c margin call at the engine close`,
        },
      ],
    };
  }
  return next;
}
