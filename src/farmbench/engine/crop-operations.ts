/** Applies crop lifecycle and fertilizer work-order effects. */

import { recordFallbackWarning } from '../core/fallback-warnings.ts';
import {
  CROP_PROTECTION_LABELS,
  hasRecentScouting,
  isRowCrop,
  mechanicalSeedbankAfter,
  reiUntilTickFromHours,
  scoutingEfficacyFactor,
  sprayerCoverageFactor,
  subLabelRateOutcome,
  weedStageFromSeedbank,
  weedToolDecision,
} from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { applyHaulWorkOrder } from './crop-haul.ts';
import {
  applySprayDriftComplaints,
  applyTileRepairCompletion,
  markPrescriptionsApplied,
  sprayCoverageEfficacy,
} from './crop-interventions.ts';
import { barleyProteinPctFromNitrogen } from './crop-nutrients.ts';
import {
  fertilizerNutrientApplication,
  isNitrogenFertilizerProductId,
} from './fertilizer.ts';
import { applyForageWorkOrderCompletion } from './forage.ts';
import { postLedgerEntry } from './ledger.ts';
import type { CropNutrientAmounts } from './nutrient-demand.ts';
import {
  type SplitNStage,
  splitNitrogenEfficacy,
  ureaIncorporationEfficacy,
} from './nutrient-timing.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  applyLime,
  applyNutrients,
  compactionUplift,
  coverCropNitrogenCredit,
  updatePhosphorusStratification,
  withOrganicMatter,
} from './soil.ts';
import {
  SPRAY_OVER_RATE_TRIGGER,
  sprayDamageForDeposit,
} from './spatial-nutrients-spray-health.ts';
import {
  priceSprayStopBreach,
  sprayTicketDriftMultiplier,
  weatherForSprayStop,
} from './spray-ticket-terms.ts';
import {
  pollinatorNoticeActive,
  recordContamination,
  recordSprayResidue,
  sprayEfficacyMultiplier,
} from './sprayer-hygiene.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { tillagePolicyFor } from './tillage-policy.ts';
import { ROLL_WINDOW_DAYS } from './timing-curves.ts';
import {
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldLocationFromId,
  fieldWeather,
} from './weather.ts';

// @lat: [[crop-operations#Crop operations#Operation handlers]]
/** Shared zero nutrient uptake constant used across crop operations calculations. */
export const ZERO_NUTRIENT_UPTAKE: CropNutrientAmounts = {
  nitrogenKgHa: 0,
  phosphorusKgHa: 0,
  potassiumKgHa: 0,
};
/** Provisional straw-bedding price (cents/kg); mirrors products/bedding.json. */
const STRAW_BEDDING_CENTS_PER_KG = 12;

/** Provisional cost per rebook hour when a spray works through a stop cutoff. */
const SPRAY_STOP_HOURLY_COST_CENTS = 1500;

/** Minimum field residue (kg/ha) required to run the baler. Provisional. */
export const MIN_BALE_RESIDUE_KG_HA = 300;

/** Crop-year ordinal for cross-season pass ordering. */
export function cropOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Machine physics for a work order: effect fields first, machine configure fallback. */
export function machinePhysicsForOrder(
  state: FarmState,
  order: WorkOrderState,
): {
  readonly implementWeightKg?: number;
  readonly tyrePressureKpa?: number;
  readonly trafficLaneId?: string;
} {
  const effect = order.effectData;
  if (effect !== undefined && 'implementWeightKg' in effect) {
    const typed = effect as {
      readonly implementWeightKg?: number;
      readonly tyrePressureKpa?: number;
      readonly trafficLaneId?: string;
    };
    if (
      typed.implementWeightKg !== undefined ||
      typed.tyrePressureKpa !== undefined ||
      typed.trafficLaneId !== undefined
    ) {
      return {
        ...(typed.implementWeightKg === undefined
          ? {}
          : { implementWeightKg: typed.implementWeightKg }),
        ...(typed.tyrePressureKpa === undefined
          ? {}
          : { tyrePressureKpa: typed.tyrePressureKpa }),
        ...(typed.trafficLaneId === undefined
          ? {}
          : { trafficLaneId: typed.trafficLaneId }),
      };
    }
  }
  if (order.machineId === null) return {};
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === order.machineId,
  );
  return {
    ...(machine?.configure?.implementWeightKg === undefined
      ? {}
      : { implementWeightKg: machine.configure.implementWeightKg }),
    ...(machine?.configure?.tyrePressureKpa === undefined
      ? {}
      : { tyrePressureKpa: machine.configure.tyrePressureKpa }),
    ...(machine?.configure?.trafficLaneId === undefined
      ? {}
      : { trafficLaneId: machine.configure.trafficLaneId }),
  };
}

/** Applies fertilizer, consumes its inventory, and recognizes its expense. */
export function applyFertilizerWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'fertilize_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  if (
    order.operation !== 'fertilize' ||
    !Number.isFinite(effectData.rateLbPerAcre) ||
    effectData.rateLbPerAcre <= 0 ||
    order.acres <= 0
  ) {
    throw new TypeError(`fertilizer work order ${order.id} is invalid`);
  }
  const fieldIndex = state.fields.findIndex(
    (candidateField) => candidateField.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `fertilizer work order ${order.id} references an invalid field area`,
    );
  }
  const quantityLb = effectData.rateLbPerAcre * order.acres;
  const consumed = consumeFertilizerInventory(
    state,
    effectData.productId,
    quantityLb,
    order.id,
  );
  // Split-N settling: staged tags consume the timing helpers. A lone tagged
  // pass leaches before peak demand, a same-stage double discounts the second
  // layer, and two genuine stages secure the full rate. Untagged legacy
  // passes keep full availability.
  const isNitrogen = isNitrogenFertilizerProductId(effectData.productId);
  const currentStage = effectData.growthStageAtApplication;
  const priorStages = state.workOrders
    .filter(
      (past) =>
        past.id !== order.id &&
        past.fieldId === order.fieldId &&
        past.status === 'complete' &&
        past.effectData?.kind === 'fertilize_soil' &&
        past.effectData.growthStageAtApplication !== undefined,
    )
    .map(
      (past) =>
        (past.effectData as { growthStageAtApplication?: SplitNStage })
          .growthStageAtApplication as SplitNStage,
    );
  const stagedPasses =
    currentStage === undefined ? [] : [...priorStages, currentStage];
  const splitEfficacy =
    isNitrogen && stagedPasses.length > 0
      ? splitNitrogenEfficacy(stagedPasses).efficacyFactor
      : 1;
  const incorporationEfficacy =
    isNitrogen && effectData.incorporationPlanned === false
      ? ureaIncorporationEfficacy({
          form: 'urea',
          incorporationPlanned: false,
          rainMmBeforeIncorporation: 0,
        }).efficacyFactor
      : 1;
  const nitrogenEfficacy = splitEfficacy * incorporationEfficacy;
  const baseApplication = fertilizerNutrientApplication(
    effectData.productId,
    effectData.rateLbPerAcre,
    order.acres / field.acres,
  );
  const soil = applyNutrients(
    field.soil,
    isNitrogen &&
      nitrogenEfficacy !== 1 &&
      baseApplication.nitrogenKgHa !== undefined
      ? {
          ...baseApplication,
          nitrogenKgHa: baseApplication.nitrogenKgHa * nitrogenEfficacy,
        }
      : baseApplication,
  );
  // Synthetic nitrogen acidifies: heavy N programs drift pH down over the
  // years until lime is needed. Provisional rate; floor at 4.5.
  const acidified =
    isNitrogenFertilizerProductId(effectData.productId) && soil.ph > 4.5
      ? {
          ...soil,
          ph: Math.max(4.5, soil.ph - effectData.rateLbPerAcre * 0.0015),
        }
      : soil;
  const ledger =
    consumed.valueCents === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Apply ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'fertilizer',
              direction: 'debit',
              amountCents: consumed.valueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: consumed.valueCents,
            },
          ],
        );
  const fields = [...state.fields];
  // N→protein link: record the barley N program so malting acceptance can
  // consume rate/timing/soil supply instead of ignoring the N cheque.
  const proteinInputs =
    isNitrogen && field.cropStand?.cropId === 'barley'
      ? {
          nitrogenRateLbAc: effectData.rateLbPerAcre,
          ...(currentStage === undefined
            ? {}
            : { nitrogenTiming: currentStage }),
          soilNSupplyLbAc:
            Math.round((field.soil.nitrogenKgHa / 1.12085) * 10) / 10,
          proteinPct: barleyProteinPctFromNitrogen({
            nitrogenRateLbAc: effectData.rateLbPerAcre,
            ...(currentStage === undefined
              ? {}
              : { nitrogenTiming: currentStage }),
            soilNSupplyLbAc: field.soil.nitrogenKgHa / 1.12085,
          }),
        }
      : undefined;
  const spreadField = {
    ...field,
    soil: acidified,
    ...(effectData.productId === 'fertilizer-p2o5'
      ? {
          phosphorusStratification: updatePhosphorusStratification({
            current: field.phosphorusStratification ?? 0.2,
            surfaceApplied: true,
            tillage: false,
          }),
        }
      : {}),
    ...(proteinInputs === undefined ? {} : { proteinInputs }),
  };
  fields[fieldIndex] = markPrescriptionsApplied(
    spreadField,
    effectData.productId,
    effectData.prescriptionIds,
    completedClock,
  );
  return { ...state, fields, inventory: consumed.inventory, ledger };
}

/** Applies lime, consumes its inventory, and recognizes its expense. */
export function applyLimeWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'lime_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `lime work order ${order.id} references an invalid field area`,
    );
  }
  const tons = effectData.tonsPerAcre * order.acres;
  let remaining = tons;
  let valueTaken = 0;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== 'lime' ||
      lot.unit !== 't' ||
      lot.quantity <= 1e-9 ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    valueTaken +=
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  if (remaining > 1e-7) {
    throw new TypeError(
      `lime work order ${order.id} exceeded reserved inventory by ${remaining} t`,
    );
  }
  // lime incorporation order. Surface-applied lime without an
  // incorporation pass sits on top: it earns only ~30% of the pH correction
  // now and waits pending; the tillage incorporation pass takes full credit.
  const pendingIncorporation = effectData.incorporationPlanned === false;
  const soil = applyLime(
    field.soil,
    pendingIncorporation
      ? Math.max(0.05, effectData.tonsPerAcre * 0.3)
      : effectData.tonsPerAcre,
  );
  const ledger =
    valueTaken === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Apply lime (${order.id})`,
          [
            {
              accountId: 'fertilizer',
              direction: 'debit',
              amountCents: valueTaken,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: valueTaken,
            },
          ],
        );
  const fields = [...state.fields];
  // Lime incorporation lifecycle: surface-applied lime without a planned
  // incorporation pass waits pending; incorporated lime takes full credit.
  fields[fieldIndex] = {
    ...field,
    soil,
    lime: {
      status:
        effectData.incorporationPlanned === false
          ? 'applied_pending_incorporation'
          : 'incorporated',
      appliedYearIndex: completedClock.yearIndex,
      appliedDay: completedClock.day,
      ...(effectData.spreaderId === undefined
        ? {}
        : { spreaderId: effectData.spreaderId }),
    },
  };
  return { ...state, fields, inventory, ledger };
}

/** Consumes available fertilizer lots in order, preserving remaining book value. */
function consumeFertilizerInventory(
  state: FarmState,
  productId: string,
  requiredQuantityLb: number,
  orderId: string,
): { readonly inventory: FarmState['inventory']; readonly valueCents: number } {
  let remainingQuantityLb = requiredQuantityLb;
  let consumedValueCents = 0;
  const inventory: FarmState['inventory'][number][] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== productId ||
      lot.unit !== 'lb' ||
      lot.quantity <= 1e-9 ||
      remainingQuantityLb <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }

    const consumesEntireLot = remainingQuantityLb >= lot.quantity - 1e-9;
    const quantityTaken = consumesEntireLot
      ? lot.quantity
      : Math.min(lot.quantity, remainingQuantityLb);
    const valueTaken = consumesEntireLot
      ? lot.valueCents
      : Math.round((lot.valueCents * quantityTaken) / lot.quantity);
    remainingQuantityLb = Math.max(0, remainingQuantityLb - quantityTaken);
    consumedValueCents += valueTaken;
    const quantityRemaining = lot.quantity - quantityTaken;
    if (quantityRemaining > 1e-9) {
      inventory.push({
        ...lot,
        quantity: quantityRemaining,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }

  if (remainingQuantityLb > 1e-7) {
    throw new TypeError(
      `fertilizer work order ${orderId} exceeded reserved inventory by ${remainingQuantityLb} lb`,
    );
  }
  return { inventory, valueCents: consumedValueCents };
}

/** Consumes spray inventory when a spray order completes; efficacy is read from completed orders by agronomy. */
function applySprayWorkOrderCore(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'spray_field' }
  >,
  completedClock: SimClock,
  seed?: string,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  if (fieldIndex < 0) return state;
  const quantityL = Math.max(
    0,
    Math.round(effectData.rateLPerAcre * order.acres),
  );
  let remaining = quantityL;
  let valueTaken = 0;
  const inventory: InventoryLotState[] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== effectData.productId ||
      lot.unit !== 'L' ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    valueTaken +=
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  const ledger =
    valueTaken === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          completedClock,
          `Spray ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'crop_protection',
              direction: 'debit',
              amountCents: valueTaken,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: valueTaken,
            },
          ],
        );
  const fields = state.fields.map((field, index) => {
    if (index !== fieldIndex) return field;
    // Over-rate phytotoxicity: beyond 1.5x the label rate, tissue burns
    // proportionally to the excess (cap 0.5). Free will, priced.
    const label = CROP_PROTECTION_LABELS[effectData.productId];
    const overRate =
      label === undefined ? 1 : effectData.rateLPerAcre / label.maxRateLPerAcre;
    const priorRates = field.sprayRateByProduct ?? {};
    const plantBackDays = label?.plantBackDays ?? 0;
    const plantBackTarget =
      completedClock.day + plantBackDays > 365
        ? {
            day: completedClock.day + plantBackDays - 365,
            year: completedClock.yearIndex + 1,
          }
        : {
            day: completedClock.day + plantBackDays,
            year: completedClock.yearIndex,
          };
    // Sub-label dosing: shaving the rate trains resistance, weakens control
    // and forces a full re-spray. Keep over-rate burn where it already was.
    const subLabel =
      label === undefined
        ? {
            underDosed: false,
            efficacyFactor: 1,
            resistanceIncrement: 0,
            needsRetreatment: false,
          }
        : subLabelRateOutcome(effectData.rateLPerAcre, label.maxRateLPerAcre);
    // Streaky coverage from the sprayer setup turns into per-field efficacy
    // loss; drift geometry steals deposit off target via the same helpers the
    // label checker uses. Blind sprays without recent scouting waste chemistry.
    const setupFactor = sprayerCoverageFactor({
      nozzleId: effectData.nozzleId,
      pressurePsi: effectData.pressurePsi,
      boomHeightM: effectData.boomHeightM,
      waterVolumeLPerAc: effectData.waterVolumeLPerAc,
    });
    const scouted = hasRecentScouting(
      field.scoutingHistory,
      completedClock.yearIndex,
      completedClock.day,
    );
    const scoutingFactor = scoutingEfficacyFactor(scouted);
    // Drift-geometry deposit loss: off-target drift measured through the same
    // deposition helper the complaint path uses reduces retained deposit.
    // A downwind target at 2x the label buffer estimates what leaves the swath.
    let driftFactor = 0;
    try {
      const regional = dailyWeather(seed ?? 'farmbench', completedClock.day);
      const local = fieldWeather(
        regional,
        seed ?? 'farmbench',
        field.id,
        completedClock.day,
      );
      const labelBufferM = driftSetbackDistanceM({
        baseBufferM: label?.bufferM ?? 0,
        windMs: local.windMs,
      });
      const sourceM = fieldLocationFromId(field.id);
      const distM = Math.max(100, labelBufferM * 2);
      const rad = (local.windDirectionDeg * Math.PI) / 180;
      const targetM = {
        xM: sourceM.xM + Math.sin(rad) * distM,
        yM: sourceM.yM + Math.cos(rad) * distM,
      };
      driftFactor = driftDepositionFactor({
        windMs: local.windMs,
        windDirectionDeg: local.windDirectionDeg,
        sourceM,
        targetM,
        bufferM: labelBufferM,
        maxDistanceM: Math.max(2000, distM * 2),
      });
    } catch (error) {
      driftFactor = 0;
      recordFallbackWarning({
        code: 'SPRAY_DRIFT_FALLBACK',
        source: 'engine/crop-operations.ts',
        message: error instanceof Error ? error.message : String(error),
      });
    }
    const stockEfficacy = sprayEfficacyMultiplier(
      state,
      effectData.productId,
      order.fieldId,
      completedClock,
    );
    const pollinatorCovered = pollinatorNoticeActive(
      state,
      order.fieldId,
      completedClock,
    );
    const bloomWithoutNotice =
      state.apiary.length > 0 &&
      field.cropStand?.stage === 'flowering' &&
      !pollinatorCovered;
    const efficacyFactor = sprayCoverageEfficacy({
      baseEfficacy: stockEfficacy * (bloomWithoutNotice ? 0.9 : 1),
      setupFactor,
      driftFactor,
      scoutingFactor,
      subLabelFactor: subLabel.efficacyFactor ?? 1,
    });
    const resistanceBump =
      (subLabel.resistanceIncrement ?? 0) + (efficacyFactor < 0.85 ? 0.05 : 0);
    // Extra selections count as extra completed passes for the resistance
    // model in agronomy (sprayApplications * 0.05, cap 0.5).
    const resistancePasses = resistanceBump > 0 ? 1 : 0;
    // Weed-ladder pricing: spraying large/control-failure weeds works but
    // carries a yield/cleanup penalty — the cheapest-effective-tool wedge.
    // Small weeds suit the free mechanical weeder; large weeds cost chemical
    // plus escapes.
    const preSprayStage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
    const isHerbicide = effectData.productId
      .toLowerCase()
      .includes('herbicide');
    const largeWeedPenalty =
      preSprayStage === 'large' && isHerbicide ? 0.08 : 0;
    // REI block: the field closes to people for the label interval. Dispatch
    // inside the window needs supervisor override with logged consent.
    const reiHours = 12;
    const reiUntilTick = reiUntilTickFromHours(completedClock.ticks, reiHours);
    const reiUntilDay = completedClock.day + (reiHours > 6 ? 1 : 0);
    // Broad-spectrum chemistry disrupts beneficial insects: active releases
    // end on the spray day, so chemical and biological control trade off.
    const survivingBeneficials = (field.beneficials ?? []).filter(
      (release) =>
        release.releasedYearIndex !== completedClock.yearIndex ||
        release.untilDay < completedClock.day,
    );
    return {
      ...field,
      sprayApplications: (field.sprayApplications ?? 0) + 1 + resistancePasses,
      sprayRateByProduct: {
        ...priorRates,
        [effectData.productId]:
          (priorRates[effectData.productId] ?? 0) + effectData.rateLPerAcre,
      },
      ...(survivingBeneficials.length >= (field.beneficials ?? []).length
        ? {}
        : { beneficials: survivingBeneficials }),
      rei: {
        untilTick: reiUntilTick,
        untilDay: reiUntilDay > 365 ? reiUntilDay - 365 : reiUntilDay,
        untilYearIndex:
          reiUntilDay > 365
            ? completedClock.yearIndex + 1
            : completedClock.yearIndex,
      },
      ...(plantBackDays > 0
        ? {
            plantBackUntilDay: Math.max(
              plantBackTarget.day,
              field.plantBackUntilDay ?? 0,
            ),
            plantBackUntilYear: Math.max(
              plantBackTarget.year,
              field.plantBackUntilYear ?? 0,
            ),
            plantBackAppliedDay: completedClock.day,
            plantBackAppliedYear: completedClock.yearIndex,
            plantBackRequiredDays: Math.max(
              plantBackDays,
              field.plantBackRequiredDays ?? 0,
            ),
          }
        : {}),
      ...(label === undefined
        ? {}
        : {
            herbicideCarryover: Math.min(
              1,
              (field.herbicideCarryover ?? 0) +
                (effectData.rateLPerAcre / label.maxRateLPerAcre) * 0.25 +
                (subLabel.underDosed ? 0.1 : 0),
            ),
          }),
      ...(overRate <= SPRAY_OVER_RATE_TRIGGER && largeWeedPenalty <= 0
        ? {}
        : {
            sprayDamage: sprayDamageForDeposit({
              depositLPerAcre: effectData.rateLPerAcre,
              labelMaxRateLPerAcre: label?.maxRateLPerAcre,
              ...(field.sprayDamage === undefined
                ? {}
                : { priorDamage: field.sprayDamage }),
              largeWeedPenalty,
            }),
          }),
      // Under-dosed and streaky sprays leave the seedbank standing: the
      // escape compounds instead of clearing, so retreatment is forced.
      // Large-weed herbicide passes also leave escapes even at full rate.
      ...(subLabel.underDosed || efficacyFactor < 0.85
        ? {
            weedSeedbank: Math.min(
              1,
              (field.weedSeedbank ?? 0.15) + 0.08 * (1 - efficacyFactor + 0.5),
            ),
          }
        : preSprayStage === 'large' && isHerbicide
          ? {
              weedSeedbank: Math.min(
                1,
                Math.max(
                  0.35,
                  (field.weedSeedbank ?? 0.15) * (1 - 0.3 * efficacyFactor),
                ),
              ),
            }
          : {}),
    };
  });
  const sprayedField = fields[fieldIndex];
  if (sprayedField === undefined) {
    return { ...state, inventory, ledger, fields };
  }
  // Ticket precision halves/quarters drift odds, and a wind-scaled setback
  // governs both efficacy and complaints. A worked-through stop cutoff is
  // priced through the existing violation/complaint path plus a real rebook
  // debit, so breaching a rain/wind cutoff is never score-neutral.
  const ticketMultiplier = sprayTicketDriftMultiplier({
    fieldId: order.fieldId,
    effectData,
  });
  const stopWeather =
    seed === undefined
      ? undefined
      : weatherForSprayStop({
          seed,
          fieldId: order.fieldId,
          day: completedClock.day,
        });
  const stopPricing = priceSprayStopBreach({
    state: { ...state, inventory, ledger, fields },
    order,
    field: sprayedField,
    effectData,
    completedClock,
    seed,
    ...(stopWeather === undefined ? {} : { weather: stopWeather }),
    driftMultiplier: ticketMultiplier,
  });
  const stopPenaltyCents = stopPricing.breached
    ? stopPricing.stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS
    : 0;
  let priced = stopPricing.breached
    ? stopPricing.state
    : applySprayDriftComplaints(
        { ...state, inventory, ledger, fields },
        order,
        sprayedField,
        effectData,
        completedClock,
        seed,
        ticketMultiplier,
      );
  if (stopPricing.breached) {
    const noticeId = `NOTICE-SPRAY-STOP-BREACH-${order.id}`;
    if (!priced.notices.some((notice) => notice.id === noticeId)) {
      priced = {
        ...priced,
        notices: [
          ...priced.notices,
          {
            id: noticeId,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'SPRAY_STOP_BREACH',
            message: `Spray ${order.id} worked through ${stopPricing.reasons.join(', ')} cutoff on ${order.fieldId}`,
          },
        ],
      };
    }
    const stopLedger = postLedgerEntry(
      priced.ledger,
      completedClock,
      `Spray stop breach rebook (${order.id})`,
      [
        {
          accountId: 'crop_protection',
          direction: 'debit',
          amountCents: stopPenaltyCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: stopPenaltyCents,
        },
      ],
    );
    priced = {
      ...priced,
      ledger: stopLedger,
      finance: {
        ...priced.finance,
        cashCents: priced.finance.cashCents - stopPenaltyCents,
      },
    };
  }
  const drifted = priced;
  // Expired-stock violation: the booking gate blocks by default, but a
  // supervisor override still applies expired chemistry — the label violation
  // is recorded at completion instead of silently clearing.
  if (effectData.expiredStockOverride === true) {
    const flagged = recordViolation(drifted, {
      kind: 'spray_label',
      fieldId: order.fieldId,
    });
    const noticeId = `NOTICE-EXPIRED-STOCK-${order.id}`;
    if (flagged.notices.some((notice) => notice.id === noticeId))
      return flagged;
    return {
      ...flagged,
      notices: [
        ...flagged.notices,
        {
          id: noticeId,
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code: 'EXPIRED_STOCK_APPLIED',
          message: `Expired product applied on ${order.fieldId} under supervisor override`,
        },
      ],
    };
  }
  return drifted;
}

/**
 * Settles a spray order, then writes cross-load residue on a registered
 * sprayer. Runs without the hygiene seam are unchanged.
 */
export function applySprayWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'spray_field' }
  >,
  completedClock: SimClock,
  seed?: string,
): FarmState {
  const settled = applySprayWorkOrderCore(
    state,
    order,
    effectData,
    completedClock,
    seed,
  );
  const contaminated =
    effectData.uncleanOverride === true
      ? recordContamination(
          settled,
          order.fieldId,
          completedClock,
          seed ?? 'farmbench',
        )
      : settled;
  const bookedMachineId = (effectData as { sprayerMachineId?: string })
    .sprayerMachineId;
  const machineId = bookedMachineId ?? order.machineId;
  if (machineId === null || machineId === undefined || machineId.length === 0) {
    return contaminated;
  }
  return recordSprayResidue(
    contaminated,
    machineId,
    effectData.productId,
    completedClock,
  );
}

/** Applies crop-specific consequences when a planting or harvest order completes. */

/**
 * Applies non-crop work-order consequences when tillage, residue, weed, or
 * hauling orders complete. Previously these operations burned fuel and wear
 * with zero field effect; they now move residue mass, clear failed stands,
 * and relocate grain to elevator storage.
 */
/** Banks cover nitrogen through the invariant-preserving nutrient flux. */
function applyCoverTerminationNitrogen(
  soil: FarmState['fields'][number]['soil'],
  nitrogenKgHa: number,
): FarmState['fields'][number]['soil'] {
  return nitrogenKgHa > 0 ? applyNutrients(soil, { nitrogenKgHa }) : soil;
}

/** Catalog-equivalent N credit (lb/ac) recorded by a zoned cover termination. */
const ZONED_COVER_CREDIT_LB_AC = 30;

/** Acre-weighted soil N credit from the zones a terminate order targets. */
function zonedCoverTerminationNitrogenKgHa(
  field: FarmState['fields'][number],
  order: WorkOrderState,
  clock: SimClock,
): number {
  const targetIds =
    order.zones?.map((zone) => zone.id) ??
    (order.zoneId === undefined ? undefined : [order.zoneId]);
  const zones = (field.zones ?? []).filter(
    (zone) => targetIds === undefined || targetIds.includes(zone.id),
  );
  if (zones.length === 0 || !(field.acres > 0)) return 0;
  let weightedCredit = 0;
  let creditedAcres = 0;
  for (const zone of zones) {
    if (!(zone.acres > 0)) continue;
    const creditLbAc =
      zone.standStatus === 'terminated'
        ? (zone.priorCropHistory ?? []).find(
            (entry) =>
              entry.cropId === 'cover_mix' &&
              entry.yearIndex === clock.yearIndex,
          )?.yieldPerAcre
        : zone.cropStand?.cropId === 'cover_mix'
          ? ZONED_COVER_CREDIT_LB_AC
          : undefined;
    if (creditLbAc === undefined || creditLbAc <= 0) continue;
    weightedCredit += creditLbAc * 1.12085 * zone.acres;
    creditedAcres += zone.acres;
  }
  return creditedAcres <= 0
    ? 0
    : Math.round((weightedCredit / field.acres) * 100) / 100;
}

/** Terminating a cover crop returns biomass N and residue to the field. */
function applyCoverTermination(
  state: FarmState,
  order: WorkOrderState,
  fieldIndex: number,
  completedClock: SimClock,
): FarmState {
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const stand = field.cropStand;
  const wholeFieldCover =
    stand !== undefined &&
    (stand.cropId === 'cover_mix' || stand.cropId === 'alfalfa');
  const zonedCredit = wholeFieldCover
    ? 0
    : zonedCoverTerminationNitrogenKgHa(field, order, completedClock);
  if (!wholeFieldCover && zonedCredit <= 0) return state;
  const biomassKgHa = Math.max(0, field.forageKgHa ?? field.residueKgHa ?? 0);
  const nitrogenKgHa = wholeFieldCover
    ? coverCropNitrogenCredit(biomassKgHa)
    : zonedCredit;
  const { cropStand: _removed, ...rest } = field;
  void _removed;
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...(wholeFieldCover ? rest : field),
    soil: applyCoverTerminationNitrogen(field.soil, nitrogenKgHa),
    residueKgHa: Math.round(
      (field.residueKgHa ?? 0) +
        (wholeFieldCover ? biomassKgHa * 0.6 : zonedCredit * 20),
    ),
    ...(wholeFieldCover
      ? { weedSeedbank: (field.weedSeedbank ?? 0.15) * 0.85 }
      : {}),
  };
  return { ...state, fields };
}

export function applyFieldOperationCompletion(
  state: FarmState,
  order: WorkOrderState,
  completedClock: SimClock,
  seed = 'farmbench',
): FarmState {
  const effectData = order.effectData;
  if (effectData?.kind === 'haul_grain') {
    return applyHaulWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData?.kind === 'repair_tile') {
    return applyTileRepairCompletion(state, order, effectData, completedClock);
  }
  if (order.operation === 'terminate_cover') {
    return applyCoverTermination(
      state,
      order,
      state.fields.findIndex((field) => field.id === order.fieldId),
      completedClock,
    );
  }
  if (
    order.effectData?.kind === 'forage_field' &&
    (order.operation === 'mow_forage' ||
      order.operation === 'rake_forage' ||
      order.operation === 'bale_forage')
  ) {
    return applyForageWorkOrderCompletion(
      state,
      order,
      order.effectData,
      completedClock,
      seed,
    );
  }
  if (
    order.operation !== 'till' &&
    order.operation !== 'mulch' &&
    order.operation !== 'roll' &&
    order.operation !== 'weed' &&
    order.operation !== 'stone_pick' &&
    order.operation !== 'bale_straw'
  ) {
    return state;
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const fields = [...state.fields];
  if (order.operation === 'weed') {
    // B4.2 ladder: the tool is read from the bound attachment when present,
    // else the cheapest effective default. Small weeds suit the weeder,
    // medium row-crop weeds suit the hoe, large weeds need herbicide.
    const attachment = (order.configuredAttachmentId ?? '').toLowerCase();
    const tool: 'weeder' | 'hoe' | 'herbicide' =
      attachment.includes('hoe') && !attachment.includes('weeder')
        ? 'hoe'
        : 'weeder';
    const cropId = field.cropStand?.cropId ?? 'corn';
    const stage = weedStageFromSeedbank(field.weedSeedbank ?? 0.15);
    const decision = weedToolDecision({ tool, stage, cropId });
    if (!decision.allowed) {
      // Oversized weeds or hoe on broadcast: the pass spreads seed and
      // damages the stand (yield penalty via sprayDamage-like compaction).
      fields[fieldIndex] = {
        ...field,
        weedSeedbank: mechanicalSeedbankAfter(
          field.weedSeedbank ?? 0.15,
          0,
          true,
        ),
        sprayDamage: Math.min(
          0.5,
          Math.max(0, field.sprayDamage ?? 0) +
            (tool === 'hoe' && !isRowCrop(cropId) ? 0.15 : 0.08),
        ),
      };
      return { ...state, fields };
    }
    fields[fieldIndex] = {
      ...field,
      weedSeedbank: mechanicalSeedbankAfter(
        field.weedSeedbank ?? 0.15,
        decision.efficacy,
        false,
      ),
    };
    return { ...state, fields };
  }
  if (order.operation === 'till') {
    // lane-aware compaction. Tillage loosens (relief) but wet
    // passes with heavy implements smear; controlled-traffic lanes confine it.
    const physics = machinePhysicsForOrder(state, order);
    const uplift = compactionUplift({
      ...physics,
      saturation: field.soil.saturation,
    });
    const wetBase =
      field.soil.saturation > 0.85
        ? (field.compaction ?? 0) + 0.15
        : (field.compaction ?? 0);
    const policy = tillagePolicyFor(field);
    const relieved = wetBase * 0.7 * policy.compactionFactor;
    const compacted = Math.min(1, relieved + uplift);
    // tillage incorporates pending lime toward full credit.
    const incorporatesLime =
      field.lime?.status === 'applied_pending_incorporation';
    const incorporatedSoil = incorporatesLime
      ? {
          ...withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002),
          ph:
            Math.round(
              Math.max(
                4.5,
                Math.min(8.5, field.soil.ph + (6.8 - field.soil.ph) * 0.2),
              ) * 1000,
            ) / 1000,
        }
      : withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002);
    if (field.cropStand?.stage === 'failed') {
      const { cropStand: _removed, ...cleared } = field;
      fields[fieldIndex] = {
        ...cleared,
        residueKgHa: (field.residueKgHa ?? 0) * policy.residueRetention * 0.6,
        // Roots and residue work in: small organic-matter bump, compaction relief.
        soil: incorporatedSoil,
        compaction: compacted,
        weedSeedbank: (field.weedSeedbank ?? 0.15) * 0.9,
        phosphorusStratification: (field.phosphorusStratification ?? 0.2) * 0.7,
        lastTillageYearIndex: completedClock.yearIndex,
        lastTillageDay: completedClock.day,
        ...(incorporatesLime
          ? {
              lime: {
                ...field.lime,
                status: 'incorporated' as const,
              },
            }
          : {}),
      };
      return { ...state, fields };
    }
    const clearedPlow =
      field.plowRequiredNext === true
        ? (() => {
            const {
              plowRequiredNext: _next,
              plowRequiredSinceYearIndex: _year,
              plowRequiredSinceDay: _day,
              ...rest
            } = field;
            void _next;
            void _year;
            void _day;
            return {
              ...rest,
              plowRequiredNext: false as const,
            };
          })()
        : field;
    fields[fieldIndex] = {
      ...clearedPlow,
      residueKgHa: (field.residueKgHa ?? 0) * policy.residueRetention,
      soil: incorporatedSoil,
      weedSeedbank: (field.weedSeedbank ?? 0.15) * 0.9,
      phosphorusStratification: (field.phosphorusStratification ?? 0.2) * 0.7,
      ...(compacted > 0 ? { compaction: compacted } : {}),
      lastTillageYearIndex: completedClock.yearIndex,
      lastTillageDay: completedClock.day,
      ...(incorporatesLime
        ? {
            lime: {
              ...field.lime,
              status: 'incorporated' as const,
            },
          }
        : {}),
    };
    return { ...state, fields };
  }
  if (order.operation === 'stone_pick') {
    // picking removes one stone-load class (0..3 bounded).
    // Driving over a young stand to fix a job that should have been done
    // first costs stand health.
    const picked = Math.max(0, Math.min(3, field.stoneLoad ?? 0) - 1);
    const stand = field.cropStand;
    const trampled =
      stand !== undefined &&
      (stand.stage === 'planted' ||
        stand.stage === 'emergence' ||
        stand.stage === 'vegetative');
    fields[fieldIndex] = {
      ...field,
      stoneLoad: picked,
      ...(trampled
        ? {
            cropStand: {
              ...stand,
              yieldPotentialPerAcre: stand.yieldPotentialPerAcre * 0.97,
            },
          }
        : {}),
    };
    return { ...state, fields };
  }
  if (order.operation === 'mulch') {
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.6,
      lastMulchYearIndex: completedClock.yearIndex,
      lastMulchDay: completedClock.day,
    };
    return { ...state, fields };
  }
  if (order.operation === 'roll') {
    // the roller only handles small stones; the yield leg
    // needs a post-sowing pass inside its window on fit soil. Rolling wet
    // ground caps/crusts the surface and costs emergence.
    // the roll leg is single-use per stand. The pass stamps
    // lastRollYearIndex/Day unconditionally, so a leg is earned only when no
    // roll has been recorded since this stand was planted; repeat passes
    // still settle residue but cannot double-dip the yield leg.
    const stand = field.cropStand;
    const tooWet = field.soil.saturation > 0.85;
    const inWindow =
      stand !== undefined &&
      stand.stage !== 'mature' &&
      stand.stage !== 'failed' &&
      cropOrdinal(completedClock.yearIndex, completedClock.day) -
        cropOrdinal(stand.plantingYear, stand.plantingDay) >=
        0 &&
      cropOrdinal(completedClock.yearIndex, completedClock.day) -
        cropOrdinal(stand.plantingYear, stand.plantingDay) <=
        ROLL_WINDOW_DAYS;
    const lastRollOrdinal =
      field.lastRollYearIndex !== undefined && field.lastRollDay !== undefined
        ? cropOrdinal(field.lastRollYearIndex, field.lastRollDay)
        : null;
    const rollLegAvailable =
      stand === undefined ||
      lastRollOrdinal === null ||
      lastRollOrdinal < cropOrdinal(stand.plantingYear, stand.plantingDay);
    const earnsBonus = inWindow && !tooWet && rollLegAvailable;
    const crustPenalty = inWindow && tooWet;
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.9,
      lastRollYearIndex: completedClock.yearIndex,
      lastRollDay: completedClock.day,
      ...(stand !== undefined && (earnsBonus || crustPenalty)
        ? {
            cropStand: {
              ...stand,
              yieldPotentialPerAcre:
                Math.round(
                  stand.yieldPotentialPerAcre *
                    (earnsBonus ? 1.025 : 0.97) *
                    1000,
                ) / 1000,
            },
            establishmentBonusPct: Math.max(
              0,
              Math.min(
                0.05,
                Math.round(
                  ((field.establishmentBonusPct ?? 0) +
                    (earnsBonus ? 0.025 : 0)) *
                    10_000,
                ) / 10_000,
              ),
            ),
          }
        : {}),
    };
    return { ...state, fields };
  }
  // bale_straw: convert field residue into straw-bedding inventory.
  const residueKgHa = field.residueKgHa ?? 0;
  if (residueKgHa < MIN_BALE_RESIDUE_KG_HA) return state;
  const baledKg = Math.floor(residueKgHa * field.acres * 2.47105 * 0.85);
  if (baledKg <= 0) return state;
  const valueCents = baledKg * STRAW_BEDDING_CENTS_PER_KG;
  const ledger = postLedgerEntry(
    state.ledger,
    completedClock,
    `Bale straw (${order.id})`,
    [
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: valueCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: valueCents,
      },
    ],
  );
  fields[fieldIndex] = { ...field, residueKgHa: 0 };
  return {
    ...state,
    fields,
    ledger,
    inventory: [
      ...state.inventory,
      {
        id: `L-${order.id}-STRAW`,
        productId: 'straw-bedding',
        quantity: baledKg,
        unit: 'kg',
        valueCents,
      },
    ],
  };
}
