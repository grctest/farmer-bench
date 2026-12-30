/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */

import { cropCalendarWindow } from '../../catalog/crops.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { janDayOfYearFromRunDay } from '../../core/calendar.ts';
import { nextMachineId } from '../../core/ids.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  calibrationOverdue,
} from '../../engine/calibration.ts';
import {
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_SERVICE_LABELS,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorQuotedRateCents,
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
  withCovenantCapex,
} from '../../engine/credit.ts';
import { applyEffects } from '../../engine/effects.ts';
import {
  buyMachine,
  EQUIPMENT_ACQUISITION_OWNER_HOURS,
  leaseMachineCostCents,
  machineTierAllowedFor,
  sellMachine,
} from '../../engine/equipment-acquisition.ts';
import { issueTermLoan } from '../../engine/finance.ts';
import { adviceSource } from '../../engine/info-network.ts';
import {
  type EquipmentAdviceRecommendation,
  infoNotExpired,
} from '../../engine/info-state.ts';
import { accountBalanceCents } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  auctionSettlement,
  coldStartFailureRisk,
  dayOrdinal,
  defaultFuelCapacityL,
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
} from '../../engine/machinery.ts';
import { equipmentDealerQuote } from '../../engine/quote.ts';
import { getCounterpartyReputation } from '../../engine/reputation.ts';
import {
  boundMachineIds,
  orderHoldsMachine,
} from '../../engine/scheduler/work-orders.ts';
import { hygieneFor } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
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
};

/**
 * On-board fuel seam stamped on every loader-family acquisition, so an
 * attachment shares its base loader's tank instead of being a tankless
 * phantom. Capacity comes from the catalog row or
 * `defaultFuelCapacityL('loader')`; no caller value is accepted.
 */
function loaderFuelStamp(equipment: {
  readonly kind?: string;
  readonly fuel_capacity_l?: number | null;
}): {
  readonly fuelCapacityL?: number;
  readonly fuelTankL?: number;
  readonly winterDiesel?: boolean;
} {
  if (equipment.kind !== 'loader') return {};
  const capacity =
    typeof equipment.fuel_capacity_l === 'number' &&
    equipment.fuel_capacity_l > 0
      ? equipment.fuel_capacity_l
      : defaultFuelCapacityL('loader');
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
  const availableOrdinal =
    dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
  if (availableOrdinal <= window.endDay) return undefined;
  return {
    code: 'OUTSIDE_LIFTING_WINDOW',
    data: {
      equipmentId,
      cropId,
      day: state.clock.day,
      leadTimeDays,
      availableDay: ((availableOrdinal - 1) % 365) + 1,
      availableYearIndex: Math.floor((availableOrdinal - 1) / 365),
      window: { startDay: window.startDay, endDay: window.endDay },
      enablingTool: 'end_day',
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
 * The issued machine id is passed in from `nextMachineId`; a caller-supplied
 * `machineId` never participates in intent identity (F11).
 */
function equipmentOrderKey(
  state: FarmState,
  input: Readonly<Record<string, unknown>>,
  options: readonly string[],
  machineId: string,
): string {
  return [
    state.clock.yearIndex,
    state.clock.day,
    input['equipmentId'] ?? '',
    input['used'] === true ? 'used' : 'new',
    input['financed'] === true ? 'financed' : 'cash',
    [...options].sort().join(','),
    machineId,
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
): Record<string, number> | undefined {
  if (!optionIds.includes('calibration_kit')) return undefined;
  return deliveredCalibrationDays(capabilities, ordinal);
}

function deliveredCalibrationDays(
  capabilities: readonly string[],
  ordinal: number,
): Record<string, number> | undefined {
  const kinds: Record<string, string> = {
    plant: 'planter',
    spray: 'sprayer',
    harvest: 'combine',
  };
  const stamped: Record<string, number> = {};
  for (const capability of capabilities) {
    const kind = kinds[capability];
    if (kind !== undefined) stamped[kind] = ordinal;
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
 * Single underwriting authority for a financed machinery purchase.
 * Purpose: buy_machine and request_credit('dealer_financing') price the same
 * product from one rating, rate, term and lag seam. Owner: engine/credit.ts.
 * Sync: never substitute tool-local bps or day constants.
 */
function dealerFinancingTerms(
  state: FarmState,
  amountCents: number,
):
  | {
      readonly ok: true;
      readonly rating: 'A' | 'B' | 'C';
      readonly rateBps: number;
      readonly termDays: number;
      readonly lagDays: number;
    }
  | { readonly ok: false; readonly code: string; readonly data: unknown } {
  const rating = creditRatingFromApplications(
    state.programsState?.applications ?? [],
  );
  if (rating === 'D') {
    return {
      ok: false,
      code: 'NO_NEW_CREDIT',
      data: { productId: 'dealer_financing', reason: 'NO_NEW_CREDIT' },
    };
  }
  const availability = creditProductAvailable('dealer_financing', rating);
  if (!availability.available) {
    return {
      ok: false,
      code: availability.reason ?? 'CREDIT_DENIED',
      data: { productId: 'dealer_financing', reason: availability.reason },
    };
  }
  const decision = creditDecision(rating, amountCents, 'dealer_financing');
  if (!decision.approved) {
    return {
      ok: false,
      code: decision.reason ?? 'CREDIT_DENIED',
      data: { productId: 'dealer_financing', reason: decision.reason },
    };
  }
  return {
    ok: true,
    rating,
    rateBps: creditRateBps('dealer_financing', rating, DEFAULT_PRIME_PCT),
    termDays: CREDIT_PRODUCT_TERM_DAYS.dealer_financing,
    lagDays: decision.lagDays,
  };
}

const CONTRACTOR_SERVICES: readonly ContractorService[] = [
  'combine_harvest',
  'spraying',
  'hauling',
  'tiling',
  'baling',
  'trucking',
  'till',
  'plant',
  'drill',
];

/** Per-acre charge published for a service week, state-derived for every service. */
function publishedRatePerAcreCents(
  service: ContractorService,
  baseRateCents: number,
  adjustedRemainingPct: number,
): number {
  // Tiling is quoted from the same capacity curve the hire charges, so the
  // machinery status and hire_contractor cannot show two prices (TDI-H2).
  void service;
  return adjustedRemainingPct > 0
    ? contractorQuotedRateCents(baseRateCents, adjustedRemainingPct)
    : 0;
}

/**
 * One published contractor market view shared by both read tools.
 * Purpose: `get_machinery_status` and `get_contractor_market` must report the
 * same booked share, rate, index and next bookable week for a service/week.
 * Owner: machinery tool registry. Sync: every field is derived from the same
 * state context so an agent comparing the two tools never sees two markets.
 */
function contractorMarketView(
  state: FarmState,
  seed: string,
  weekCount: number,
) {
  const firstWeek = Math.floor((state.clock.day - 1) / 7);
  const rows = CONTRACTOR_SERVICES.map((service) => {
    const weeks = Array.from({ length: weekCount }, (_unused, offset) => {
      const weekIndex = firstWeek + offset;
      const quote = contractorWeekQuote(
        seed,
        service,
        weekIndex,
        state.clock.yearIndex,
      );
      const adjusted = contractorAdjustedRemainingPct(
        quote,
        contractorContext(state, service, weekIndex),
      );
      const quotedRateCents = publishedRatePerAcreCents(
        service,
        quote.baseRateCents,
        adjusted,
      );
      // Capped at the physically free crew-days (pool minus seeded and farm
      // bookings) through the shared capacity helper, not raw adjusted pct.
      const availableCrewDays = contractorAvailableCrewDays(
        quote,
        contractorContext(state, service, weekIndex),
      );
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
      };
    });
    const nextOffset = weeks.findIndex((week) => week.availableCrewDays >= 1);
    return {
      service,
      weeks,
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
 */
function latePlantingWindowVerdict(
  state: FarmState,
  equipmentId: string,
  catalogCropScope: readonly string[] | undefined,
  leadTimeDays: number,
  input: Record<string, unknown>,
):
  | { readonly code: string; readonly data: Record<string, unknown> }
  | undefined {
  if (leadTimeDays <= 0) return undefined;
  const explicitCrop = stringArgAny(input, 'cropId', 'crop_id');
  const scopedCrop =
    catalogCropScope !== undefined && catalogCropScope.length === 1
      ? catalogCropScope[0]
      : undefined;
  const cropId = explicitCrop.length > 0 ? explicitCrop : scopedCrop;
  if (cropId === undefined) return undefined;
  const finalPlantingDay = finalPlantingDayForCrop(cropId);
  if (finalPlantingDay === null) return undefined;
  const availableDay = state.clock.day + leadTimeDays;
  const availableJanDay = janDayOfYearFromRunDay(availableDay);
  if (availableJanDay <= finalPlantingDay) return undefined;
  return {
    code: 'LEAD_TIME_AFTER_PLANTING_WINDOW',
    data: {
      equipmentId,
      cropId,
      leadTimeDays,
      finalPlantingDay,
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

function duplicateEquipmentAcquisition(
  state: FarmState,
  equipmentId: string,
): boolean {
  return state.machinery.machines.some(
    (item) => item.equipmentId === equipmentId,
  );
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
        'Return machine condition, engine hours, out-of-service status, maintenance status, hours until service, odometer km and km until the 500 km service interval, per-machine calibration stamps projected as due/overdue kinds with next due day and overdue days, lease flag/expiry and remaining days, fuel/cold regime state including coldExposureApplicable (implements without a tank take water-freeze cold soak but no fuel-start risk), the freezing verdict, daysUntilFreeze and a coldStartPrep summary of machines still on summer diesel, the regional contractor market quote for each service over the next eight weeks, the dealer seller-conflict flag, and pre-purchase catalog lead times and prices.',
      invoke: (state, _args, context) => {
        const seed = context?.seed ?? 'farmbench';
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
        const view = contractorMarketView(state, seed, 8);
        const weekIndex = view.firstWeek;
        const quotes = view.rows.map((row) => ({
          ...(row.weeks[0] as (typeof row.weeks)[number]),
          weeks: row.weeks,
          nextAvailableWeek: row.nextAvailableWeek,
        }));
        return {
          state,
          code: 'OK' as const,
          data: {
            contractor: { weekIndex, quotes },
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
            equipmentCatalog: (context?.catalog?.equipment.machines ?? []).map(
              (item) => ({
                equipmentId: item.id,
                name: item.name,
                kind: item.kind,
                tier: item.tier,
                leadTimeDays: item.lead_time_days,
                purchasePriceCents: item.purchase_price_cents,
                usedPriceCents: item.used_price_cents ?? null,
                leaseCentsPerMonth: item.lease_cents_per_month ?? null,
                cropScope: [...(item.crop_scope ?? [])],
                powerRequirementHp: item.required_power_hp ?? null,
                workingWidthM: item.working_width_m ?? null,
                workingSpeedKph: item.working_speed_kph ?? null,
                acresPerHour: item.acres_per_hour ?? null,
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
              fuelReserveL: FUEL_TANK_RESERVE_L,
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
              pumpRateLPerHour:
                context?.catalog?.equipment.machines.find(
                  (item) => item.id === machine.equipmentId,
                )?.fuel_l_per_hour ?? null,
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
              bulkTankUsedL:
                state.livestock.find(
                  (herd) => herd.tankMachineId === machine.machineId,
                )?.bulkTankUsedL ??
                machine.milkUsedL ??
                null,
              catalogResaleAnchorCents:
                context?.catalog?.equipment.starting_fleet.find(
                  (item) => item.machine_id === machine.equipmentId,
                )?.resale_value_cents ?? null,
              resaleValueCents: machine.resaleValueCents,
              fullConditionValueCents: fullConditionValueCents(machine),
              bookValueCents: machineBookValueCents(machine),
              saleQuoteCents: machineSaleQuoteCents(machine),
              estimatedAgeYears: machineAgeYearsAt(machine, state.clock),
              conditionAtResaleCents: resaleValueAtCondition(
                machine,
                machine.condition,
              ),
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
        'Buy catalog-listed equipment, optionally with term financing underwritten through the shared dealer_financing credit product. New large/specialist kit carries the catalog lead time (used listings deliver immediately). Factory options (no_till_coulter, precision_seed_meter, lime_spreader_kit, wheel_ballast_package, guidance_rtk_kit, calibration_kit) add to the purchase price, stamp weight for planting compaction and calibrate at purchase; the queue position shows delivery depth. Owner time is charged and repeated identical orders on the same day are idempotent.',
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
        const costCents =
          (used ? (usedPrice as number) : equipment.purchase_price_cents) +
          optionsAdjust.priceCents;
        const leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment);
        const lateOrder = latePlantingWindowVerdict(
          state,
          equipmentId,
          equipment.crop_scope,
          leadTimeDays,
          input,
        );
        if (lateOrder !== undefined) return { state, ...lateOrder };
        // Machine ids are issued only from the persisted issued-id set. A
        // caller-supplied machineId is never authoritative; it is disclosed in
        // ignoredArgs so a forged id cannot mint or reserve an asset identity.
        const callerMachineId = stringArg(input, 'machineId');
        const machineId = nextMachineId(state);
        const dealerQuote = equipmentDealerQuote(state, context?.catalog, {
          ...input,
          machineId,
          seed: context?.seed ?? 'farmbench',
        });
        const ignoredBuyArgs = [
          ...(callerMachineId.length > 0 ? ['machineId'] : []),
          ...dealerQuote.ignoredArgs,
        ].filter((key, index, all) => all.indexOf(key) === index);
        const orderKey = equipmentOrderKey(
          state,
          input,
          parsedOptions.ids,
          machineId,
        );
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
        if (duplicateEquipmentAcquisition(state, equipmentId)) {
          return {
            state,
            code: 'DUPLICATE_EQUIPMENT',
            data: { equipmentId, machineId, enablingTool: 'sell_machine' },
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
        if (equipmentOwnerHoursToday(state) + ownerHours > 16) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workedHoursToday: equipmentOwnerHoursToday(state),
              requestedHours: ownerHours,
              limitHours: 16,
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
          ? equipment.purchase_price_cents
          : costCents;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: costCents,
          condition: used ? USED_MACHINE_CONDITION : 100,
          engineHours: used ? USED_MACHINE_ENGINE_HOURS : 0,
          lastServiceEngineHours: used ? USED_MACHINE_ENGINE_HOURS : 0,
          maintenanceScheduled: false,
          winterExposureEligible: true,
          fullConditionValueCents: fullConditionBasisCents,
          // Used units mint at the engine's sale-quote basis from day 0: hours/age
          // depreciation and the retained haircut, not a condition-only multiple.
          // New units keep the full purchase value until wear recomputes it.
          resaleValueCents: used
            ? realisticResaleValueCents(
                {
                  machineId,
                  condition: USED_MACHINE_CONDITION,
                  engineHours: USED_MACHINE_ENGINE_HOURS,
                  resaleValueCents: 0,
                  fullConditionValueCents: fullConditionBasisCents,
                  ...(equipment.id === 'bulk_tank'
                    ? {
                        acquisitionYearIndex: state.clock.yearIndex,
                        acquisitionDay: state.clock.day,
                      }
                    : {}),
                },
                USED_MACHINE_CONDITION,
                state.clock,
              )
            : costCents,
          ...(typeof equipment.stalls === 'number'
            ? { parlorStalls: equipment.stalls }
            : {}),
          ...(typeof equipment.milk_capacity_l === 'number'
            ? { milkCapacityL: equipment.milk_capacity_l, milkUsedL: 0 }
            : {}),
          // Calendar age basis for the tank: a drained/idle cooler still ages.
          // Other kit keeps the hours proxy, so their NAV and hammer stay put.
          ...(equipment.id === 'bulk_tank'
            ? {
                acquisitionYearIndex: state.clock.yearIndex,
                acquisitionDay: state.clock.day,
              }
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
              ) ??
              deliveredCalibrationDays(equipment.capabilities ?? [], ordinal);
            return stamped === undefined ? {} : { calibrationDays: stamped };
          })(),
        };
        const posted = applyEffects(fundedState, [
          {
            type: 'post',
            memo: `Equipment purchase ${equipment.id}`,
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
        ]);
        const acquired = buyMachine(posted, machine, costCents, {
          cashAlreadyPosted: true,
        });
        const finalState = withEquipmentOrderMarker(
          withEquipmentPurchaseSequence(
            withEquipmentOwnerHours(
              withCovenantCapex(acquired, costCents),
              ownerHours,
            ),
            purchaseSequence,
          ),
          equipmentOrderMarker(orderKey, machineId),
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
        const cancelled = applyEffects(prepared, effects);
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
              reason: 'leased kit cannot be sold; return it at lease expiry',
              enablingTool: 'terminate_lease',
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
        const bookValue = machineBookValueCents(
          machine,
          accountBalanceCents(state.ledger, 'equipment'),
        );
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
                  memo: `Equipment sale ${machine.equipmentId ?? machineId}`,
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
        if (duplicateEquipmentAcquisition(state, equipmentId)) {
          return {
            state,
            code: 'DUPLICATE_EQUIPMENT',
            data: { equipmentId, machineId, enablingTool: 'sell_machine' },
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
          ...catalogFuelStamp(equipment),
          ...loaderFuelStamp(equipment),
          ...(typeof equipment.stalls === 'number'
            ? { parlorStalls: equipment.stalls }
            : {}),
          ...(typeof equipment.milk_capacity_l === 'number'
            ? { milkCapacityL: equipment.milk_capacity_l, milkUsedL: 0 }
            : {}),
          ...(equipment.id === 'bulk_tank'
            ? {
                acquisitionYearIndex: state.clock.yearIndex,
                acquisitionDay: state.clock.day,
              }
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
          state: {
            ...posted,
            machinery: { machines: [...posted.machinery.machines, machine] },
            scheduled,
          },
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
        'Read the published regional contractor market: eight weeks of crew-day capacity, quoted rates in cents per acre (quotedRateCents/quotedRateCentsPerAcre), reputation- and booking-adjusted remaining capacity, and the next week with room for every service. Does not book or spend cash.',
      invoke: (state, _args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weekCount = 8;
        const view = contractorMarketView(state, seed, weekCount);
        const firstWeek = view.firstWeek;
        const quotes = view.rows.map((row) => ({
          service: row.service,
          label: CONTRACTOR_SERVICE_LABELS[row.service],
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
