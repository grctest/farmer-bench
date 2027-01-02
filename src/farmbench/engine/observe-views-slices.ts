/** Bounded sales and storage observation slices split from observe-views.ts. */

import { isStorageSensitiveCrop } from '../catalog/crops.ts';
import {
  BIN_ENTRY_SAFE_OXYGEN_PCT,
  resolveBinEntrySafety,
} from './bin-entry.ts';
import {
  ambientProduceHoldingConditions,
  binOccupancyBu,
  grainGradeAfterStorageDays,
  isGrainWeightLot,
  potatoCurePhase,
  produceHoldingAlerts,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
  produceHoldingWindowStatus,
  rootHoldingWindowStatus,
} from './crop-quality.ts';
import {
  aerationStampView,
  DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
  DRYER_LITRES_PER_GALLON,
  dryerFuelCostCents,
  dryingFuelRateBand,
  dryingGateForCrop,
  estimateDrying,
  grainStorageRiskReadout,
  isStagedGrainLot,
  lotIsStagedOutdoor,
  MAX_DRYER_BUSHELS_PER_CALL,
  MAX_DRYING_AIR_TEMP_C,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from './drying.ts';
import { FLOWER_SALE_UNIT, isFlowerLot } from './flower-contract.ts';
import { flowerDecayProfile, flowerVaseLifeCurve } from './flower-quality.ts';
import { lotBinTemperatureC } from './food-safety.ts';
import { forageFor } from './forage.ts';
import {
  failedStorageSpoilageFactor,
  flowerLotCoolingGate,
} from './infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import {
  hasLienPayoff,
  hasLienRelease,
  isCollateralPledged,
} from './lender.ts';
import type { SalesObservation, StorageObservation } from './observe.ts';
import type { FarmState } from './state/types.ts';
import {
  binPrepFreshDaysRemaining,
  binPrepSpoilageMultiplier,
  isRootWeightUnit,
  rootQuantityCwt,
  SILO_HEATING_GRAIN_THRESHOLDS,
  SILO_HEATING_OILSEED_THRESHOLDS,
} from './storage-logistics.ts';

// @lat: [[tools#Agent tools#Observations]]
declare module './observe.ts' {
  interface StorageObservation {
    readonly combustionRisk?: readonly {
      readonly lotId: string;
      readonly inventoryLotId: string;
      readonly fieldId: string;
      readonly combustionRiskPct: number;
      readonly riskBand: 'none' | 'low' | 'high';
      readonly basis: string;
      readonly enablingTool: string;
    }[];
    /** Persisted on-farm dryer asset, when one exists. */
    readonly dryer?: {
      readonly id: string;
      readonly capacityBuPerHour: number;
      readonly fuelLitresPerBu: number;
      readonly conditionPct?: number;
      readonly outOfService: boolean;
      readonly airTemperatureC?: number;
      readonly maxAirTemperatureC: number;
      readonly dryBeanMaxAirTemperatureC: number;
      readonly fuelGallonsAvailable?: number;
    };
    /** Persisted drying batch queue, oldest first. */
    readonly dryingBatches?: readonly {
      readonly position: number;
      readonly batchId: string;
      readonly lotId: string;
      readonly status: 'queued' | 'drying' | 'finished';
      readonly startMoisturePct: number;
      readonly targetMoisturePct: number;
      readonly hours: number;
      readonly fuelUsedL: number;
    }[];
    /** Per-lot engine drying gate: safe band, one-pass limit and estimate. */
    readonly drying?: readonly {
      readonly lotId: string;
      readonly productId: string;
      readonly moisturePct: number;
      readonly quantityBu: number;
      readonly safeMinPct: number;
      readonly safeMaxPct: number;
      readonly targetMoisturePct: number;
      readonly moisturePointsToSafePct: number;
      readonly rateCentsPerBu: number;
      readonly costCents: number;
      readonly dryerFeeCents: number;
      readonly totalCostCents: number;
      readonly hours: number;
      readonly fuelGallons: number;
      readonly fuelGallonsPerPoint: number;
      readonly maxBushelsPerPass: number;
      readonly maxHoursPerPass: number;
      readonly capacityBuPerHour: number;
      readonly safeMinScenario: {
        readonly targetMoisturePct: number;
        readonly outputQuantityBu: number;
        readonly shrinkBushels: number;
        readonly fuelGallons: number;
        readonly fuelCostCents: number;
        readonly dryerFeeCents: number;
        readonly totalCostCents: number;
      };
      readonly safeMaxScenario: {
        readonly targetMoisturePct: number;
        readonly outputQuantityBu: number;
        readonly shrinkBushels: number;
        readonly fuelGallons: number;
        readonly fuelCostCents: number;
        readonly dryerFeeCents: number;
        readonly totalCostCents: number;
      };
      readonly enablingTool: string;
    }[];
  }
}

/** Maximum rows surfaced in the bounded grain-storage slice. */
export const MAX_STORAGE_SLICE_ROWS = 25;

/** Maximum rows surfaced in any one sales decision slice. */
export const SALES_SLICE_LIMIT = 4;

/**
 * Hard character budget for the whole sales projection. The prompt builder
 * cannot trim this new section, so the builder prunes it here to keep every
 * observation inside the shared context window. The budget fits a full
 * graded-lot row, the buyer standing summary, the futures book and the
 * near/deferred term-structure slice; the earlier limits could not.
 */
export const SALES_SLICE_CHAR_BUDGET = 12_000;

/** Prune least persona-critical slices first when the budget is exceeded. */
export const SALES_SLICE_PRUNE_ORDER: readonly (keyof SalesObservation)[] = [
  'marketing',
  'gradeDiscountLadder',
  'contracts',
  'elevator',
  'assetSales',
  'buyerStanding',
  'saleableLots',
  'parkedOrders',
  'auctions',
  'customHire',
  'coopPatronage',
  'ecosystem',
  'energyExport',
  'disposal',
  'culls',
  'marketPositions',
  'credentials',
];

/** Mutable build shape for the read-only published observation slices. */
export type SalesSliceDraft = {
  -readonly [K in keyof SalesObservation]?: SalesObservation[K];
} & {
  programHints?: readonly {
    readonly id: string;
    readonly enablingTool: string;
  }[];
};

/**
 * Slice keys that must survive the budget: the saleable state itself and the
 * agent's own resting orders, which are pending decisions rather than advice.
 * Buyer terms stay in the floor so a graded sale can always see the standing
 * that will price it instead of being pruned first.
 */
export const SALES_SLICE_FLOOR: readonly (keyof SalesObservation)[] = [
  'saleableLots',
  // The state-derived cull class and quote is the pre-sale discovery surface
  // for `manage_livestock action:sell` / `cull_livestock`; it must survive the
  // budget or an agent cannot see that a herd is cull-ready or what it pays.
  'culls',
  // Disposal deadlines are the other half of the deadstock lens: an agent must
  // see the hanging carcass count and its deadline before `get_observation`
  // pruning hides the duty.
  'disposal',
  'buyerTerms',
  'buyerRanking',
  // Buyer standing carries the scores, bands and multipliers that price the
  // sale; contracts carries the persisted blacklist and default markers. Both
  // are decision-critical before a sale and must survive the budget.
  'buyerStanding',
  'contracts',
  'scheduledPickups',
  // Processor slot capacity, standing and dressed-value quotes are the
  // pre-sale decision surface for a carcass delivery.
  'processing',
  'assetSales',
  // Live machinery auction lots are the agent's own pending decisions: the
  // listing, reserve, hammer estimate and relist guidance must not be pruned
  // away by unrelated sales slices.
  'machineAuctions',
  // Land auctions are the same discovery surface: a compact copy in the floor
  // keeps an upcoming/open lot visible even when the full auctions block is
  // pruned by the budget.
  'landAuctions',
  'parkedOrders',
  'customHire',
  // The elevator queue (wait days/hours, delivery slots) is a time-sensitive
  // decision surface: pruning it whole told the desk no slots were published.
  'elevator',
  // Ecosystem enrolment status, quote and evidence count are a decision
  // surface the agent cannot discover from the pruned sales view otherwise.
  'ecosystem',
  // Certification standing, transition stage and record completeness are the
  // seller's own state and must stay visible before a sale.
  'credentials',
  // The negotiated-sale route is the discovery surface for a priced sale: a
  // saleable lot must always name `open_negotiation` before any sale exists.
  'negotiation',
  // Resting-order discovery: the place/amend/cancel tools must be named before
  // the agent has parked any order, and a pending order is a decision surface.
  'limitOrders',
  // The futures book and term structure are the pre-hedge orientation surface:
  // an open position's expiry/margin state and the near/deferred quote must not
  // be pruned behind an unrelated sales block.
  'marketPositions',
  'futuresCurve',
  // A delivered advice signal is a pre-sale decision surface: the agent must
  // see its signalRef and enabling tool in the observation rather than having
  // the whole marketing slice pruned behind `get_advice {signalRef}` polling.
  // When the wider block exceeds the budget it is compacted to the advice
  // signal below, never dropped whole.
  'marketing',
];

/** Applies the bounded, deterministic sales-slice character budget. */
export function boundSalesSlices(
  slices: SalesSliceDraft,
): SalesObservation | undefined {
  const floor = new Set<string>(SALES_SLICE_FLOOR);
  // The credentials slice carries the seller's own certification status. Its
  // catalog-wide `availablePrograms` copy is re-published by
  // get_certifications, so trade that copy for budget before (never) pruning
  // the certificate standing itself.
  if (
    JSON.stringify(slices).length > SALES_SLICE_CHAR_BUDGET &&
    slices.credentials !== undefined &&
    slices.credentials.availablePrograms !== undefined
  ) {
    const { availablePrograms: _dropped, ...rest } = slices.credentials;
    slices.credentials = rest;
  }
  // A delivered advice signal is decision-critical even when the wider
  // marketing plan/forecast rows blow the budget: compact it to the signal
  // row and its enabling tool instead of pruning the slice (it is now in the
  // floor, so the prune loop skips it).
  if (
    JSON.stringify(slices).length > SALES_SLICE_CHAR_BUDGET &&
    slices.marketing !== undefined &&
    slices.marketing.forecasts.length > 0
  ) {
    slices.marketing = {
      planStatus: slices.marketing.planStatus,
      targets: slices.marketing.targets,
      adviceSignal: slices.marketing.adviceSignal,
      // Forecast intervals are the price-forecast seller's own decision row:
      // keep the bounded newest rows instead of erasing them at sale time.
      forecasts: slices.marketing.forecasts.slice(0, 2),
      enablingTool: slices.marketing.enablingTool,
    };
  }
  for (const key of SALES_SLICE_PRUNE_ORDER) {
    if (JSON.stringify(slices).length <= SALES_SLICE_CHAR_BUDGET) break;
    if (floor.has(key) || !(key in slices)) continue;
    // Never prune the view to empty: the last populated slice stays.
    if (Object.keys(slices).length <= 1) break;
    if (key === 'auctions' && slices.auctions !== undefined) {
      // Auctions are a decision surface: name the dropped rows instead of
      // silently pruning the whole slice.
      slices.auctionsDropped =
        (slices.auctionsDropped ?? 0) + slices.auctions.land.length;
      slices.machineListingsDropped =
        (slices.machineListingsDropped ?? 0) + slices.auctions.machines.length;
    }
    delete slices[key];
  }
  // Floor slices alone can still exceed the budget; trim their rows, keeping
  // at least one, so the sales view is degraded rather than erased.
  for (const key of SALES_SLICE_FLOOR) {
    const value = slices[key];
    if (!Array.isArray(value)) continue;
    while (
      JSON.stringify(slices).length > SALES_SLICE_CHAR_BUDGET &&
      value.length > 1
    ) {
      value.pop();
      if (key === 'saleableLots') {
        slices.saleableLotsDropped = (slices.saleableLotsDropped ?? 0) + 1;
        slices.inventoryLookupTool = 'get_inventory';
      }
    }
  }
  // Object-shaped floor slices need their own row trim: a buyer-standing
  // summary and the persisted blacklist are objects, not top-level arrays.
  while (JSON.stringify(slices).length > SALES_SLICE_CHAR_BUDGET) {
    const standing = slices.buyerStanding;
    if (
      standing !== undefined &&
      Array.isArray(standing.counterparties) &&
      standing.counterparties.length > 1
    ) {
      (standing.counterparties as unknown[]).pop();
      continue;
    }
    if (
      standing !== undefined &&
      Array.isArray(standing.feeBands) &&
      standing.feeBands.length > 0
    ) {
      slices.buyerStanding = { ...standing, feeBands: [] };
      continue;
    }
    const elevator = slices.elevator as
      | {
          slots?: readonly Record<string, unknown>[];
        }
      | undefined;
    if (elevator?.slots !== undefined && elevator.slots.length > 0) {
      let changed = false;
      const slots = elevator.slots.map((slot) => {
        if (slot['owners'] === undefined) return slot;
        changed = true;
        const { owners: _dropped, ...rest } = slot;
        return rest;
      });
      if (changed) {
        slices.elevator = {
          ...elevator,
          slots,
        } as typeof slices.elevator;
        continue;
      }
    }
    const directChannels = slices.directChannels as
      | readonly Record<string, unknown>[]
      | undefined;
    if (Array.isArray(directChannels) && directChannels.length > 0) {
      let changed = false;
      const compacted = directChannels.map((row) => {
        const keep = [
          'channelId',
          'effectivePremiumPct',
          'buyerStanding',
          'soldToday',
          'dailyCapacityUnits',
          'remainingCapacity',
          'acceptedGrades',
          'enablingTool',
        ];
        if (Object.keys(row).every((key) => keep.includes(key))) return row;
        changed = true;
        return {
          channelId: row['channelId'],
          effectivePremiumPct: row['effectivePremiumPct'],
          buyerStanding: row['buyerStanding'],
          soldToday: row['soldToday'],
          dailyCapacityUnits: row['dailyCapacityUnits'],
          remainingCapacity: row['remainingCapacity'],
          acceptedGrades: row['acceptedGrades'] ?? [],
          enablingTool: row['enablingTool'],
        };
      });
      if (changed) {
        slices.directChannels =
          compacted as unknown as typeof slices.directChannels;
        continue;
      }
    }
    const customHire = slices.customHire as
      | {
          offers?: readonly Record<string, unknown>[];
        }
      | undefined;
    if (customHire?.offers !== undefined && customHire.offers.length > 0) {
      let changed = false;
      const keep = [
        'offerId',
        'service',
        'source',
        'rateCents',
        'units',
        'deadlineDay',
        'fieldId',
        'licenceRequired',
        'enablingTool',
      ];
      const offers = customHire.offers.slice(0, 1).map((offer) => {
        if (Object.keys(offer).every((key) => keep.includes(key))) {
          return offer;
        }
        changed = true;
        return Object.fromEntries(
          keep
            .filter((key) => offer[key] !== undefined)
            .map((key) => [key, offer[key]]),
        );
      });
      if (offers.length < customHire.offers.length) changed = true;
      if (changed) {
        slices.customHire = {
          ...customHire,
          offers,
        } as typeof slices.customHire;
        continue;
      }
    }
    const assetSales = slices.assetSales as
      | {
          structures?: readonly Record<string, unknown>[];
        }
      | undefined;
    if (
      assetSales?.structures !== undefined &&
      assetSales.structures.length > 0
    ) {
      let changed = false;
      const structures = assetSales.structures.map((row) => {
        if (
          row['fullResaleValueCents'] === undefined &&
          row['statusTool'] === undefined
        ) {
          return row;
        }
        changed = true;
        const {
          fullResaleValueCents: _full,
          statusTool: _status,
          ...rest
        } = row;
        return rest;
      });
      if (changed) {
        slices.assetSales = {
          ...assetSales,
          structures,
        } as typeof slices.assetSales;
        continue;
      }
    }
    break;
  }
  return Object.keys(slices).length === 0
    ? undefined
    : (slices as SalesObservation);
}

/**
 * Projects grain-storage structures and assigned lots into a bounded slice.
 * Absence of the storage domain is reported explicitly instead of silently
 * omitting the section.
 */
export function grainStorageView(
  state: FarmState,
  weather?: {
    readonly precipMm?: number;
    readonly relativeHumidityPct?: number;
  },
  storageSensitive?: (cropId: string) => boolean,
): StorageObservation {
  const structures = state.structures ?? [];
  const lots = state.inventory ?? [];
  const infrastructureAssets =
    state.extendedSystems?.infrastructure?.assets ?? [];
  const structureRows = structures
    .slice(0, MAX_STORAGE_SLICE_ROWS)
    .map((structure) => {
      const linkedAssetId = structure.infrastructureAssetId ?? structure.id;
      const linkedAsset = infrastructureAssets.find(
        (asset) => asset.id === linkedAssetId,
      );
      const assigned = lots.filter(
        (lot) =>
          lot.storageStructureId === structure.id &&
          (lot.unit === structure.capacityUnit ||
            (structure.capacityUnit === 'bu' && isGrainWeightLot(lot))),
      );
      // Bushel bins count oilseed pounds on the catalog test-weight basis so
      // the desk readout agrees with the capacity gate `store_grain` enforces.
      const used =
        structure.capacityUnit === 'bu'
          ? binOccupancyBu(assigned, structure.id)
          : assigned.reduce((total, lot) => total + lot.quantity, 0);
      const rootStructure = isRootWeightUnit(structure.capacityUnit);
      const usedCwt = rootStructure
        ? assigned.reduce(
            (total, lot) => total + rootQuantityCwt(lot.quantity, lot.unit),
            0,
          )
        : undefined;
      const capacityCwt = rootStructure
        ? rootQuantityCwt(structure.capacity, structure.capacityUnit)
        : undefined;
      const readouts = assigned.map((lot) =>
        grainStorageRiskReadout(
          lot,
          lotBinTemperatureC(lot),
          storageSensitive?.(lot.productId) ?? false,
          {
            stagedOutdoor: false,
            prepMultiplier:
              binPrepSpoilageMultiplier(structure, state.clock, used) *
              failedStorageSpoilageFactor(state, structure.id),
            ...(weather?.precipMm === undefined
              ? {}
              : { rainMm: weather.precipMm }),
            ...(weather?.relativeHumidityPct === undefined
              ? {}
              : { relativeHumidityPct: weather.relativeHumidityPct }),
          },
        ),
      );
      const prepFreshDaysRemaining = binPrepFreshDaysRemaining(
        structure,
        state.clock,
      );
      const riskSummary = {
        heating: readouts.some((readout) => readout.siloHeatingRisk),
        sampleGradeSuspected: readouts.some(
          (readout) => readout.sampleGradeSuspected,
        ),
        wetHolding: readouts.some(
          (readout) => readout.wetHoldingLimitHours !== null,
        ),
      };
      // `failed` is the same service threshold the barn/shed gates read
      // (`STRUCTURE_FAILED_CONDITION_PCT`); storm exposure is a watch band, not
      // a second, contradictory failure threshold.
      const status: 'healthy' | 'watch' | 'heating' | 'failed' =
        riskSummary.heating
          ? 'heating'
          : structure.condition <= STRUCTURE_FAILED_CONDITION_PCT
            ? 'failed'
            : riskSummary.wetHolding ||
                riskSummary.sampleGradeSuspected ||
                (structure.stormDamagePct !== undefined &&
                  structure.stormDamagePct > 0) ||
                (!rootStructure && prepFreshDaysRemaining <= 0)
              ? 'watch'
              : 'healthy';
      return {
        id: structure.id,
        name: structure.name,
        capacity: structure.capacity,
        capacityUnit: structure.capacityUnit,
        used,
        free: Math.max(0, structure.capacity - used),
        condition: structure.condition,
        ...(assigned.length === 0
          ? {}
          : { lotIds: assigned.map((lot) => lot.id) }),
        ...(structure.binBaited === undefined
          ? {}
          : { binBaited: structure.binBaited }),
        ...(usedCwt === undefined || capacityCwt === undefined
          ? {}
          : {
              usedCwt,
              freeCwt: Math.max(0, capacityCwt - usedCwt),
              capacityCwt,
            }),
        prepFreshDaysRemaining,
        ...(structure.stormDamagePct === undefined
          ? {}
          : { stormDamagePct: structure.stormDamagePct }),
        ...(structure.floodProtected === undefined
          ? {}
          : { floodProtected: structure.floodProtected }),
        ...(linkedAsset === undefined
          ? {}
          : {
              inspectionDueDay: linkedAsset.dueDay,
              inspectionDue: state.clock.day >= linkedAsset.dueDay,
            }),
        riskSummary,
        status,
        enablingTool: rootStructure ? 'store_root_crop' : 'store_grain',
      };
    });
  // A held produce lot lives in cool holding rather than a bin, and an
  // unstored grain/oilseed pile is exactly what the Night pass prices. Both
  // enter the slice so nobody has to call get_storage_status to see staged grain.
  const storedLots = lots.filter(
    (lot) =>
      lot.storageStructureId !== undefined ||
      lot.storageQuality?.handlingClass === 'produce' ||
      (lot.storageStructureId === undefined && isStagedGrainLot(lot)),
  );
  const lotRows = storedLots.slice(0, MAX_STORAGE_SLICE_ROWS).map((lot) => {
    const quality = lot.storageQuality;
    const rootLot = quality !== undefined && isRootWeightUnit(lot.unit);
    const produceLot = quality?.handlingClass === 'produce';
    const flowerLot = isFlowerLot(lot);
    const storedDays =
      quality?.storedYearIndex === undefined || quality?.storedDay === undefined
        ? undefined
        : Math.max(
            0,
            (state.clock.yearIndex - quality.storedYearIndex) * 365 +
              state.clock.day -
              quality.storedDay,
          );
    const grainVariantSensitive =
      storageSensitive?.(lot.productId) ??
      isStorageSensitiveCrop(lot.productId);
    const projectedGrade30d =
      quality === undefined ||
      storedDays === undefined ||
      lot.grade === null ||
      lot.grade === undefined
        ? undefined
        : grainGradeAfterStorageDays(
            lot.grade,
            storedDays + 30,
            grainVariantSensitive,
          );
    const holding = rootLot
      ? rootHoldingWindowStatus(lot, state.clock)
      : produceLot
        ? produceHoldingWindowStatus(lot, state.clock)
        : undefined;
    // Produce projection: same `produceHoldingLoss` helper the Night writer
    // calls, computed on the persisted condition (or ambient weather when
    // unrecorded), so the readout cannot drift from the decay path.
    const produceProjection = !produceLot
      ? undefined
      : (() => {
          const profile = produceHoldingProfileForCrop(
            quality?.cropId ?? lot.productId,
          );
          if (profile === undefined) return undefined;
          const ambient = ambientProduceHoldingConditions(state, state.clock);
          const temperatureC = quality?.holdingTempC ?? ambient?.temperatureC;
          const relativeHumidityPct =
            quality?.holdingRhPct ?? ambient?.relativeHumidityPct;
          const elapsedHours = (holding?.elapsedDays ?? 0) * 24;
          const outcome = produceHoldingLoss({
            profile,
            holdingHours: elapsedHours,
            ...(temperatureC === undefined ? {} : { temperatureC }),
            ...(relativeHumidityPct === undefined
              ? {}
              : { relativeHumidityPct }),
          });
          return {
            elapsedHoldingHours: elapsedHours,
            holdingWindowHours: profile.short_term_holding_hours,
            projectedLossPct: Math.round(outcome.lossPct * 10000) / 10000,
            projectedGrade: outcome.grade,
            holdingConditionSource:
              quality?.holdingTempC !== undefined ? 'recorded' : 'ambient',
          };
        })();
    const grainReadout =
      !rootLot && !produceLot && !flowerLot
        ? (() => {
            const stagedOutdoor = lotIsStagedOutdoor(lot, structures);
            const linkedStructure =
              lot.storageStructureId === undefined
                ? undefined
                : structures.find(
                    (candidate) => candidate.id === lot.storageStructureId,
                  );
            const prepMultiplier =
              stagedOutdoor || linkedStructure === undefined
                ? 1
                : binPrepSpoilageMultiplier(linkedStructure, state.clock) *
                  failedStorageSpoilageFactor(state, linkedStructure.id);
            return grainStorageRiskReadout(
              lot,
              lotBinTemperatureC(lot),
              storageSensitive?.(lot.productId) ?? false,
              {
                stagedOutdoor,
                prepMultiplier,
                ...(weather?.precipMm === undefined
                  ? {}
                  : { rainMm: weather.precipMm }),
                ...(weather?.relativeHumidityPct === undefined
                  ? {}
                  : { relativeHumidityPct: weather.relativeHumidityPct }),
              },
            );
          })()
        : undefined;
    const moistureGate = dryingGateForCrop(lot.productId);
    const flower = flowerLot ? quality?.flowerQuality : undefined;
    const flowerDecayInput =
      flower === undefined
        ? undefined
        : (() => {
            const linkedCooler =
              lot.storageStructureId === undefined
                ? undefined
                : structures.find(
                    (candidate) => candidate.id === lot.storageStructureId,
                  );
            const coolingHealthy =
              linkedCooler === undefined
                ? undefined
                : flowerLotCoolingGate(state, lot).ok;
            const holdingMode: 'cooler' | 'no_cooler' | undefined =
              quality?.holdingMode ??
              (linkedCooler === undefined
                ? undefined
                : coolingHealthy
                  ? 'cooler'
                  : 'no_cooler');
            return {
              quality: flower,
              days: 1,
              ...(holdingMode === undefined ? {} : { holdingMode }),
              ...(linkedCooler === undefined
                ? {
                    ...(quality?.holdingTempC === undefined
                      ? {}
                      : { holdingTemperatureC: quality.holdingTempC }),
                    ...(quality?.holdingRhPct === undefined
                      ? {}
                      : { holdingRhPct: quality.holdingRhPct }),
                  }
                : {
                    ...(linkedCooler.holdingTempC === undefined
                      ? {}
                      : { holdingTemperatureC: linkedCooler.holdingTempC }),
                    ...(linkedCooler.holdingRhPct === undefined
                      ? {}
                      : { holdingRhPct: linkedCooler.holdingRhPct }),
                  }),
              spoilageFactor:
                linkedCooler === undefined
                  ? 1
                  : failedStorageSpoilageFactor(state, lot.storageStructureId),
            };
          })();
    const flowerProfile =
      flowerDecayInput === undefined
        ? undefined
        : flowerDecayProfile(flowerDecayInput);
    const flowerCurve =
      flowerDecayInput === undefined
        ? undefined
        : flowerVaseLifeCurve(flowerDecayInput, 7);
    const provisionalLot = lot as typeof lot & {
      readonly provisional?: boolean;
      readonly provisionalConstantId?: string;
      readonly provisionalHaircutPct?: number;
      readonly provisionalUnhaircutValueCents?: number;
    };
    const collateralApplications = state.programsState?.applications ?? [];
    const lienReleased = hasLienRelease(collateralApplications, lot.id);
    const pledged =
      isCollateralPledged(collateralApplications, lot.id) && !lienReleased;
    const payoffReady = hasLienPayoff(collateralApplications, lot.id);
    return {
      lotId: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      ...(pledged ? { pledged: true } : {}),
      ...(payoffReady ? { payoffReady: true } : {}),
      ...(lienReleased ? { lienReleased: true } : {}),
      ...(provisionalLot.provisional === true ? { provisional: true } : {}),
      ...(provisionalLot.provisionalConstantId === undefined
        ? {}
        : { provisionalConstantId: provisionalLot.provisionalConstantId }),
      ...(provisionalLot.provisionalHaircutPct === undefined
        ? {}
        : { provisionalHaircutPct: provisionalLot.provisionalHaircutPct }),
      ...(provisionalLot.provisionalUnhaircutValueCents === undefined
        ? {}
        : {
            provisionalUnhaircutValueCents:
              provisionalLot.provisionalUnhaircutValueCents,
          }),
      ...(lot.heatDamageShare === undefined &&
      lot.heatDamageApplied === undefined
        ? {}
        : {
            ...(lot.heatDamageShare === undefined
              ? {}
              : { heatDamageShare: lot.heatDamageShare }),
            ...(lot.heatDamageApplied === undefined
              ? {}
              : {
                  heatDamageTempC: lot.heatDamageApplied.tempC,
                  heatDamageMoisturePct: lot.heatDamageApplied.moisturePct,
                  heatDamageAppliedShare: lot.heatDamageApplied.share,
                }),
          }),
      ...(lot.storageStructureId === undefined
        ? {}
        : { storageStructureId: lot.storageStructureId }),
      ...(lot.moisturePct === undefined
        ? {}
        : { moisturePct: lot.moisturePct }),
      ...(moistureGate === undefined
        ? {}
        : {
            safeStorageMoistureMinPct: moistureGate.safeMinPct,
            safeStorageMoistureMaxPct: moistureGate.safeMaxPct,
          }),
      ...(lot.grainTemperatureC === undefined
        ? {}
        : { grainTemperatureC: lot.grainTemperatureC }),
      ...(lot.grade === undefined ? {} : { grade: lot.grade }),
      ...(lot.fieldId === undefined ? {} : { fieldId: lot.fieldId }),
      ...(lot.zoneId === undefined ? {} : { zoneId: lot.zoneId }),
      ...(lot.cutNumber === undefined ? {} : { cutNumber: lot.cutNumber }),
      ...(lot.quarantined === true
        ? { quarantined: true, holdReason: 'quarantined' }
        : {}),
      ...(quality === undefined || !rootLot
        ? {}
        : {
            storability: quality.storability,
            curingDays: quality.curingDays,
            storageLossPct: quality.storageLossPct,
            holdingTempC: quality.holdingTempC,
            holdingRhPct: quality.holdingRhPct,
            ventilationOn: quality.ventilationOn,
            ...(quality.clampCondition === undefined
              ? {}
              : { clampCondition: quality.clampCondition }),
            ...(lot.productId === 'potato'
              ? (() => {
                  const storedOrdinal =
                    (quality.storedYearIndex ?? state.clock.yearIndex) * 365 +
                    (quality.storedDay ?? state.clock.day);
                  const phase = potatoCurePhase({
                    elapsedDays: Math.max(
                      0,
                      state.clock.yearIndex * 365 +
                        state.clock.day -
                        storedOrdinal,
                    ),
                    ...(quality.curingDays === undefined
                      ? {}
                      : { curingDays: quality.curingDays }),
                    ...(quality.holdingTempC === undefined
                      ? {}
                      : { temperatureC: quality.holdingTempC }),
                    ...(quality.holdingRhPct === undefined
                      ? {}
                      : { relativeHumidityPct: quality.holdingRhPct }),
                  });
                  return {
                    curePhase: phase.phase,
                    cureElapsedDays: phase.cureElapsedDays,
                    cureDaysRemaining: phase.cureDaysRemaining,
                    cureTemperatureInBand: phase.temperatureInBand,
                    cureHumidityInBand: phase.humidityInBand,
                  };
                })()
              : {}),
          }),
      ...(quality === undefined || !produceLot
        ? {}
        : {
            ...(quality.storageLossPct === undefined
              ? {}
              : { storageLossPct: quality.storageLossPct }),
            ...(quality.holdingTempC === undefined
              ? {}
              : { holdingTempC: quality.holdingTempC }),
            ...(quality.holdingRhPct === undefined
              ? {}
              : { holdingRhPct: quality.holdingRhPct }),
            ...(quality.ventilationOn === undefined
              ? {}
              : { ventilationOn: quality.ventilationOn }),
            enablingTool: 'hold_produce',
          }),
      // Grain/oilseed storage aging readout: the settlement dock and the
      // storage-day ladder the Night pass applies, so the agent can see the
      // loss share and next grade step before it sells.
      ...(quality === undefined || rootLot || produceLot || flowerLot
        ? {}
        : {
            storageLossPct: quality.storageLossPct ?? 0,
            ...(storedDays === undefined ? {} : { daysStored: storedDays }),
            storageSensitive: grainVariantSensitive,
            ...(projectedGrade30d === undefined ? {} : { projectedGrade30d }),
          }),
      ...(holding === undefined
        ? {}
        : {
            elapsedHoldingDays: holding.elapsedDays,
            holdingWindowDays: holding.windowDays,
            holdingWindowExceeded: holding.exceeded,
          }),
      ...(produceProjection === undefined ? {} : produceProjection),
      ...(grainReadout === undefined
        ? {}
        : {
            grainTemperatureC: lotBinTemperatureC(lot),
            grainTemperatureSource:
              typeof lot.grainTemperatureC === 'number' &&
              Number.isFinite(lot.grainTemperatureC)
                ? 'lot_reading'
                : 'provisional_assumption',
            grainTemperatureIsEstimate:
              typeof lot.grainTemperatureC !== 'number' ||
              !Number.isFinite(lot.grainTemperatureC),
            wetHoldingHours: grainReadout.wetHoldingHours,
            wetHoldingLimitHours: grainReadout.wetHoldingLimitHours,
            wetHoursPricedLastNight: grainReadout.wetHoursPricedLastNight,
            nextDaySpoilagePct: grainReadout.nextDaySpoilagePct,
            stagedOutdoor: grainReadout.stagedOutdoor,
            coverState: grainReadout.coverState,
            verminControlState: grainReadout.verminControlState,
            coverMultiplier: grainReadout.coverMultiplier,
            verminMultiplier: grainReadout.verminMultiplier,
            weatherLossMultiplier: grainReadout.weatherLossMultiplier,
            openAirLossNextNightBu: grainReadout.openAirLossNextNightBu,
            nextNightExposureBu: grainReadout.nextNightExposureBu,
            nextNightExposurePct: grainReadout.nextNightExposurePct,
            inCart: grainReadout.inCart,
            ...(grainReadout.nightsStaged === undefined
              ? {}
              : {
                  nightsStaged: grainReadout.nightsStaged,
                  stagedSinceYearIndex: grainReadout.stagedSinceYearIndex,
                  stagedSinceDay: grainReadout.stagedSinceDay,
                }),
            mycotoxinRiskIndex: grainReadout.mycotoxinRiskIndex,
            sampleGradeSuspected: grainReadout.sampleGradeSuspected,
            siloHeatingRisk: grainReadout.siloHeatingRisk,
            oilseed: grainReadout.oilseed === true,
            siloHeatingThresholds:
              grainReadout.oilseed === true
                ? SILO_HEATING_OILSEED_THRESHOLDS
                : SILO_HEATING_GRAIN_THRESHOLDS,
            enablingTool: grainReadout.stagedOutdoor
              ? 'manage_storage action=cover_grain'
              : grainReadout.siloHeatingRisk
                ? 'manage_storage'
                : grainReadout.sampleGradeSuspected
                  ? 'sell_spot'
                  : 'store_grain',
          }),
      // Settlement-quoted dockage flags ride the storage row too, so a grain
      // lot's cracked share, bin-mixing spread and inspection warning stay
      // visible even when the sales slice is pruned.
      ...(() => {
        if (rootLot || produceLot || flowerLot) return {};
        const dockage = elevatorDockagePreview(state, lot);
        if (
          dockage.crackedGrainPct === null &&
          dockage.binMixingDockagePct === 0 &&
          !dockage.inspectionRecommended
        ) {
          return {};
        }
        return {
          crackedGrainPct: dockage.crackedGrainPct,
          binMixingDockagePct: dockage.binMixingDockagePct,
          dockagePct: dockage.dockagePct,
          inspectionRecommended: dockage.inspectionRecommended,
        };
      })(),
      ...(quality?.storedYearIndex === undefined
        ? {}
        : { storedYearIndex: quality.storedYearIndex }),
      ...(quality?.storedDay === undefined
        ? {}
        : { storedDay: quality.storedDay }),
      ...(lot.grainHumidityPct === undefined
        ? {}
        : { grainHumidityPct: lot.grainHumidityPct }),
      ...aerationStampView(lot, state.clock),
      ...(lot.donRiskPct === undefined ? {} : { donRiskPct: lot.donRiskPct }),
      ...(lot.fusariumRejected === undefined
        ? {}
        : { fusariumRejected: lot.fusariumRejected }),
      ...(flowerLot
        ? {
            flowerGrade: flower?.grade ?? lot.grade ?? null,
            vaseLifeDaysRemaining: flower?.remainingVaseLifeDays ?? null,
            initialVaseLifeDays: flower?.initialVaseLifeDays ?? null,
            turgorPct: flower?.turgorPct ?? null,
            damagePct: flower?.damagePct ?? null,
            stemLengthCm: flower?.stemLengthCm ?? null,
            bloomCount: flower?.bloomCount ?? null,
            flowerUnit: FLOWER_SALE_UNIT,
            ...(flowerProfile === undefined
              ? {}
              : {
                  flowerDecayPerDay: flowerProfile.decayPerDay,
                  flowerTemperaturePenalty: flowerProfile.temperaturePenalty,
                  flowerHumidityPenalty: flowerProfile.humidityPenalty,
                  flowerWarmHold: flowerProfile.mode === 'no_cooler',
                  flowerNextGrade: flowerProfile.nextGrade,
                  ...(flowerProfile.nextGradeReason === undefined
                    ? {}
                    : {
                        flowerNextGradeReason: flowerProfile.nextGradeReason,
                      }),
                }),
            ...(flowerCurve === undefined || flowerCurve.length === 0
              ? {}
              : { flowerVaseLifeCurve: flowerCurve }),
            enablingTool:
              quality === undefined
                ? 'manage_storage action=hold_flowers'
                : 'process_value_added_batch',
          }
        : {}),
    };
  });
  const combustionRisk = (forageFor(state)?.lots ?? [])
    .filter((lot) => (lot.combustionRiskPct ?? 0) > 0 && !lot.depleted)
    .map((lot) => {
      const pct = lot.combustionRiskPct ?? 0;
      const riskBand: 'none' | 'low' | 'high' =
        pct >= 10 ? 'high' : pct >= 4 ? 'low' : 'none';
      return {
        lotId: lot.id,
        inventoryLotId: lot.inventoryLotId,
        fieldId: lot.fieldId,
        combustionRiskPct: pct,
        riskBand,
        basis: `persisted nightly combustion draw stamped at baling from ${lot.moisturePct}% moisture`,
        enablingTool: 'manage_storage',
      };
    });
  const dryingRows = storedLots
    .slice(0, MAX_STORAGE_SLICE_ROWS)
    .flatMap((lot) => {
      if (lot.unit !== 'bu' || typeof lot.moisturePct !== 'number') return [];
      const gate = dryingGateForCrop(lot.productId);
      if (gate === undefined) return [];
      const capacityBuPerHour =
        state.dryer?.capacityBuPerHour ??
        PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR;
      if (!Number.isFinite(capacityBuPerHour) || capacityBuPerHour <= 0) {
        return [];
      }
      const estimate = estimateDrying(
        lot.quantity,
        lot.moisturePct,
        gate.safeMaxPct,
        gate.rateCentsPerBu,
        capacityBuPerHour,
      );
      const safeMinEstimate = estimateDrying(
        lot.quantity,
        lot.moisturePct,
        gate.safeMinPct,
        gate.rateCentsPerBu,
        capacityBuPerHour,
      );
      const fuelCostCents = dryerFuelCostCents(estimate.fuelGallons);
      const safeMinFuelCostCents = dryerFuelCostCents(
        safeMinEstimate.fuelGallons,
      );
      const scenario = (
        targetMoisturePct: number,
        scenarioEstimate: typeof estimate,
        scenarioFuelCostCents: number,
      ) => ({
        targetMoisturePct,
        outputQuantityBu:
          Math.round(scenarioEstimate.outputQuantityBu * 10) / 10,
        shrinkBushels: Math.round(scenarioEstimate.shrinkBushels * 10) / 10,
        fuelGallons: scenarioEstimate.fuelGallons,
        fuelCostCents: scenarioFuelCostCents,
        dryerFeeCents: scenarioEstimate.dryingCostCents,
        totalCostCents:
          scenarioEstimate.dryingCostCents + scenarioFuelCostCents,
      });
      return [
        {
          lotId: lot.id,
          productId: lot.productId,
          moisturePct: lot.moisturePct,
          quantityBu: lot.quantity,
          outputQuantityBu: Math.round(estimate.outputQuantityBu * 10) / 10,
          shrinkBushels: Math.round(estimate.shrinkBushels * 10) / 10,
          fuelLitres: Math.round(
            estimate.fuelGallons * DRYER_LITRES_PER_GALLON,
          ),
          fuelCostCents,
          safeMinPct: gate.safeMinPct,
          safeMaxPct: gate.safeMaxPct,
          targetMoisturePct: gate.safeMaxPct,
          moisturePointsToSafePct: Math.max(
            0,
            lot.moisturePct - gate.safeMaxPct,
          ),
          rateCentsPerBu: gate.rateCentsPerBu,
          costCents: estimate.dryingCostCents,
          dryerFeeCents: estimate.dryingCostCents,
          totalCostCents: estimate.dryingCostCents + fuelCostCents,
          hours: estimate.dryingHours,
          fuelGallons: estimate.fuelGallons,
          fuelGallonsPerPoint: gate.fuelGallonsPerBuPerPoint,
          fuelRateSource: 'calibrated_midpoint',
          fuelRateBand: dryingFuelRateBand(),
          calibrated: true,
          provisional: false,
          maxBushelsPerPass: MAX_DRYER_BUSHELS_PER_CALL,
          maxHoursPerPass: MAX_DRYER_BUSHELS_PER_CALL / capacityBuPerHour,
          capacityBuPerHour,
          safeMinScenario: scenario(
            gate.safeMinPct,
            safeMinEstimate,
            safeMinFuelCostCents,
          ),
          safeMaxScenario: scenario(gate.safeMaxPct, estimate, fuelCostCents),
          enablingTool: 'manage_storage',
        },
      ];
    });
  const rootAlerts = storedLots.flatMap((lot) => {
    const status = rootHoldingWindowStatus(lot, state.clock);
    if (!status.exceeded) return [];
    return [
      {
        id: `root-storage-window:${lot.id}`,
        code: 'ROOT_HOLDING_WINDOW_EXCEEDED',
        message:
          `${lot.productId} lot ${lot.id} held ${status.elapsedDays}d past its ` +
          `${status.windowDays}d catalog window; sell before further loss`,
        enablingTool: 'sell_spot',
      },
    ];
  });
  const produceAlerts = produceHoldingAlerts(storedLots, state.clock).map(
    (alert) => ({
      id: `produce-storage-window:${alert.id}`,
      code: alert.code ?? 'PRODUCE_HOLDING_WINDOW_EXCEEDED',
      message: alert.message,
      enablingTool: alert.enablingTool,
    }),
  );
  const failedStructureAlerts = structures
    .filter(
      (structure) => structure.condition <= STRUCTURE_FAILED_CONDITION_PCT,
    )
    .map((structure) => ({
      id: `storage-structure-failed:${structure.id}`,
      code: 'STORAGE_STRUCTURE_FAILED',
      message:
        `storage structure ${structure.id} is at ${structure.condition}% condition ` +
        'and no longer provides store service; repair it before storing',
      enablingTool: 'repair_structure',
    }));
  const storageAlerts = [
    ...rootAlerts,
    ...produceAlerts,
    ...failedStructureAlerts,
  ];
  const binSafety = resolveBinEntrySafety(state, {});
  return {
    active: structures.length > 0,
    structures: structureRows,
    lots: lotRows,
    binEntrySafety: {
      oxygenPct: binSafety.oxygenPct,
      safeOxygenPct: BIN_ENTRY_SAFE_OXYGEN_PCT,
      oxygenSource: binSafety.sources.oxygen,
      crustedGrain: binSafety.crustedGrain,
      harnessUsed: binSafety.harnessUsed,
      standbyObserver: binSafety.standbyObserver,
      harnessSource: binSafety.sources.harness,
      observerSource: binSafety.sources.observer,
    },
    ...(combustionRisk.length === 0 ? {} : { combustionRisk }),
    ...(dryingRows.length === 0 ? {} : { drying: dryingRows }),
    ...(state.dryer === undefined
      ? {}
      : {
          dryer: {
            id: state.dryer.id,
            capacityBuPerHour: state.dryer.capacityBuPerHour,
            fuelLitresPerBu: state.dryer.fuelLitresPerBu,
            ...(state.dryer.conditionPct === undefined
              ? {}
              : { conditionPct: state.dryer.conditionPct }),
            outOfService: state.dryer.outOfService === true,
            ...(state.dryer.airTemperatureC === undefined
              ? {}
              : { airTemperatureC: state.dryer.airTemperatureC }),
            maxAirTemperatureC: MAX_DRYING_AIR_TEMP_C,
            dryBeanMaxAirTemperatureC: DRY_BEAN_MAX_DRYING_AIR_TEMP_C,
            fuelRateSource: 'calibrated_midpoint',
            fuelRateBand: dryingFuelRateBand(),
            ...(state.dryer.fuelGallonsAvailable === undefined
              ? {}
              : { fuelGallonsAvailable: state.dryer.fuelGallonsAvailable }),
          },
        }),
    ...(state.dryingBatches === undefined || state.dryingBatches.length === 0
      ? {}
      : {
          dryingBatches: state.dryingBatches.map((batch, index) => ({
            position: index + 1,
            batchId: batch.batchId,
            lotId: batch.lotId,
            status: batch.status,
            startMoisturePct: batch.startMoisturePct,
            targetMoisturePct: batch.targetMoisturePct,
            hours: batch.hours,
            fuelUsedL: batch.fuelUsedL,
          })),
        }),
    ...(storageAlerts.length === 0 ? {} : { alerts: storageAlerts }),
    ...(structures.length === 0
      ? { note: 'no storage structures (storage domain inactive)' }
      : {}),
  };
}

/**
 * Projects live sales/valuation seams into bounded persona decision slices.
 * Only state-derived quotes and status are exposed; no ledger secrets, caller
 * prices or future data reach the observation.
 */
/**
 * Pre-delivery dockage preview that mirrors the elevator settlement dockage
 * math. Purpose: an agent planning a sale sees the cracked/mixing defects the
 * ticket will charge, before committing the lot. Owner: observation views.
 * Sync: the cracked share and mixing spread formulas must match
 * `crackedGrainDockageCents` / `binMixingDockageCents` in engine/elevator.ts.
 */
export function elevatorDockagePreview(
  state: FarmState,
  lot: FarmState['inventory'][number],
): {
  readonly crackedGrainPct: number | null;
  readonly binMixingDockagePct: number;
  readonly dockagePct: number;
  readonly inspectionRecommended: boolean;
} {
  const crackedGrainPct =
    typeof lot.harvestReport?.crackedGrainPct === 'number'
      ? lot.harvestReport.crackedGrainPct
      : null;
  const origin =
    (lot as { originStructureId?: unknown }).originStructureId ??
    lot.storageStructureId;
  let spread = 0;
  if (origin !== undefined && typeof lot.moisturePct === 'number') {
    for (const mate of state.inventory) {
      if (mate.id === lot.id) continue;
      const mateOrigin =
        (mate as { originStructureId?: unknown }).originStructureId ??
        mate.storageStructureId;
      if (mateOrigin !== origin || typeof mate.moisturePct !== 'number') {
        continue;
      }
      spread = Math.max(spread, Math.abs(lot.moisturePct - mate.moisturePct));
    }
  }
  const spreadPts = Math.round(spread * 10) / 10;
  const binMixingDockagePct =
    spreadPts <= 2 ? 0 : Math.min(0.25, (spreadPts - 2) * 0.04);
  const dockagePct =
    Math.round(((crackedGrainPct ?? 0) * 0.5 + binMixingDockagePct) * 10_000) /
    10_000;
  const risk =
    typeof lot.moisturePct === 'number'
      ? mycotoxinRiskIndex(
          lot.moisturePct,
          lotBinTemperatureC(lot),
          lot.wetHoldingHours ?? 0,
          mycotoxinRiskContextForLot(lot),
        )
      : 0;
  return {
    crackedGrainPct,
    binMixingDockagePct,
    dockagePct,
    inspectionRecommended:
      risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ||
      (crackedGrainPct ?? 0) > 0.08 ||
      spreadPts > 2,
  };
}
