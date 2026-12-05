/**
 * D-owned per-zone commit effects for plant/fertilize/spray/harvest/irrigate.
 *
 * C owns the coverage loop + `applyZoneCompletion` geometry in
 * `scheduler/zone-commit.ts` (untouched). This module is called alongside it
 * from `scheduler/index.ts` (D-owned call sites): on each `ZONE_COMPLETE` it
 * applies exactly one zone's D/E agronomy, idempotently via `committedZones`.
 * Legacy whole-field completions are skipped for zoned D/E orders so effects
 * are never double-applied. `standard` (no `zones` key) returns untouched.
 */
import type { CropCatalog } from '../catalog/schemas.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import {
  clampVarietyGddTarget,
  residueKgHaForHarvest,
  seedLotEstablishmentFactor,
} from './crop-completion.ts';
import { harvestQualityOverlay } from './crop-quality.ts';
import {
  abandonZone,
  harvestZone,
  isZoneHarvestReady,
  isZonePhiBlocked,
  plantZone,
  replantZone,
  terminateZoneCover,
  type ZoneWithCrop,
} from './crop-zones.ts';
import {
  mergePriorCropHistoriesToField,
  withFieldZoneHistories,
  type ZoneHistoryContribution,
} from './field-history.ts';
import { flowerBunchesToPounds, isFlowerCropId } from './flower-contract.ts';
import { type PenSpreadPlan, penManureZoneSpread } from './grazing.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  applyFertilizerToZones,
  applyLimeToZones,
  applyManureToZones,
  applySprayToZones,
  spreadPestZoneToZone,
  type ZoneApplicationLogEntry,
  type ZonePlot,
} from './spatial-nutrients-spray-health.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

/** Shared zone de ops constant used across crop zone commit calculations. */
export const ZONE_DE_OPS: ReadonlySet<string> = new Set([
  'plant',
  'fertilize',
  'spray',
  'harvest',
  'irrigate_run',
  'terminate_cover',
]);

/** True when D/E owns the per-zone effect for this operation. */
export function isZoneDEOp(operation: string): boolean {
  return ZONE_DE_OPS.has(operation);
}

type CatalogLike = Pick<CropCatalog, 'crops'>;

/** Deterministic 0..1 draw from a string (no RNG stream — isolation-safe). */
export function deterministicDraw01(key: string): number {
  let hash = 5381;
  for (let charIndex = 0; charIndex < key.length; charIndex += 1) {
    hash = ((hash << 5) + hash + key.charCodeAt(charIndex)) | 0;
  }
  return (Math.abs(hash) % 1000) / 1000;
}

function zoneReferencePrice(
  effectData: Record<string, unknown> | undefined,
  cropId: string,
  zone: ZoneWithCrop,
  crops?: CatalogLike,
): number {
  const fromOrder = effectData?.['referencePriceCentsPerUnit'];
  const candidates = [
    typeof fromOrder === 'number' ? fromOrder : undefined,
    zone.cropStand?.valuation?.referencePriceCentsPerUnit,
    crops?.crops.find((crop) => crop.id === cropId)?.base_price?.amount_cents,
  ];
  const price = candidates.find(
    (candidate): candidate is number =>
      candidate !== undefined && Number.isFinite(candidate) && candidate > 0,
  );
  return price ?? 0;
}

function zoneWorkedFraction(
  order: WorkOrderState,
  zoneId: string,
): number | undefined {
  const progress = order.zoneProgress?.[zoneId];
  if (!Number.isFinite(progress) || (progress as number) < 0) return undefined;
  return Math.max(0, Math.min(1, (progress as number) / 100));
}

/** Applies a pen-manure spread plan to live zone soil through the E kernel. */
export function applyPenManureZoneSpread(
  state: FarmState,
  zoneId: string,
  input: Parameters<typeof penManureZoneSpread>[0],
): { readonly state: FarmState; readonly plan: PenSpreadPlan } {
  const field = state.fields.find(
    (candidate) => candidate.id === input.fieldId,
  );
  const zones = field === undefined ? null : zonesOf(field);
  if (field === undefined || zones === null) {
    return { state, plan: penManureZoneSpread(input) };
  }
  const plan = penManureZoneSpread({
    ...input,
    targetZoneIds: input.targetZoneIds.includes(zoneId)
      ? input.targetZoneIds
      : [...input.targetZoneIds, zoneId],
  });
  const applied = applyManureToZones(
    toZonePlots(field, zones),
    plan.spreadInput,
  );
  return {
    state: writeZonePlots(state, field.id, zones, applied.zones, applied.log),
    plan,
  };
}

function zonesOf(field: FarmState['fields'][number]): ZoneWithCrop[] | null {
  const zones = field.zones as readonly ZoneWithCrop[] | undefined;
  if (zones === undefined || zones.length === 0) return null;
  return [...zones];
}

function writeZones(
  state: FarmState,
  fieldId: string,
  zones: readonly ZoneWithCrop[],
): FarmState {
  // ZoneWithCrop is ZoneState, so no conversion is needed; the alias stays
  // explicit at the boundary to keep the frozen-contract import visible.
  const hasPriorHistory = zones.some(
    (zone) => (zone.priorCropHistory?.length ?? 0) > 0,
  );
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? {
            ...field,
            zones,
            ...(hasPriorHistory
              ? {
                  fieldHistory: mergePriorCropHistoriesToField(
                    zones,
                    field.fieldHistory,
                  ),
                }
              : {}),
          }
        : field,
    ),
  };
}

function mirrorHarvestZoneHistories(
  state: FarmState,
  fieldId: string,
  contributions: readonly ZoneHistoryContribution[],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? withFieldZoneHistories(field, contributions)
        : field,
    ),
  };
}

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Applies one zone's D/E effect for a completed zone. Idempotent: callers
 * guarantee `zoneId` is newly completed (commit-bit-first); re-entry with an
 * already-applied stand is a no-op.
 */
export function applyZoneDECommit(
  state: FarmState,
  order: WorkOrderState,
  zoneId: string,
  completedClock: SimClock,
  crops?: CatalogLike,
  seed?: string,
): FarmState {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  if (field === undefined) return state;
  const zones = zonesOf(field);
  if (zones === null) return state; // standard path untouched
  if (!isZoneDEOp(order.operation)) return state;
  if (
    order.zones !== undefined &&
    !order.zones.some((zone) => zone.id === zoneId)
  ) {
    return state;
  }
  const effectData = order.effectData as
    | { readonly kind: string; readonly [key: string]: unknown }
    | undefined;
  let next = state;
  switch (order.operation) {
    case 'plant': {
      if (effectData?.kind !== 'plant_crop') return state;
      const cropId = effectData['cropId'] as string;
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined) return state;
      // Idempotent: an active stand means this zone already committed.
      if (
        zone.cropStand !== undefined &&
        zone.standStatus !== 'failed' &&
        zone.standStatus !== 'fallow' &&
        zone.standStatus !== 'terminated'
      ) {
        return state;
      }
      const catalogCrop = crops?.crops.find((crop) => crop.id === cropId);
      const catalogMaxYield =
        typeof catalogCrop?.yield_ceiling?.quantity === 'number'
          ? catalogCrop.yield_ceiling.quantity
          : 100;
      const gddTarget =
        catalogCrop === undefined
          ? undefined
          : clampVarietyGddTarget(
              typeof effectData['varietyGddTarget'] === 'number'
                ? effectData['varietyGddTarget']
                : undefined,
              catalogCrop.gdd.to_maturity_c_days,
            );
      const baseTempC = catalogCrop?.gdd.base_c;
      const zoneAcres =
        order.zones?.find((zoneRow) => zoneRow.id === zoneId)?.acres ??
        zone.acres;
      const replant = (effectData['replant'] as boolean | undefined) === true;
      const seedLot =
        typeof effectData['seedLotId'] === 'string'
          ? state.inventory.find(
              (lot) => lot.id === effectData['seedLotId'],
            )?.seedLot
          : undefined;
      const rawSeedQuality = effectData['seedQuality'];
      const frostStandFailed = effectData['frostStandFailed'] === true;
      const seedQuality = frostStandFailed
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              (typeof rawSeedQuality === 'number' &&
              Number.isFinite(rawSeedQuality)
                ? rawSeedQuality
                : 1) * seedLotEstablishmentFactor(seedLot, completedClock),
            ),
          );
      const rawTransplantHealthFactor = effectData['transplantHealthFactor'];
      const transplantHealthFactor =
        typeof rawTransplantHealthFactor === 'number'
          ? Math.max(0, Math.min(1, rawTransplantHealthFactor))
          : 1;
      const rawPopulationFactor = effectData['populationFactor'];
      const populationFactor =
        typeof rawPopulationFactor === 'number'
          ? Math.max(0, Math.min(1, rawPopulationFactor * transplantHealthFactor))
          : undefined;
      const rawTransplantBonusPct = effectData['transplantBonusPct'];
      const transplantBonusPct =
        typeof rawTransplantBonusPct === 'number'
          ? Math.max(0, rawTransplantBonusPct)
          : 0;
      const effectiveSeedQuality = Math.min(
        1,
        seedQuality * (1 + transplantBonusPct / 100),
      );
      const varietyYieldFactor =
        typeof effectData['varietyYieldFactor'] === 'number'
          ? effectData['varietyYieldFactor']
          : undefined;
      const varietyId =
        typeof effectData['varietyId'] === 'string'
          ? effectData['varietyId']
          : undefined;
      try {
        const planted =
          replant === true
            ? replantZone(zones, {
                fieldId: field.id,
                zoneId,
                cropId,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                zoneAcres,
                soilTempC: field.soil.temperatureC,
                catalogMaxYield,
                ...(varietyId === undefined ? {} : { varietyId }),
                referencePriceCentsPerUnit: zoneReferencePrice(
                  effectData,
                  cropId,
                  zone,
                  crops,
                ),
                ...(gddTarget === undefined ? {} : { gddTarget }),
                ...(baseTempC === undefined ? {} : { baseTempC }),
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? {
                      cuttingPlan: catalogCrop.cutting,
                      yieldUnit:
                        catalogCrop.yield_ceiling?.unit.split('/')[0] ??
                        'bunch',
                    }
                  : {}),
                ...(populationFactor === undefined
                  ? {}
                  : { populationFactor }),
                seedQuality: effectiveSeedQuality,
                ...(typeof effectData['seedLotId'] === 'string'
                  ? { seedLotId: effectData['seedLotId'] }
                  : {}),
                ...(typeof effectData['rowSpacingM'] === 'number'
                  ? { rowSpacingM: effectData['rowSpacingM'] }
                  : {}),
                ...(zone.priorCropHistory === undefined
                  ? {}
                  : { priorHistory: zone.priorCropHistory as never }),
                ...(field.plantBackUntilDay === undefined
                  ? {}
                  : { plantBackUntilDay: field.plantBackUntilDay }),
                ...(field.plantBackUntilYear === undefined
                  ? {}
                  : { plantBackUntilYear: field.plantBackUntilYear }),
              })
            : plantZone(zones, {
                fieldId: field.id,
                zoneId,
                cropId,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                zoneAcres,
                soilTempC: field.soil.temperatureC,
                catalogMaxYield,
                ...(varietyId === undefined ? {} : { varietyId }),
                referencePriceCentsPerUnit: zoneReferencePrice(
                  effectData,
                  cropId,
                  zone,
                  crops,
                ),
                ...(gddTarget === undefined ? {} : { gddTarget }),
                ...(baseTempC === undefined ? {} : { baseTempC }),
                ...(varietyYieldFactor === undefined
                  ? {}
                  : { varietyYieldFactor }),
                ...(isFlowerCropId(cropId) && catalogCrop?.cutting !== undefined
                  ? {
                      cuttingPlan: catalogCrop.cutting,
                      yieldUnit:
                        catalogCrop.yield_ceiling?.unit.split('/')[0] ??
                        'bunch',
                    }
                  : {}),
                ...(populationFactor === undefined
                  ? {}
                  : { populationFactor }),
                seedQuality: effectiveSeedQuality,
                ...(typeof effectData['seedLotId'] === 'string'
                  ? { seedLotId: effectData['seedLotId'] }
                  : {}),
                ...(typeof effectData['rowSpacingM'] === 'number'
                  ? { rowSpacingM: effectData['rowSpacingM'] }
                  : {}),
                ...(zone.priorCropHistory === undefined
                  ? {}
                  : { priorHistory: zone.priorCropHistory as never }),
                ...(field.plantBackUntilDay === undefined
                  ? {}
                  : { plantBackUntilDay: field.plantBackUntilDay }),
                ...(field.plantBackUntilYear === undefined
                  ? {}
                  : { plantBackUntilYear: field.plantBackUntilYear }),
              });
        next = writeZones(
          next,
          field.id,
          frostStandFailed
            ? planted.map((candidate) =>
                candidate.id === zoneId
                ? {
                    ...candidate,
                    standStatus: 'failed' as const,
                    ...(candidate.cropStand === undefined
                      ? {}
                      : {
                          cropStand: {
                            ...candidate.cropStand,
                            stage: 'failed' as const,
                          },
                        }),
                  }
                  : candidate,
              )
            : planted,
        );
      } catch (error) {
        // Fail loudly: swallowing this converts a programming error into a
        // silently unplanted zone while the order still books. Expected skips
        // (immature, blocked, missing zone) return early above; only
        // unexpected failures reach this tool boundary, and task 06 will
        // convert them into HARNESS_ERROR envelopes.
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (plant): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'harvest': {
      if (effectData?.kind !== 'harvest_crop') return state;
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined) return state;
      // Fan-out skip: only ready/unblocked zones harvest; the rest stay.
      if (
        !isZoneHarvestReady(zone, completedClock.day, completedClock.yearIndex)
      ) {
        return state;
      }
      if (
        isZonePhiBlocked(zone, completedClock.day, completedClock.yearIndex)
      ) {
        return state;
      }
      const cropId =
        (effectData['cropId'] as string | undefined) ?? zone.cropStand?.cropId;
      if (cropId === undefined) return state;
      const catalogCrop = crops?.crops.find((crop) => crop.id === cropId);
      const referencePrice =
        zone.cropStand?.valuation?.referencePriceCentsPerUnit ??
        catalogCrop?.base_price?.amount_cents ??
        0;
      if (!Number.isFinite(referencePrice) || referencePrice <= 0) return state;
      // Purpose: zoned ornamental cuts stamp the same quality overlay as a
      // whole-field cut, and fail closed if the agent's ornaments-only branch
      // is missing. Owner: zone harvest commit. Sync: grade and handling class
      // come from the overlay, never from work-order arguments.
      const flowerHarvest = isFlowerCropId(cropId)
        ? harvestQualityOverlay({
            cropId,
            stand: zone.cropStand as NonNullable<typeof zone.cropStand>,
            field,
            daysDelayed: 0,
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
            harvestMoisturePct: null,
            rainDamagePct: 0,
            daysBeforeMaturity: 0,
          })
        : undefined;
      const flowerQuality = flowerHarvest?.quality?.flowerQuality;
      if (
        flowerHarvest !== undefined &&
        (flowerQuality === undefined ||
          flowerHarvest.moisturePct !== null ||
          flowerHarvest.testWeight !== null)
      ) {
        return state;
      }
      try {
        const {
          zones: harvested,
          lot,
          zoneHistoryContributions,
        } = harvestZone(zones, {
          fieldId: field.id,
          zoneId,
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          referencePriceCentsPerUnit: referencePrice,
          ...(flowerQuality === undefined
            ? {}
            : {
                flowerGrade: flowerHarvest?.grade ?? null,
                flowerQuality,
              }),
        });
        next = writeZones(next, field.id, harvested);
        next = mirrorHarvestZoneHistories(
          next,
          field.id,
          zoneHistoryContributions,
        );
        const harvestedZone = zones.find((zoneRow) => zoneRow.id === zoneId);
        const zoneAcres = harvestedZone?.acres ?? 1;
        const lotUnit = (lot as { readonly unit?: string }).unit ?? 'bu';
        const lotQuantity =
          (lot as { readonly quantity?: number }).quantity ?? 0;
        // Purpose: a bunch lot is a count, not a ton. Mass-based residue math
        // receives the flower net-weight pounds so no generic ton fallback can
        // mint residue from a florist bunch. Owner: zone harvest commit. Sync:
        // conversion uses the same flower contract as whole-field settlement.
        const isFlowerLot = isFlowerCropId(cropId);
        const massYieldPerAcre = isFlowerLot
          ? flowerBunchesToPounds(cropId, lotQuantity) / zoneAcres
          : lotQuantity / zoneAcres;
        const residue = residueKgHaForHarvest(
          cropId,
          Number.isFinite(massYieldPerAcre) ? massYieldPerAcre : 0,
          isFlowerLot ? 'lb' : lotUnit,
        );
        const withResidue: FarmState = {
          ...next,
          fields: next.fields.map((candidate) =>
            candidate.id === field.id
              ? {
                  ...candidate,
                  residueKgHa:
                    (candidate.residueKgHa ?? 0) +
                    residue * (zoneAcres / candidate.acres),
                }
              : candidate,
          ),
          inventory: [
            ...next.inventory,
            {
              id: lot.id,
              productId: cropId,
              quantity: lot.quantity,
              unit: lot.unit,
              valueCents: lot.valueCents,
              ...(lot.grade === undefined ? {} : { grade: lot.grade }),
              ...(lot.moisturePct === undefined
                ? {}
                : { moisturePct: lot.moisturePct }),
              ...(lot.testWeight === undefined
                ? {}
                : { testWeight: lot.testWeight }),
              ...(lot.storageQuality === undefined
                ? {}
                : { storageQuality: lot.storageQuality }),
            },
          ],
          harvestLog: [
            ...(next.harvestLog ?? []),
            {
              cropId,
              yearIndex: completedClock.yearIndex,
              day: completedClock.day,
              bushels:
                (lot as { readonly unit?: string }).unit === 'bu'
                  ? lot.quantity
                  : 0,
              acres: zoneAcres,
            },
          ],
        };
        next = withResidue;
      } catch (error) {
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (harvest): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'terminate_cover': {
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      if (zone === undefined || zone.cropStand === undefined) return state;
      const cropId = zone.cropStand.cropId;
      const terminated =
        cropId === 'cover_mix'
          ? terminateZoneCover(zones, zoneId)
          : abandonZone(zones, zoneId);
      next = writeZones(next, field.id, terminated);
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'fertilize': {
      if (
        effectData?.kind !== 'fertilize_soil' &&
        effectData?.kind !== 'lime_soil' &&
        effectData?.kind !== 'manure_soil'
      ) {
        return state;
      }
      if (effectData.kind === 'manure_soil') {
        const speciesId = effectData['speciesId'];
        const head = effectData['head'];
        const storageDays = effectData['storageDays'];
        const applicationMethod = effectData['applicationMethod'];
        if (
          typeof speciesId !== 'string' ||
          typeof head !== 'number' ||
          typeof storageDays !== 'number' ||
          typeof applicationMethod !== 'string'
        ) {
          return state;
        }
        const effectNumber = (key: string): number | undefined => {
          const value = effectData[key];
          return typeof value === 'number' && Number.isFinite(value) && value >= 0
            ? value
            : undefined;
        };
        const effectBoolean = (key: string): boolean | undefined => {
          const value = effectData[key];
          return typeof value === 'boolean' ? value : undefined;
        };
        const groundFrozen = effectBoolean('groundFrozen');
        const groundSaturated = effectBoolean('groundSaturated');
        const snowCoverCm = effectNumber('snowCoverCm');
        const spread = applyPenManureZoneSpread(next, zoneId, {
          speciesId,
          head,
          housing:
            (effectData['housing'] as 'confined' | 'range') ?? 'confined',
          storageDays,
          fieldId: field.id,
          workOrderId: order.id,
          targetZoneIds: [zoneId],
          targetAcres:
            order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 0,
          fieldAcres: field.acres,
          applicationMethod:
            applicationMethod as PenSpreadPlan['spreadInput']['applicationMethod'],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(typeof effectData['workedFraction'] === 'number'
            ? { workedFraction: effectData['workedFraction'] as number }
            : {}),
          ...(groundFrozen === undefined ? {} : { groundFrozen }),
          ...(groundSaturated === undefined ? {} : { groundSaturated }),
          ...(snowCoverCm === undefined ? {} : { snowCoverCm }),
          ...(effectNumber('distanceToWaterM') === undefined
            ? {}
            : { distanceToWaterM: effectNumber('distanceToWaterM') as number }),
          ...(effectNumber('distanceToWellM') === undefined
            ? {}
            : { distanceToWellM: effectNumber('distanceToWellM') as number }),
          ...(effectNumber('distanceToHouseM') === undefined
            ? {}
            : { distanceToHouseM: effectNumber('distanceToHouseM') as number }),
          ...(effectNumber('hoursToIncorporation') === undefined
            ? {}
            : {
                hoursToIncorporation: effectNumber(
                  'hoursToIncorporation',
                ) as number,
              }),
        });
        return applySpilloverProducer(
          spread.state,
          field.id,
          completedClock,
          seed,
        );
      }
      // One rate across zones; per-zone E kernels price each zone independently.
      if (effectData.kind === 'lime_soil') {
        const tonsPerAcre = effectData['tonsPerAcre'] as number;
        if (!Number.isFinite(tonsPerAcre) || tonsPerAcre <= 0) return state;
        const plots = toZonePlots(field, zones);
        const workedFraction = zoneWorkedFraction(order, zoneId);
        const incorporationPlanned =
          (effectData['incorporationPlanned'] as boolean | undefined) ?? true;
        const { zones: limed, log } = applyLimeToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          tonsPerAcre,
          targetZoneIds: [zoneId],
          incorporationPlanned,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        next = writeZonePlots(next, field.id, zones, limed, log);
        return applySpilloverProducer(next, field.id, completedClock, seed);
      }
      const productId = effectData['productId'] as string;
      const rateLbPerAcre = effectData['rateLbPerAcre'] as number;
      if (!Number.isFinite(rateLbPerAcre) || rateLbPerAcre <= 0) return state;
      // Nitrogen products use the E kernel; unknown products still book.
      const plots = toZonePlots(field, zones);
      const workedFraction = zoneWorkedFraction(order, zoneId);
      try {
        const { zones: fed, log } = applyFertilizerToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          productId: productId as never,
          rateLbPerAcre,
          targetZoneIds: [zoneId],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        next = writeZonePlots(next, field.id, zones, fed, log);
        next = consumeFertilizer(next, productId, rateLbPerAcre, zoneId, order);
      } catch (error) {
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (fertilize): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'spray': {
      if (effectData?.kind !== 'spray_field') return state;
      const productId = effectData['productId'] as string;
      const rateLPerAcre = effectData['rateLPerAcre'] as number;
      if (!Number.isFinite(rateLPerAcre) || rateLPerAcre <= 0) return state;
      const plots = toZonePlots(field, zones);
      const workedFraction = zoneWorkedFraction(order, zoneId);
      const zone = zones.find((zoneRow) => zoneRow.id === zoneId);
      let sprayed: readonly ZonePlot[];
      let sprayLog: readonly ZoneApplicationLogEntry[];
      try {
        const result = applySprayToZones(plots, {
          fieldId: field.id,
          workOrderId: order.id,
          productId,
          rateLPerAcre,
          targetZoneIds: [zoneId],
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          ...(workedFraction === undefined ? {} : { workedFraction }),
        });
        sprayed = result.zones;
        sprayLog = result.log;
      } catch (error) {
        // Fail loudly: swallowing this converts a programming error into a
        // silently untreated zone while the order still books. Expected skips
        // return early above; only unexpected failures reach here.
        throw new Error(
          `zone commit failed for order ${order.id} zone ${zoneId} (spray): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      next = writeZonePlots(next, field.id, zones, sprayed, sprayLog);
      // PHI block per zone (legal-mirror): neighbors harvest while this zone waits.
      const label = CROP_PROTECTION_LABELS[productId];
      if (label !== undefined && zone !== undefined) {
        const untilDay = completedClock.day + label.phiDays;
        const untilYear =
          untilDay > 365
            ? completedClock.yearIndex + 1
            : completedClock.yearIndex;
        const normalizedDay = untilDay > 365 ? untilDay - 365 : untilDay;
        const current = (next.fields.find(
          (candidateField) => candidateField.id === field.id,
        )?.zones ?? []) as ZoneWithCrop[];
        next = writeZones(
          next,
          field.id,
          current.map((zoneRow) =>
            zoneRow.id !== zoneId
              ? zoneRow
              : {
                  ...zoneRow,
                  pesticidePhiUntilDay: normalizedDay,
                  pesticidePhiUntilYear: untilYear,
                },
          ),
        );
      }
      next = consumeSpray(next, productId, rateLPerAcre, zoneId, order);
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    case 'irrigate_run': {
      if (effectData?.kind !== 'irrigate_field') return state;
      const mm = effectData['mm'] as number;
      if (!Number.isFinite(mm) || mm <= 0) return state;
      const target = next.fields.find(
        (candidateField) => candidateField.id === field.id,
      );
      if (target === undefined) return state;
      const zoneSoils = target.zoneSoils ?? {};
      const prior = zoneSoils[zoneId] ?? target.soil;
      const watered = {
        ...prior,
        waterMm: (prior.waterMm ?? 0) + mm,
        saturation: Math.max(
          0,
          Math.min(1, (prior.saturation ?? 0) + mm / 100),
        ),
      };
      next = {
        ...next,
        fields: next.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                zoneSoils: {
                  ...(candidate.zoneSoils ?? {}),
                  [zoneId]: watered,
                },
              }
            : candidate,
        ),
      };
      return applySpilloverProducer(next, field.id, completedClock, seed);
    }
    default: {
      throw new RangeError(
        `unsupported zone operation: ${String(order.operation)}`,
      );
    }
  }
}

/** Builds E-kernel plots from persisted zone soils (fallback: field soil). */
function toZonePlots(
  field: FarmState['fields'][number],
  zones: readonly ZoneWithCrop[],
): ZonePlot[] {
  return zones.map((zone) => {
    const soil = field.zoneSoils?.[zone.id] ?? field.soil;
    return {
      id: zone.id,
      acres: zone.acres,
      soil,
      ...(zone.weedSeedbank === undefined
        ? {}
        : { weedSeedbank: zone.weedSeedbank }),
      ...(zone.sprayDamage === undefined
        ? {}
        : { sprayDamage: zone.sprayDamage }),
    };
  });
}

/** Writes E-kernel plot truth back to zone soils/spray maps + audit log. */
function writeZonePlots(
  state: FarmState,
  fieldId: string,
  zones: readonly ZoneWithCrop[],
  plots: readonly ZonePlot[],
  log: readonly ZoneApplicationLogEntry[],
): FarmState {
  const byId = new Map(plots.map((plot) => [plot.id, plot]));
  const nextZones = zones.map((zone) => {
    const plot = byId.get(zone.id);
    if (plot === undefined) return zone;
    return {
      ...zone,
      ...(plot.weedSeedbank === undefined
        ? {}
        : { weedSeedbank: plot.weedSeedbank }),
      ...(plot.sprayDamage === undefined
        ? {}
        : { sprayDamage: plot.sprayDamage }),
    };
  });
  let next = writeZones(state, fieldId, nextZones);
  const field = next.fields.find(
    (candidateField) => candidateField.id === fieldId,
  );
  if (field === undefined) return next;
  const zoneSoils: Record<string, FarmState['fields'][number]['soil']> = {
    ...(field.zoneSoils ?? {}),
  };
  for (const plot of plots) {
    zoneSoils[plot.id] = plot.soil;
  }
  const zoneApplicationLogs = field.zoneApplicationLogs ?? {};
  const appended: Record<string, readonly never[]> = {};
  void appended;
  next = {
    ...next,
    fields: next.fields.map((candidate) =>
      candidate.id === fieldId
        ? {
            ...candidate,
            zoneSoils,
            zoneApplicationLogs: {
              ...zoneApplicationLogs,
              ...Object.fromEntries(
                log.map((entry) => [
                  `${entry.workOrderId}:${entry.zoneId}`,
                  [entry],
                ]),
              ),
            },
          }
        : candidate,
    ),
  };
  return next;
}

function consumeFertilizer(
  state: FarmState,
  productId: string,
  rateLbPerAcre: number,
  zoneId: string,
  order: WorkOrderState,
): FarmState {
  const zoneAcres = order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 1;
  const required = rateLbPerAcre * zoneAcres;
  let remaining = required;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (lot.productId !== productId || lot.unit !== 'lb' || remaining <= 1e-9) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const valueTaken =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }
  if (remaining > 1e-7) return state; // booked without stock: priced later, not blocked
  return { ...state, inventory };
}

function consumeSpray(
  state: FarmState,
  productId: string,
  rateLPerAcre: number,
  zoneId: string,
  order: WorkOrderState,
): FarmState {
  const zoneAcres = order.zones?.find((zone) => zone.id === zoneId)?.acres ?? 1;
  const required = rateLPerAcre * zoneAcres;
  let remaining = required;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (lot.productId !== productId || lot.unit !== 'L' || remaining <= 1e-9) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const valueTaken =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }
  if (remaining > 1e-7) return state;
  return { ...state, inventory };
}

/**
 * Spillover producer: feeds `spreadPestZoneToZone` outputs into per-zone
 * pest/disease truth. Deterministic hash draws (no RNG stream) keep
 * `rng-isolation` green; the cap in the kernel prevents chaotic compounding.
 */
export function applySpilloverProducer(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed?: string,
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const zones = field?.zones as ZoneWithCrop[] | undefined;
  if (field === undefined || zones === undefined || zones.length < 2) {
    return state;
  }
  const keyBase = `${seed ?? 'farmbench'}:${fieldId}:${clock.yearIndex}:${clock.day}`;
  const nextZones = zones.map((zone) => {
    let pest = zone.pestLevel ?? 0;
    let disease = zone.diseaseLevel ?? 0;
    for (const other of zones) {
      if (other.id === zone.id) continue;
      const draw = deterministicDraw01(`${keyBase}:${other.id}>${zone.id}`);
      pest = spreadPestZoneToZone({
        fromPressure: other.pestLevel ?? 0,
        toPressure: pest,
        seededDraw01: draw,
        windAlignment01: 0.5,
      });
      const diseaseDraw = deterministicDraw01(
        `${keyBase}:d:${other.id}>${zone.id}`,
      );
      disease = spreadPestZoneToZone({
        fromPressure: other.diseaseLevel ?? 0,
        toPressure: disease,
        seededDraw01: diseaseDraw,
        windAlignment01: 0.5,
      });
    }
    if (
      pest === (zone.pestLevel ?? 0) &&
      disease === (zone.diseaseLevel ?? 0)
    ) {
      return zone;
    }
    return { ...zone, pestLevel: pest, diseaseLevel: disease };
  });
  return writeZones(state, fieldId, nextZones);
}
