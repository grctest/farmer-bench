/** Bounded sales and storage observation slices split from observe-views.ts. */
import {
  produceHoldingWindowStatus,
  rootHoldingWindowStatus,
} from './crop-quality.ts';
import {
  grainStorageRiskReadout,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from './drying.ts';
import { FLOWER_SALE_UNIT, isFlowerLot } from './flower-contract.ts';
import { forageFor } from './forage.ts';
import { PROVISIONAL_GRAIN_TEMPERATURE_C } from './market-system.ts';
import type { SalesObservation, StorageObservation } from './observe.ts';
import type { FarmState } from './state/types.ts';
import {
  binPrepFreshDaysRemaining,
  isRootWeightUnit,
  rootQuantityCwt,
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
  }
}

/** Maximum rows surfaced in the bounded grain-storage slice. */
export const MAX_STORAGE_SLICE_ROWS = 25;

/** Maximum rows surfaced in any one sales decision slice. */
export const SALES_SLICE_LIMIT = 4;

/**
 * Hard character budget for the whole sales projection. The prompt builder
 * cannot trim this new section, so the builder prunes it here to keep every
 * observation inside the shared context window.
 */
export const SALES_SLICE_CHAR_BUDGET = 900;

/** Prune least persona-critical slices first when the budget is exceeded. */
export const SALES_SLICE_PRUNE_ORDER: readonly (keyof SalesObservation)[] = [
  'buyerTerms',
  'marketing',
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
 */
export const SALES_SLICE_FLOOR: readonly (keyof SalesObservation)[] = [
  'saleableLots',
  'assetSales',
  'parkedOrders',
];

/** Applies the bounded, deterministic sales-slice character budget. */
export function boundSalesSlices(
  slices: SalesSliceDraft,
): SalesObservation | undefined {
  const floor = new Set<string>(SALES_SLICE_FLOOR);
  for (const key of SALES_SLICE_PRUNE_ORDER) {
    if (JSON.stringify(slices).length <= SALES_SLICE_CHAR_BUDGET) break;
    if (floor.has(key) || !(key in slices)) continue;
    // Never prune the view to empty: the last populated slice stays.
    if (Object.keys(slices).length <= 1) break;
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
    }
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
export function grainStorageView(state: FarmState): StorageObservation {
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
          lot.unit === structure.capacityUnit,
      );
      const used = assigned.reduce((total, lot) => total + lot.quantity, 0);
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
          lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C,
        ),
      );
      return {
        id: structure.id,
        name: structure.name,
        capacity: structure.capacity,
        capacityUnit: structure.capacityUnit,
        used,
        free: Math.max(0, structure.capacity - used),
        condition: structure.condition,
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
        prepFreshDaysRemaining: binPrepFreshDaysRemaining(
          structure,
          state.clock,
        ),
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
        riskSummary: {
          heating: readouts.some((readout) => readout.siloHeatingRisk),
          sampleGradeSuspected: readouts.some(
            (readout) => readout.sampleGradeSuspected,
          ),
          wetHolding: readouts.some(
            (readout) => readout.wetHoldingLimitHours !== null,
          ),
        },
        enablingTool: rootStructure ? 'store_root_crop' : 'store_grain',
      };
    });
  // A held produce lot lives in cool holding rather than a bin, so it enters
  // the slice without a storage structure; every binned lot still needs one.
  const storedLots = lots.filter(
    (lot) =>
      lot.storageStructureId !== undefined ||
      lot.storageQuality?.handlingClass === 'produce',
  );
  const lotRows = storedLots.slice(0, MAX_STORAGE_SLICE_ROWS).map((lot) => {
    const quality = lot.storageQuality;
    const rootLot = quality !== undefined && isRootWeightUnit(lot.unit);
    const produceLot = quality?.handlingClass === 'produce';
    const flowerLot = isFlowerLot(lot);
    const holding = rootLot
      ? rootHoldingWindowStatus(lot, state.clock)
      : produceLot
        ? produceHoldingWindowStatus(lot, state.clock)
        : undefined;
    const grainReadout =
      !rootLot && !produceLot && !flowerLot
        ? grainStorageRiskReadout(
            lot,
            lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C,
          )
        : undefined;
    const flower = flowerLot ? quality?.flowerQuality : undefined;
    const aerationEquilibriumTargetPct = (
      lot as {
        readonly aerationEquilibriumTargetPct?: number;
      }
    ).aerationEquilibriumTargetPct;
    return {
      lotId: lot.id,
      productId: lot.productId,
      quantity: lot.quantity,
      unit: lot.unit,
      ...(lot.storageStructureId === undefined
        ? {}
        : { storageStructureId: lot.storageStructureId }),
      ...(lot.moisturePct === undefined
        ? {}
        : { moisturePct: lot.moisturePct }),
      ...(lot.grainTemperatureC === undefined
        ? {}
        : { grainTemperatureC: lot.grainTemperatureC }),
      ...(lot.grade === undefined ? {} : { grade: lot.grade }),
      ...(lot.fieldId === undefined ? {} : { fieldId: lot.fieldId }),
      ...(lot.zoneId === undefined ? {} : { zoneId: lot.zoneId }),
      ...(lot.cutNumber === undefined ? {} : { cutNumber: lot.cutNumber }),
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
      ...(holding === undefined
        ? {}
        : {
            elapsedHoldingDays: holding.elapsedDays,
            holdingWindowDays: holding.windowDays,
            holdingWindowExceeded: holding.exceeded,
          }),
      ...(grainReadout === undefined
        ? {}
        : {
            wetHoldingHours: grainReadout.wetHoldingHours,
            wetHoldingLimitHours: grainReadout.wetHoldingLimitHours,
            mycotoxinRiskIndex: grainReadout.mycotoxinRiskIndex,
            sampleGradeSuspected: grainReadout.sampleGradeSuspected,
            siloHeatingRisk: grainReadout.siloHeatingRisk,
            oilseed: grainReadout.oilseed === true,
            enablingTool: grainReadout.siloHeatingRisk
              ? 'manage_storage'
              : grainReadout.sampleGradeSuspected
                ? 'sell_spot'
                : 'store_grain',
          }),
      ...(quality?.storedYearIndex === undefined
        ? {}
        : { storedYearIndex: quality.storedYearIndex }),
      ...(quality?.storedDay === undefined
        ? {}
        : { storedDay: quality.storedDay }),
      ...(lot.grainHumidityPct === undefined
        ? {}
        : { grainHumidityPct: lot.grainHumidityPct }),
      ...(aerationEquilibriumTargetPct === undefined
        ? {}
        : { aerationEquilibriumTargetPct }),
      ...(lot.lastAerationAir === undefined
        ? {}
        : {
            aerationAirTemperatureC: lot.lastAerationAir.airTemperatureC,
            aerationRelativeHumidityPct:
              lot.lastAerationAir.relativeHumidityPct,
          }),
      ...(lot.aerationFanHoursDay === state.clock.day &&
      lot.aerationFanHoursYearIndex === state.clock.yearIndex
        ? { aerationFanHoursUsedToday: lot.aerationFanHoursOnDay ?? 0 }
        : {}),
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
  return {
    active: structures.length > 0,
    structures: structureRows,
    lots: lotRows,
    ...(combustionRisk.length === 0 ? {} : { combustionRisk }),
    ...(rootAlerts.length === 0 ? {} : { alerts: rootAlerts }),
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
          PROVISIONAL_GRAIN_TEMPERATURE_C,
          lot.wetHoldingHours ?? 0,
          {
            donRiskPct: lot.donRiskPct,
          },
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
