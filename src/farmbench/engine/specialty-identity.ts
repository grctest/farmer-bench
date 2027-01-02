/**
 * State-derived specialty identity evidence for an inventory lot. Purpose: one
 * engine helper owns the seed-chain lookup and gate inputs so the settlement
 * tool and the elevator malting rail cannot drift. Owner: specialty-identity.
 */

import { produceHoldingProfileForCrop } from './crop-quality.ts';
import { isFlowerLot, persistedFlowerSaleGrade } from './flower-contract.ts';
import { marketCrop } from './markets.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  cleanoutEvidenceStatus,
  cleanoutHoursLoggedFromRecords,
  cleanoutHoursRequired,
  IP_ISOLATION_REQUIRED_M,
  offTypePctFromSeedPurity,
  type SpecialtyIdentityRecord,
  specialtyVarietyApproved,
  stewardshipAudit,
} from './specialty-contracts.ts';
import { hygieneFor } from './sprayer-hygiene.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

export interface SeedChain {
  readonly fieldId?: string;
  readonly seedLot?: InventoryLotState;
  readonly plantOrder?: WorkOrderState;
}

export function seedChainForLot(
  state: FarmState,
  lot: InventoryLotState,
): SeedChain {
  const lotRecord = lot as InventoryLotState & {
    readonly fieldId?: string;
    readonly zoneId?: string;
  };
  const lotFieldId =
    typeof lotRecord.fieldId === 'string' ? lotRecord.fieldId : undefined;
  // Harvested zone lots are named `L-<field>-<zone>-<crop>-Y<year>` rather than
  // `L-<orderId>`, so the harvest order is matched by id or by the lot's
  // persisted field. Without the field fallback the whole seed chain is lost.
  const harvestOrder = state.workOrders.find(
    (order) =>
      order.effectData?.kind === 'harvest_crop' &&
      (`L-${order.id}` === lot.id ||
        (lotFieldId !== undefined && order.fieldId === lotFieldId)),
  );
  const fieldId = harvestOrder?.fieldId ?? lotFieldId;
  const plantOrders = state.workOrders.filter(
    (order) => order.effectData?.kind === 'plant_crop',
  );
  const fieldPlants =
    fieldId === undefined
      ? []
      : plantOrders.filter((order) => order.fieldId === fieldId);
  const crop = marketCrop(lot.productId);
  const cropPlants = fieldPlants.filter((order) => {
    const probe = order.effectData;
    return (
      probe?.kind === 'plant_crop' &&
      (probe.cropId === crop || probe.cropId === lot.productId)
    );
  });
  const seedMatchedPlant = plantOrders.find((order) => {
    const effect = order.effectData;
    if (effect?.kind !== 'plant_crop' || effect.seedLotId === undefined) {
      return false;
    }
    return (
      effect.seedLotId === lot.seedLotId ||
      effect.seedLotId === lot.seedLot?.lotKey
    );
  });
  const latest = (
    orders: readonly WorkOrderState[],
  ): WorkOrderState | undefined => orders[orders.length - 1];
  const plantOrder =
    latest(cropPlants) ?? latest(fieldPlants) ?? seedMatchedPlant;
  const resolvedFieldId =
    harvestOrder?.fieldId ?? lotFieldId ?? plantOrder?.fieldId;
  const standSeedLotId = (() => {
    if (resolvedFieldId === undefined) return undefined;
    const field = state.fields.find(
      (candidate) => candidate.id === resolvedFieldId,
    );
    if (field === undefined) return undefined;
    const zone =
      lotRecord.zoneId === undefined
        ? undefined
        : field.zones?.find((candidate) => candidate.id === lotRecord.zoneId);
    const stand = zone?.cropStand ?? field.cropStand;
    const standSeedLotId = (stand as { seedLotId?: unknown } | undefined)
      ?.seedLotId;
    return typeof standSeedLotId === 'string' ? standSeedLotId : undefined;
  })();
  const seedLotId =
    (plantOrder?.effectData?.kind === 'plant_crop'
      ? plantOrder.effectData.seedLotId
      : undefined) ??
    lot.seedLotId ??
    lot.seedLot?.lotKey ??
    standSeedLotId;
  const seedLot =
    seedLotId === undefined
      ? undefined
      : (state.inventory.find(
          (candidate) =>
            candidate.id === seedLotId && candidate.seedLot !== undefined,
        ) ??
        (() => {
          // The planted seed lot is consumed by planting and removed from
          // inventory; the booking-time snapshot keeps the chain resolvable.
          const snapshot =
            plantOrder?.effectData?.kind === 'plant_crop'
              ? plantOrder.effectData.seedLotSnapshot
              : undefined;
          if (snapshot === undefined) return undefined;
          const hasSeedLotIdentity =
            snapshot.lotKey !== undefined ||
            snapshot.purity !== undefined ||
            snapshot.traitLicensed !== undefined ||
            snapshot.certified !== undefined;
          const hasSpecialtyIdentity =
            snapshot.approvedSkuId !== undefined ||
            snapshot.stewardshipAuditPassed !== undefined ||
            snapshot.refugeAcres !== undefined ||
            snapshot.refugeTotalAcres !== undefined;
          return {
            id: seedLotId,
            productId: snapshot.productId ?? `seed-${crop}`,
            quantity: 0,
            unit: 'seeds',
            valueCents: 0,
            ...(hasSeedLotIdentity
              ? {
                  seedLot: {
                    lotKey: snapshot.lotKey ?? seedLotId,
                    ...(snapshot.purity === undefined
                      ? {}
                      : { purity: snapshot.purity }),
                    ...(snapshot.traitLicensed === undefined
                      ? {}
                      : { traitLicensed: snapshot.traitLicensed }),
                    ...(snapshot.certified === undefined
                      ? {}
                      : { certified: snapshot.certified }),
                  },
                }
              : {}),
            ...(hasSpecialtyIdentity
              ? {
                  specialtyIdentity: {
                    ...(snapshot.approvedSkuId === undefined
                      ? {}
                      : { approvedSkuId: snapshot.approvedSkuId }),
                    ...(snapshot.stewardshipAuditPassed === undefined
                      ? {}
                      : {
                          stewardshipAuditPassed:
                            snapshot.stewardshipAuditPassed,
                        }),
                    ...(snapshot.refugeAcres === undefined
                      ? {}
                      : { refugeAcres: snapshot.refugeAcres }),
                    ...(snapshot.refugeTotalAcres === undefined
                      ? {}
                      : { refugeTotalAcres: snapshot.refugeTotalAcres }),
                  },
                }
              : {}),
          } as InventoryLotState;
        })());
  return {
    ...(resolvedFieldId === undefined ? {} : { fieldId: resolvedFieldId }),
    ...(seedLot === undefined ? {} : { seedLot }),
    ...(plantOrder === undefined ? {} : { plantOrder }),
  };
}

export function deriveIdentityRecord(
  state: FarmState,
  lot: InventoryLotState,
  programmeId: string,
  options: { readonly allowedVarietyIds?: readonly string[] } = {},
): SpecialtyIdentityRecord {
  const chain = seedChainForLot(state, lot);
  const field =
    chain.fieldId === undefined
      ? undefined
      : state.fields.find((candidate) => candidate.id === chain.fieldId);
  const hygiene = hygieneFor(state);
  const machineIds = new Set<string>();
  for (const order of state.workOrders) {
    const kind = order.effectData?.kind;
    if (
      chain.fieldId === undefined ||
      order.fieldId !== chain.fieldId ||
      (kind !== 'plant_crop' && kind !== 'harvest_crop')
    ) {
      continue;
    }
    // A completed order releases `machineId` and keeps `lastMachineId`; read
    // both so the crop's real plant/harvest machinery still counts. A planting
    // order's cleanout obligation belongs to the configured implement (planter)
    // rather than the tractor pulling it.
    const fallbackMachine = order.machineId ?? order.lastMachineId ?? null;
    if (fallbackMachine === null) continue;
    const configuredAttachment =
      kind === 'plant_crop' &&
      typeof order.configuredAttachmentId === 'string' &&
      order.configuredAttachmentId.length > 0
        ? order.configuredAttachmentId
        : undefined;
    machineIds.add(configuredAttachment ?? fallbackMachine);
  }
  const machineCleanedThisYear = (machineId: string): boolean => {
    const hygieneClean = hygiene?.machines.some(
      (machine) =>
        machine.machineId === machineId &&
        machine.lastCleanoutYearIndex === state.clock.yearIndex &&
        machine.lastCleanoutDay !== undefined,
    );
    if (hygieneClean === true) return true;
    // `clean_implement` stamps the paid cleanout on the owned machine record;
    // the hygiene seam only registers spray-capable machines, so the gate must
    // read the machinery record too or a paid planter/combine cleanout is dead.
    return state.machinery.machines.some((machine) => {
      const stamped = machine as {
        readonly lastCleanoutYearIndex?: number;
        readonly lastCleanoutDay?: number;
      };
      return (
        machine.machineId === machineId &&
        stamped.lastCleanoutYearIndex === state.clock.yearIndex &&
        stamped.lastCleanoutDay !== undefined
      );
    });
  };
  const cleanedEquipmentCount = [...machineIds].filter(
    machineCleanedThisYear,
  ).length;
  const bins =
    lot.storageStructureId === undefined
      ? []
      : state.structures.filter(
          (structure) =>
            structure.id === lot.storageStructureId &&
            // A flower cooler holds bunches; it is not a grain bin with a
            // bin-prep cleanout obligation.
            structure.bunchCapacity === undefined,
        );
  const preppedBins = bins.filter(
    (structure) => structure.lastBinPrepYearIndex === state.clock.yearIndex,
  ).length;
  const measuredIsolationM =
    field?.specialtyIdentity?.isolationDistanceM ??
    lot.specialtyIdentity?.isolationDistanceM;
  const savedTraitSeed =
    chain.seedLot?.seedLot?.traitLicensed === false ||
    chain.seedLot?.specialtyIdentity?.stewardshipAuditPassed === false;
  const audit = stewardshipAudit(savedTraitSeed);
  const purity = chain.seedLot?.seedLot?.purity;
  // Refuge evidence must come from one complete record: mixing acreage from
  // one identity with the harvest field's denominator synthesises a ratio
  // the caller never attested.
  const refugeIdentity = [
    chain.seedLot?.specialtyIdentity,
    field?.specialtyIdentity,
  ].find(
    (candidate): candidate is SpecialtyIdentityRecord =>
      candidate !== undefined &&
      typeof candidate.refugeAcres === 'number' &&
      Number.isFinite(candidate.refugeAcres) &&
      typeof candidate.refugeTotalAcres === 'number' &&
      Number.isFinite(candidate.refugeTotalAcres) &&
      candidate.refugeTotalAcres > 0,
  );
  const refugeAcres = refugeIdentity?.refugeAcres;
  const refugeTotalAcres = refugeIdentity?.refugeTotalAcres;
  // Variety evidence is state-derived: a persisted lot/field variety record
  // or the seed chain's product id. A caller `variety` argument is never read.
  const persistedVariety =
    lot.specialtyIdentity?.variety ?? field?.specialtyIdentity?.variety;
  const variety = persistedVariety ?? chain.seedLot?.productId;
  const derivedCleanoutLogged = cleanoutHoursLoggedFromRecords(
    cleanedEquipmentCount,
    preppedBins,
  );
  const derivedCleanoutRequired = cleanoutHoursRequired(
    machineIds.size,
    bins.length,
  );
  // A lot that never passed through farm machinery (purchased or processed
  // stock) has no cleanout obligation to compute; the persisted sample
  // evidence is then the authority instead of resetting to an unevidenced 0/0.
  const usePersistedCleanout =
    derivedCleanoutRequired === 0 &&
    lot.specialtyIdentity?.cleanoutHoursRequired !== undefined;
  const cleanoutHoursLogged = usePersistedCleanout
    ? (lot.specialtyIdentity?.cleanoutHoursLogged ?? 0)
    : derivedCleanoutLogged;
  const cleanoutHoursRequiredTotal = usePersistedCleanout
    ? (lot.specialtyIdentity?.cleanoutHoursRequired ?? 0)
    : derivedCleanoutRequired;
  const flowerLot = isFlowerLot(lot);
  const persistedGrade = flowerLot
    ? persistedFlowerSaleGrade(lot)
    : typeof lot.grade === 'string'
      ? lot.grade
      : undefined;
  const gradeCertificate =
    persistedGrade === undefined ||
    persistedGrade.length === 0 ||
    (flowerLot && persistedGrade === 'cull') ||
    ['cull', 'immature', 'sample'].includes(persistedGrade)
      ? undefined
      : persistedGrade;
  // A fresh-produce cool-holding record is state-backed: the lot must carry a
  // recorded reading inside the catalog safe band, not a caller/filed claim.
  const holdingProfile = produceHoldingProfileForCrop(lot.productId);
  const safeTemp = holdingProfile?.safe_storage_temperature_c;
  const safeRh = holdingProfile?.safe_storage_relative_humidity_pct;
  const holdingTempC = lot.storageQuality?.holdingTempC;
  const holdingRhPct = lot.storageQuality?.holdingRhPct;
  const coolWindowMet =
    safeTemp !== null &&
    safeTemp !== undefined &&
    safeRh !== null &&
    safeRh !== undefined &&
    typeof holdingTempC === 'number' &&
    typeof holdingRhPct === 'number' &&
    holdingTempC >= safeTemp.min &&
    holdingTempC <= safeTemp.max &&
    holdingRhPct >= safeRh.min &&
    holdingRhPct <= safeRh.max;
  const coolHoldingLogged = flowerLot
    ? lot.storageQuality?.holdingMode === 'cooler'
    : holdingProfile === undefined
      ? undefined
      : coolWindowMet;
  const harvestYearIndex = lot.harvestReport?.harvestYearIndex;
  const handHarvestLabourLogged =
    handHarvestLabourRequirementForCrop(lot.productId) === null
      ? undefined
      : (state.extendedSystems?.harvestLogistics?.crews ?? []).some(
          (crew) =>
            crew.cropId === lot.productId &&
            (crew.crewSize ?? 0) > 0 &&
            (crew.hoursPerAcre ?? 0) > 0 &&
            (harvestYearIndex === undefined ||
              (crew.yearIndex ?? state.clock.yearIndex) === harvestYearIndex),
        );
  const oilPct =
    lot.specialtyIdentity?.oilPct ?? field?.specialtyIdentity?.oilPct;
  const ffaPct =
    lot.specialtyIdentity?.ffaPct ?? field?.specialtyIdentity?.ffaPct;
  const varietyApproved =
    lot.specialtyIdentity?.varietyApproved === false
      ? false
      : variety === undefined
        ? undefined
        : specialtyVarietyApproved(
            programmeId,
            variety,
            options.allowedVarietyIds,
          );
  return {
    programmeId,
    ...(variety === undefined
      ? {}
      : { variety, varietyApproved: varietyApproved === true }),
    ...(gradeCertificate === undefined ? {} : { gradeCertificate }),
    ...(coolHoldingLogged === undefined ? {} : { coolHoldingLogged }),
    ...(handHarvestLabourLogged === undefined
      ? {}
      : { handHarvestLabourLogged }),
    ...(chain.seedLot?.specialtyIdentity?.approvedSkuId === undefined
      ? chain.seedLot?.productId === undefined
        ? {}
        : { approvedSkuId: chain.seedLot.productId }
      : { approvedSkuId: chain.seedLot.specialtyIdentity.approvedSkuId }),
    ...(typeof measuredIsolationM === 'number' &&
    Number.isFinite(measuredIsolationM) &&
    measuredIsolationM >= 0
      ? { isolationDistanceM: measuredIsolationM }
      : {}),
    isolationRequiredM: IP_ISOLATION_REQUIRED_M,
    cleanoutHoursLogged,
    cleanoutHoursRequired: cleanoutHoursRequiredTotal,
    cleanoutEvidence: cleanoutEvidenceStatus(
      cleanoutHoursLogged,
      cleanoutHoursRequiredTotal,
    ),
    ...(purity === undefined
      ? {}
      : { offTypePct: offTypePctFromSeedPurity(purity) }),
    ...(oilPct === undefined ? {} : { oilPct }),
    ...(ffaPct === undefined ? {} : { ffaPct }),
    ...(refugeAcres === undefined ? {} : { refugeAcres }),
    ...(refugeTotalAcres === undefined ? {} : { refugeTotalAcres }),
    stewardshipAuditPassed: !audit.blocked,
    sampleId: `SAMPLE-${state.clock.yearIndex}-${state.clock.day}-${lot.id}`,
    sampledYearIndex: state.clock.yearIndex,
    sampledDay: state.clock.day,
  };
}
