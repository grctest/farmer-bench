/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */

import { cropCalendarWindow } from '../../catalog/crops.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { janDayOfYearFromRunDay } from '../../core/calendar.ts';
import { idSequence, nextMachineId, uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  calibrationOverdue,
  mowerCutQualityLossPct,
} from '../../engine/calibration.ts';
import {
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_QUOTE_WEEKS,
  CONTRACTOR_SERVICE_IDS,
  CONTRACTOR_SERVICE_LABELS,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorPriceRateCents,
  contractorWeekQuote,
  regionalContractorIndex,
} from '../../engine/contractor-capacity.ts';

// Re-export the engine's one label map; the tools barrel keeps its old path.
export { CONTRACTOR_SERVICE_LABELS };

import { settleBookingForfeiture } from '../../engine/coop-system.ts';
import {
  CREDIT_PRODUCT_TERM_DAYS,
  creditDecision,
  creditProductAvailable,
  creditProductCapCents,
  creditRateBps,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  dealerFinancingTerms,
  withCovenantCapex,
} from '../../engine/credit.ts';
import {
  bulkTankCapacityLFor,
  bulkTankOccupancyLitres,
} from '../../engine/dairy-operations.ts';
import { applyEffects } from '../../engine/effects.ts';
import {
  buyMachine,
  duplicateEquipmentAcquisition,
  EQUIPMENT_ACQUISITION_OWNER_HOURS,
  leaseMachineCostCents,
  machineTierAllowedFor,
  sellMachine,
} from '../../engine/equipment-acquisition.ts';
import { issueTermLoan } from '../../engine/finance.ts';
import { COMBINE_SETTING_SAFE_WINDOW } from '../../engine/harvest.ts';
import { adviceSource } from '../../engine/info-network.ts';
import {
  type EquipmentAdviceRecommendation,
  infoNotExpired,
} from '../../engine/info-state.ts';
import { ownerDailyHourCeiling } from '../../engine/labor.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  auctionSettlement,
  coldStartFailureRisk,
  dayOrdinal,
  defaultFuelCapacityL,
  dieselQuoteCentsPerL,
  equipmentLeadTimeDays,
  FUEL_TANK_RESERVE_L,
  factoryOptionCapabilityMismatch,
  factoryOptionsAdjustments,
  fullConditionValueCents,
  herdsReferencingMachine,
  lowFuelReserveObservation,
  MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
  MACHINE_LEASE_MONTHS,
  MACHINE_SERVICE_DISTANCE_KM,
  MACHINE_SERVICE_INTERVAL_HOURS,
  machineAgeYearsAt,
  machineBookValueCents,
  machineDelivered,
  machineGrounded,
  machineHoursUntilService,
  machineLayUpWindowForState,
  machineMaintenanceCostCents,
  machineSaleQuoteCents,
  machineServiceOverdue,
  realisticResaleValueCents,
  resaleValueAtCondition,
  resolveFactoryOptions,
  sprayerWaterFreezeRisk,
  USED_MACHINE_CONDITION,
  USED_MACHINE_ENGINE_HOURS,
  usedMarketFullConditionBasisCents,
  YARD_TANK_CAPACITY_L,
} from '../../engine/machinery.ts';
import { machineryConditionRepairProjection } from '../../engine/machinery-system.ts';
import {
  areaRateAcHFor,
  DEFAULT_IMPLEMENT_WORK_SPEED_KPH,
} from '../../engine/physics.ts';
import {
  plantingWindowAllowsWeek,
  plantingWindowGateForCrop,
  projectedSoilTemperatureCForDay,
  weekStartJanDay,
} from '../../engine/planting-soil-forecast.ts';
import {
  equipmentDealerPurchaseQuote,
  equipmentDealerQuote,
  usedEquipmentNavMark,
} from '../../engine/quote.ts';
import { getCounterpartyReputation } from '../../engine/reputation.ts';
import {
  boundMachineIds,
  orderHoldsMachine,
} from '../../engine/scheduler/work-orders.ts';
import { hygieneFor } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { clearPurchaseBasis } from '../../engine/tax.ts';
import { finalPlantingDayForCrop } from '../../engine/timing-curves.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import {
  auctionToolEntries,
  closeMachineAuctionListings,
  machineryAuctionQuoteFor,
} from './machinery-auction.ts';
import { configureMachineToolEntry } from './machinery-configure.ts';

/**
 * Backwards-compatible barrel name for the single configure tool entry.
 * Purpose: the design prompt refers to `configureToolEntries`; aliasing the
 * real export keeps that name resolvable without registering the tool twice.
 * Owner: tools/registry/machinery barrel. Sync: must alias the same object as
 * `configureMachineToolEntry`, never create a second `OrderedToolDefinition`.
 */
export { configureMachineToolEntry as configureToolEntries };

import {
  bookedCrewDaysForWeek,
  contractorContext,
  hireContractorToolEntry,
} from './machinery/hire-contractor.ts';
import {
  calibrateToolEntry,
  calibrationKindsForMachine,
  cleanImplementToolEntry,
  drawMachineFromLayupToolEntry,
  layUpToolEntry,
  refuelToolEntry,
  unLayUpToolEntry,
  unloadGrainToolEntry,
} from './machinery-logistics.ts';
import { repairToolEntries } from './machinery-repair.ts';

/**
 * Specialist sets whose usefulness is bounded by one published crop lifting
 * window. Purpose: refuse an acquisition whose catalog lead pushes delivery
 * past that window instead of silently arriving for next season. Owner: tools
 * machinery acquisition. Sync: the crop id must resolve to a `date_range`
 * harvest window in the crops catalog; a silent catalog means no check.
 */
const EQUIPMENT_LIFTING_CROP: Readonly<Record<string, string>> = {
  beet_defoliator_lifter: 'sugar_beet',
  potato_harvester_2row: 'potato',
};

/**
 * On-board fuel seam stamped on every loader-family acquisition, so an
 * attachment shares its base loader's tank instead of being a tankless
 * phantom. Capacity comes from the catalog row or
 * `defaultFuelCapacityL('loader')`; no caller value is accepted.
 */
function loaderFuelStamp(equipment: {
  readonly id?: string;
  readonly kind?: string;
  readonly mount?: string;
  readonly fuel_capacity_l?: number | null;
}): {
  readonly fuelCapacityL?: number;
  readonly fuelTankL?: number;
  readonly winterDiesel?: boolean;
} {
  if (equipment.kind !== 'loader') return {};
  const declared =
    typeof equipment.fuel_capacity_l === 'number' &&
    equipment.fuel_capacity_l > 0
      ? equipment.fuel_capacity_l
      : undefined;
  // Skid loader forks publish `fuel_capacity_l: null` and `fuel_l_per_hour:
  // null`; they are an attachment with no independent tank and draw from the
  // base loader, so they must not acquire a phantom 70 L tank or enter the
  // fuel/cold-start regime (F-SLF-04).
  const isTanklessForks =
    equipment.id === 'skid_loader_forks' &&
    equipment.mount !== undefined &&
    equipment.mount !== 'self_propelled';
  if (declared === undefined && isTanklessForks) return {};
  const capacity = declared ?? defaultFuelCapacityL('loader');
  return { fuelCapacityL: capacity, fuelTankL: capacity, winterDiesel: false };
}

function catalogFuelStamp(equipment: {
  readonly kind?: string;
  readonly fuel_capacity_l?: number | null;
}): {
  readonly fuelCapacityL?: number;
  readonly fuelTankL?: number;
  readonly winterDiesel?: boolean;
} {
  if (equipment.kind === 'loader') return {};
  if (
    typeof equipment.fuel_capacity_l !== 'number' ||
    equipment.fuel_capacity_l <= 0
  ) {
    return {};
  }
  return {
    fuelCapacityL: equipment.fuel_capacity_l,
    fuelTankL: equipment.fuel_capacity_l,
    winterDiesel: false,
  };
}

/**
 * Refusal for an acquisition that cannot reach the current lifting window.
 * Purpose: compares the catalog lead-derived arrival day with the published
 * crop window; both values are state/catalog-derived, never caller economics.
 * Owner: tools machinery acquisition. Sync: shares `dayOrdinal` and
 * `cropCalendarWindow` with the harvest-window gate so both agree on days.
 */
function liftingWindowRefusal(
  state: FarmState,
  equipmentId: string,
  leadTimeDays: number,
  crops:
    | readonly Pick<CropCatalog['crops'][number], 'id' | 'harvest'>[]
    | undefined,
):
  | { readonly code: string; readonly data: Record<string, unknown> }
  | undefined {
  const cropId = EQUIPMENT_LIFTING_CROP[equipmentId];
  if (cropId === undefined || crops === undefined) return undefined;
  const crop = crops.find((entry) => entry.id === cropId);
  if (crop === undefined || crop.harvest.kind !== 'date_range')
    return undefined;
  const window = cropCalendarWindow(
    crop.harvest.window,
    crop.harvest.year_offset,
  );
  const nowOrdinal = dayOrdinal(state.clock.yearIndex, state.clock.day);
  const availableOrdinal = nowOrdinal + leadTimeDays;
  // The catalog window is a crop-year day-of-year; the arrival ordinal is
  // absolute across crop years, so lift the window end onto the same scale
  // before comparing. When the arrival clears the current season's window, the
  // machine is purchased for the *next* season instead of being refused: the
  // acquisition is timed against the first lifting window that can still
  // receive it.
  const currentWindowEndOrdinal = state.clock.yearIndex * 365 + window.endDay;
  const windowYearIndex =
    availableOrdinal <= currentWindowEndOrdinal
      ? state.clock.yearIndex
      : state.clock.yearIndex + 1;
  const windowEndOrdinal = windowYearIndex * 365 + window.endDay;
  if (availableOrdinal <= windowEndOrdinal) return undefined;
  return {
    code: 'OUTSIDE_LIFTING_WINDOW',
    data: {
      equipmentId,
      cropId,
      day: state.clock.day,
      leadTimeDays,
      availableDay: ((availableOrdinal - 1) % 365) + 1,
      availableYearIndex: Math.floor((availableOrdinal - 1) / 365),
      window: {
        startDay: window.startDay,
        endDay: window.endDay,
        yearIndex: windowYearIndex,
      },
      enablingTool: 'advance_one_day',
    },
  };
}

/** Monotonic purchase sequence, persisted so a sale cannot recycle a loan id. */
function nextEquipmentPurchaseSequence(state: FarmState): number {
  const prior = state.programsState?.funds?.['equipment_purchase_seq'];
  return typeof prior === 'number' && Number.isSafeInteger(prior) && prior >= 0
    ? prior + 1
    : 1;
}

/** Persists the issued machine-id high-water so a returned machine is never reused. */
function withMachineIdHighWater(
  state: FarmState,
  machineId: string,
): FarmState {
  const highWater = idSequence('machine', machineId);
  const prior = state.extendedSystems?.machineIdHighWater ?? 0;
  if (prior >= highWater) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      machineIdHighWater: highWater,
    },
  };
}

/** Records the issued purchase sequence on the same funds seam as credit seq. */
function withEquipmentPurchaseSequence(
  state: FarmState,
  sequence: number,
): FarmState {
  return {
    ...state,
    programsState: {
      applications: state.programsState?.applications ?? [],
      funds: {
        ...(state.programsState?.funds ?? {}),
        equipment_purchase_seq: sequence,
      },
    },
  };
}

/** Distinct loan id: machine id alone is reused after a sale. */
function equipmentLoanId(machineId: string, sequence: number): string {
  return `equipment-loan-${machineId}-${sequence}`;
}

/**
 * State-derived idempotency key for one purchase intent on one calendar day.
 * The issued machine id is deliberately excluded: a same-day repeat of the same
 * intent must recompute the same key so the replay marker can find the machine
 * that intent already produced. A caller-supplied `machineId` never
 * participates in intent identity (F11).
 */
function equipmentOrderKey(
  state: FarmState,
  input: Readonly<Record<string, unknown>>,
  options: readonly string[],
): string {
  return [
    state.clock.yearIndex,
    state.clock.day,
    input['equipmentId'] ?? '',
    input['used'] === true ? 'used' : 'new',
    input['financed'] === true ? 'financed' : 'cash',
    [...options].sort().join(','),
  ].join('|');
}

/** Order marker storing the machine an identical intent already produced. */
function equipmentOrderMarker(key: string, machineId: string): string {
  return `equipment_order:${key}:${machineId}`;
}

/** Persists an order marker on the canonical applications seam. */
function withEquipmentOrderMarker(state: FarmState, marker: string): FarmState {
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) return state;
  return {
    ...state,
    programsState: {
      applications: [...applications, marker],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Owner hours already recorded today, shared with the advice hour seam. */
function equipmentOwnerHoursToday(state: FarmState): number {
  return state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
}

/** Debits published acquisition hours through the existing wellbeing seam. */
function withEquipmentOwnerHours(state: FarmState, hours: number): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing === undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: {
        ...wellbeing,
        workedHoursToday: equipmentOwnerHoursToday(state) + hours,
      },
    },
  };
}

/**
 * Calibration stamped by a dealer kit at purchase. The kinds follow the
 * bought machine's catalog capabilities, so a sprayer kit cannot silently
 * calibrate a combine; the stamps feed the existing calibration-overdue gate.
 */
function kitCalibrationDays(
  optionIds: readonly string[],
  capabilities: readonly string[],
  ordinal: number,
  equipmentId?: string,
  equipmentKind?: string,
): Record<string, number> | undefined {
  if (!optionIds.includes('calibration_kit')) return undefined;
  return deliveredCalibrationDays(
    capabilities,
    ordinal,
    equipmentId,
    equipmentKind,
  );
}

/** Calibration kinds that follow the catalog equipment id, not a capability. */
const DELIVERED_CALIBRATION_BY_EQUIPMENT: Readonly<
  Record<string, readonly string[]>
> = {
  bulk_tank: ['thermostat'],
  milking_parlor: ['milking_parlor'],
};

function deliveredCalibrationDays(
  capabilities: readonly string[],
  ordinal: number,
  equipmentId?: string,
  equipmentKind?: string,
): Record<string, number> | undefined {
  const kinds: Record<string, string> = {
    plant: 'planter',
    spray: 'sprayer',
    harvest: 'combine',
    bale_forage: 'baler',
    bale_straw: 'baler',
    mow_forage: 'mower',
  };
  const stamped: Record<string, number> = {};
  for (const capability of capabilities) {
    const kind = kinds[capability];
    if (kind === undefined) continue;
    // A mower publishes `harvest` plus `mow_forage`. The harvest capability
    // must not stamp it as a combine (F-03): its delivery calibration follows
    // the catalog kind, so a fresh cutter reads calibrated for `mower`.
    if (kind === 'combine' && equipmentKind === 'mower') continue;
    stamped[kind] = ordinal;
  }
  // Specialist assets have no capability kind to map (the bulk tank's only
  // capability is `construct`), so their delivery calibration follows the
  // catalog id exactly as `calibrationKindsForMachine` does. A fresh tank is
  // therefore calibrated rather than lapsed by construction.
  for (const kind of DELIVERED_CALIBRATION_BY_EQUIPMENT[equipmentId ?? ''] ??
    []) {
    stamped[kind] = ordinal;
  }
  return Object.keys(stamped).length > 0 ? stamped : undefined;
}

/** Finds an outstanding loan issued for one machine by its stable id prefix. */
function findEquipmentLoan(state: FarmState, machineId: string) {
  return (state.finance.termLoans ?? []).find((loan) =>
    loan.id.startsWith(`equipment-loan-${machineId}-`),
  );
}

/**
 * Single underwriting authority re-exported from engine/credit.ts.
 * Purpose: buy_machine, request_credit('dealer_financing') and the dealer
 * purchase quote price the same product from one rating, rate, term and lag
 * seam. Sync: never substitute tool-local bps or day constants.
 */
export { dealerFinancingTerms } from '../../engine/credit.ts';

/** Published contractor service list, re-exported from the capacity authority. */
export const CONTRACTOR_SERVICES: readonly ContractorService[] =
  CONTRACTOR_SERVICE_IDS;

/**
 * One published contractor market view shared by both read tools.
 * Purpose: `get_machinery_status` and `get_contractor_market` must report the
 * same booked share, rate, index and next bookable week for a service/week.
 * Owner: machinery tool registry. Sync: every field is derived from the same
 * state context so an agent comparing the two tools never sees two markets.
 */
export function contractorMarketView(
  state: FarmState,
  seed: string,
  weekCount: number,
  options: {
    readonly fieldId?: string;
    readonly cropId?: string;
    readonly climateCatalog?: CropCatalog['climate'];
  } = {},
) {
  const firstWeek = Math.floor((state.clock.day - 1) / 7);
  const cropId =
    options.cropId === undefined || options.cropId.length === 0
      ? undefined
      : options.cropId;
  const windowGate = plantingWindowGateForCrop(cropId);
  const croppableFields = state.fields.filter(
    (field) => field.energyUse === undefined,
  );
  const temperatureField =
    options.fieldId === undefined
      ? croppableFields.reduce<FarmState['fields'][number] | undefined>(
          (warmest, field) =>
            warmest === undefined ||
            field.soil.temperatureC > warmest.soil.temperatureC
              ? field
              : warmest,
          undefined,
        )
      : (state.fields.find((field) => field.id === options.fieldId) ??
        croppableFields.reduce<FarmState['fields'][number] | undefined>(
          (warmest, field) =>
            warmest === undefined ||
            field.soil.temperatureC > warmest.soil.temperatureC
              ? field
              : warmest,
          undefined,
        ));
  const soilAgronomyFor = (
    weekIndex: number,
  ): {
    readonly projectedSoilTempC: number | null;
    readonly soilTempEligible: boolean;
    readonly plantingWindowEligible: boolean;
  } => {
    if (temperatureField === undefined) {
      return {
        projectedSoilTempC: null,
        soilTempEligible: true,
        plantingWindowEligible: true,
      };
    }
    const projected = projectedSoilTemperatureCForDay(
      state,
      temperatureField,
      seed,
      weekStartJanDay(weekIndex),
      state.clock.yearIndex,
      options.climateCatalog,
    );
    return {
      projectedSoilTempC: Math.round(projected * 10) / 10,
      soilTempEligible: projected >= windowGate.minSoilTempC,
      plantingWindowEligible: plantingWindowAllowsWeek(cropId, weekIndex),
    };
  };
  // A published next-available week must be bookable for the field the agent
  // named, so size the request from that field's acres (10 acres per crew-day)
  // instead of advertising any week with a single free crew-day (F11).
  const requestedField =
    options.fieldId === undefined
      ? undefined
      : state.fields.find((field) => field.id === options.fieldId);
  const requestedCrewDays =
    requestedField === undefined
      ? 1
      : Math.max(1, Math.ceil(requestedField.acres / 10));
  const rows = CONTRACTOR_SERVICES.map((service) => {
    const agronomicService = service === 'plant' || service === 'drill';
    const weeks = Array.from({ length: weekCount }, (_unused, offset) => {
      const weekIndex = firstWeek + offset;
      const quote = contractorWeekQuote(
        seed,
        service,
        weekIndex,
        state.clock.yearIndex,
      );
      const context = contractorContext(state, service, weekIndex);
      const adjusted = contractorAdjustedRemainingPct(quote, context);
      const quotedRateCents = contractorPriceRateCents(quote, context);
      // Capped at the physically free crew-days (pool minus seeded and farm
      // bookings) through the shared capacity helper, not raw adjusted pct.
      const availableCrewDays = contractorAvailableCrewDays(quote, context);
      const agronomy = agronomicService
        ? soilAgronomyFor(weekIndex)
        : undefined;
      return {
        ...quote,
        label: CONTRACTOR_SERVICE_LABELS[service],
        seededBookedCrewDays: quote.bookedCrewDays,
        // Published bookings are seeded demand plus this farm's own bookings;
        // the standing-adjusted share stays in `remainingCapacityPct` (CCH-M4).
        bookedCrewDays:
          quote.bookedCrewDays +
          bookedCrewDaysForWeek(
            state,
            service,
            weekIndex,
            state.clock.yearIndex,
          ),
        remainingCapacityPct: adjusted,
        availableCrewDays,
        quotedRateCents,
        quotedRateCentsPerAcre: quotedRateCents,
        index: regionalContractorIndex(adjusted),
        ...(agronomy === undefined
          ? {}
          : {
              minSoilTempC: windowGate.minSoilTempC,
              finalPlantingRunDay: windowGate.finalPlantingRunDay,
              projectedSoilTempC: agronomy.projectedSoilTempC,
              soilTempEligible: agronomy.soilTempEligible,
              plantingWindowEligible: agronomy.plantingWindowEligible,
            }),
      };
    });
    const nextOffset = weeks.findIndex(
      (week) =>
        week.availableCrewDays >= requestedCrewDays &&
        (!agronomicService ||
          (week.soilTempEligible !== false &&
            week.plantingWindowEligible !== false)),
    );
    return {
      service,
      weeks,
      ...(agronomicService
        ? {
            minSoilTempC: windowGate.minSoilTempC,
            finalPlantingRunDay: windowGate.finalPlantingRunDay,
          }
        : {}),
      nextAvailableWeek: nextOffset < 0 ? null : firstWeek + nextOffset,
    };
  });
  return { firstWeek, rows };
}

/**
 * Order-time lead-time guard for a new machine: one that cannot arrive before
 * the crop's final planting day is refused before any cash moves. Deadlines
 * are Jan-based day-of-year, so convert the projected run day before
 * comparing; a null deadline is neutral.
 *
 * The catalog planting window end is a second published deadline: an order
 * whose delivery lands past the window close (even before the later
 * final-planting/RMA date) is refused, so an "accepted" order never arrives
 * outside the published planting window.
 */
function latePlantingWindowVerdict(
  state: FarmState,
  equipmentId: string,
  catalogCropScope: readonly string[] | undefined,
  leadTimeDays: number,
  input: Record<string, unknown>,
  capabilities?: readonly string[],
  crops?: readonly Pick<CropCatalog['crops'][number], 'id' | 'planting'>[],
):
  | { readonly code: string; readonly data: Record<string, unknown> }
  | undefined {
  if (leadTimeDays <= 0) return undefined;
  // The deadline is a *planting* deadline: only planting machinery can miss
  // it. A crop-scoped harvester (beet lifter, potato harvester) is ordered for
  // the harvest window and must not be judged against the planting date.
  if (capabilities !== undefined && !capabilities.includes('plant')) {
    return undefined;
  }
  const explicitCrop = stringArgAny(input, 'cropId', 'crop_id');
  const scopedCrop =
    catalogCropScope !== undefined && catalogCropScope.length === 1
      ? catalogCropScope[0]
      : undefined;
  const cropId = explicitCrop.length > 0 ? explicitCrop : scopedCrop;
  if (cropId === undefined) return undefined;
  const finalPlantingDay = finalPlantingDayForCrop(cropId);
  const catalogCrop = crops?.find((entry) => entry.id === cropId);
  const catalogWindowEndJanDay =
    catalogCrop === undefined
      ? null
      : janDayOfYearFromRunDay(
          cropCalendarWindow(catalogCrop.planting.window).endDay,
        );
  const deadlineJanDay =
    finalPlantingDay === null
      ? catalogWindowEndJanDay
      : catalogWindowEndJanDay === null
        ? finalPlantingDay
        : Math.min(finalPlantingDay, catalogWindowEndJanDay);
  if (deadlineJanDay === null) return undefined;
  const availableDay = state.clock.day + leadTimeDays;
  const availableJanDay = janDayOfYearFromRunDay(availableDay);
  if (availableJanDay <= deadlineJanDay) return undefined;
  return {
    code: 'LEAD_TIME_AFTER_PLANTING_WINDOW',
    data: {
      equipmentId,
      cropId,
      leadTimeDays,
      finalPlantingDay,
      plantingWindowEndDay: catalogWindowEndJanDay,
      deadlineJanDay,
      availableDay,
      availableJanDay,
      enablingTool: 'buy_machine',
      alternative: 'buy_machine {used:true}',
    },
  };
}

/**
 * Parses factory option ids shared by the buy and lease path. Options move
 * price and stamped weight; unknown ids and capability-mismatched kits fail
 * closed against the resolved catalog machine before any cash moves.
 */
function parseAcquisitionOptions(
  input: Record<string, unknown>,
  capabilities: readonly string[],
):
  | { readonly ok: true; readonly ids: readonly string[] }
  | { readonly ok: false; readonly code: string; readonly data: unknown } {
  const raw = input['options'] ?? input['optionIds'] ?? input['option_ids'];
  if (raw === undefined) return { ok: true, ids: [] };
  if (
    !Array.isArray(raw) ||
    raw.length === 0 ||
    raw.length > 8 ||
    raw.some((entry) => typeof entry !== 'string' || entry.length === 0)
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'options', reason: 'options must be 1..8 option ids' },
    };
  }
  const ids = [...raw] as string[];
  try {
    const mismatch = factoryOptionCapabilityMismatch(ids, capabilities);
    if (mismatch !== undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          optionId: mismatch,
          requiresCapability: resolveFactoryOptions([mismatch])[0]
            ?.requiresCapability,
          reason: 'factory option requires a machine with that capability',
        },
      };
    }
  } catch {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'options', reason: 'unknown factory option' },
    };
  }
  return { ok: true, ids };
}

/**
 * Acres per hour published in the status projection. Purpose: a catalog row
 * with a working width but no explicit `acres_per_hour` still reports the
 * same derived rate the capacity plan uses, instead of a null field. Owner:
 * tools machinery status; Sync: shares `areaRateAcHFor` with the planner and
 * falls back to `DEFAULT_IMPLEMENT_WORK_SPEED_KPH` for unpublished speeds.
 */
function publishedAcresPerHour(item: {
  readonly working_width_m?: number | null;
  readonly working_speed_kph?: number | null;
  readonly acres_per_hour?: number | null;
}): number | null {
  if (
    typeof item.acres_per_hour === 'number' &&
    Number.isFinite(item.acres_per_hour) &&
    item.acres_per_hour > 0
  ) {
    return item.acres_per_hour;
  }
  const widthM = item.working_width_m;
  if (typeof widthM !== 'number' || !Number.isFinite(widthM) || widthM <= 0) {
    return null;
  }
  const speedRaw = item.working_speed_kph;
  const speedKph =
    typeof speedRaw === 'number' && Number.isFinite(speedRaw) && speedRaw > 0
      ? speedRaw
      : DEFAULT_IMPLEMENT_WORK_SPEED_KPH;
  return areaRateAcHFor(widthM, speedKph);
}

/**
 * Working speed published in the status projection. Purpose: the planner
 * resolves an unpublished speed to `DEFAULT_IMPLEMENT_WORK_SPEED_KPH`, so a
 * row with a working width must report that same speed instead of null.
 * Owner: tools machinery status; Sync: shares the fallback with
 * `publishedAcresPerHour` and the capacity planner.
 */
function publishedWorkingSpeedKph(item: {
  readonly working_width_m?: number | null;
  readonly working_speed_kph?: number | null;
}): number | null {
  const speedRaw = item.working_speed_kph;
  if (
    typeof speedRaw === 'number' &&
    Number.isFinite(speedRaw) &&
    speedRaw > 0
  ) {
    return speedRaw;
  }
  const widthM = item.working_width_m;
  if (typeof widthM !== 'number' || !Number.isFinite(widthM) || widthM <= 0) {
    return null;
  }
  return DEFAULT_IMPLEMENT_WORK_SPEED_KPH;
}

/** Depth of the undelivered queue after an acquisition. */
function deliveryQueuePosition(state: FarmState, leadTimeDays: number): number {
  const pending = state.machinery.machines.filter(
    (machine) =>
      !machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  ).length;
  return pending + (leadTimeDays > 0 ? 1 : 0);
}

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Machinery, repair, and auctions]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
/**
 * Caller price labels a direct machine sale never reads. Purpose: echo them
 * back as `ignoredArgs` so an agent can tell its economics were discarded,
 * matching the auction tools. Owner: tools machinery sale. Sync: the list must
 * stay aligned with the price-like keys `equipmentDealerQuote` ignores.
 */
const IGNORED_SELL_MACHINE_PRICE_KEYS = [
  'priceCents',
  'price_cents',
  'price',
  'rateBps',
  'rate_bps',
  'rate',
  'newPriceCents',
  'usedPriceCents',
  'relistFeeCents',
  'repairQuoteCents',
] as const;

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
/** Shared machinery tool entries constant used across machinery calculations. */
export const machineryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 43,
    tool: {
      name: 'get_machinery_status',
      domain: 'machinery',
      action: 'status',
      phase: '*',
      description:
        'Return machine condition, engine hours, out-of-service status, maintenance status, hours until service, odometer km and km until the 500 km service interval, per-machine calibration stamps projected as due/overdue kinds with next due day and overdue days, lease flag/expiry and remaining days, fuel/cold regime state including coldExposureApplicable (implements without a tank take water-freeze cold soak but no fuel-start risk), the freezing verdict, daysUntilFreeze and a coldStartPrep summary of machines still on summer diesel, the regional contractor market quote for each service over the next nine weeks, the dealer seller-conflict flag, and pre-purchase catalog lead times and prices.',
      invoke: (state, args, context) => {
        const seed = context?.seed ?? 'farmbench';
        const input = asRecord(args);
        const layUpWindow = machineLayUpWindowForState(state, seed);
        const freezing = layUpWindow.freezing;
        const daysUntilFreeze = layUpWindow.daysUntilFreeze;
        const summerDieselMachineIds = state.machinery.machines
          .filter(
            (machine) =>
              machine.fuelTankL !== undefined &&
              machine.fuelTankL > 0 &&
              machine.winterDiesel !== true &&
              machine.laidUp !== true,
          )
          .map((machine) => machine.machineId);
        const view = contractorMarketView(state, seed, CONTRACTOR_QUOTE_WEEKS, {
          ...(stringArgAny(input, 'fieldId', 'field_id').length > 0
            ? { fieldId: stringArgAny(input, 'fieldId', 'field_id') }
            : {}),
          ...(stringArgAny(input, 'cropId', 'crop_id').length > 0
            ? { cropId: stringArgAny(input, 'cropId', 'crop_id') }
            : {}),
          ...(context?.catalog?.climate === undefined
            ? {}
            : { climateCatalog: context.catalog.climate }),
        });
        const weekIndex = view.firstWeek;
        const quotes = view.rows.map((row) => ({
          ...(row.weeks[0] as (typeof row.weeks)[number]),
          weeks: row.weeks,
          nextAvailableWeek: row.nextAvailableWeek,
        }));
        // Yard fuel stock and inbound deliveries live in the observation, but
        // a single status call should orient the fuel persona end to end.
        const yardDieselL = state.inventory
          .filter((lot) => lot.productId === 'diesel')
          .reduce((sum, lot) => sum + lot.quantity, 0);
        const pendingDeliveries = state.scheduled
          .filter((item) => item.kind === 'fuel_delivery')
          .map((item) => ({
            id: item.id,
            dueYearIndex: item.dueYearIndex,
            dueDay: item.dueDay,
            ...(item.quantity === undefined ? {} : { quantity: item.quantity }),
            ...(item.unit === undefined ? {} : { unit: item.unit }),
            ...(item.amountCents === undefined || item.amountCents === null
              ? {}
              : { amountCents: item.amountCents }),
            ...(item.supplierId === undefined
              ? {}
              : { supplierId: item.supplierId }),
            ...(item.inventoryLotId === undefined
              ? {}
              : { inventoryLotId: item.inventoryLotId }),
          }));
        const dieselQuote = dieselQuoteCentsPerL({
          catalogProduct: context?.catalog?.products.products.find(
            (product) => product.id === 'diesel',
          ),
          supplyShocks: state.supplyShocks,
          market: state.market,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        const repairSpendCents =
          machineryConditionRepairProjection(state).repairCashCents;
        // Live commingled tank fill: derived from unsold milk lots and herd
        // buckets, so a sale frees space in the status readout too.
        const liveBulkTankUsedL = bulkTankOccupancyLitres({
          lots: state.inventory,
          herds: state.livestock,
        });
        return {
          state,
          code: 'OK' as const,
          data: {
            yardDieselL,
            yardCapacityL: YARD_TANK_CAPACITY_L,
            pendingDeliveries,
            dieselQuoteCentsPerL: dieselQuote,
            repairSpendCents,
            contractor: {
              weekIndex,
              quotes,
              cancellationPct: CONTRACTOR_CANCELLATION_PCT,
            },
            coldStartPrep: {
              daysUntilFreeze,
              freezing,
              freezingBasis: layUpWindow.basis,
              freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
              summerDieselMachineIds,
              note:
                daysUntilFreeze > 0 && summerDieselMachineIds.length > 0
                  ? 'freeze approaching; switch summer diesel to winter grade with refuel { grade: "winter", drainFirst: true }'
                  : null,
            },
            sellerConflict:
              adviceSource('equipment_dealer').sellsRecommendation,
            combineSettingsWindow: COMBINE_SETTING_SAFE_WINDOW,
            equipmentCatalog: (context?.catalog?.equipment.machines ?? []).map(
              (item) => ({
                equipmentId: item.id,
                name: item.name,
                kind: item.kind,
                tier: item.tier,
                leadTimeDays: item.lead_time_days,
                purchasePriceCents: item.purchase_price_cents,
                usedPriceCents: item.used_price_cents ?? null,
                ...(item.used_price_cents === null ||
                item.used_price_cents === undefined
                  ? {}
                  : {
                      usedNavMark: usedEquipmentNavMark(
                        item,
                        item.used_price_cents,
                        state.clock,
                      ),
                    }),
                leaseCentsPerMonth: item.lease_cents_per_month ?? null,
                cropScope: [...(item.crop_scope ?? [])],
                powerRequirementHp: item.required_power_hp ?? null,
                workingWidthM: item.working_width_m ?? null,
                workingSpeedKph: publishedWorkingSpeedKph(item),
                acresPerHour: publishedAcresPerHour(item),
                capabilities: [...(item.capabilities ?? [])],
              }),
            ),
            machines: state.machinery.machines.map((machine) => ({
              machineId: machine.machineId,
              equipmentId: machine.equipmentId ?? null,
              condition: machine.condition,
              engineHours: machine.engineHours,
              outOfService: machine.outOfService === true,
              hoursUntilService: machineHoursUntilService(machine),
              dueInHours: machineHoursUntilService(machine),
              odometerKm: machine.odometerKm ?? null,
              dueInKm:
                machine.odometerKm === undefined
                  ? null
                  : Math.max(
                      0,
                      MACHINE_SERVICE_DISTANCE_KM - machine.odometerKm,
                    ),
              maintenanceScheduled: machine.maintenanceScheduled === true,
              // Persisted combine setup is observable here so an agent can
              // verify the calibrated window before booking a harvest pass.
              combineSettings: machine.combineSettings ?? null,
              // Onboard grain tank level and capacity: the same seam that
              // gates GRAIN_TANK_FULL and `unload_grain`, published so the
              // agent can see a full tank before attempting a pass.
              grainTankBu: machine.grainTankBu ?? null,
              grainTankCapacityBu: machine.grainTankCapacityBu ?? null,
              rockTrap: machine.rockTrap ?? null,
              grounded: machineGrounded(machine),
              delivered: machineDelivered(
                machine,
                state.clock.yearIndex,
                state.clock.day,
              ),
              availableDay: machine.availableDay ?? null,
              availableYearIndex: machine.availableYearIndex ?? null,
              readyTick: machine.readyTick ?? null,
              partsStatus: machine.partsStatus ?? null,
              repairTimeDays: machine.repairTimeDays ?? null,
              repairVendor: machine.repairVendor ?? null,
              // Persisted resume-on-repair list (B489): the browser reads it,
              // never infers it from paused orders.
              repairResumeWorkOrderIds: machine.repairResumeWorkOrderIds ?? [],
              fuelTankL: machine.fuelTankL ?? null,
              fuelCapacityL: machine.fuelCapacityL ?? null,
              winterDiesel: machine.winterDiesel === true,
              inFuelRegime: machine.fuelTankL !== undefined,
              // Tractor-drawn kit has no tank but still soaks in the cold;
              // only the *start* risk needs an onboard fuel seam.
              coldExposureApplicable:
                machine.fuelTankL !== undefined ||
                machine.winterExposureEligible === true,
              fuelReserveL:
                machine.fuelTankL === undefined ? null : FUEL_TANK_RESERVE_L,
              usableFuelL:
                machine.fuelTankL === undefined
                  ? null
                  : lowFuelReserveObservation(machine).usableL,
              lowFuelReserve:
                machine.fuelTankL !== undefined &&
                lowFuelReserveObservation(machine).lowReserve,
              setupHint:
                machine.fuelTankL === undefined
                  ? 'lay up before the freeze to avoid cold-soak; refuel the tractor for winter work'
                  : null,
              freezing,
              freezingBasis: layUpWindow.basis,
              daysUntilFreeze,
              freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
              activeWorkOrderIds: state.workOrders
                .filter(
                  (order) =>
                    order.machineId === machine.machineId &&
                    (order.status === 'active' || order.status === 'reserved'),
                )
                .map((order) => order.id),
              busy: state.workOrders.some(
                (order) =>
                  order.machineId === machine.machineId &&
                  (order.status === 'active' || order.status === 'reserved'),
              ),
              idle:
                machine.laidUp !== true &&
                machine.outOfService !== true &&
                !state.workOrders.some(
                  (order) =>
                    order.machineId === machine.machineId &&
                    (order.status === 'active' || order.status === 'reserved'),
                ),
              coldStartRiskPct:
                machine.fuelTankL !== undefined
                  ? coldStartFailureRisk(
                      machine.winterDiesel === true,
                      freezing,
                    ) * 100
                  : machine.winterExposureEligible === true
                    ? sprayerWaterFreezeRisk(freezing) * 100
                    : null,
              leased: machine.leased === true,
              leaseExpiryYearIndex: machine.leaseExpiryYearIndex ?? null,
              leaseExpiryDay: machine.leaseExpiryDay ?? null,
              leaseRemainingDays:
                machine.leaseExpiryYearIndex === undefined ||
                machine.leaseExpiryDay === undefined
                  ? null
                  : Math.max(
                      0,
                      dayOrdinal(
                        machine.leaseExpiryYearIndex,
                        machine.leaseExpiryDay,
                      ) - dayOrdinal(state.clock.yearIndex, state.clock.day),
                    ),
              laidUp: machine.laidUp === true,
              layUpStructureId: machine.layUpStructureId ?? null,
              layUpThroughYearIndex: machine.layUpThroughYearIndex ?? null,
              layUpYearIndex: machine.layUpYearIndex ?? null,
              layUpDay: machine.layUpDay ?? null,
              coldExposureCount: machine.coldExposureCount ?? 0,
              coldExposureCap: MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP,
              lastColdExposureYearIndex:
                machine.lastColdExposureYearIndex ?? null,
              lastColdExposureDay: machine.lastColdExposureDay ?? null,
              sprayerLayUp: machine.sprayerLayUp ?? null,
              mudWorkHours: machine.mudWorkHours ?? 0,
              weatherWearDeltaPoints:
                machine.weatherWearDeltaPoints ??
                machine.weatherWearDeltaPct ??
                0,
              weatherWearDeltaPct:
                machine.weatherWearDeltaPct ??
                machine.weatherWearDeltaPoints ??
                0,
              floodSafe: machine.floodSafe === true,
              calibrationDays: machine.calibrationDays ?? {},
              mowerSettings: machine.mowerSettings ?? null,
              mowerCutQualityLossPct: mowerCutQualityLossPct(
                machine.mowerSettings,
              ),
              // Projected calibration state: a raw stamp means nothing without
              // the interval, so publish due/overdue for every catalog kind.
              calibration: (() => {
                const nowOrdinal = dayOrdinal(
                  state.clock.yearIndex,
                  state.clock.day,
                );
                const rows = (
                  calibrationKindsForMachine(machine, context) ?? []
                ).map((kind) => {
                  const lastCalibratedDay =
                    machine.calibrationDays?.[kind] ?? null;
                  const dueDay =
                    lastCalibratedDay === null
                      ? null
                      : lastCalibratedDay + CALIBRATION_INTERVAL_DAYS[kind];
                  const overdue = calibrationOverdue(
                    kind,
                    lastCalibratedDay,
                    nowOrdinal,
                  );
                  return {
                    kind,
                    lastCalibratedDay,
                    dueDay,
                    overdueDays:
                      dueDay === null ? null : Math.max(0, nowOrdinal - dueDay),
                    overdue,
                  };
                });
                return {
                  rows,
                  overdueKinds: rows
                    .filter((row) => row.overdue)
                    .map((row) => row.kind),
                };
              })(),
              installedFieldId: machine.installedFieldId ?? null,
              applicationRateMmPerHour:
                machine.applicationRateMmPerHour ?? null,
              // Fuel burn is not an irrigation pump rate: publish it under its
              // own key and keep the pump alias for irrigation rigs only.
              fuelBurnLPerHour:
                context?.catalog?.equipment.machines.find(
                  (item) => item.id === machine.equipmentId,
                )?.fuel_l_per_hour ?? null,
              ...(context?.catalog?.equipment.machines.find(
                (item) => item.id === machine.equipmentId,
              )?.kind === 'irrigation'
                ? {
                    pumpRateLPerHour:
                      context?.catalog?.equipment.machines.find(
                        (item) => item.id === machine.equipmentId,
                      )?.fuel_l_per_hour ?? null,
                  }
                : {}),
              payloadTons:
                context?.catalog?.equipment.machines.find(
                  (item) => item.id === machine.equipmentId,
                )?.payload_tons ?? null,
              attachmentId: machine.attachmentId ?? null,
              headerId: machine.headerId ?? null,
              configure: machine.configure ?? null,
              installedOptions: machine.configure?.installedOptions ?? [],
              parlorStalls: machine.parlorStalls ?? null,
              parlorSessionCows: machine.parlorSessionCows ?? null,
              linerHours: machine.linerHours ?? null,
              vacuumKpa: machine.vacuumKpa ?? null,
              milkCapacityL: machine.milkCapacityL ?? null,
              milkUsedL: machine.milkUsedL ?? null,
              ...(machine.equipmentId === 'bulk_tank'
                ? {
                    bulkTankUsedL: liveBulkTankUsedL,
                    bulkTankCapacityL: bulkTankCapacityLFor(
                      state.machinery.machines,
                      machine.machineId,
                    ),
                    bulkTankHeadroomL: Math.max(
                      0,
                      Math.round(
                        (bulkTankCapacityLFor(
                          state.machinery.machines,
                          machine.machineId,
                        ) -
                          liveBulkTankUsedL) *
                          100,
                      ) / 100,
                    ),
                  }
                : {
                    bulkTankUsedL:
                      state.livestock.find(
                        (herd) => herd.tankMachineId === machine.machineId,
                      )?.bulkTankUsedL ??
                      machine.milkUsedL ??
                      null,
                  }),
              catalogResaleAnchorCents:
                context?.catalog?.equipment.starting_fleet.find(
                  (item) => item.machine_id === machine.equipmentId,
                )?.resale_value_cents ?? null,
              ...(() => {
                // Project the exact settlement quote, net proceeds and
                // book-based gain/loss so a pre-sale read reconciles with
                // what `sell_machine` will post.
                const saleQuoteCents = machineSaleQuoteCents(
                  machine,
                  state.clock,
                );
                const netSaleProceedsCents =
                  auctionSettlement(saleQuoteCents).netCents;
                const bookValueCents = machineBookValueCents(machine);
                return {
                  resaleValueCents: machine.resaleValueCents,
                  fullConditionValueCents: fullConditionValueCents(machine),
                  bookValueCents,
                  saleQuoteCents,
                  netSaleProceedsCents,
                  estimatedGainCents: Math.max(
                    0,
                    netSaleProceedsCents - bookValueCents,
                  ),
                  estimatedLossCents: Math.max(
                    0,
                    bookValueCents - netSaleProceedsCents,
                  ),
                  estimatedAgeYears: machineAgeYearsAt(machine, state.clock),
                  conditionAtResaleCents: resaleValueAtCondition(
                    machine,
                    machine.condition,
                  ),
                };
              })(),
              ...(() => {
                // Pre-listing auction surface: the live listing (if any), the
                // settlement-authority hammer estimate and reserve guidance, so
                // an auction plan needs no hidden observation slice.
                const liveListing = (state.machineAuctions ?? []).find(
                  (listing) =>
                    listing.machineId === machine.machineId &&
                    (listing.status === 'open' ||
                      listing.status === 'relisted' ||
                      listing.status === 'not_sold'),
                );
                const quote = machineryAuctionQuoteFor(
                  state,
                  machine,
                  seed,
                  liveListing?.relistCount ?? 0,
                );
                return {
                  auction: {
                    listingId: liveListing?.id ?? null,
                    status: liveListing?.status ?? null,
                    reserveCents: liveListing?.reservePriceCents ?? null,
                    hammerEstimateCents: quote.grossCents,
                    uncappedHammerEstimateCents: quote.uncappedGrossCents,
                    cappedByAuthority: quote.cappedByAuthority,
                    authorityCeilingCents: quote.authorityCeilingCents,
                    wearPct: quote.wearPct,
                    agingPct: quote.agingPct,
                    reserveMet:
                      liveListing === undefined
                        ? null
                        : quote.grossCents >=
                          (liveListing.reservePriceCents ?? 0),
                    relistCostCents: liveListing?.relistCostCents ?? 0,
                    relistCount: liveListing?.relistCount ?? 0,
                    enablingTool:
                      liveListing === undefined
                        ? 'list_machine_auction'
                        : liveListing.status === 'not_sold'
                          ? 'relist_machine_auction'
                          : 'settle_machine_auction',
                  },
                };
              })(),
            })),
          },
        };
      },
    },
  },
  {
    order: 44,
    tool: {
      name: 'buy_machine',
      domain: 'machinery',
      action: 'buy',
      phase: 'M/A/E',
      description:
        'Buy catalog-listed equipment, optionally with term financing underwritten through the shared dealer_financing credit product. New large/specialist kit carries the catalog lead time (used listings deliver immediately). Headers may be stocked in multiples (a second 8-row header for capacity); other duplicate catalog equipment is refused until the existing unit is sold. Factory options (no_till_coulter, precision_seed_meter, lime_spreader_kit, wheel_ballast_package, guidance_rtk_kit, calibration_kit) add to the purchase price, stamp weight for planting compaction and calibrate at purchase; the queue position shows delivery depth. Owner time is charged and repeated identical orders on the same day are idempotent.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const equipmentId = stringArg(input, 'equipmentId');
        const equipment = context?.catalog?.equipment.machines.find(
          (item) => item.id === equipmentId,
        );
        if (equipment === undefined) {
          return {
            state,
            code:
              context?.catalog === undefined
                ? 'CATALOG_UNAVAILABLE'
                : 'UNKNOWN_EQUIPMENT',
            data: { equipmentId },
          };
        }
        if (!machineTierAllowedFor(state, equipment.tier)) {
          return {
            state,
            code: 'TIER_NOT_QUALIFIED',
            data: {
              equipmentId,
              tier: equipment.tier,
              enablingTool: 'manage_workforce',
              action: 'certify',
              certification: 'equipment_training',
              requiresWorkerId: true,
              enablingSteps: [
                {
                  tool: 'hire_worker',
                  args: { role: 'operator' },
                  note: 'the owner cannot hold the certificate; hire an operator first',
                },
                {
                  tool: 'manage_workforce',
                  args: {
                    action: 'certify',
                    workerId: '<workerId from hire_worker>',
                    certification: 'equipment_training',
                  },
                },
              ],
            },
          };
        }
        // Used-market immediacy: used listings mint at ~52.5% of
        // new with a pre-worn condition and arrive the same tick.
        const used = input['used'] === true;
        const usedPrice = equipment.used_price_cents;
        if (used && (usedPrice === null || usedPrice === undefined)) {
          return {
            state,
            code: 'USED_UNAVAILABLE',
            data: { equipmentId },
          };
        }
        // Factory options: unknown ids fail closed; the price
        // folds into the purchase and the weight stamps the planting seam.
        const parsedOptions = parseAcquisitionOptions(
          input,
          equipment.capabilities ?? [],
        );
        if (!parsedOptions.ok) {
          return { state, code: parsedOptions.code, data: parsedOptions.data };
        }
        const optionsAdjust =
          parsedOptions.ids.length > 0
            ? factoryOptionsAdjustments(parsedOptions.ids)
            : { weightKg: 0, priceCents: 0 };
        const purchaseQuote = equipmentDealerPurchaseQuote(
          state,
          context?.catalog,
          {
            ...input,
            equipmentId,
            used,
            options: parsedOptions.ids,
          },
        );
        if (!purchaseQuote.ok) {
          return {
            state,
            code: purchaseQuote.code ?? 'VALIDATION_ERROR',
            data: {
              equipmentId,
              ignoredArgs: purchaseQuote.ignoredArgs,
            },
          };
        }
        const costCents = purchaseQuote.totalPriceCents ?? 0;
        const leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment);
        const lateOrder = latePlantingWindowVerdict(
          state,
          equipmentId,
          equipment.crop_scope,
          leadTimeDays,
          input,
          equipment.capabilities,
          context?.catalog?.crops.crops,
        );
        if (lateOrder !== undefined) return { state, ...lateOrder };
        // Machine ids are issued only from the persisted issued-id set. A
        // caller-supplied machineId is never authoritative; it is disclosed in
        // ignoredArgs so a forged id cannot mint or reserve an asset identity.
        const callerMachineId = stringArg(input, 'machineId');
        const machineId = nextMachineId(state);
        const dealerMarketContext = equipmentDealerQuote(
          state,
          context?.catalog,
          {
            ...input,
            machineId,
            seed: context?.seed ?? 'farmbench',
          },
        );
        const dealerQuote = purchaseQuote;
        const ignoredBuyArgs = [
          ...(callerMachineId.length > 0 ? ['machineId'] : []),
          ...dealerQuote.ignoredArgs,
        ].filter((key, index, all) => all.indexOf(key) === index);
        const orderKey = equipmentOrderKey(state, input, parsedOptions.ids);
        const orderPrefix = `equipment_order:${orderKey}:`;
        const priorApplications = state.programsState?.applications ?? [];
        const replayMarker = priorApplications.find((entry) =>
          entry.startsWith(orderPrefix),
        );
        if (replayMarker !== undefined) {
          const replayId = replayMarker.slice(orderPrefix.length);
          const replayMachine = state.machinery.machines.find(
            (item) => item.machineId === replayId,
          );
          if (replayMachine !== undefined) {
            return {
              state,
              code: 'OK',
              data: {
                ...replayMachine,
                purchasePriceCents: replayMachine.purchaseCostCents,
                used: replayMachine.condition === USED_MACHINE_CONDITION,
                leadTimeDays: replayMachine.leadTimeDays ?? 0,
                delivered: machineDelivered(
                  replayMachine,
                  state.clock.yearIndex,
                  state.clock.day,
                ),
                queuePosition: deliveryQueuePosition(
                  state,
                  replayMachine.leadTimeDays ?? 0,
                ),
                idempotentReplay: true,
                ...(ignoredBuyArgs.length > 0
                  ? { ignoredArgs: ignoredBuyArgs }
                  : {}),
              },
            };
          }
        }
        if (
          state.machinery.machines.some((item) => item.machineId === machineId)
        ) {
          return { state, code: 'DUPLICATE_MACHINE', data: { machineId } };
        }
        if (
          equipment.kind !== 'header' &&
          duplicateEquipmentAcquisition(state, equipmentId)
        ) {
          const existingUnit = state.machinery.machines.find(
            (item) => item.equipmentId === equipmentId,
          );
          return {
            state,
            code: 'DUPLICATE_EQUIPMENT',
            data: {
              equipmentId,
              machineId,
              enablingTool: 'sell_machine',
              enablingArgs:
                existingUnit === undefined
                  ? {}
                  : { machineId: existingUnit.machineId },
            },
          };
        }
        // A new order whose lead cannot clear this benchmark year is refused
        // at buy time: an accepted order could never deliver inside the run.
        const arrivalOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        if (arrivalOrdinal > dayOrdinal(state.clock.yearIndex, 365)) {
          return {
            state,
            code: 'LEAD_TIME_EXCEEDS_HORIZON',
            data: {
              used,
              leadTimeDays,
              availableDay: ((arrivalOrdinal - 1) % 365) + 1,
              enablingTool: 'buy_machine',
            },
          };
        }
        const liftingRefusal = liftingWindowRefusal(
          state,
          equipment.id,
          leadTimeDays,
          context?.catalog?.crops.crops,
        );
        if (liftingRefusal !== undefined) {
          return {
            state,
            code: liftingRefusal.code,
            data: liftingRefusal.data,
          };
        }
        const recommendationId = stringArg(input, 'recommendationId');
        let recommendation: EquipmentAdviceRecommendation | undefined;
        if (recommendationId.length > 0) {
          const read = (
            state.extendedSystems?.infoNetwork?.adviceReads ?? []
          ).find((entry) => entry.id === recommendationId);
          if (read?.recommendation === undefined) {
            return {
              state,
              code: 'UNKNOWN_ID',
              data: { recommendationId, reason: 'no persisted recommendation' },
            };
          }
          const current = {
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          };
          if (
            !infoNotExpired(
              {
                expiresYearIndex: read.expiresAt.yearIndex,
                expiresDay: read.expiresAt.day,
              },
              current,
            )
          ) {
            return {
              state,
              code: 'STALE_ADVICE',
              data: { recommendationId, enablingTool: 'get_advice' },
            };
          }
          if (
            read.recommendation.equipmentId !== equipment.id ||
            read.recommendation.newOrUsed !== (used ? 'used' : 'new')
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'recommendationId',
                reason: 'recommendation does not match this purchase',
              },
            };
          }
          recommendation = read.recommendation;
        }
        const ownerHours = EQUIPMENT_ACQUISITION_OWNER_HOURS.buy;
        const ownerHourCeiling = ownerDailyHourCeiling();
        if (equipmentOwnerHoursToday(state) + ownerHours > ownerHourCeiling) {
          return {
            state,
            code: 'OWNER_HOURS_EXCEEDED',
            data: {
              workedHoursToday: equipmentOwnerHoursToday(state),
              requestedHours: ownerHours,
              limitHours: ownerHourCeiling,
              maxHoursPerDay: ownerHourCeiling,
              enablingTool: 'advance_one_day',
            },
          };
        }
        const financed = input['financed'] === true;
        let fundedState = state;
        let financing: {
          readonly productId: string;
          readonly loanId: string;
          readonly rating: 'A' | 'B' | 'C';
          readonly rateBps: number;
          readonly termDays: number;
          readonly lagDays: number;
          readonly dueYearIndex: number;
          readonly dueDay: number;
        } | null = null;
        const purchaseSequence = nextEquipmentPurchaseSequence(state);
        if (financed) {
          const loanProduct = context?.catalog?.finance.loans.find(
            (item) => item.id === 'equipment_loan',
          );
          if (loanProduct === undefined) {
            return {
              state,
              code:
                context?.catalog === undefined
                  ? 'CATALOG_UNAVAILABLE'
                  : 'LOAN_PRODUCT_UNAVAILABLE',
              data: { productId: 'equipment_loan' },
            };
          }
          const terms = dealerFinancingTerms(state, costCents);
          if (!terms.ok) {
            return { state, code: terms.code, data: terms.data };
          }
          const limitCents = Math.min(
            loanProduct.max_cents,
            creditProductCapCents('dealer_financing'),
          );
          const outstandingTermLoans = (state.finance.termLoans ?? []).reduce(
            (total, loan) => total + loan.balanceCents,
            0,
          );
          if (outstandingTermLoans + costCents > limitCents) {
            return {
              state,
              code: 'LOAN_LIMIT_EXCEEDED',
              data: {
                productId: 'dealer_financing',
                limitCents,
                outstandingCents: outstandingTermLoans,
                requestedCents: costCents,
              },
            };
          }
          const loanId = equipmentLoanId(machineId, purchaseSequence);
          if (
            (state.finance.termLoans ?? []).some((loan) => loan.id === loanId)
          ) {
            return {
              state,
              code: 'DUPLICATE_FINANCING',
              data: { loanId, machineId, enablingTool: 'request_credit' },
            };
          }
          const maturityTick =
            state.clock.yearIndex * 365 +
            state.clock.day +
            terms.lagDays +
            terms.termDays;
          const dueYearIndex = Math.floor((maturityTick - 1) / 365);
          const dueDay = ((maturityTick - 1) % 365) + 1;
          // issueTermLoan credits loan proceeds to cash; the purchase posting
          // debits them back, so no manual cash top-up is needed.
          fundedState = issueTermLoan(state, {
            id: loanId,
            balanceCents: costCents,
            annualInterestBps: terms.rateBps,
            dueYearIndex,
            dueDay,
          });
          financing = {
            productId: 'dealer_financing',
            loanId,
            rating: terms.rating,
            rateBps: terms.rateBps,
            termDays: terms.termDays,
            lagDays: terms.lagDays,
            dueYearIndex,
            dueDay,
          };
        }
        if (costCents > fundedState.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
              financed,
            },
          };
        }
        // Lead-time kit ordered late arrives next year; used kit is immediate.
        const availableOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        const availableYearIndex = Math.floor((availableOrdinal - 1) / 365);
        const availableDay = ((availableOrdinal - 1) % 365) + 1;
        const fullConditionBasisCents = used
          ? usedMarketFullConditionBasisCents(
              usedPrice ?? costCents,
              USED_MACHINE_CONDITION,
              USED_MACHINE_ENGINE_HOURS,
              0,
            )
          : costCents;
        const acquisitionCondition = used ? USED_MACHINE_CONDITION : 100;
        const acquisitionEngineHours = used ? USED_MACHINE_ENGINE_HOURS : 0;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: costCents,
          condition: acquisitionCondition,
          engineHours: acquisitionEngineHours,
          lastServiceEngineHours: used ? USED_MACHINE_ENGINE_HOURS : 0,
          maintenanceScheduled: false,
          winterExposureEligible: true,
          fullConditionValueCents: fullConditionBasisCents,
          // Every unit mints on the same sale-quote basis from day 0: the
          // retained used-sale haircut and any hours/age depreciation are
          // booked at acquisition, so the first wear tick cannot step the NAV
          // down by a whole haircut and a new unit is worth what it would sell
          // for rather than list price.
          resaleValueCents: realisticResaleValueCents(
            {
              machineId,
              condition: acquisitionCondition,
              engineHours: acquisitionEngineHours,
              resaleValueCents: 0,
              fullConditionValueCents: fullConditionBasisCents,
              acquisitionYearIndex: state.clock.yearIndex,
              acquisitionDay: state.clock.day,
            },
            acquisitionCondition,
            state.clock,
          ),
          ...(typeof equipment.stalls === 'number'
            ? { parlorStalls: equipment.stalls }
            : {}),
          ...(typeof equipment.milk_capacity_l === 'number'
            ? { milkCapacityL: equipment.milk_capacity_l, milkUsedL: 0 }
            : {}),
          // Calendar age basis for every owned unit: an idle machine still
          // ages, so the acquisition date is stamped on every purchase rather
          // than only on the bulk tank.
          acquisitionYearIndex: state.clock.yearIndex,
          acquisitionDay: state.clock.day,
          ...(optionsAdjust.weightKg > 0 || parsedOptions.ids.length > 0
            ? {
                configure: {
                  ...(optionsAdjust.weightKg > 0
                    ? { implementWeightKg: optionsAdjust.weightKg }
                    : {}),
                  ...(parsedOptions.ids.length > 0
                    ? { installedOptions: [...parsedOptions.ids] }
                    : {}),
                },
              }
            : {}),
          ...(typeof equipment.grain_tank_bu === 'number' &&
          equipment.grain_tank_bu > 0
            ? { grainTankCapacityBu: equipment.grain_tank_bu, grainTankBu: 0 }
            : {}),
          ...catalogFuelStamp(equipment),
          ...loaderFuelStamp(equipment),
          ...(leadTimeDays > 0
            ? {
                leadTimeDays,
                orderedYearIndex: state.clock.yearIndex,
                orderedDay: state.clock.day,
                availableYearIndex: availableYearIndex,
                availableDay: availableDay,
              }
            : {}),
          ...(() => {
            const ordinal = dayOrdinal(state.clock.yearIndex, state.clock.day);
            const stamped =
              kitCalibrationDays(
                parsedOptions.ids,
                equipment.capabilities ?? [],
                ordinal,
                equipment.id,
                equipment.kind,
              ) ??
              deliveredCalibrationDays(
                equipment.capabilities ?? [],
                ordinal,
                equipment.id,
                equipment.kind,
              );
            return stamped === undefined ? {} : { calibrationDays: stamped };
          })(),
        };
        // A loader-family unit is delivered with a full tank; charge the
        // delivered litres at the published diesel quote so the tank is not a
        // free 70 L (≈8,400 c) sweetener on every acquisition.
        const deliveredFuelL =
          typeof machine.fuelTankL === 'number' && machine.fuelTankL > 0
            ? machine.fuelTankL
            : 0;
        const deliveredFuelCents =
          deliveredFuelL > 0
            ? Math.round(
                deliveredFuelL *
                  dieselQuoteCentsPerL({
                    catalogProduct: context?.catalog?.products.products.find(
                      (product) => product.id === 'diesel',
                    ),
                    supplyShocks: state.supplyShocks,
                    market: state.market,
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                  }),
              )
            : 0;
        const posted = applyEffects(fundedState, [
          {
            type: 'post',
            memo: `Equipment purchase ${machineId}`,
            entries: [
              {
                accountId: 'equipment',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
          },
          ...(deliveredFuelCents > 0
            ? [
                {
                  type: 'post' as const,
                  memo: `Delivered fuel ${machineId}`,
                  entries: [
                    {
                      accountId: 'fuel_expense',
                      direction: 'debit' as const,
                      amountCents: deliveredFuelCents,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit' as const,
                      amountCents: deliveredFuelCents,
                    },
                  ],
                },
              ]
            : []),
        ]);
        const acquired = buyMachine(posted, machine, costCents, {
          cashAlreadyPosted: true,
          ...(equipment.kind === 'header' ? { allowDuplicate: true } : {}),
        });
        const finalState = withMachineIdHighWater(
          withEquipmentOrderMarker(
            withEquipmentPurchaseSequence(
              withEquipmentOwnerHours(
                withCovenantCapex(acquired, costCents),
                ownerHours,
              ),
              purchaseSequence,
            ),
            equipmentOrderMarker(orderKey, machineId),
          ),
          machineId,
        );
        return {
          state: finalState,
          code: 'OK',
          data: {
            ...machine,
            purchasePriceCents: costCents,
            used,
            leadTimeDays,
            delivered: leadTimeDays === 0,
            queuePosition: deliveryQueuePosition(state, leadTimeDays),
            ownerHours,
            ...(recommendation === undefined
              ? {}
              : {
                  recommendationConsumed: recommendation.equipmentId,
                  recommendationConfidence: recommendation.confidence,
                }),
            ...(parsedOptions.ids.length > 0
              ? {
                  optionsApplied: [...parsedOptions.ids],
                  optionsPriceCents: optionsAdjust.priceCents,
                }
              : {}),
            ...(financing === null ? {} : { financing }),
            dealerQuote,
            dealerMarketContext,
            ...(ignoredBuyArgs.length > 0
              ? { ignoredArgs: ignoredBuyArgs }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 44.5,
    tool: {
      name: 'cancel_machine_order',
      domain: 'machinery',
      action: 'cancel_order',
      phase: 'M/A/E',
      description:
        'Cancel an undelivered machine order with a balanced loan/purchase reversal and no cash minted; a delivered machine is returned through the published auction settlement instead.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { machineId, enablingTool: 'cancel_work_order' },
          };
        }
        if (machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
          const sell = machineryToolEntries.find(
            (entry) => entry.tool.name === 'sell_machine',
          );
          if (sell === undefined) {
            return {
              state,
              code: 'UNSUPPORTED',
              data: { machineId, reason: 'auction settlement unavailable' },
            };
          }
          const settled = sell.tool.invoke(state, { machineId }, context);
          if (settled.code !== 'OK') return settled;
          return {
            state: settled.state,
            code: 'OK',
            data: {
              ...(settled.data as Record<string, unknown>),
              returned: true,
              settlementBasis: 'auctionSettlement',
            },
          };
        }
        const loan = findEquipmentLoan(state, machineId);
        const principal = machine.purchaseCostCents ?? 0;
        const accruedInterest =
          loan === undefined ? 0 : Math.max(0, loan.balanceCents - principal);
        const effects = [
          ...(loan !== undefined && principal > 0
            ? [
                {
                  type: 'post' as const,
                  memo: `Reverse equipment loan ${loan.id}`,
                  entries: [
                    {
                      accountId: 'cash',
                      direction: 'credit' as const,
                      amountCents: principal,
                    },
                    {
                      accountId: 'term_loan',
                      direction: 'debit' as const,
                      amountCents: principal,
                    },
                  ],
                },
              ]
            : []),
          ...(accruedInterest > 0
            ? [
                {
                  type: 'post' as const,
                  memo: `Reverse equipment loan interest ${loan?.id ?? machineId}`,
                  entries: [
                    {
                      accountId: 'term_loan',
                      direction: 'debit' as const,
                      amountCents: accruedInterest,
                    },
                    {
                      accountId: 'interest',
                      direction: 'credit' as const,
                      amountCents: accruedInterest,
                    },
                  ],
                },
              ]
            : []),
          ...(principal > 0
            ? [
                {
                  type: 'post' as const,
                  memo: `Reverse equipment order ${machineId}`,
                  entries: [
                    {
                      accountId: 'equipment',
                      direction: 'credit' as const,
                      amountCents: principal,
                    },
                    {
                      accountId: 'cash',
                      direction: 'debit' as const,
                      amountCents: principal,
                    },
                  ],
                },
              ]
            : []),
        ];
        const prepared: FarmState = {
          ...state,
          machinery: {
            machines: state.machinery.machines.filter(
              (item) => item.machineId !== machineId,
            ),
          },
          finance: {
            ...state.finance,
            termLoans: (state.finance.termLoans ?? []).filter(
              (item) => item.id !== loan?.id,
            ),
          },
        };
        const cancelled = clearPurchaseBasis(
          applyEffects(prepared, effects),
          machineId,
        );
        return {
          state: cancelled,
          code: 'OK',
          data: {
            machineId,
            cancelled: true,
            loanId: loan?.id ?? null,
            reversedPrincipalCents: loan === undefined ? 0 : principal,
            reversedInterestCents: accruedInterest,
          },
        };
      },
    },
  },
  {
    order: 45,
    tool: {
      name: 'sell_machine',
      domain: 'machinery',
      action: 'sell',
      phase: 'M/A/E',
      description:
        'Sell a machine at its engine-calculated resale quote, net of the 3% auction commission and flat transport cost. Caller-supplied price labels are ignored and echoed in ignoredArgs; an open auction listing for the machine is closed.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          ...Object.fromEntries(
            IGNORED_SELL_MACHINE_PRICE_KEYS.map((key) => [
              key,
              { type: 'number' },
            ]),
          ),
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = IGNORED_SELL_MACHINE_PRICE_KEYS.filter(
          (key) => input[key] !== undefined,
        );
        const machineId = stringArg(input, 'machineId');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (machine.leased === true) {
          return {
            state,
            code: 'LEASED_MACHINE',
            data: {
              machineId,
              reason:
                'leased kit cannot be sold; it is repossessed at lease expiry',
              enablingTool: 'get_machinery_status',
            },
          };
        }
        // An undelivered order is not yet the farm's asset to sell: the
        // signed order owns it until delivery and `cancel_machine_order` is
        // the route that reverses the order instead of booking a disposal
        // loss on kit that never arrived.
        if (
          !machineDelivered(machine, state.clock.yearIndex, state.clock.day)
        ) {
          return {
            state,
            code: 'MACHINE_NOT_DELIVERED',
            data: {
              machineId,
              availableDay: machine.availableDay ?? null,
              availableYearIndex: machine.availableYearIndex ?? null,
              reason:
                'machine has not been delivered yet; cancel the order instead of selling it',
              enablingTool: 'cancel_machine_order',
            },
          };
        }
        // A machine in a live repair job is out of the fleet until its ready
        // tick; selling it would silently destroy the paid repair and the
        // paused orders waiting on it.
        if (
          machine.outOfService === true &&
          (machine.readyTick ?? 0) > state.clock.ticks
        ) {
          return {
            state,
            code: 'MACHINE_IN_REPAIR',
            data: {
              machineId,
              readyTick: machine.readyTick ?? 0,
              reason: 'machine is in repair until its ready tick',
              enablingTool: 'get_machinery_status',
            },
          };
        }
        // Collateral may have been recorded under either the machine id or
        // the catalog equipment id: check both so a pledged machine cannot be
        // sold through the other spelling.
        const pledgedCollateralId = [machineId, machine.equipmentId].find(
          (candidate): candidate is string =>
            candidate !== undefined &&
            !lienSaleGuard(state.programsState?.applications ?? [], candidate)
              .allowed,
        );
        if (pledgedCollateralId !== undefined) {
          const lien = lienSaleGuard(
            state.programsState?.applications ?? [],
            pledgedCollateralId,
          );
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              machineId,
              collateralId: pledgedCollateralId,
              reason: lien.reason,
              enablingTool: lien.enablingTool,
            },
          };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              machineId,
              workOrderIds: state.workOrders
                .filter(
                  (order) =>
                    order.machineId === machineId && orderHoldsMachine(order),
                )
                .map((order) => order.id),
              enablingTool: 'cancel_work_order',
            },
          };
        }
        const herdReferences = herdsReferencingMachine(
          state.livestock,
          machineId,
        );
        if (herdReferences.length > 0) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: {
              machineId,
              herdIds: [...new Set(herdReferences.map((ref) => ref.herdId))],
              roles: [...new Set(herdReferences.map((ref) => ref.role))],
              reason:
                'a herd is bound to this machine; unbind it before selling',
              enablingTool: 'manage_dairy',
              enablingArgs: { action: 'unbind_tank' },
            },
          };
        }
        // A sprayer leaves with its hygiene record: residue, per-machine
        // contamination or an uncontained boom spill must be resolved first so
        // the buyer is not handed a dirty machine and the cap slot is freed
        // honestly at sale.
        const hygiene = hygieneFor(state);
        const uncontainedSpill = (hygiene?.boomSpills ?? []).find(
          (spill) => spill.machineId === machineId && !spill.contained,
        );
        if (uncontainedSpill !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              machineId,
              spillId: uncontainedSpill.id,
              fieldId: uncontainedSpill.fieldId,
              reason: 'contain the boom spill before selling the machine',
              enablingTool: 'manage_sprayer status',
            },
          };
        }
        const hygieneRecord = hygiene?.machines.find(
          (record) => record.machineId === machineId,
        );
        const machineContamination = Object.values(
          hygiene?.contaminationByMachine?.[machineId] ?? {},
        ).reduce((sum, value) => sum + value, 0);
        if (
          hygieneRecord?.residueProductId !== undefined ||
          machineContamination > 0
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              machineId,
              ...(hygieneRecord?.residueProductId === undefined
                ? {}
                : { residueProductId: hygieneRecord.residueProductId }),
              contamination: machineContamination,
              reason: 'clean the sprayer before selling the machine',
              enablingTool: 'manage_sprayer clean',
            },
          };
        }
        // Canonical engine quote applies condition once; auction settlement
        // nets the 3% commission and flat transport.
        const grossCents = machineSaleQuoteCents(machine, state.clock);
        const settlement = auctionSettlement(grossCents);
        const proceeds = settlement.netCents;
        const bookValue = machineBookValueCents(machine);
        const gainCents = Math.max(0, proceeds - bookValue);
        const lossCents = Math.max(0, bookValue - proceeds);
        const entries = [
          ...(proceeds > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: proceeds,
                },
              ]
            : []),
          ...(bookValue > 0
            ? [
                {
                  accountId: 'equipment',
                  direction: 'credit' as const,
                  amountCents: bookValue,
                },
              ]
            : []),
          ...(gainCents > 0
            ? [
                {
                  accountId: 'other_income',
                  direction: 'credit' as const,
                  amountCents: gainCents,
                },
              ]
            : []),
          ...(lossCents > 0
            ? [
                {
                  accountId: 'equipment_disposal_loss',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const posted =
          entries.length > 0
            ? applyEffects(state, [
                {
                  type: 'post',
                  memo: `Equipment sale ${machineId}`,
                  entries,
                },
              ])
            : state;
        // The helper removes the asset; cash was already posted above.
        const sold = sellMachine(posted, machineId, proceeds, {
          cashAlreadyPosted: true,
        });
        return {
          state: closeMachineAuctionListings(sold, machineId),
          code: 'OK',
          data: {
            machineId,
            proceedsCents: proceeds,
            grossCents: settlement.grossCents,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            bookValueCents: bookValue,
            fullConditionValueCents: fullConditionValueCents(machine),
            conditionAppliedCents: resaleValueAtCondition(
              machine,
              machine.condition,
            ),
            ageYears: machineAgeYearsAt(machine, state.clock),
            gainCents,
            lossCents,
            ignoredArgs,
          },
        };
      },
    },
  },
  ...auctionToolEntries,
  ...repairToolEntries,
  {
    order: 47,
    tool: {
      name: 'schedule_maintenance',
      domain: 'machinery',
      action: 'schedule_maintenance',
      phase: 'E',
      description:
        'Schedule routine machine service for the upcoming Night tick.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const index = state.machinery.machines.findIndex(
          (machine) => machine.machineId === machineId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const machine = state.machinery.machines[index];
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (machine.maintenanceScheduled === true) {
          return {
            state,
            code: 'MAINTENANCE_ALREADY_SCHEDULED',
            data: { machineId },
          };
        }
        // Service cadence is a live gate for every machine, not just the
        // parlour: a flat-fee Night reset must not be available on demand or
        // wear, breakdown and repair economics become optional. The hour and
        // kilometre clocks are read from state, never from the caller.
        const hoursUntilService = machineHoursUntilService(machine);
        const odometerKm = machine.odometerKm ?? 0;
        const serviceDue =
          machineServiceOverdue(machine) ||
          odometerKm >= MACHINE_SERVICE_DISTANCE_KM;
        if (!serviceDue) {
          return {
            state,
            code: 'SERVICE_NOT_DUE',
            data: {
              machineId,
              hoursUntilService,
              odometerKm,
              serviceIntervalHours: MACHINE_SERVICE_INTERVAL_HOURS,
              serviceDistanceKm: MACHINE_SERVICE_DISTANCE_KM,
              ...(machine.equipmentId === 'milking_parlor'
                ? { enablingTool: 'manage_livestock action:collect' as const }
                : {}),
            },
          };
        }
        const machines = [...state.machinery.machines];
        machines[index] = { ...machine, maintenanceScheduled: true };
        return {
          state: { ...state, machinery: { machines } },
          code: 'OK',
          data: {
            machineId,
            costCents: machineMaintenanceCostCents(machine),
            scheduledFor: 'night',
          },
        };
      },
    },
  },
  configureMachineToolEntry,
  {
    order: 68,
    tool: {
      name: 'lease_machine',
      domain: 'machinery',
      action: 'lease',
      phase: 'M/A/E',
      description:
        'Lease catalog equipment for 12 months: first month due now, 11 monthly payments scheduled. Large/specialist kit observes the catalog lead time before delivery. Factory options spread evenly across the 12 payments and stamp weight for planting compaction. Leased kit carries no purchase-cost equity and no buyout path: it cannot be sold or auctioned and is repossessed by the lessor at the stored expiry.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const equipmentId = stringArg(input, 'equipmentId');
        const equipment = context?.catalog?.equipment.machines.find(
          (item) => item.id === equipmentId,
        );
        if (equipment === undefined) {
          return {
            state,
            code:
              context?.catalog === undefined
                ? 'CATALOG_UNAVAILABLE'
                : 'UNKNOWN_EQUIPMENT',
            data: { equipmentId },
          };
        }
        if (!machineTierAllowedFor(state, equipment.tier)) {
          return {
            state,
            code: 'TIER_NOT_QUALIFIED',
            data: {
              equipmentId,
              tier: equipment.tier,
              enablingTool: 'manage_workforce',
              action: 'certify',
              certification: 'equipment_training',
              requiresWorkerId: true,
              enablingSteps: [
                {
                  tool: 'hire_worker',
                  args: { role: 'operator' },
                  note: 'the owner cannot hold the certificate; hire an operator first',
                },
                {
                  tool: 'manage_workforce',
                  args: {
                    action: 'certify',
                    workerId: '<workerId from hire_worker>',
                    certification: 'equipment_training',
                  },
                },
              ],
            },
          };
        }
        const baseMonthlyCents = equipment.lease_cents_per_month;
        if (baseMonthlyCents === null || baseMonthlyCents === undefined) {
          return {
            state,
            code: 'LEASE_UNAVAILABLE',
            data: { equipmentId, reason: 'no lease price published' },
          };
        }
        const parsedOptions = parseAcquisitionOptions(
          input,
          equipment.capabilities ?? [],
        );
        if (!parsedOptions.ok) {
          return { state, code: parsedOptions.code, data: parsedOptions.data };
        }
        const optionsAdjust =
          parsedOptions.ids.length > 0
            ? factoryOptionsAdjustments(parsedOptions.ids)
            : { weightKg: 0, priceCents: 0 };
        const optionShareCents =
          optionsAdjust.priceCents > 0
            ? Math.ceil(optionsAdjust.priceCents / 12)
            : 0;
        // The published lease helper is the authority for every debit: the
        // month-1 posting and the eleven scheduled payments both price from
        // it, so a rate change cannot desynchronise ledger and reported total.
        const monthlyCents = leaseMachineCostCents(
          baseMonthlyCents + optionShareCents,
          1,
        );
        // Lease ids are issued from the same persisted issued-id set as
        // purchases. A caller-supplied machineId is never authoritative: a
        // forged id must not mint or reserve an asset identity. Echo the
        // ignored label so the provider can see why its id was not used.
        const callerMachineId = stringArg(input, 'machineId');
        const machineId = nextMachineId(state);
        const ignoredLeaseArgs =
          callerMachineId.length > 0 ? ['machineId'] : [];
        if (
          state.machinery.machines.some((item) => item.machineId === machineId)
        ) {
          return { state, code: 'DUPLICATE_MACHINE', data: { machineId } };
        }
        if (
          equipment.kind !== 'header' &&
          duplicateEquipmentAcquisition(state, equipmentId)
        ) {
          const existingUnit = state.machinery.machines.find(
            (item) => item.equipmentId === equipmentId,
          );
          return {
            state,
            code: 'DUPLICATE_EQUIPMENT',
            data: {
              equipmentId,
              machineId,
              enablingTool: 'sell_machine',
              enablingArgs:
                existingUnit === undefined
                  ? {}
                  : { machineId: existingUnit.machineId },
            },
          };
        }
        const leaseLeadDays = equipmentLeadTimeDays(equipment);
        const arrivalOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leaseLeadDays;
        if (arrivalOrdinal > dayOrdinal(state.clock.yearIndex, 365)) {
          return {
            state,
            code: 'LEAD_TIME_EXCEEDS_HORIZON',
            data: {
              used: false,
              leadTimeDays: leaseLeadDays,
              availableDay: ((arrivalOrdinal - 1) % 365) + 1,
              enablingTool: 'lease_machine',
            },
          };
        }
        const liftingRefusal = liftingWindowRefusal(
          state,
          equipment.id,
          leaseLeadDays,
          context?.catalog?.crops.crops,
        );
        if (liftingRefusal !== undefined) {
          return {
            state,
            code: liftingRefusal.code,
            data: liftingRefusal.data,
          };
        }
        const latePlantingOrder = latePlantingWindowVerdict(
          state,
          equipmentId,
          equipment.crop_scope,
          leaseLeadDays,
          input,
          equipment.capabilities,
          context?.catalog?.crops.crops,
        );
        if (latePlantingOrder !== undefined) {
          return { state, ...latePlantingOrder };
        }
        if (state.finance.cashCents < monthlyCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: monthlyCents,
            },
          };
        }
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Equipment lease ${equipment.id} (month 1/${MACHINE_LEASE_MONTHS})`,
            entries: [
              {
                accountId: 'rent',
                direction: 'debit',
                amountCents: monthlyCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: monthlyCents,
              },
            ],
          },
        ]);
        // Schedule months 2-12 at 30-day intervals.
        let dueYearIndex = state.clock.yearIndex;
        let dueDay = state.clock.day;
        const scheduled = [...state.scheduled];
        for (
          let monthNumber = 2;
          monthNumber <= MACHINE_LEASE_MONTHS;
          monthNumber += 1
        ) {
          dueDay += 30;
          while (dueDay > 365) {
            dueDay -= 365;
            dueYearIndex += 1;
          }
          scheduled.push({
            id: `LEASE-${machineId}-${monthNumber}`,
            dueDay,
            dueYearIndex,
            kind: 'lease_payment',
            amountCents: monthlyCents,
            productId: machineId,
            quantity: monthNumber,
            unit: 'month',
          });
        }
        const expiryYearIndex = dueYearIndex;
        const expiryDay = dueDay;
        const leadTimeDays = equipmentLeadTimeDays(equipment);
        const availableOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        const leaseCalibrationDays =
          kitCalibrationDays(
            parsedOptions.ids,
            equipment.capabilities ?? [],
            dayOrdinal(state.clock.yearIndex, state.clock.day),
            equipment.id,
            equipment.kind,
          ) ??
          deliveredCalibrationDays(
            equipment.capabilities ?? [],
            dayOrdinal(state.clock.yearIndex, state.clock.day),
            equipment.id,
            equipment.kind,
          );
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: 0,
          leased: true,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          winterExposureEligible: true,
          resaleValueCents: 0,
          fullConditionValueCents: leaseMachineCostCents(
            monthlyCents,
            MACHINE_LEASE_MONTHS,
          ),
          leaseExpiryYearIndex: expiryYearIndex,
          leaseExpiryDay: expiryDay,
          acquisitionYearIndex: state.clock.yearIndex,
          acquisitionDay: state.clock.day,
          ...(leaseCalibrationDays === undefined
            ? {}
            : { calibrationDays: leaseCalibrationDays }),
          ...catalogFuelStamp(equipment),
          ...loaderFuelStamp(equipment),
          ...(typeof equipment.stalls === 'number'
            ? { parlorStalls: equipment.stalls }
            : {}),
          ...(typeof equipment.milk_capacity_l === 'number'
            ? { milkCapacityL: equipment.milk_capacity_l, milkUsedL: 0 }
            : {}),
          ...(typeof equipment.grain_tank_bu === 'number' &&
          equipment.grain_tank_bu > 0
            ? { grainTankCapacityBu: equipment.grain_tank_bu, grainTankBu: 0 }
            : {}),
          ...(optionsAdjust.weightKg > 0 || parsedOptions.ids.length > 0
            ? {
                configure: {
                  ...(optionsAdjust.weightKg > 0
                    ? { implementWeightKg: optionsAdjust.weightKg }
                    : {}),
                  ...(parsedOptions.ids.length > 0
                    ? { installedOptions: [...parsedOptions.ids] }
                    : {}),
                },
              }
            : {}),
          ...(leadTimeDays > 0
            ? {
                leadTimeDays,
                orderedYearIndex: state.clock.yearIndex,
                orderedDay: state.clock.day,
                availableYearIndex: Math.floor((availableOrdinal - 1) / 365),
                availableDay: ((availableOrdinal - 1) % 365) + 1,
              }
            : {}),
        };
        return {
          state: withMachineIdHighWater(
            withEquipmentOwnerHours(
              {
                ...posted,
                machinery: { machines: [...posted.machinery.machines, machine] },
                scheduled,
              },
              EQUIPMENT_ACQUISITION_OWNER_HOURS.lease,
            ),
            machineId,
          ),
          code: 'OK',
          data: {
            ...machine,
            leased: true,
            monthlyCents,
            totalLeaseCents: leaseMachineCostCents(
              monthlyCents,
              MACHINE_LEASE_MONTHS,
            ),
            termMonths: MACHINE_LEASE_MONTHS,
            leadTimeDays,
            delivered: leadTimeDays === 0,
            queuePosition: deliveryQueuePosition(state, leadTimeDays),
            ...(parsedOptions.ids.length > 0
              ? {
                  optionsApplied: [...parsedOptions.ids],
                  optionsPriceCents: optionsAdjust.priceCents,
                }
              : {}),
            leaseExpiryYearIndex: expiryYearIndex,
            leaseExpiryDay: expiryDay,
            ...(ignoredLeaseArgs.length > 0
              ? { ignoredArgs: ignoredLeaseArgs }
              : {}),
          },
        };
      },
    },
  },
  calibrateToolEntry,
  cleanImplementToolEntry,
  unloadGrainToolEntry,
  {
    order: 71.9,
    tool: {
      name: 'get_contractor_market',
      domain: 'machinery',
      action: 'get_contractor_market',
      phase: '*',
      description:
        'Read the published regional contractor market: nine weeks of crew-day capacity, quoted rates in cents per acre (quotedRateCents/quotedRateCentsPerAcre), reputation- and booking-adjusted remaining capacity, and the next week with room for every service. Does not book or spend cash.',
      invoke: (state, args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const input = asRecord(args);
        const weekCount = CONTRACTOR_QUOTE_WEEKS;
        const view = contractorMarketView(state, seed, weekCount, {
          ...(stringArgAny(input, 'fieldId', 'field_id').length > 0
            ? { fieldId: stringArgAny(input, 'fieldId', 'field_id') }
            : {}),
          ...(stringArgAny(input, 'cropId', 'crop_id').length > 0
            ? { cropId: stringArgAny(input, 'cropId', 'crop_id') }
            : {}),
          ...(context?.catalog?.climate === undefined
            ? {}
            : { climateCatalog: context.catalog.climate }),
        });
        const firstWeek = view.firstWeek;
        const quotes = view.rows.map((row) => ({
          service: row.service,
          label: CONTRACTOR_SERVICE_LABELS[row.service],
          ...('minSoilTempC' in row ? { minSoilTempC: row.minSoilTempC } : {}),
          ...('finalPlantingRunDay' in row
            ? { finalPlantingRunDay: row.finalPlantingRunDay }
            : {}),
          weeks: row.weeks,
          nextWeekWithCapacity: row.nextAvailableWeek,
        }));
        return {
          state,
          code: 'OK',
          data: {
            firstWeek,
            weekCount,
            quotes,
            contractorScore: getCounterpartyReputation(state, 'contractor')
              .score,
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
          },
        };
      },
    },
  },
  hireContractorToolEntry,
  {
    order: 72.5,
    tool: {
      name: 'cancel_contractor_booking',
      domain: 'machinery',
      action: 'cancel_booking',
      phase: 'M/A/E',
      description:
        'Cancel a locked contractor booking; collects the documented 25% cancellation penalty on the locked cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const bookingId = stringArgAny(input, 'bookingId', 'booking_id', 'id');
        const index = state.scheduled.findIndex(
          (item) => item.id === bookingId && item.kind === 'contractor_booking',
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_BOOKING', data: { bookingId } };
        }
        const item = state.scheduled[index];
        if (item === undefined) {
          return { state, code: 'UNKNOWN_BOOKING', data: { bookingId } };
        }
        const lockedCostCents = item.amountCents ?? 0;
        // A booking already fulfilled by the enabling plant (or spray) must
        // settle its full locked cost at Night, never forfeit for 25% while
        // the stand, seed drawdown and crop work remain.
        const enabledBy = state.workOrders.find(
          (order) =>
            order.status === 'complete' &&
            order.fieldId === (item.supplierId ?? '') &&
            (order.effectData?.kind === 'plant_crop' ||
              order.effectData?.kind === 'spray_field') &&
            order.effectData.bookingId === item.id,
        );
        if (enabledBy !== undefined) {
          const noticeId = uniqueNoticeId(
            `NOTICE-CONTRACTOR-BOOKING-ENABLED-${state.clock.yearIndex}-${state.clock.day}`,
            state.notices,
          );
          return {
            state: {
              ...state,
              notices: [
                ...state.notices,
                {
                  id: noticeId,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'BOOKING_ALREADY_ENABLED',
                  message:
                    'This booking was already fulfilled by plant_field, so it cannot be cancelled; the full locked cost settles at the next Night tick.',
                },
              ],
            },
            code: 'BOOKING_ALREADY_ENABLED',
            data: {
              bookingId,
              service: item.productId ?? null,
              fieldId: item.supplierId ?? null,
              lockedCostCents,
              penaltyCents: 0,
              workOrderId: enabledBy.id,
              enablingTool: 'plant_field',
              reason: 'booking already fulfilled; settles in full at Night',
            },
          };
        }
        const penaltyCents = cancellationPenaltyFromCostCents(lockedCostCents);
        const forfeiture = settleBookingForfeiture(
          state,
          item,
          state.clock,
          `Contractor booking ${bookingId} cancelled`,
        );
        return {
          state: forfeiture.state,
          code: 'OK',
          data: {
            bookingId,
            service: item.productId ?? null,
            fieldId: item.supplierId ?? null,
            lockedCostCents,
            penaltyCents,
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
          },
        };
      },
    },
  },
  refuelToolEntry,
  layUpToolEntry,
  unLayUpToolEntry,
  drawMachineFromLayupToolEntry,
];

/** Named export of the published contractor-market read tool entry. */
export const getContractorMarketToolEntry = machineryToolEntries.find(
  (entry) => entry.tool.name === 'get_contractor_market',
) as OrderedToolDefinition;

/** Named export of the published hire-contractor tool entry. */
export { hireContractorToolEntry };
