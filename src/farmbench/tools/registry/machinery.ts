/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */

import { cropCalendarWindow } from '../../catalog/crops.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { janDayOfYearFromRunDay } from '../../core/calendar.ts';
import { nextSequenceNumber, uniqueNoticeId } from '../../core/ids.ts';
import {
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorQuotedRateCents,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
  regionalContractorIndex,
} from '../../engine/contractor-capacity.ts';
import {
  contractorTileInstallEffect,
  settleBookingForfeiture,
} from '../../engine/coop-system.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  CREDIT_PRODUCT_TERM_DAYS,
  creditDecision,
  creditProductAvailable,
  creditProductCapCents,
  creditRateBps,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  withCovenantCapex,
  withCovenantMarker,
} from '../../engine/credit.ts';
import { applyCropWorkOrderCompletion } from '../../engine/crop-completion.ts';
import { applyHaulWorkOrder } from '../../engine/crop-haul.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
} from '../../engine/crop-operations.ts';
import { applyEffects } from '../../engine/effects.ts';
import {
  buyMachine,
  EQUIPMENT_ACQUISITION_OWNER_HOURS,
  leaseMachineCostCents,
  machineTierAllowedFor,
  sellMachine,
} from '../../engine/equipment-acquisition.ts';
import { issueTermLoan } from '../../engine/finance.ts';
import {
  applyForageWorkOrderCompletion,
  forageFor,
  isForageBaleBlockedResult,
  isForageStorageId,
} from '../../engine/forage.ts';
import { adviceSource } from '../../engine/info-network.ts';
import {
  type EquipmentAdviceRecommendation,
  infoNotExpired,
} from '../../engine/info-state.ts';
import { externalLaborAllowed } from '../../engine/labour-management.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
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
  headerCoversCrop,
  isFreezingSeason,
  lowFuelReserveObservation,
  MACHINE_SERVICE_DISTANCE_KM,
  MACHINE_SERVICE_INTERVAL_HOURS,
  machineAgeYearsAt,
  machineBookValueCents,
  machineDelivered,
  machineGrounded,
  machineHoursUntilService,
  machineMaintenanceCostCents,
  machineSaleQuoteCents,
  machineServiceOverdue,
  realisticResaleValueCents,
  resaleValueAtCondition,
  resolveFactoryOptions,
  USED_MACHINE_CONDITION,
} from '../../engine/machinery.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../engine/reputation.ts';
import {
  boundMachineIds,
  type WorkOrderEffectData,
} from '../../engine/scheduler/work-orders.ts';
import { isTrafficable, soilTrafficabilityReason } from '../../engine/soil.ts';
import { FOUNDATION_BOUNDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  tileInstallationCostCents,
} from '../../engine/tile-drainage.ts';
import {
  tillageConflictReason,
  tillageSystemForbids,
} from '../../engine/tillage-policy.ts';
import { finalPlantingDayForCrop } from '../../engine/timing-curves.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { auctionToolEntries } from './machinery-auction.ts';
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
  calibrateToolEntry,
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
 * On-board fuel seam stamped on every loader-family acquisition.
 * Purpose: a skid loader and its bucket/blade/forks variants share the base
 * loader's published tank, so a bought or leased attachment can burn fuel and
 * be refused by the cold-start gate instead of being a tankless phantom.
 * Owner: tools machinery acquisition. Sync: capacity comes from the catalog
 * row or `defaultFuelCapacityL('loader')`; no caller value is accepted.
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

/** Next unpadded machine id, derived from issued ids so selling cannot reuse one. */
function nextMachineId(
  machines: readonly { readonly machineId: string }[],
): string {
  return `M-${nextSequenceNumber(
    'machine',
    machines.map((machine) => machine.machineId),
  )}`;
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

/**
 * Services whose hire records cost and crew-days only.
 * Purpose: flags bookings and responses that move no grain and need a separate
 * delivery tool. Owner: tools/registry/machinery.ts. Sync: keep in step with
 * the recorded-only branch of engine/coop-system.ts contractor booking effects.
 */
const RECORDED_ONLY_CONTRACTOR_SERVICES: ReadonlySet<string> = new Set([
  'baling',
  'hauling',
  'trucking',
]);

/** Display labels for published contractor services. */
export const CONTRACTOR_SERVICE_LABELS: Record<ContractorService, string> = {
  combine_harvest: 'Custom combine harvest',
  spraying: 'Custom spraying',
  hauling: 'Custom hauling',
  tiling: 'Tile drainage installation',
  baling: 'Custom baling',
  trucking: 'Custom trucking',
  till: 'Custom tillage',
  plant: 'Custom planting',
  drill: 'Custom drilling',
};

/**
 * Attaches an actionable refusal notice so contractor rejections surface in
 * compact observation. Purpose: an agent refused for a missing enabling tool
 * or an exhausted week sees the next call to make. Owner: machinery tool
 * registry. Sync: codes mirror `NOTICE_TOOL_BY_CODE` in observe-alerts.ts.
 */
function withContractorRefusalNotice(
  state: FarmState,
  code: string,
  message: string,
): FarmState {
  const id = uniqueNoticeId(
    `NOTICE-CONTRACTOR-REFUSAL-${state.clock.yearIndex}-${state.clock.day}`,
    state.notices,
  );
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code,
        message,
      },
    ],
  };
}

/** Per-acre charge published for a service week, state-derived for tiling. */
function publishedRatePerAcreCents(
  service: ContractorService,
  baseRateCents: number,
  adjustedRemainingPct: number,
): number {
  if (service === 'tiling') {
    return tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM);
  }
  return adjustedRemainingPct > 0
    ? contractorQuotedRateCents(baseRateCents, adjustedRemainingPct)
    : 0;
}

/**
 * Crew-days booked on this farm for one contractor service week.
 * Purpose: keeps an agent's own prior bookings from double-counting against
 * the seasonal pool in the quote and booking paths. Owner: machinery tool
 * registry. Sync: the crop year comes from `dueYearIndex`, so a booking made
 * for a later year cannot suppress capacity in the current year's same week;
 * settlement removes consumed items, so no separate consumed flag is read.
 */
function bookedCrewDaysForWeek(
  state: FarmState,
  service: string,
  weekIndex: number,
): number {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.productId === service &&
        (item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex,
    )
    .reduce((total, item) => {
      const spec = item.contractorSpec as
        | { readonly startDay?: number; readonly endDay?: number }
        | undefined;
      const startDay = spec?.startDay ?? item.dueDay ?? 1;
      const endDay = spec?.endDay ?? startDay;
      const firstWeek = Math.floor((startDay - 1) / 7);
      const lastWeek = Math.floor((endDay - 1) / 7);
      if (weekIndex < firstWeek || weekIndex > lastWeek) return total;
      const weekCount = lastWeek - firstWeek + 1;
      const quantity = Math.max(0, item.quantity ?? 0);
      const perWeek = Math.floor(quantity / weekCount);
      const remainder = quantity % weekCount;
      return total + perWeek + (weekIndex - firstWeek < remainder ? 1 : 0);
    }, 0);
}

/** Agent-specific contractor capacity context derived from state. */
function contractorContext(
  state: FarmState,
  service: string,
  weekIndex: number,
): { bookedCrewDays: number; contractorScore: number } {
  return {
    bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex),
    contractorScore: getCounterpartyReputation(state, 'contractor').score,
  };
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
      const availableCrewDays = Math.floor(
        (adjusted / 100) * quote.poolCrewDays,
      );
      return {
        ...quote,
        label: CONTRACTOR_SERVICE_LABELS[service],
        seededBookedCrewDays: quote.bookedCrewDays,
        bookedCrewDays: Math.max(
          0,
          Math.round(quote.poolCrewDays * (1 - adjusted / 100)),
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
 * Order-time lead-time guard for a new machine. A unit that cannot arrive
 * before the crop's final planting day cannot serve the crop it was ordered
 * for, so the order is refused before any cash moves. Purpose: disclose the
 * lead cost at decision time instead of only at a later delivery gate. Owner:
 * machinery acquisition tools. Sync: deadlines are Jan-based day-of-year, so
 * convert the projected run day before comparing; a null deadline is neutral.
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

/** Depth of the undelivered queue after an acquisition. */
function deliveryQueuePosition(state: FarmState, leadTimeDays: number): number {
  const pending = state.machinery.machines.filter(
    (machine) =>
      !machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  ).length;
  return pending + (leadTimeDays > 0 ? 1 : 0);
}

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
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
        'Return machine condition, engine hours, out-of-service status, maintenance status, hours until service, odometer km and km until the 500 km service interval, lease flag/expiry and remaining days, fuel/cold regime state including coldExposureApplicable (implements without a tank are exempt from cold soak), the regional contractor market quote for each service over the next nine weeks, the dealer seller-conflict flag, and pre-purchase catalog lead times and prices.',
      invoke: (state, _args, context) => {
        const seed = context?.seed ?? 'farmbench';
        let temperatureC: number | undefined;
        try {
          const weather = weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          });
          temperatureC = (weather.tMinC + weather.tMaxC) / 2;
        } catch {
          temperatureC = undefined;
        }
        const freezing = isFreezingSeason(state.clock.day, temperatureC);
        const view = contractorMarketView(state, seed, 9);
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
              freezingBasis:
                temperatureC === undefined ? 'calendar' : 'temperature',
              coldStartRiskPct:
                machine.fuelTankL === undefined
                  ? null
                  : (machine.coldStartRiskPct ??
                    coldStartFailureRisk(
                      machine.winterDiesel === true,
                      freezing,
                    ) * 100),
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
              layUpYearIndex: machine.layUpYearIndex ?? null,
              layUpDay: machine.layUpDay ?? null,
              sprayerLayUp: machine.sprayerLayUp ?? null,
              mudWorkHours: machine.mudWorkHours ?? 0,
              weatherWearDeltaPct: machine.weatherWearDeltaPct ?? 0,
              floodSafe: machine.floodSafe === true,
              calibrationDays: machine.calibrationDays ?? {},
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
        const machineId = nextMachineId(state.machinery.machines);
        const ignoredBuyArgs = callerMachineId.length > 0 ? ['machineId'] : [];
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
        if (
          equipmentId === 'milking_parlor' &&
          state.machinery.machines.some(
            (item) => item.equipmentId === 'milking_parlor',
          )
        ) {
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
            data: { costCents, financed },
          };
        }
        // Lead-time kit ordered late arrives next year; used kit is immediate.
        const availableOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        const availableYearIndex = Math.floor((availableOrdinal - 1) / 365);
        const availableDay = ((availableOrdinal - 1) % 365) + 1;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: costCents,
          condition: used ? USED_MACHINE_CONDITION : 100,
          engineHours: used ? 2000 : 0,
          lastServiceEngineHours: used ? 2000 : 0,
          maintenanceScheduled: false,
          winterExposureEligible: true,
          fullConditionValueCents: used
            ? (equipment.used_price_cents ?? costCents)
            : costCents,
          // Used units mint at the engine's sale-quote basis from day 0: hours/age
          // depreciation and the retained haircut, not a condition-only multiple.
          // New units keep the full purchase value until wear recomputes it.
          resaleValueCents: used
            ? realisticResaleValueCents(
                {
                  machineId,
                  condition: USED_MACHINE_CONDITION,
                  engineHours: 2000,
                  resaleValueCents: 0,
                  fullConditionValueCents:
                    equipment.used_price_cents ?? costCents,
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
            const stamped = kitCalibrationDays(
              parsedOptions.ids,
              equipment.capabilities ?? [],
              dayOrdinal(state.clock.yearIndex, state.clock.day),
            );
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
        'Sell a machine at its engine-calculated resale quote, net of the 3% auction commission and flat transport cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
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
              enablingTool: 'end_lease',
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          machineId,
        );
        if (!lien.allowed) {
          return {
            state: withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER),
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              machineId,
              reason: lien.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { machineId },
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
          state: sold,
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
        const machineId = nextMachineId(state.machinery.machines);
        const ignoredLeaseArgs =
          callerMachineId.length > 0 ? ['machineId'] : [];
        if (
          state.machinery.machines.some((item) => item.machineId === machineId)
        ) {
          return { state, code: 'DUPLICATE_MACHINE', data: { machineId } };
        }
        if (
          equipmentId === 'milking_parlor' &&
          state.machinery.machines.some(
            (item) => item.equipmentId === 'milking_parlor',
          )
        ) {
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
            data: { requiredCents: monthlyCents },
          };
        }
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Equipment lease ${equipment.id} (month 1/12)`,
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
        for (let monthNumber = 2; monthNumber <= 12; monthNumber += 1) {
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
          fullConditionValueCents: leaseMachineCostCents(monthlyCents, 12),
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
            totalLeaseCents: leaseMachineCostCents(monthlyCents, 12),
            termMonths: 12,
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
      invoke: (state, _args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weekCount = 9;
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
  {
    order: 72,
    tool: {
      name: 'hire_contractor',
      domain: 'machinery',
      action: 'hire_contractor',
      phase: 'M/A/E',
      available: externalLaborAllowed,
      description:
        'Book regional contractor capacity (combine_harvest/spraying/hauling/tiling/baling/trucking/till/plant/drill) for a field; rates are cents per acre (rateCentsPerAcre quotes and charges the same cents/acre unit). Capacity is checked against the contractor market and work is recorded as a completed contractor order with real field effect for harvest/spray/till; an immediate spraying pass needs productId and a positive rateLPerAcre (the shared spray settlement consumes that product from inventory), otherwise it is rejected with enablingTool spray_field. Booked (startDay/bookOnly) spraying locks crew capacity only and writes no crop effect until spray_field is called. plant/drill immediate use is rejected — book a future window and call plant_field with the returned booking id and seed. `hauling` and `trucking` book crew-days and debit cost; with a booked `lotId` and positive `bushels` they move the lot into elevator receiving through the shared haul settlement, otherwise they are recorded only and require `schedule_delivery` before grain can be delivered. A service is required; a bare acres/rate call is rejected. Pass startDay (or bookOnly) to lock a future window with written spec terms (boundary, grade, dates, rate) under the documented 25% cancellation term instead of immediate use.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const service =
          stringArg(input, 'service') || stringArg(input, 'operation');
        const fieldId =
          stringArg(input, 'fieldId') || stringArg(input, 'field_id');
        // A bare acres/rate call cannot post an expense: every charge must
        // resolve a real field, a published service and a capacity-checked
        // state-derived quote. Purpose: close the no-service cash-sink that
        // bypassed crew-days, field identity and standing. Owner: machinery
        // tool registry. Sync: keep this refusal ahead of the field checks.
        if (service.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'service',
              reason:
                'service is required; use hire_contractor with service:trucking',
            },
          };
        }
        const validServices = [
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
        if (!validServices.includes(service)) {
          return {
            state,
            code: 'UNKNOWN_SERVICE',
            data: { service, validServices },
          };
        }
        const bookOnly =
          input['bookOnly'] === true || input['book_only'] === true;
        const startDayRaw = input['startDay'] ?? input['start_day'];
        if (bookOnly && startDayRaw === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'startDay',
              reason:
                'a bookOnly hire needs a future startDay; choose a future week',
            },
          };
        }
        if (!bookOnly && startDayRaw === undefined) {
          const immediateEnabling: Record<string, string> = {
            plant: 'plant_field',
            drill: 'plant_field',
          };
          const enablingTool = immediateEnabling[service];
          if (enablingTool !== undefined) {
            return {
              state: withContractorRefusalNotice(
                state,
                'ENABLING_TOOL_REQUIRED',
                `Immediate ${service} hire records no field effect; book a window and call ${enablingTool}.`,
              ),
              code: 'ENABLING_TOOL_REQUIRED',
              data: {
                service,
                enablingTool,
                reason:
                  'immediate contractor use records no field effect; book a window and call the enabling tool',
              },
            };
          }
        }
        const field = state.fields.find((field) => field.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        if (field.energyUse !== undefined) {
          return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
        }
        if (
          (service === 'plant' || service === 'drill') &&
          field.enterpriseUse !== undefined
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              fieldId,
              enterpriseUse: field.enterpriseUse,
              enablingTool: 'terminate_land_enterprise',
            },
          };
        }
        if (service === 'till' && tillageSystemForbids(field, 'till')) {
          return {
            state,
            code: 'TILLAGE_SYSTEM_CONFLICT',
            data: {
              fieldId,
              tillageSystem: field.tillageSystem ?? 'conventional',
              reason: tillageConflictReason(field, 'till'),
              enablingTool: 'set_tillage_system',
            },
          };
        }
        if (service === 'till' && !isTrafficable(field.soil)) {
          const reason = soilTrafficabilityReason(field.soil);
          return {
            state,
            code: 'FIELD_NOT_TRAFFICABLE',
            data: {
              fieldId,
              reason,
              enablingTool:
                reason === 'saturated'
                  ? 'set_drainage_outlet'
                  : 'rest_until_fit',
            },
          };
        }
        if (service === 'tiling') {
          if (field.drainage?.tileInstalled === true) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { fieldId, reason: 'field is already tiled' },
            };
          }
          if (field.soil.temperatureC <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { fieldId, reason: 'frozen ground cannot be trenched' },
            };
          }
        }
        const acresValue = input['acres'];
        const requestedAcres =
          acresValue === undefined ? field.acres : acresValue;
        if (
          typeof requestedAcres !== 'number' ||
          !Number.isSafeInteger(requestedAcres) ||
          requestedAcres <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'acres', acres: requestedAcres },
          };
        }
        if (requestedAcres > field.acres) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: { acres: requestedAcres, fieldAcres: field.acres },
          };
        }
        // Whole-field services settle the field's authoritative acreage: a
        // caller-supplied smaller value cannot under-price the harvested area.
        const acres = field.acres;
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        // Spec'd future booking: locks a window with written terms instead of
        // burning capacity now. The booking holds no cash; cancelling it (or
        // leaving it unused) collects the documented 25% penalty via
        // cancel_contractor_booking.
        if (bookOnly || startDayRaw !== undefined) {
          const boundaryId = stringArgAny(input, 'boundaryId', 'boundary_id');
          if (boundaryId.length > 64) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'boundaryId', reason: 'max 64 chars' },
            };
          }
          const grade = stringArg(input, 'grade');
          if (grade.length > 64) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'grade', reason: 'max 64 chars' },
            };
          }
          const startDay =
            startDayRaw === undefined ? state.clock.day : startDayRaw;
          if (
            typeof startDay !== 'number' ||
            !Number.isSafeInteger(startDay) ||
            startDay < 1 ||
            startDay > 365
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'startDay', reason: 'day must be 1..365' },
            };
          }
          if (startDay === state.clock.day) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'startDay',
                reason: 'same-day hire is rejected; choose a future week',
              },
            };
          }
          const endDayRaw = input['endDay'] ?? input['end_day'];
          const endDay =
            endDayRaw === undefined ? Math.min(365, startDay + 7) : endDayRaw;
          if (
            typeof endDay !== 'number' ||
            !Number.isSafeInteger(endDay) ||
            endDay < startDay ||
            endDay > 365
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'endDay',
                reason: 'end day must be within startDay..365',
              },
            };
          }
          const overlappingBooking = state.scheduled.find((item) => {
            if (
              item.kind !== 'contractor_booking' ||
              item.productId !== service
            ) {
              return false;
            }
            const spec = item.contractorSpec as
              | {
                  readonly fieldId?: string;
                  readonly startDay?: number;
                  readonly endDay?: number;
                }
              | undefined;
            if (spec === undefined || spec.fieldId !== fieldId) return false;
            const otherStart = spec.startDay ?? item.dueDay ?? 1;
            const otherEnd = spec.endDay ?? otherStart;
            return startDay <= otherEnd && endDay >= otherStart;
          });
          if (overlappingBooking !== undefined) {
            return {
              state,
              code: 'WINDOW_OVERLAP',
              data: {
                service,
                fieldId,
                startDay,
                endDay,
                conflictingBookingId: overlappingBooking.id,
              },
            };
          }
          const cancellationRaw =
            input['cancellationPct'] ?? input['cancellation_pct'];
          if (
            cancellationRaw !== undefined &&
            cancellationRaw !== CONTRACTOR_CANCELLATION_PCT
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'cancellationPct',
                reason: 'the published cancellation term is 25%',
                documentedCancellationPct: CONTRACTOR_CANCELLATION_PCT,
              },
            };
          }
          const existingBookings = state.scheduled.filter(
            (item) => item.kind === 'contractor_booking',
          );
          if (existingBookings.length >= FOUNDATION_BOUNDS.maxContractorTerms) {
            return {
              state,
              code: 'BOOKING_LIMIT_EXCEEDED',
              data: { max: FOUNDATION_BOUNDS.maxContractorTerms },
            };
          }
          const startWeek = Math.floor((startDay - 1) / 7);
          const bookingYearIndex =
            startDay < state.clock.day
              ? state.clock.yearIndex + 1
              : state.clock.yearIndex;
          const crewDays = Math.max(1, Math.ceil(acres / 10));
          const currentWeek = Math.floor((state.clock.day - 1) / 7);
          if (startWeek > currentWeek + 8) {
            const horizonQuotes = Array.from({ length: 9 }, (_unused, offset) =>
              contractorWeekQuote(
                seed,
                service as ContractorService,
                currentWeek + offset,
                state.clock.yearIndex,
              ),
            );
            const hintOffset = horizonQuotes.findIndex(
              (_quote, offset) =>
                nextWeekWithCapacityFor(
                  horizonQuotes.slice(offset, offset + 1),
                  0,
                  crewDays,
                  contractorContext(state, service, currentWeek + offset),
                ) !== null,
            );
            return {
              state: withContractorRefusalNotice(
                state,
                'CONTRACTOR_UNAVAILABLE',
                `Contractor ${service} week ${startWeek} is beyond the published nine-week horizon; inspect get_contractor_market.`,
              ),
              code: 'CONTRACTOR_UNAVAILABLE',
              data: {
                service,
                weekIndex: startWeek,
                requestedWeek: startWeek,
                horizonEndWeek: currentWeek + 8,
                nextAvailableWeek:
                  hintOffset < 0 ? null : currentWeek + hintOffset,
                reason: 'booking window exceeds the nine-week horizon',
              },
            };
          }
          const rateRaw = input['rateCentsPerAcre'] ?? input['rate'];
          const offeredRateCents =
            service === 'tiling'
              ? tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)
              : typeof rateRaw === 'number'
                ? rateRaw
                : undefined;
          const future = bookContractor({
            seed,
            service: service as ContractorService,
            weekIndex: startWeek,
            crewDays,
            acres,
            ...(offeredRateCents === undefined ? {} : { offeredRateCents }),
            yearIndex: bookingYearIndex,
            ...contractorContext(state, service, startWeek),
          });
          if (!future.ok) {
            return {
              state: withContractorRefusalNotice(
                state,
                'CONTRACTOR_UNAVAILABLE',
                `No contractor capacity for ${service} in week ${startWeek}; inspect get_contractor_market.`,
              ),
              code: 'CONTRACTOR_UNAVAILABLE',
              data: {
                service,
                weekIndex: startWeek,
                nextAvailableWeek: future.nextAvailableWeek ?? null,
              },
            };
          }
          const quotedRatePerAcre =
            service === 'tiling'
              ? tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)
              : future.booking.rateCents;
          const offeredRate =
            service === 'tiling' || rateRaw === undefined ? undefined : rateRaw;
          if (
            offeredRate !== undefined &&
            (typeof offeredRate !== 'number' ||
              !Number.isSafeInteger(offeredRate) ||
              offeredRate < quotedRatePerAcre)
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'rateCentsPerAcre',
                reason:
                  'offered rate must be a whole cent at or above the quote',
                quotedRatePerAcre,
              },
            };
          }
          // Price from the state-derived quote, never from the caller's offer:
          // a higher offer cannot buy capacity or raise the locked cost.
          const ratePerAcre = quotedRatePerAcre;
          const ignoredArgs =
            offeredRate !== undefined && offeredRate > quotedRatePerAcre
              ? {
                  rateCentsPerAcre: offeredRate,
                  reason:
                    'over-market offer ignored; charged the published quote',
                }
              : undefined;
          const lockedCostCents = Math.round(ratePerAcre * acres);
          const dueYearIndex = bookingYearIndex;
          const bookingPrefix = `CONTRACTOR-${service}-${startDay}-`;
          const usedBookingIds = new Set(
            existingBookings.map((item) => item.id),
          );
          let bookingSequence = 1;
          while (usedBookingIds.has(`${bookingPrefix}${bookingSequence}`)) {
            bookingSequence += 1;
          }
          const bookingId = `${bookingPrefix}${bookingSequence}`;
          const startQuote = contractorWeekQuote(
            seed,
            service as ContractorService,
            startWeek,
            bookingYearIndex,
          );
          const recordedOnly = RECORDED_ONLY_CONTRACTOR_SERVICES.has(service);
          // Written crop/seed intent is optional at hire time; when supplied it
          // is persisted verbatim so the enabling plant can be checked against
          // the same terms the agent booked. Owner: machinery tool registry.
          const specCropId = stringArgAny(input, 'cropId', 'crop_id');
          const specSeedUnitsRaw = input['seedUnits'] ?? input['seed_units'];
          const specSeedUnits =
            typeof specSeedUnitsRaw === 'number' &&
            Number.isFinite(specSeedUnitsRaw)
              ? specSeedUnitsRaw
              : undefined;
          const specSeedUnit = stringArgAny(input, 'seedUnit', 'seed_unit');
          const specSeedLotId = stringArgAny(input, 'seedLotId', 'seed_lot_id');
          const bookingItem = {
            id: bookingId,
            dueDay: startDay,
            dueYearIndex,
            kind: 'contractor_booking',
            amountCents: lockedCostCents,
            productId: service,
            quantity: crewDays,
            unit: 'crew-days',
            supplierId: fieldId,
            effectKind: recordedOnly ? 'recorded_only' : 'field_effect',
            acres,
            weekIndex: startWeek,
            ratePerAcreCents: ratePerAcre,
            contractorSpec: {
              service,
              fieldId,
              weekIndex: startWeek,
              crewDays,
              acres,
              startDay,
              endDay,
              ratePerAcreCents: ratePerAcre,
              ...(boundaryId.length === 0 ? {} : { boundaryId }),
              ...(grade.length === 0 ? {} : { grade }),
              ...(specCropId.length === 0 ? {} : { cropId: specCropId }),
              ...(specSeedUnits === undefined
                ? {}
                : { seedUnits: specSeedUnits }),
              ...(specSeedUnit.length === 0 ? {} : { seedUnit: specSeedUnit }),
              ...(specSeedLotId.length === 0
                ? {}
                : { seedLotId: specSeedLotId }),
            },
          } as const;
          return {
            state: {
              ...state,
              scheduled: [...state.scheduled, bookingItem],
            },
            code: 'OK',
            data: {
              booked: true,
              bookingId,
              service,
              fieldId,
              acres,
              ...(ignoredArgs === undefined ? {} : { ignoredArgs }),
              ...(boundaryId.length === 0 ? {} : { boundaryId }),
              ...(grade.length === 0 ? {} : { grade }),
              startDay,
              endDay,
              dueYearIndex,
              crewDays,
              recordedOnly,
              ...(recordedOnly ? { nextEnablingTool: 'haul_load' } : {}),
              quotedRatePerAcre,
              ratePerAcre,
              lockedCostCents,
              weekIndex: startWeek,
              remainingCapacityPct: contractorAdjustedRemainingPct(
                startQuote,
                contractorContext(state, service, startWeek),
              ),
              cancellationPct: CONTRACTOR_CANCELLATION_PCT,
              cancellationPenaltyCents:
                cancellationPenaltyFromCostCents(lockedCostCents),
            },
          };
        }
        const weekIndex = Math.floor((state.clock.day - 1) / 7);
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const booking = bookContractor({
          seed,
          service: service as ContractorService,
          weekIndex,
          crewDays,
          yearIndex: state.clock.yearIndex,
          ...contractorContext(state, service, weekIndex),
        });
        if (!booking.ok) {
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `No contractor capacity for ${service} in week ${weekIndex}; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex,
              nextAvailableWeek: booking.nextAvailableWeek ?? null,
            },
          };
        }
        const ratePerAcre =
          service === 'tiling'
            ? tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)
            : booking.booking.rateCents;
        // Caller-declared rates never price an immediate booking. Echo the
        // discarded value so the agent sees that the market quote is authority.
        const offeredImmediateRate = input['rateCentsPerAcre'] ?? input['rate'];
        const ignoredImmediateRate =
          typeof offeredImmediateRate === 'number' &&
          offeredImmediateRate !== ratePerAcre
            ? { rateCentsPerAcre: offeredImmediateRate }
            : undefined;
        const costCents = Math.round(ratePerAcre * acres);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const opMap: Record<string, string> = {
          combine_harvest: 'harvest',
          spraying: 'spray',
          hauling: 'haul',
          tiling: 'till',
          baling: 'bale_straw',
          trucking: 'haul',
          till: 'till',
          plant: 'plant',
          drill: 'plant',
        };
        const operation = opMap[service] ?? 'haul';
        const contractorHaul = service === 'hauling' || service === 'trucking';
        const haulLotId = contractorHaul
          ? stringArgAny(input, 'lotId', 'lot_id')
          : '';
        const haulBushelsRaw =
          input['bushels'] ?? input['qty'] ?? input['quantity'];
        const haulBushels =
          typeof haulBushelsRaw === 'number' &&
          Number.isFinite(haulBushelsRaw) &&
          haulBushelsRaw > 0
            ? haulBushelsRaw
            : 0;
        const haulDest =
          stringArgAny(input, 'dest', 'destination') || 'elevator';
        const haulLot =
          haulLotId.length === 0
            ? undefined
            : state.inventory.find((lot) => lot.id === haulLotId);
        if (contractorHaul && haulLotId.length === 0) {
          return {
            state,
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              service,
              enablingTool: 'schedule_delivery',
              reason:
                'contractor hauling needs a booked grain lot (lotId) and bushels to move',
            },
          };
        }
        if (contractorHaul && haulLot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId: haulLotId } };
        }
        if (
          contractorHaul &&
          (haulBushels <= 0 || (haulLot?.quantity ?? 0) < haulBushels - 1e-9)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'bushels',
              reason: 'bushels must be positive and covered by the named lot',
            },
          };
        }
        if (
          operation === 'harvest' &&
          (field.cropStand === undefined || field.cropStand.stage !== 'mature')
        ) {
          return {
            state,
            code: 'CROP_NOT_MATURE',
            data: {
              fieldId: field.id,
              stage: field.cropStand?.stage ?? null,
              enablingTool: 'advance_one_day',
              nextCheckDay: state.clock.day + 1,
            },
          };
        }
        // Real field effect for harvest/spray via contractor equipment.
        let next: typeof state = state;
        let effectNote = 'recorded';
        let tileInstalled = false;
        let tileRelief = 0;
        let baleLotId: string | null = null;
        if (
          operation === 'harvest' &&
          field.cropStand !== undefined &&
          field.cropStand.stage === 'mature'
        ) {
          const crops = context?.catalog?.crops;
          if (crops !== undefined) {
            const cropId = field.cropStand.cropId;
            const equipmentRows = context?.catalog?.equipment?.machines ?? [];
            const requestedHeaderId = stringArgAny(
              input,
              'headerId',
              'header_id',
              'header',
            );
            // A contractor brings its own combine and header. An explicitly
            // named header must cover the standing crop; otherwise fall back to
            // a published scoped header so contractor work is header-accounted
            // rather than crop-agnostic.
            const headerRow =
              requestedHeaderId.length > 0
                ? equipmentRows.find((row) => row.id === requestedHeaderId)
                : equipmentRows.find(
                    (row) =>
                      (row.kind === 'header' ||
                        row.kind === 'specialist' ||
                        row.kind === 'mower') &&
                      row.capabilities.includes('harvest') &&
                      headerCoversCrop(row.crop_scope ?? [], cropId),
                  );
            if (requestedHeaderId.length > 0 && headerRow === undefined) {
              return {
                state,
                code: 'IMPLEMENT_INCOMPATIBLE',
                data: {
                  fieldId,
                  headerId: requestedHeaderId,
                  reason: 'unknown header',
                },
              };
            }
            if (
              headerRow !== undefined &&
              !headerCoversCrop(headerRow.crop_scope ?? [], cropId)
            ) {
              return {
                state,
                code: 'IMPLEMENT_INCOMPATIBLE',
                data: {
                  fieldId,
                  headerId: headerRow.id,
                  cropId,
                  detail: `${headerRow.id} crop scope [${(headerRow.crop_scope ?? []).join(', ')}] excludes ${cropId}`,
                  enablingTool: 'configure_machine',
                },
              };
            }
            const numericSetting = (...keys: string[]): number | undefined => {
              for (const key of keys) {
                const value = input[key];
                if (typeof value === 'number' && Number.isFinite(value)) {
                  return value;
                }
              }
              return undefined;
            };
            const cylinderConcaveMm = numericSetting(
              'cylinderConcaveMm',
              'cylinder_concave_mm',
              'cylinderConcave',
            );
            const fanRpm = numericSetting('fanRpm', 'fan_rpm', 'fanSpeed');
            const groundSpeedKph = numericSetting(
              'groundSpeedKph',
              'ground_speed_kph',
              'groundSpeed',
            );
            const rotorSpeedRpm = numericSetting(
              'rotorSpeedRpm',
              'rotor_speed_rpm',
              'rotorSpeed',
            );
            const sieveOpeningMm = numericSetting(
              'sieveOpeningMm',
              'sieve_opening_mm',
            );
            const effectData: WorkOrderEffectData = {
              kind: 'harvest_crop',
              cropId,
              contractorCombine: true,
              ...(headerRow === undefined ? {} : { headerId: headerRow.id }),
              ...(cylinderConcaveMm === undefined ? {} : { cylinderConcaveMm }),
              ...(fanRpm === undefined ? {} : { fanRpm }),
              ...(groundSpeedKph === undefined ? {} : { groundSpeedKph }),
              ...(rotorSpeedRpm === undefined ? {} : { rotorSpeedRpm }),
              ...(sieveOpeningMm === undefined ? {} : { sieveOpeningMm }),
            };
            const syntheticOrder = {
              id: 'WO-CONTRACTOR-HARVEST',
              operation: 'harvest' as const,
              fieldId: field.id,
              acres: field.acres,
              machineId: 'CONTRACTOR',
              operatorId: 'CONTRACTOR',
              priority: 0,
              createdTick: state.clock.ticks,
              dueDay: null,
              status: 'complete' as const,
              progressPct: 100,
              totalDistanceKm: 0,
              remainingDistanceKm: 0,
              areaRateAcH: 0,
              startedTick: state.clock.ticks,
              lastProgressTick: state.clock.ticks,
              pausedReason: null,
              pausedDay: null,
              pausedYearIndex: null,
              effectData,
            };
            next = applyCropWorkOrderCompletion(
              next,
              syntheticOrder,
              crops,
              next.clock,
              context?.catalog?.grainHandling,
              typeof context?.seed === 'string' ? context.seed : undefined,
            );
          }
          effectNote = 'harvested';
        } else if (operation === 'bale_straw') {
          // A hired baler mints the hay/straw lot through the same forage
          // completion writer as a scheduled bale order. With no ready windrow
          // the hire stays a recorded-only cost; capacity refusals never mint a
          // lot and never credit cash for it. Owner: machinery hire settlement.
          const windrow = forageFor(next)?.fields.find(
            (item) => item.fieldId === field.id && item.status !== 'baled',
          );
          if (windrow !== undefined) {
            const requestedStorage = stringArgAny(
              input,
              'storageId',
              'storage_id',
            );
            const storageId = isForageStorageId(requestedStorage)
              ? requestedStorage
              : 'barn';
            const baleEffectData = {
              kind: 'forage_field' as const,
              operation: 'bale_forage' as const,
              cropId: windrow.cropId,
              storageId,
            };
            const syntheticBale = {
              id: 'WO-CONTRACTOR-BALE',
              operation: 'bale_forage' as const,
              fieldId: field.id,
              acres,
              machineId: 'CONTRACTOR',
              operatorId: 'CONTRACTOR',
              priority: 0,
              createdTick: next.clock.ticks,
              dueDay: null,
              status: 'complete' as const,
              progressPct: 100,
              totalDistanceKm: 0,
              remainingDistanceKm: 0,
              areaRateAcH: 0,
              startedTick: next.clock.ticks,
              lastProgressTick: next.clock.ticks,
              pausedReason: null,
              pausedDay: null,
              pausedYearIndex: null,
              effectData: baleEffectData,
            };
            const baled = applyForageWorkOrderCompletion(
              next,
              syntheticBale,
              baleEffectData,
              next.clock,
              typeof context?.seed === 'string' ? context.seed : 'farmbench',
            );
            const blocked = baled.notices.find(
              (notice) =>
                isForageBaleBlockedResult(notice) &&
                notice.blockedOrderId === syntheticBale.id,
            );
            if (blocked !== undefined && isForageBaleBlockedResult(blocked)) {
              return {
                state,
                code: 'FORAGE_BALE_BLOCKED',
                data: {
                  service,
                  fieldId: field.id,
                  enablingTool: blocked.enablingTool ?? 'manage_forage',
                  reason: blocked.message,
                },
              };
            }
            next = baled;
            baleLotId = forageFor(next)?.lots.at(-1)?.id ?? null;
            effectNote = 'baled';
          }
        } else if (operation === 'spray') {
          // Contractor spray is a real crop-protection pass, not a booking
          // stub: it needs a product and a positive application rate so the
          // shared spray settlement can consume inventory and write field
          // state. Without them the enabling spray_field tool stays required.
          const productId = stringArgAny(input, 'productId', 'product_id');
          const rateRaw =
            input['rateLPerAcre'] ??
            input['rateLPerAc'] ??
            input['rate_l_ac'] ??
            input['rate'];
          if (
            productId.length === 0 ||
            typeof rateRaw !== 'number' ||
            !Number.isFinite(rateRaw) ||
            rateRaw <= 0
          ) {
            return {
              state,
              code: 'ENABLING_TOOL_REQUIRED',
              data: {
                service,
                enablingTool: 'spray_field',
                reason:
                  'contractor spraying needs a productId and a positive rateLPerAcre to apply a crop-protection effect',
              },
            };
          }
          const sprayEffectData = {
            kind: 'spray_field' as const,
            productId,
            rateLPerAcre: rateRaw,
          };
          const syntheticSpray = {
            id: 'WO-CONTRACTOR-SPRAY',
            operation: 'spray' as const,
            fieldId: field.id,
            acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
            priority: 0,
            createdTick: state.clock.ticks,
            dueDay: null,
            status: 'complete' as const,
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 0,
            startedTick: state.clock.ticks,
            lastProgressTick: state.clock.ticks,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
            effectData: sprayEffectData,
          };
          next = applySprayWorkOrder(
            next,
            syntheticSpray,
            sprayEffectData,
            next.clock,
            typeof context?.seed === 'string' ? context.seed : undefined,
          );
          effectNote = 'spray_applied';
        } else if (service === 'tiling') {
          const installed = contractorTileInstallEffect(next, field.id, acres);
          if (installed === null) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { fieldId, reason: 'field is already tiled or frozen' },
            };
          }
          next = installed.state;
          tileInstalled = true;
          tileRelief = installed.relief;
          effectNote = 'tile_installed';
        } else if (operation === 'till') {
          // Real tillage effect through the existing till work path (no
          // second contractor model): residue, compaction relief, plough
          // flag and failed-stand clearing ride applyFieldOperationCompletion.
          const syntheticTill = {
            id: 'WO-CONTRACTOR-TILL',
            operation: 'till' as const,
            fieldId: field.id,
            acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
            priority: 0,
            createdTick: state.clock.ticks,
            dueDay: null,
            status: 'complete' as const,
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 0,
            startedTick: state.clock.ticks,
            lastProgressTick: state.clock.ticks,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
          };
          next = applyFieldOperationCompletion(next, syntheticTill, next.clock);
          effectNote = 'tilled';
        } else if (contractorHaul) {
          const effectData = {
            kind: 'haul_grain' as const,
            lotId: haulLotId,
            bushels: haulBushels,
            dest: haulDest,
          };
          const syntheticHaul = {
            id: 'WO-CONTRACTOR-HAUL',
            operation: 'haul' as const,
            fieldId: field.id,
            acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
            priority: 0,
            createdTick: state.clock.ticks,
            dueDay: null,
            status: 'complete' as const,
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 0,
            startedTick: state.clock.ticks,
            lastProgressTick: state.clock.ticks,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
            effectData,
          };
          next = applyHaulWorkOrder(
            next,
            syntheticHaul,
            effectData,
            next.clock,
          );
          effectNote = 'grain_hauled';
        }
        const ledger = postLedgerEntry(
          next.ledger,
          next.clock,
          `Contractor ${service} ${field.id}`,
          [
            {
              accountId: tileInstalled ? 'structures' : 'contractor_expense',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        // Crew-days substitute for owned kit: a contractor job must not wear
        // or fuel an owned machine, and the locked rate already prices fuel.
        const chargedLedger = ledger;
        const orderId = `WO-${String(next.workOrders.length + 1).padStart(3, '0')}-C`;
        const contractorOrder = {
          id: orderId,
          operation: operation as never,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
          priority: 0,
          createdTick: next.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: next.clock.ticks,
          lastProgressTick: next.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          ...(operation === 'harvest'
            ? {
                effectData: {
                  kind: 'harvest_crop' as const,
                  cropId: field.cropStand?.cropId ?? '',
                },
              }
            : contractorHaul
              ? {
                  effectData: {
                    kind: 'haul_grain' as const,
                    lotId: haulLotId,
                    bushels: haulBushels,
                    dest: haulDest,
                  },
                }
              : {}),
        };
        return {
          state: adjustReputation(
            {
              ...next,
              finance: {
                ...next.finance,
                cashCents: accountBalanceCents(chargedLedger, 'cash'),
              },
              ledger: chargedLedger,
              workOrders: [...next.workOrders, contractorOrder],
            },
            COUNTERPARTY.contractor,
            2,
            'contractor job honoured',
          ),
          code: 'OK',
          data: {
            service,
            fieldId: field.id,
            acres,
            costCents,
            ratePerAcre,
            weekIndex,
            ...(ignoredImmediateRate === undefined
              ? {}
              : { ignoredArgs: ignoredImmediateRate }),
            recordedOnly:
              RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) && !contractorHaul,
            ...(RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) &&
            !contractorHaul
              ? { nextEnablingTool: 'haul_load' }
              : {}),
            ...(contractorHaul
              ? {
                  hauledLotId: haulLotId,
                  hauledBushels: haulBushels,
                  dest: haulDest,
                }
              : {}),
            effect: effectNote,
            ...(baleLotId === null ? {} : { baleLotId }),
            ...(tileInstalled
              ? { tileInstalled: true, tileWaterloggingRelief: tileRelief }
              : {}),
            fuelCents: 0,
            wearHours: 0,
            machineId: null,
            booking: {
              crewDays,
              quotedRateCents: booking.booking.quotedRateCents,
            },
          },
        };
      },
    },
  },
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
        if (penaltyCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: penaltyCents },
          };
        }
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
export const hireContractorToolEntry = machineryToolEntries.find(
  (entry) => entry.tool.name === 'hire_contractor',
) as OrderedToolDefinition;
