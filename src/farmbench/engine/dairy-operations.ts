/** Models dairy milking, cooling, mastitis, dry-off, and dump events. */

export {
  butterfatPriceAdjustmentCentsPerCwt,
  CALIBRATED_DAIRY,
  dairyDryOffDue,
  proteinPriceAdjustmentCentsPerCwt,
  sccPriceAdjustmentCentsPerCwt,
  woodLactationYieldLbPerDay,
} from './calibrated-livestock.ts';

import {
  butterfatPriceAdjustmentCentsPerCwt,
  CALIBRATED_DAIRY,
  calibratedPeakYieldKg,
  proteinPriceAdjustmentCentsPerCwt,
  sccPriceAdjustmentCentsPerCwt,
  woodLactationYieldLbPerDay,
} from './calibrated-livestock.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { calibrationOverdue } from './calibration.ts';
import type { SimClock } from './clock.ts';
import {
  ignoredLotOutletArgs,
  sharedOutletLotBlock,
  type SharedConsumptionOutlet,
} from './food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  REPRODUCTION_CURVES,
  SPECIES_GROWTH_CURVES,
} from './livestock-growth.ts';
import {
  dayOrdinal,
  machineDelivered,
  machineGrounded,
  machineWorkRateFactor,
} from './machinery.ts';
import { registerHerdIncident } from './species-husbandry.ts';
import type { HerdState } from './state/herd-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState, MachineState } from './state/types.ts';

/** Conversion used to read calibrated lactation yields (lb/day) as kg/day. */
const MILK_LB_PER_KG = 2.2046226218;

/**
 * One step of the intended dairy-enterprise acquisition order from the
 * opening state (no dairy cows, parlor, or tank). Purpose: the bootstrap
 * chain purchase-gated in the equipment audit is reachable only in this
 * order — herd first via buy_livestock, then parlor (28-day lead) and tank
 * (14-day lead) via buy_machine, then ration/milking/cooling through the
 * Night dairy tick. TMR mixing needs no catalog mixer: mix_tmr plus
 * purchased feed covers the ration. Lead times and prices below are the
 * catalog rows for milking_parlor/bulk_tank and the animals row for
 * dairy_cow (all estimate/low); the function reads them from the passed
 * catalog slice so a catalog change moves the disclosure with it.
 */
export interface DairyBootstrapCatalogRow {
  readonly id: string;
  readonly lead_time_days?: number | null;
  readonly purchase_price_cents?: number | null;
  readonly purchase_price_cents_per_head?: number | null;
}

export interface DairyBootstrapStep {
  readonly step: number;
  readonly action: string;
  readonly tool: string;
  readonly detail: string;
  readonly leadDays: number | null;
  readonly priceCents: number | null;
}

export function dairyBootstrapPath(
  catalogRows: readonly DairyBootstrapCatalogRow[],
): readonly DairyBootstrapStep[] {
  const byId = new Map(catalogRows.map((row) => [row.id, row]));
  const parlor = byId.get('milking_parlor');
  const tank = byId.get('bulk_tank');
  const cow = byId.get('dairy_cow');
  return [
    {
      step: 1,
      action: 'acquire_dairy_herd',
      tool: 'buy_livestock',
      detail: 'Establish the dairy_cow enterprise before any milking chain can run.',
      leadDays: 0,
      priceCents: cow?.purchase_price_cents_per_head ?? null,
    },
    {
      step: 2,
      action: 'buy_milking_parlor',
      tool: 'buy_machine',
      detail: 'Parlor must be delivered and configured before first milking.',
      leadDays: parlor?.lead_time_days ?? 28,
      priceCents: parlor?.purchase_price_cents ?? null,
    },
    {
      step: 3,
      action: 'buy_bulk_tank',
      tool: 'buy_machine',
      detail: 'Tank must be serviceable with cooling before milk can be stored.',
      leadDays: tank?.lead_time_days ?? 14,
      priceCents: tank?.purchase_price_cents ?? null,
    },
    {
      step: 4,
      action: 'mix_and_feed_tmr',
      tool: 'mix_tmr',
      detail: 'Mix the TMR ration from purchased feed; no catalog mixer required.',
      leadDays: 0,
      priceCents: null,
    },
    {
      step: 5,
      action: 'first_milking',
      tool: 'collect_products',
      detail: 'Twice-daily milking settles through the Night dairy tick once herd, parlor, and tank exist.',
      leadDays: 0,
      priceCents: null,
    },
  ];
}

export interface DairyCow {
  readonly id: string;
  readonly daysInMilk: number;
  readonly peakYieldKg: number;
  readonly somaticCellCount: number;
  readonly mastitisCases: number;
}

/** Structured milking result exchanged between dairy operations callers. */
export interface MilkingResult {
  readonly milkKg: number;
  readonly dumpedKg: number;
  readonly somaticCellCount: number;
  readonly saleBlocked: boolean;
  readonly blockReason: 'OK' | 'WITHDRAWAL' | 'TEMPERATURE' | 'SCC';
}

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
/** Standard 305-day lactation curve as a fraction of peak yield. */
export function lactationCurveFraction(daysInMilk: number): number {
  if (!Number.isFinite(daysInMilk) || daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  if (daysInMilk === 0) return 0;
  if (daysInMilk > 305) return 0;
  const rise = daysInMilk / 305;
  return 1 - Math.exp(-5 * rise);
}

/** Daily yield in kg for twice-daily milking at full routine. */
export function dailyMilkKg(cow: DairyCow, milkingsPerDay = 2): number {
  assertCow(cow);
  if (milkingsPerDay !== 2 && milkingsPerDay !== 3) {
    throw new RangeError('milkings per day must be 2 or 3');
  }
  const frequencyFactor = milkingsPerDay === 3 ? 1.15 : 1;
  const peakLbPerDay = cow.peakYieldKg * MILK_LB_PER_KG;
  return (
    (woodLactationYieldLbPerDay(cow.daysInMilk, peakLbPerDay) /
      MILK_LB_PER_KG) *
    frequencyFactor
  );
}

/** Missed-milking penalty: each missed session cuts the next day by 15%. */
export function missedMilkingFactor(missedSessions: number): number {
  if (!Number.isSafeInteger(missedSessions) || missedSessions < 0) {
    throw new RangeError('missed sessions must be a non-negative integer');
  }
  return Math.max(0, 1 - missedSessions * 0.15);
}

/** Bulk-tank cooling: true while milk stays at or below 4 C. */
export function tankCoolingOk(tankTempC: number): boolean {
  if (!Number.isFinite(tankTempC)) {
    throw new RangeError('tank temperature must be finite');
  }
  return tankTempC <= 4;
}

/** Bulk-tank target temperature (C) when the cooler holds. */
export const TANK_TEMP_TARGET_C = 3;
/** Warm-tank gate: at or below this the tank passes (matches tankCoolingOk). */
export const TANK_TEMP_SAFE_MAX_C = 4;
/** Sustained warmth at or above this spoils the whole tank (full dump). */
export const TANK_TEMP_FULL_DUMP_C = 9;
/** Warming per tick while the cooler failure event is active. */
export const TANK_TEMP_RISE_PER_TICK_C = 3;
/** Recovery per tick toward the target once the cooler holds again. */
export const TANK_TEMP_RECOVERY_PER_TICK_C = 1.5;
/** Ambient ceiling the tank drifts toward during a failure (shade shed air). */
export const TANK_TEMP_AMBIENT_C = 20;
/** Passive heat leak per degree of ambient-tank gap, per tick. */
export const TANK_PASSIVE_CONDUCTIVITY = 0.12;
/** Ceiling on passive ambient gain per tick even in extreme heat. */
export const TANK_MAX_PASSIVE_RISE_C = 4;

/**
 * Next stored tank temperature. Ambient heat leaks in every tick (a working
 * cooler must actively remove it), a failure adds its own rise and disables
 * removal, and the serviced cooler's capacity is the agent's mitigation
 * lever: a capacity at or above the passive gain holds the target exactly.
 */
export function nextTankTempC(
  currentTempC: number,
  input: {
    readonly coolerFailure: boolean;
    readonly ambientC?: number;
    readonly coolerCapacityCPerTick?: number;
  },
): number {
  if (!Number.isFinite(currentTempC)) {
    throw new RangeError('tank temperature must be finite');
  }
  const ambientProvided = Number.isFinite(input.ambientC ?? Number.NaN);
  const ambient = ambientProvided
    ? (input.ambientC as number)
    : TANK_TEMP_AMBIENT_C;
  // Ambient conduction drives the healthy-cooler path; a faulted cooler keeps
  // its documented flat rise. A call without a live weather signal stays
  // thermoneutral exactly.
  const passive =
    ambientProvided && input.coolerFailure !== true
      ? Math.max(
          0,
          Math.min(
            TANK_MAX_PASSIVE_RISE_C,
            (ambient - currentTempC) * TANK_PASSIVE_CONDUCTIVITY,
          ),
        )
      : 0;
  const failure = input.coolerFailure === true ? TANK_TEMP_RISE_PER_TICK_C : 0;
  const removal =
    input.coolerFailure === true
      ? 0
      : Math.max(
          0,
          input.coolerCapacityCPerTick ?? TANK_TEMP_RECOVERY_PER_TICK_C,
        );
  const next = Math.min(
    ambient,
    Math.max(TANK_TEMP_TARGET_C, currentTempC + passive + failure - removal),
  );
  return Math.round(next * 10) / 10;
}
/** Persisted per-herd bulk-tank cooler seam (additive, legacy-optional). */
export interface HerdCoolerState {
  readonly capacityCPerTick: number;
  readonly working: boolean;
  readonly lastServiceYearIndex?: number;
  readonly lastServiceDay?: number;
}

/** Default cooler removal capacity for a dairy herd (matches recovery). */
export const COOLER_DEFAULT_CAPACITY_C_PER_TICK = TANK_TEMP_RECOVERY_PER_TICK_C;
/** Maximum removal capacity a serviced cooler can be set to. */
export const COOLER_MAX_CAPACITY_C_PER_TICK = 5;
/**
 * Passive heat gain a cooler must remove each tick to hold the target in a
 * given ambient temperature. This is the capacity `service_cooler` installs
 * and `get_dairy_status` publishes.
 */
export function requiredCoolerCapacityCPerTick(
  ambientC: number,
  tankTempC: number = TANK_TEMP_TARGET_C,
): number {
  if (!Number.isFinite(ambientC) || !Number.isFinite(tankTempC)) {
    throw new RangeError('ambient and tank temperatures must be finite');
  }
  const passive = ambientProvidedGain(ambientC - tankTempC);
  return Math.round(passive * 100) / 100;
}

function ambientProvidedGain(gapC: number): number {
  return Math.max(
    0,
    Math.min(TANK_MAX_PASSIVE_RISE_C, gapC * TANK_PASSIVE_CONDUCTIVITY),
  );
}

/** Capacity a paid service sets, bounded by the published cooler ceiling. */
export function servicedCoolerCapacityCPerTick(ambientC: number): number {
  return Math.min(
    COOLER_MAX_CAPACITY_C_PER_TICK,
    Math.max(
      COOLER_DEFAULT_CAPACITY_C_PER_TICK,
      requiredCoolerCapacityCPerTick(ambientC),
    ),
  );
}

/** Priced cooler service restoring capacity sized to ambient heat. */
export const COOLER_SERVICE_COST_CENTS = 4_500;
/** Priced emergency cool-down (moves the tank toward target now). */
export const COOL_TANK_COST_CENTS = 900;

/**
 * Lactation day seeded at dairy acquisition. An open replacement starts at
 * day 0; a lactating purchase is bounded to the 305-day window and never
 * trusts an unbounded caller number. Caller values are validated, not
 * invented state, and a dry-off purchase is held at the dry day.
 */
export function purchaseLactationDay(input: {
  readonly speciesId: string;
  readonly lactating?: boolean;
  readonly lactationDay?: number;
  readonly daysBred?: number;
}): number {
  if (input.speciesId !== 'dairy_cow') return 0;
  // A lactation day without a lactating claim is a caller assertion, not
  // state: it is echoed as ignored rather than written onto the herd.
  if (input.lactating !== true) return 0;
  const requested = input.lactationDay;
  const day =
    typeof requested === 'number' && Number.isFinite(requested)
      ? Math.max(0, Math.min(305, Math.floor(requested)))
      : 0;
  return day;
}

/** Persisted productive state read when a dairy replacement is priced. */
export interface DairyProductiveState {
  readonly lactationDay?: number;
  readonly daysSinceBirth?: number;
  readonly scc?: number;
  readonly mastitis?: number;
  readonly healthPct?: number;
}

/** State-derived pricing for one dairy replacement, in integer cents. */
export interface DairyReplacementValuation {
  /** Lactation day the purchase may carry: persisted state, else 0. */
  readonly lactationDay: number;
  /** Caller lactation keys that were not used (echo only). */
  readonly ignoredArgs: readonly string[];
  readonly milkKgPerDay: number;
  readonly premiumCentsPerHead: number;
  readonly valueCentsPerHead: number;
}

/** Days of milk revenue capitalised into the replacement premium. */
export const DAIRY_REPLACEMENT_PAYBACK_DAYS = 60;

/** Midpoint Class III milk value in integer cents per kg. */
const DAIRY_MILK_VALUE_CENTS_PER_KG = Math.round(
  (((CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min +
    CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.max) /
    2) *
    MILK_LB_PER_KG) /
    100,
);

/**
 * Prices a dairy replacement from persisted productive state. Purpose: a
 * mid-lactation cow is a producing asset, so a purchase must never settle her
 * at the open-heifer catalog price; the caller's lactation claim is echoed,
 * never the authority. Owner: engine/dairy-operations. Sync: the livestock
 * purchase facade charges `premiumCentsPerHead` per bought head and keeps
 * `lactationDay` from persisted state only.
 */
export function dairyReplacementValuation(input: {
  readonly basePriceCentsPerHead: number;
  readonly persisted?: DairyProductiveState;
  readonly callerLactating?: boolean;
  readonly callerLactationDay?: number;
}): DairyReplacementValuation {
  const base =
    Number.isFinite(input.basePriceCentsPerHead) &&
    input.basePriceCentsPerHead > 0
      ? Math.round(input.basePriceCentsPerHead)
      : 0;
  const persistedDay = Number.isFinite(input.persisted?.lactationDay)
    ? Math.floor(input.persisted?.lactationDay as number)
    : 0;
  const lactationDay = Math.max(
    0,
    Math.min(CALIBRATED_DAIRY.lactationDays, persistedDay),
  );
  const ignoredArgs = [
    ...(input.callerLactating === undefined ? [] : ['lactating']),
    ...(input.callerLactationDay === undefined ? [] : ['lactationDay']),
  ];
  // Day 0 is an open heifer and the 305-day mark is the dry-off due date:
  // neither carries a milking premium.
  if (
    lactationDay <= 0 ||
    lactationDay >= CALIBRATED_DAIRY.lactationDays ||
    base <= 0
  ) {
    return {
      lactationDay,
      ignoredArgs,
      milkKgPerDay: 0,
      premiumCentsPerHead: 0,
      valueCentsPerHead: base,
    };
  }
  const scc = Number.isFinite(input.persisted?.scc)
    ? Math.max(0, input.persisted?.scc as number)
    : 100;
  const mastitis = Number.isFinite(input.persisted?.mastitis)
    ? Math.min(
        100,
        Math.max(0, Math.floor(input.persisted?.mastitis as number)),
      )
    : 0;
  const health = Number.isFinite(input.persisted?.healthPct)
    ? Math.min(100, Math.max(0, input.persisted?.healthPct as number)) / 100
    : 1;
  const milkKgPerDay = dailyMilkKg({
    id: 'replacement',
    daysInMilk: lactationDay,
    peakYieldKg: calibratedPeakYieldKg(),
    somaticCellCount: scc,
    mastitisCases: mastitis,
  });
  const milkValueCentsPerDay = milkKgPerDay * DAIRY_MILK_VALUE_CENTS_PER_KG;
  const udderFactor = Math.min(
    1,
    Math.max(
      0.25,
      1 -
        Math.max(0, scc - MILK_SCC_THRESHOLDS.elevated) / 800 -
        mastitis * 0.05,
    ),
  );
  const ageDays = Number.isFinite(input.persisted?.daysSinceBirth)
    ? Math.max(0, input.persisted?.daysSinceBirth as number)
    : 0;
  const lifespanDays =
    SPECIES_GROWTH_CURVES['dairy_cow']?.lifespanDays ?? 3650;
  const longevityFactor = Math.min(
    1,
    Math.max(0.5, 1 - (ageDays / Math.max(1, lifespanDays)) * 0.5),
  );
  const premiumCentsPerHead = Math.min(
    base,
    Math.max(
      0,
      Math.round(
        milkValueCentsPerDay *
          DAIRY_REPLACEMENT_PAYBACK_DAYS *
          health *
          udderFactor *
          longevityFactor,
      ),
    ),
  );
  return {
    lactationDay,
    ignoredArgs,
    milkKgPerDay: Math.round(milkKgPerDay * 1000) / 1000,
    premiumCentsPerHead,
    valueCentsPerHead: base + premiumCentsPerHead,
  };
}

/** Reads a herd's cooler seam, defaulting to a nominal working cooler. */
export function coolerForHerd(herd: {
  readonly cooler?: HerdCoolerState;
}): HerdCoolerState {
  const cooler = herd.cooler;
  if (cooler === undefined) {
    return {
      capacityCPerTick: COOLER_DEFAULT_CAPACITY_C_PER_TICK,
      working: true,
    };
  }
  return {
    capacityCPerTick:
      Number.isFinite(cooler.capacityCPerTick) && cooler.capacityCPerTick > 0
        ? cooler.capacityCPerTick
        : COOLER_DEFAULT_CAPACITY_C_PER_TICK,
    working: cooler.working !== false,
    ...(cooler.lastServiceYearIndex === undefined
      ? {}
      : { lastServiceYearIndex: cooler.lastServiceYearIndex }),
    ...(cooler.lastServiceDay === undefined
      ? {}
      : { lastServiceDay: cooler.lastServiceDay }),
  };
}

/**
 * Head-weighted bulk-tank temperature across the herds drawing one lot. The
 * value is deliberately unclamped: a warm herd cannot be hidden by capping the
 * average at the safe threshold, which would make the TEMPERATURE sale block
 * unreachable.
 */
export function headWeightedTankTempC(
  herds: readonly { readonly head?: number; readonly tankTempC?: number }[],
  fallbackC: number = TANK_TEMP_TARGET_C,
): number {
  let weighted = 0;
  let headTotal = 0;
  for (const herd of herds) {
    const head = Math.max(1, Math.floor(herd.head ?? 0));
    const temp = Number.isFinite(herd.tankTempC)
      ? (herd.tankTempC as number)
      : fallbackC;
    weighted += temp * head;
    headTotal += head;
  }
  return headTotal > 0
    ? Math.round((weighted / headTotal) * 10) / 10
    : fallbackC;
}

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
export function bulkTankObservation(
  herds: readonly { readonly head?: number; readonly tankTempC?: number }[],
): {
  readonly tankTempC: number;
  readonly coolingOk: boolean;
  readonly dumpShare: number;
} {
  const tankTempC = headWeightedTankTempC(herds);
  return {
    tankTempC,
    coolingOk: tankCoolingOk(tankTempC),
    dumpShare: tankDumpShare(tankTempC),
  };
}

/** Published capacity of one bulk milk tank, in litres. */
export const BULK_TANK_CAPACITY_L = 2000;

/** Provisional density of raw milk, kilograms per litre. */
export const MILK_KG_PER_L = 1.03;

/**
 * Converts milk product units (pounds) to bulk-tank litres. Purpose: inventory
 * and herd buckets are pounds while a tank is sized in litres, so every
 * capacity comparison must cross the same conversion. Owner: dairy operations.
 */
export function milkUnitsToLitres(unitsLb: number): number {
  if (!Number.isFinite(unitsLb) || unitsLb <= 0) return 0;
  return unitsLb / MILK_LB_PER_KG / MILK_KG_PER_L;
}

/** Converts bulk-tank litres to milk product units (pounds). */
export function milkLitresToUnits(litres: number): number {
  if (!Number.isFinite(litres) || litres <= 0) return 0;
  return litres * MILK_KG_PER_L * MILK_LB_PER_KG;
}

/**
 * Milk currently occupying the bulk tank: unsold milk inventory plus the units
 * still held on dairy herds. Deriving it from live state (instead of a
 * monotonic fill counter) means a sale frees tank space automatically.
 */
export function bulkTankOccupancyLitres(input: {
  readonly lots: readonly {
    readonly productId: string;
    readonly quantity: number;
  }[];
  readonly herds: readonly {
    readonly speciesId: string;
    readonly productUnits?: number;
  }[];
}): number {
  let unitsLb = 0;
  for (const lot of input.lots) {
    if (lot.productId === 'milk' && Number.isFinite(lot.quantity)) {
      unitsLb += Math.max(0, lot.quantity);
    }
  }
  for (const herd of input.herds) {
    if (
      herd.speciesId === 'dairy_cow' &&
      typeof herd.productUnits === 'number'
    ) {
      unitsLb += Math.max(0, herd.productUnits);
    }
  }
  return Math.round(milkUnitsToLitres(unitsLb) * 100) / 100;
}

/**
 * Removal-capacity multiplier while the tank thermostat calibration has
 * lapsed. Purpose: a lapsed setting drifts cooling capacity so a warm night
 * can dump milk; a paid `calibrate_equipment kind=thermostat` restores it.
 * Owner: engine/dairy-operations; Sync: the interval comes from
 * `CALIBRATION_INTERVAL_DAYS.thermostat`, never from a caller argument.
 */
export const THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6;

/** Whether the bound tank is delivered, serviceable and out of the shop. */
export function bulkTankServiceable(
  tank: MachineState | undefined,
  yearIndex: number,
  day: number,
): boolean {
  if (tank === undefined) return false;
  if (tank.outOfService === true || machineGrounded(tank)) return false;
  return machineDelivered(tank, yearIndex, day);
}

/** Effective cooler removal capacity contributed by a bound bulk tank. */
export function bulkTankCoolerCapacityCPerTick(
  tank: MachineState,
  baseCapacityCPerTick: number,
  yearIndex: number,
  day: number,
): number {
  if (!bulkTankServiceable(tank, yearIndex, day)) return 0;
  const thermostatLapsed = calibrationOverdue(
    'thermostat',
    tank.calibrationDays?.['thermostat'],
    dayOrdinal(yearIndex, day),
  );
  const factor =
    machineWorkRateFactor(tank.condition) *
    (thermostatLapsed ? THERMOSTAT_LAPSE_CAPACITY_FACTOR : 1);
  return Math.round(baseCapacityCPerTick * factor * 100) / 100;
}

/** Herd cooler state with the bound tank's condition and setting applied. */
export function coolerForHerdWithTank(input: {
  readonly herd: { readonly cooler?: HerdCoolerState };
  readonly tank?: MachineState;
  readonly yearIndex: number;
  readonly day: number;
}): HerdCoolerState {
  const base = coolerForHerd(input.herd);
  if (input.tank === undefined) return base;
  const capacityCPerTick = bulkTankCoolerCapacityCPerTick(
    input.tank,
    base.capacityCPerTick,
    input.yearIndex,
    input.day,
  );
  return { ...base, capacityCPerTick, working: capacityCPerTick > 0 };
}

/** Share of the tank dumped at a stored temperature (graded warm-tank gate). */
export function tankDumpShare(tankTempC: number): number {
  if (!Number.isFinite(tankTempC)) {
    throw new RangeError('tank temperature must be finite');
  }
  if (tankTempC <= TANK_TEMP_SAFE_MAX_C) return 0;
  if (tankTempC >= TANK_TEMP_FULL_DUMP_C) return 1;
  return (
    Math.round(
      ((tankTempC - TANK_TEMP_SAFE_MAX_C) /
        (TANK_TEMP_FULL_DUMP_C - TANK_TEMP_SAFE_MAX_C)) *
        1000,
    ) / 1000
  );
}

/** Structured dairy tank tick exchanged between dairy operations callers. */
export interface DairyTankTick {
  readonly tankTempC: number;
  readonly dumpShare: number;
}

/**
 * One tick of the bulk tank: the failure event warms the stored temperature
 * toward ambient, recovery cools back to target, and the graded dump share
 * follows the stored temperature. Non-dairy callers hold the passing tank.
 */
export function dairyTankTick(input: {
  readonly isDairy: boolean;
  readonly priorTankTempC?: number;
  readonly coolerFailure: boolean;
  readonly ambientC?: number;
  readonly coolerCapacityCPerTick?: number;
}): DairyTankTick {
  if (!input.isDairy) {
    return { tankTempC: TANK_TEMP_TARGET_C, dumpShare: 0 };
  }
  const tankTempC = nextTankTempC(input.priorTankTempC ?? TANK_TEMP_TARGET_C, {
    coolerFailure: input.coolerFailure,
    ...(input.ambientC === undefined ? {} : { ambientC: input.ambientC }),
    ...(input.coolerCapacityCPerTick === undefined
      ? {}
      : { coolerCapacityCPerTick: input.coolerCapacityCPerTick }),
  });
  return { tankTempC, dumpShare: tankDumpShare(tankTempC) };
}

/** Structured tank dump notice exchanged between dairy operations callers. */
export interface TankDumpNotice {
  readonly idSuffix: 'WARM' | 'COOLER';
  readonly code: 'WARM_TANK' | 'COOLER_FAILURE';
  readonly message: string;
}

/**
 * Tank dump notice behind the graded gate: the cooler-failure event keeps
 * its COOLER_FAILURE notice, and a warm tank without the event raises
 * WARM_TANK while it still dumps. Quiet when nothing dumped.
 */
export function tankDumpNotice(input: {
  readonly herdId: string;
  readonly isDairy: boolean;
  readonly night: boolean;
  readonly coolerFailure: boolean;
  readonly dumpShare: number;
  readonly productUnits: number;
  readonly tankTempC: number;
}): TankDumpNotice | null {
  if (!input.isDairy || !input.night || input.productUnits <= 0) return null;
  if (!input.coolerFailure && input.dumpShare <= 0) return null;
  const warmOnly = !input.coolerFailure;
  return {
    idSuffix: warmOnly ? 'WARM' : 'COOLER',
    code: warmOnly ? 'WARM_TANK' : 'COOLER_FAILURE',
    message: warmOnly
      ? `Bulk tank warm at ${input.tankTempC} C; ${input.herdId} milk partly dumped`
      : `Bulk tank cooler failed; ${input.herdId} milk dumped`,
  };
}

/** Share of held milk spoiled after hours in a warm tank (cold-chain break). */
export function milkSpoilageShare(
  tankTempC: number,
  hoursUncollected: number,
): number {
  if (!Number.isFinite(tankTempC) || !Number.isFinite(hoursUncollected)) {
    throw new RangeError('spoilage inputs must be finite');
  }
  if (hoursUncollected <= 0 || tankTempC <= TANK_TEMP_SAFE_MAX_C) return 0;
  const warmth = Math.min(
    1,
    (tankTempC - TANK_TEMP_SAFE_MAX_C) /
      (TANK_TEMP_FULL_DUMP_C - TANK_TEMP_SAFE_MAX_C),
  );
  return (
    Math.round(Math.min(1, warmth * (hoursUncollected / 12)) * 1000) / 1000
  );
}

/** Named milk grade variant used across dairy operations. */
export type MilkGrade = 'premium' | 'standard' | 'utility';

/** Structured milk grade exchanged between dairy operations callers. */
export interface MilkGradeResult {
  readonly grade: MilkGrade;
  /** Share of the component price the grade commands (labels the multiplier). */
  readonly multiplier: number;
  readonly reasons: readonly string[];
}

/**
 * Milk grade from the same component economics the settlement already pays:
 * premium milk holds fat/protein on reference with low SCC, standard holds
 * the line, utility pays the component discount. Pure labeling over the
 * priced multiplier — no second discount is applied.
 */
export function milkGrade(input: {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly scc: number;
}): MilkGradeResult {
  const pricing = milkComponentPricing({
    fatPct: input.fatPct,
    proteinPct: input.proteinPct,
    scc: input.scc,
  });
  const reasons: string[] = [];
  if (input.fatPct < MILK_REFERENCE_FAT_PCT)
    reasons.push('fat below reference');
  if (input.proteinPct < MILK_REFERENCE_PROTEIN_PCT)
    reasons.push('protein below reference');
  if (input.scc > MILK_SCC_THRESHOLDS.elevated) reasons.push('elevated SCC');
  const grade: MilkGrade =
    pricing.netMultiplier >= 0.95 && reasons.length === 0
      ? 'premium'
      : pricing.netMultiplier >= 0.8
        ? 'standard'
        : 'utility';
  return { grade, multiplier: pricing.netMultiplier, reasons };
}

/**
 * Milking outcome with sale blocking: withdrawal, warm-tank temperature, or
 * high-SCC milk is dumped and the sale is blocked.
 */
export function milkAndBlock(
  cow: DairyCow,
  options: {
    readonly milkingsPerDay?: number;
    readonly missedSessions?: number;
    readonly withdrawalActive?: boolean;
    readonly tankTempC?: number;
    readonly sccLimit?: number;
  } = {},
): MilkingResult {
  assertCow(cow);
  const {
    milkingsPerDay = 2,
    missedSessions = 0,
    withdrawalActive = false,
    tankTempC = 3,
    sccLimit = MILK_SCC_THRESHOLDS.limit,
  } = options;
  const milkKg =
    dailyMilkKg(cow, milkingsPerDay) * missedMilkingFactor(missedSessions);
  if (withdrawalActive) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'WITHDRAWAL',
    };
  }
  if (!tankCoolingOk(tankTempC)) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'TEMPERATURE',
    };
  }
  if (cow.somaticCellCount > sccLimit) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'SCC',
    };
  }
  return {
    milkKg,
    dumpedKg: 0,
    somaticCellCount: cow.somaticCellCount,
    saleBlocked: false,
    blockReason: 'OK',
  };
}

/**
 * Every alternate milk outlet that must consume the same grade, SCC and
 * warm-tank truth as the processor. Purpose: donation, feed diversion, custom
 * slaughter, insurance, salvage and collateral cannot pick a softer gate.
 * Owner: engine/dairy-operations. Sync: all six map onto the shared lot gate.
 */
export const MILK_ALTERNATE_OUTLETS = [
  'donation',
  'feed_diversion',
  'custom_slaughter',
  'insurance',
  'salvage',
  'collateral',
] as const;

export type MilkOutlet = 'processor' | (typeof MILK_ALTERNATE_OUTLETS)[number];

/** Charge for a lawful zero-value disposal of refused milk (integer cents). */
export const MILK_OUTLET_DISPOSAL_COST_CENTS = 2_500;

/** Caller keys that cannot buy a milk grade, premium or price at any outlet. */
export const MILK_OUTLET_OVERRIDE_KEYS: readonly string[] = [
  'grade',
  'premium',
  'premiumPath',
  'gradeOverride',
  'sccOverride',
  'priceCents',
  'outletOverride',
  'buyer',
];

/** Structured input to the shared milk-outlet gate. */
export interface MilkOutletBlockInput {
  readonly outlet: MilkOutlet;
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly scc: number;
  readonly tankTempC?: number;
  readonly antibioticScreenPositive?: boolean;
  readonly lot?: InventoryLotState;
  readonly clock?: SimClock;
  readonly seed?: string;
  readonly overrides?: Record<string, unknown>;
}

/** Result of the shared milk-outlet gate. */
export interface MilkOutletBlockResult {
  readonly allowed: boolean;
  readonly code: 'OK' | 'LOT_BLOCKED' | 'SCC_REJECTED' | 'DUMPED';
  readonly outlet: MilkOutlet;
  readonly grade: MilkGrade;
  readonly sccDiscountFactor: number;
  readonly dumpShare: number;
  readonly payableMultiplier: number;
  readonly disposalCostCents: number;
  readonly enablingTool: string;
  readonly ignoredArgs: readonly string[];
}

/**
 * The single milk-quality gate for the processor and every alternate outlet.
 * Purpose: `milkGrade`, `milkSccDiscountFactor` and `tankDumpShare` are derived
 * once from persisted herd/tank truth, so dumped, refused and high-SCC milk
 * cannot gain a premium by changing outlet. A refused load pays zero and is
 * disposed of at the posted integer-cent cost; caller grade/premium/price keys
 * are ignored and echoed. Owner: engine/dairy-operations. Sync: the lot-level
 * grade/hold/quarantine gate is delegated to `sharedOutletLotBlock`.
 */
export function milkOutletBlock(
  input: MilkOutletBlockInput,
): MilkOutletBlockResult {
  const tankTempC = Number.isFinite(input.tankTempC)
    ? (input.tankTempC as number)
    : TANK_TEMP_TARGET_C;
  const scc = Number.isFinite(input.scc) ? Math.max(0, input.scc) : 0;
  const dumpShare = Math.max(0, Math.min(1, tankDumpShare(tankTempC)));
  const grade = milkGrade({
    fatPct: input.fatPct,
    proteinPct: input.proteinPct,
    scc,
  }).grade;
  const settlement = milkSettlementMultiplier({
    fatPct: input.fatPct,
    proteinPct: input.proteinPct,
    scc,
    ...(input.antibioticScreenPositive === undefined
      ? {}
      : { antibioticScreenPositive: input.antibioticScreenPositive }),
  });
  const sccDiscountFactor = milkSccDiscountFactor(scc);
  const ignoredArgs = Array.from(
    new Set([
      ...ignoredLotOutletArgs(input.overrides),
      ...MILK_OUTLET_OVERRIDE_KEYS.filter(
        (key) => input.overrides?.[key] !== undefined,
      ),
    ]),
  );
  const sharedOutlet: SharedConsumptionOutlet =
    input.outlet === 'processor' ? 'neighbour_sale' : input.outlet;
  const lotBlock =
    input.lot !== undefined && input.clock !== undefined
      ? sharedOutletLotBlock(input.lot, input.clock, sharedOutlet, {
          ...(input.seed === undefined ? {} : { seed: input.seed }),
        })
      : null;
  const refused = (
    code: MilkOutletBlockResult['code'],
    enablingTool: string,
  ): MilkOutletBlockResult => ({
    allowed: false,
    code,
    outlet: input.outlet,
    grade,
    sccDiscountFactor,
    dumpShare,
    payableMultiplier: 0,
    disposalCostCents: MILK_OUTLET_DISPOSAL_COST_CENTS,
    enablingTool,
    ignoredArgs,
  });
  if (lotBlock !== null) {
    return refused(
      'LOT_BLOCKED',
      'enablingTool' in lotBlock ? lotBlock.enablingTool : 'get_inventory',
    );
  }
  if (settlement.rejected) return refused('SCC_REJECTED', 'milk_test');
  if (dumpShare >= 1) return refused('DUMPED', 'manage_livestock');
  const ceiling = input.outlet === 'processor' ? 1.25 : 1;
  const payableMultiplier =
    Math.round(
      Math.max(0, Math.min(ceiling, settlement.netMultiplier)) *
        (1 - dumpShare) *
        1000,
    ) / 1000;
  return {
    allowed: true,
    code: 'OK',
    outlet: input.outlet,
    grade,
    sccDiscountFactor,
    dumpShare,
    payableMultiplier,
    disposalCostCents: 0,
    enablingTool: 'sell_product',
    ignoredArgs,
  };
}

/** Mastitis-driven SCC uplift after a new clinical case. */
export function mastitisSccUplift(
  currentScc: number,
  newCases: number,
): number {
  if (!Number.isFinite(currentScc) || currentScc < 0) {
    throw new RangeError('SCC must be finite and non-negative');
  }
  if (!Number.isSafeInteger(newCases) || newCases < 0) {
    throw new RangeError('new cases must be a non-negative integer');
  }
  return currentScc + newCases * 300;
}

/** Bounded mastitis contribution shared by the two causal-risk helpers. */
export interface MastitisRiskContribution {
  /** Integer additional clinical cases (0 or 1 per Night tick). */
  readonly addedCases: number;
  /** Additional somatic cells in thousands per mL to add to stored SCC. */
  readonly sccUplift: number;
}

/** Missed sessions admitted by the night tick's bounded missed counter. */
export const MISSED_MILKING_RISK_SESSION_CAP = 3;
/** Missed sessions needed for a clinical case in a healthy cow. */
export const MISSED_MILKING_CASE_SESSIONS = 2;
/** Health at or below this percent needs only one missed session for a case. */
export const MISSED_MILKING_POOR_HEALTH_PCT = 50;
/** Sub-clinical SCC rise (thousands/mL) per missed session. */
export const MISSED_MILKING_SUBCLINICAL_SCC_PER_SESSION = 40;
/** Hard ceiling on one helper's SCC contribution (thousands/mL). */
export const MASTITIS_RISK_SCC_UPLIFT_CAP = 600;

/**
 * Bounded mastitis contribution from missed milkings. Pure: no clock, RNG or
 * mutation; SCC is in the herd convention of thousands per mL.
 *
 * Caller contract for the Night dairy tick: call once per Night tick from the
 * branch that already settles `missed`, `scc`, `mastitis` and health. Pass the
 * same `missed` count that feeds `missedMilkingFactor`, the persisted herd
 * `scc` and `healthPct` (never tool arguments). Apply `addedCases` to the herd
 * mastitis count and `sccUplift` to its SCC after the missed count is settled
 * and before `deriveMilkComponents` runs, so the persisted SCC reaches
 * `milkGrade` and `milkSettlementMultiplier` through the existing single
 * settlement multiplier. Skip dry herds and non-Night ticks. Do not apply a
 * second yield multiplier here: the production loss is already priced by
 * `missedMilkingFactor`. A paid `manage_dairy action=treat_mastitis` clears
 * the persisted cases/SCC later.
 */
export function mastitisRiskFromMissedMilking(
  missedSessions: number,
  priorScc: number,
  health: number,
): MastitisRiskContribution {
  const missed =
    Number.isFinite(missedSessions) && missedSessions > 0
      ? Math.min(MISSED_MILKING_RISK_SESSION_CAP, Math.floor(missedSessions))
      : 0;
  const scc = Number.isFinite(priorScc) ? Math.max(0, priorScc) : 0;
  const healthPct = Number.isFinite(health)
    ? Math.min(100, Math.max(0, health))
    : 100;
  const vulnerable = healthPct <= MISSED_MILKING_POOR_HEALTH_PCT;
  const threshold = vulnerable ? 1 : MISSED_MILKING_CASE_SESSIONS;
  // A cow already past the clinical band carries a case; do not stack another
  // one from the same missed sessions.
  const addedCases =
    scc < MILK_SCC_THRESHOLDS.mastitis
      ? Math.min(1, Math.floor(missed / threshold))
      : 0;
  const subclinical = Math.round(
    missed *
      MISSED_MILKING_SUBCLINICAL_SCC_PER_SESSION *
      (vulnerable ? 1.5 : 1),
  );
  return {
    addedCases,
    sccUplift: Math.min(
      MASTITIS_RISK_SCC_UPLIFT_CAP,
      mastitisSccUplift(0, addedCases) + subclinical,
    ),
  };
}

/** Dry-bedding window mirrored from `care.ts#beddingStalenessPenaltyPerDay`. */
export const BEDDING_STALE_AFTER_DAYS = 7;
/** Staleness beyond the window that saturates the bedding pressure multiplier. */
export const BEDDING_RISK_SATURATION_DAYS = 14;
/** Ceiling on the bedding multiplier applied to seeded mastitis pressure. */
export const BEDDING_MASTITIS_PRESSURE_MULTIPLIER_CAP = 2;

/** Multiplicative mastitis-pressure contribution from stale bedding. */
export interface BeddingMastitisRisk {
  /** Factor multiplying the existing seeded mastitis incidence, never a case grant. */
  readonly pressureMultiplier: number;
}

/**
 * Bounded bedding contribution to mastitis pressure. Pure: no clock, RNG or
 * mutation. `beddingStalenessDays` is the same days-since-bedding input behind
 * `care.ts#beddingStalenessPenaltyPerDay`; `hygiene` is a cleanliness percent
 * in [0,100] (100 clean), and `lactating` limits the exposure to milked cows.
 *
 * Caller contract: the Night dairy tick multiplies the already-computed seeded
 * mastitis incidence probability by `pressureMultiplier` once per Night tick.
 * It never adds cases or SCC directly here — a drawn case still goes through
 * `mastitisSccUplift` and `deriveMilkComponents`, so bedding raises the
 * same priced disease pressure as any other mastitis source. Dry cows and
 * bedding inside the 7-day window return a neutral multiplier of 1.
 */
export function mastitisRiskFromBedding(
  beddingStalenessDays: number,
  hygiene: number,
  lactating: boolean,
): BeddingMastitisRisk {
  const days =
    Number.isFinite(beddingStalenessDays) && beddingStalenessDays > 0
      ? Math.floor(beddingStalenessDays)
      : 0;
  const staleDays = Math.min(
    BEDDING_RISK_SATURATION_DAYS,
    Math.max(0, days - BEDDING_STALE_AFTER_DAYS),
  );
  const hygienePct = Number.isFinite(hygiene)
    ? Math.min(100, Math.max(0, hygiene))
    : 100;
  const dirt = (100 - hygienePct) / 100;
  const pressureMultiplier = lactating
    ? Math.min(
        BEDDING_MASTITIS_PRESSURE_MULTIPLIER_CAP,
        round3(
          1 +
            (staleDays / BEDDING_RISK_SATURATION_DAYS) * (0.25 + 0.75 * dirt),
        ),
      )
    : 1;
  return { pressureMultiplier };
}

/** SCC restored by a paid mastitis course; matches the post-calving baseline. */
export const MASTITIS_TREATMENT_BASELINE_SCC = 80;

/**
 * True when the cow should be dried off at the end of lactation.
 *
 * The default (`dryPeriodDays = 0`) keeps the tick parity threshold at day
 * 305: `shouldDryOff(lactationDay)` is exactly `lactationDay >= 305`.
 * Callers planning a managed dry period pass it explicitly (e.g. 60 for a
 * 60-day dry period, drying off at day 245).
 */
export function shouldDryOff(daysInMilk: number, dryPeriodDays = 0): boolean {
  if (!Number.isFinite(daysInMilk) || daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  return daysInMilk >= 305 - dryPeriodDays;
}

/** Rejects dairy records with impossible lactation or SCC values. */
function assertCow(cow: DairyCow): void {
  if (!Number.isFinite(cow.daysInMilk) || cow.daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  if (!Number.isFinite(cow.peakYieldKg) || cow.peakYieldKg < 0) {
    throw new RangeError('peak yield must be finite and non-negative');
  }
  if (!Number.isFinite(cow.somaticCellCount) || cow.somaticCellCount < 0) {
    throw new RangeError('SCC must be finite and non-negative');
  }
  if (!Number.isSafeInteger(cow.mastitisCases) || cow.mastitisCases < 0) {
    throw new RangeError('mastitis cases must be a non-negative integer');
  }
}

/** Reference milk components used by the provisional component price grid. */
export const MILK_REFERENCE_FAT_PCT = 3.5;
/** Shared milk reference protein pct constant used across dairy operations calculations. */
export const MILK_REFERENCE_PROTEIN_PCT = 3.0;

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
export const MILK_SCC_THRESHOLDS = {
  elevated: 200,
  mastitis: 250,
  limit: 400,
} as const;

/** SCC discount factor, delegated to the single calibrated settlement table. */
export function milkSccDiscountFactor(scc: number): number {
  if (!Number.isFinite(scc) || scc < 0) return 0;
  return milkSettlementMultiplier({
    fatPct: MILK_REFERENCE_FAT_PCT,
    proteinPct: MILK_REFERENCE_PROTEIN_PCT,
    scc,
  }).sccDiscount;
}

// @lat: [[livestock#Dairy and processing]]
/** Derived fat/protein percentages from stage of lactation and udder health. */
export function deriveMilkComponents(input: {
  readonly daysInMilk: number;
  readonly scc: number;
  readonly mastitisCases?: number;
}): {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly rationBasis: 'volume-only';
} {
  const daysInMilk = Number.isFinite(input.daysInMilk)
    ? Math.max(0, input.daysInMilk)
    : 0;
  const scc = Number.isFinite(input.scc) ? Math.max(0, input.scc) : 100;
  const mastitis = Number.isFinite(input.mastitisCases ?? 0)
    ? Math.max(0, input.mastitisCases ?? 0)
    : 0;
  const stage = Math.min(1, Math.max(0, (daysInMilk - 30) / 210));
  const sccDrag = Math.max(0, scc - MILK_SCC_THRESHOLDS.elevated) / 8000;
  const fatPct = clampRange(
    3.2 + stage * 0.8 - mastitis * 0.15 - sccDrag,
    2.5,
    5.5,
  );
  const proteinPct = clampRange(
    2.9 + stage * 0.25 - mastitis * 0.08 - sccDrag / 2,
    2.4,
    4.2,
  );
  return {
    fatPct: Math.round(fatPct * 100) / 100,
    proteinPct: Math.round(proteinPct * 100) / 100,
    rationBasis: 'volume-only',
  };
}

/** Class III base price (cents/cwt) used to turn calibrated adjustments into multipliers. */
export const MILK_CLASS_III_BASE_CENTS_PER_CWT =
  (CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min +
    CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.max) /
  2;

/** The single component/SCC multiplier applied at milk settlement. */
export function milkSettlementMultiplier(input: {
  readonly fatPct: number;
  readonly proteinPct: number;
  /** Somatic cells in thousands per mL, the live herd-unit convention. */
  readonly scc: number;
  readonly antibioticScreenPositive?: boolean;
}): {
  readonly componentMultiplier: number;
  readonly sccDiscount: number;
  readonly netMultiplier: number;
  readonly rejected: boolean;
  readonly rationBasis: 'volume-only';
} {
  const fatPct = Number.isFinite(input.fatPct)
    ? input.fatPct
    : MILK_REFERENCE_FAT_PCT;
  const proteinPct = Number.isFinite(input.proteinPct)
    ? input.proteinPct
    : MILK_REFERENCE_PROTEIN_PCT;
  const adjustmentCents =
    proteinPriceAdjustmentCentsPerCwt(proteinPct) +
    butterfatPriceAdjustmentCentsPerCwt(fatPct);
  const componentMultiplier = clampRange(
    1 + adjustmentCents / MILK_CLASS_III_BASE_CENTS_PER_CWT,
    0.7,
    1.25,
  );
  const scc = sccPriceAdjustmentCentsPerCwt({
    somaticCellsPerMl: (Number.isFinite(input.scc) ? input.scc : 0) * 1000,
    antibioticScreenPositive: input.antibioticScreenPositive === true,
  });
  const sccDiscount = scc.rejected
    ? 0
    : clampRange(
        1 + scc.adjustmentCentsPerCwt / MILK_CLASS_III_BASE_CENTS_PER_CWT,
        0,
        1.25,
      );
  return {
    componentMultiplier: round3(componentMultiplier),
    sccDiscount: round3(sccDiscount),
    netMultiplier: scc.rejected ? 0 : round3(componentMultiplier * sccDiscount),
    rejected: scc.rejected,
    rationBasis: 'volume-only',
  };
}

/** Collect books milk at catalog value; pricing waits until settlement. */
export function milkCollectValueCents(
  basePriceCentsPerKg: number,
  quantityKg: number,
): number {
  return Math.max(
    0,
    Math.round(
      (Number.isFinite(basePriceCentsPerKg) ? basePriceCentsPerKg : 0) *
        Math.max(0, quantityKg),
    ),
  );
}

/** Settles a ledger-neutral milk lot with the one component/SCC multiplier. */
export function milkSettlementValueCents(
  collectValueCents: number,
  netMultiplier: number,
): number {
  return Math.max(
    0,
    Math.round(Math.max(0, collectValueCents) * Math.max(0, netMultiplier)),
  );
}

/** One settled milk lot's persisted collection-time quality, as sale reads it. */
export interface SettledMilkLotQuality {
  readonly quantity: number;
  readonly fatPct: number;
  readonly proteinPct: number;
  /** Somatic cells in thousands per mL, the live herd-unit convention. */
  readonly scc: number;
  readonly netMultiplier: number;
}

/**
 * Shipment quality read from every settled milk lot, never just the first.
 * Purpose: components are quantity-weighted and SCC is the worst lot, so a
 * clean lot cannot mask a discounted or high-SCC lot stored behind it.
 * Owner: engine/dairy-operations. Sync: the sale gate and settlement both read
 * this aggregate; callers supply only lots carrying persisted collection truth.
 */
export function aggregateMilkLotQuality(
  lots: readonly SettledMilkLotQuality[],
):
  | {
      readonly fatPct: number;
      readonly proteinPct: number;
      readonly scc: number;
    }
  | undefined {
  const priced = lots.filter(
    (lot) => Number.isFinite(lot.quantity) && lot.quantity > 0,
  );
  const [only] = priced;
  if (priced.length === 0 || only === undefined) return undefined;
  if (priced.length === 1) {
    return { fatPct: only.fatPct, proteinPct: only.proteinPct, scc: only.scc };
  }
  const totalQuantity = priced.reduce((total, lot) => total + lot.quantity, 0);
  const weighted = (pick: (lot: SettledMilkLotQuality) => number): number =>
    Math.round(
      (priced.reduce((total, lot) => total + pick(lot) * lot.quantity, 0) /
        totalQuantity) *
        100,
    ) / 100;
  return {
    fatPct: weighted((lot) => lot.fatPct),
    proteinPct: weighted((lot) => lot.proteinPct),
    scc: Math.max(...priced.map((lot) => lot.scc)),
  };
}

/**
 * Quantity-weighted settlement multiplier for the milk actually sold.
 * Purpose: lots are consumed in inventory order, so each sold unit settles at
 * its own lot's persisted multiplier instead of the first lot's; a small clean
 * lot can no longer reprice a large discounted one (or the reverse).
 * Owner: engine/dairy-operations. Sync: the inventory draw consumes lots in
 * the same order; a single consumed lot returns its multiplier unchanged.
 */
export function blendMilkSettlementMultiplier(
  lots: readonly {
    readonly quantity: number;
    readonly netMultiplier: number;
  }[],
  soldQuantity: number,
): number | undefined {
  if (!Number.isFinite(soldQuantity) || soldQuantity <= 0) return undefined;
  let remaining = soldQuantity;
  let consumed = 0;
  let weighted = 0;
  let consumedLots = 0;
  let singleMultiplier: number | undefined;
  for (const lot of lots) {
    if (remaining <= 0) break;
    if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) continue;
    const take = Math.min(lot.quantity, remaining);
    weighted += take * lot.netMultiplier;
    consumed += take;
    consumedLots += 1;
    singleMultiplier = lot.netMultiplier;
    remaining -= take;
  }
  if (consumed <= 0 || singleMultiplier === undefined) return undefined;
  return consumedLots === 1 ? singleMultiplier : weighted / consumed;
}

/**
 * Foregone sale value of a dumped tank load, quoted from the persisted herd
 * components and the calibrated Class III base. Purpose: the nightly full
 * dump must post a real ledger loss instead of silently deleting inventory.
 * Owner: engine/dairy-operations; Sync: uses the same collect/settlement math
 * as `collect`, never a caller-supplied price.
 */
export function dumpedMilkLossCents(input: {
  readonly productUnits: number;
  readonly fatPct?: number;
  readonly proteinPct?: number;
  /** Somatic cells in thousands per mL, matching the settlement convention. */
  readonly scc?: number;
  readonly antibioticScreenPositive?: boolean;
}): number {
  const units = Number.isFinite(input.productUnits)
    ? Math.max(0, input.productUnits)
    : 0;
  if (units <= 0) return 0;
  const baseCentsPerKg =
    (CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min * MILK_LB_PER_KG) / 100;
  const pricing = milkComponentPricing({
    fatPct: input.fatPct ?? MILK_REFERENCE_FAT_PCT,
    proteinPct: input.proteinPct ?? MILK_REFERENCE_PROTEIN_PCT,
    scc: input.scc ?? 100,
    ...(input.antibioticScreenPositive === undefined
      ? {}
      : { antibioticScreenPositive: input.antibioticScreenPositive }),
  });
  if (pricing.rejected) return 0;
  return milkSettlementValueCents(
    milkCollectValueCents(baseCentsPerKg, units),
    pricing.netMultiplier,
  );
}

/**
 * Component and SCC price adjustment for one milk settlement. A persisted
 * positive antibiotic screen is forwarded to `milkSettlementMultiplier` so the
 * rejection path is reachable from both collect and sale; `rejected` lets
 * callers fail before posting a saleable lot. A skill factor is supplied only
 * from the persisted bound worker seam, never from a caller argument.
 */
export function milkComponentPricing(input: {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly scc: number;
  readonly antibioticScreenPositive?: boolean;
  readonly skillFactor?: number;
}): {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly componentMultiplier: number;
  readonly sccDiscount: number;
  readonly netMultiplier: number;
  readonly rejected: boolean;
} {
  const fatPct = Number.isFinite(input.fatPct)
    ? input.fatPct
    : MILK_REFERENCE_FAT_PCT;
  const proteinPct = Number.isFinite(input.proteinPct)
    ? input.proteinPct
    : MILK_REFERENCE_PROTEIN_PCT;
  const settlement = milkSettlementMultiplier({
    fatPct,
    proteinPct,
    scc: input.scc,
    ...(input.antibioticScreenPositive === undefined
      ? {}
      : { antibioticScreenPositive: input.antibioticScreenPositive }),
  });
  const skillFactor =
    typeof input.skillFactor === 'number' && Number.isFinite(input.skillFactor)
      ? Math.max(0.5, Math.min(1.25, input.skillFactor))
      : 1;
  return {
    fatPct,
    proteinPct,
    componentMultiplier: settlement.componentMultiplier,
    sccDiscount: settlement.sccDiscount,
    netMultiplier: settlement.rejected
      ? 0
      : round3(settlement.netMultiplier * skillFactor),
    rejected: settlement.rejected,
  };
}

/**
 * Voluntary waiting period before rebreeding, by breeding species.
 *
 * Purpose: the single published wait that `rebreedingStatus` and the livestock
 * guide both report. Owner: dairy-operations.ts; Sync: the sow value reads
 * `REPRODUCTION_CURVES.sow.voluntaryWaitDays` so no second sow-specific number
 * can disagree with the reproduction curve used by farrowing.
 */
export const REBREEDING_WAIT_DAYS: Readonly<
  Record<'cow' | 'ewe' | 'doe' | 'sow', number>
> = {
  cow: 60,
  ewe: 40,
  doe: 45,
  sow: REPRODUCTION_CURVES['sow']?.voluntaryWaitDays ?? 5,
};

/** Rebreeding pressure and projected calving interval for an open female. */
export function rebreedingStatus(input: {
  readonly species: 'cow' | 'ewe' | 'doe' | 'sow';
  readonly daysSinceBirth: number;
  readonly gestationDays: number;
  readonly bred?: boolean;
}): {
  readonly species: 'cow' | 'ewe' | 'doe' | 'sow';
  readonly daysSinceBirth: number;
  readonly voluntaryWaitDays: number;
  readonly eligible: boolean;
  readonly daysOpen: number;
  readonly pressure: number;
  readonly projectedCalvingIntervalDays: number;
  readonly targetCalvingIntervalDays: number;
  readonly overdueDays: number;
} {
  const wait = REBREEDING_WAIT_DAYS[input.species];
  const daysSinceBirth = Math.max(0, Math.round(input.daysSinceBirth));
  const gestationDays = Math.max(1, Math.round(input.gestationDays));
  const daysOpen = Math.max(0, daysSinceBirth - wait);
  const projectedCalvingIntervalDays = daysSinceBirth + gestationDays;
  const targetCalvingIntervalDays = wait + gestationDays;
  return {
    species: input.species,
    daysSinceBirth,
    voluntaryWaitDays: wait,
    eligible: input.bred !== true && daysSinceBirth >= wait,
    daysOpen,
    pressure: round3(Math.min(1, daysOpen / 60)),
    projectedCalvingIntervalDays,
    targetCalvingIntervalDays,
    overdueDays: Math.max(
      0,
      projectedCalvingIntervalDays - targetCalvingIntervalDays,
    ),
  };
}

/** Feed and milk trade-off from drying a dairy cow off. */
export function dryOffEconomics(input: {
  readonly daysInMilk: number;
  readonly milkKgPerDay: number;
  readonly feedKgPerHead: number;
  readonly head: number;
  readonly feedValueCentsPerKg?: number;
}): {
  readonly eligible: boolean;
  readonly milkForgoneKgPerDay: number;
  readonly feedSavedKgPerDay: number;
  readonly feedSavedCentsPerDay: number;
} {
  const head = Math.max(0, input.head);
  const feedValue = Math.max(0, input.feedValueCentsPerKg ?? 30);
  const dryFraction = 0.35;
  const feedSavedKgPerDay =
    Math.max(0, input.feedKgPerHead) * dryFraction * head;
  return {
    eligible: input.daysInMilk >= 200,
    milkForgoneKgPerDay: Math.max(0, input.milkKgPerDay) * head,
    feedSavedKgPerDay: Math.round(feedSavedKgPerDay * 100) / 100,
    feedSavedCentsPerDay: Math.round(feedSavedKgPerDay * feedValue),
  };
}

/** Clamp range. */
function clampRange(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Round3. */
function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/* ---------------- Dairy spill/fire incident seam (explicit persisted damage only) --------------
 *
 * Dairy-path equivalents of the herd fire/spill seam: a persisted spill or
 * fire severity on the dairy herd is consumed here into milk held, tank
 * grade and health, with a bounded residual history. Severity is written
 * only by the dairy incident seam; never infer it from milk accrual, tank
 * temperature drift, mastitis ticks or cooler failures.
 */

/** Paid dairy cleanup charge per severity point removed (integer cents). */
export const DAIRY_INCIDENT_CLEANUP_CENTS_PER_POINT = 600;
/** Bound on retained dairy incident residual history entries. */
export const DAIRY_INCIDENT_HISTORY_CAP = 8;

/** Cost in integer cents to clean `points` of dairy spill/fire severity. */
export function dairyIncidentCleanupCostCents(points: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  const clamped = Math.max(0, Math.min(100, Math.floor(points)));
  return clamped * DAIRY_INCIDENT_CLEANUP_CENTS_PER_POINT;
}

/** One tick of dairy incident consumption. */
export interface DairyIncidentConsumption {
  readonly milkHeldKg: number;
  readonly healthDebit: number;
  readonly gradeWriteDownShare: number;
  readonly residualSeverity: number;
  readonly history: readonly number[];
}

/**
 * Consumes one tick of persisted dairy spill/fire severity: held milk scales
 * at 0.5 kg per point, health debits 0.2 per point, and settled lots carry a
 * grade write-down share of severity/200 (capped at 0.5). Residual decays 25%
 * per tick with bounded history.
 */
export function consumeDairyIncidentTick(
  severityPoints: number,
  history: readonly number[] = [],
): DairyIncidentConsumption {
  const severity =
    Number.isFinite(severityPoints) && severityPoints > 0
      ? Math.min(100, severityPoints)
      : 0;
  if (severity <= 0) {
    return {
      milkHeldKg: 0,
      healthDebit: 0,
      gradeWriteDownShare: 0,
      residualSeverity: 0,
      history,
    };
  }
  const residualSeverity = Math.round(Math.max(0, severity * 0.75) * 100) / 100;
  return {
    milkHeldKg: Math.round(severity * 0.5 * 100) / 100,
    healthDebit: Math.round(severity * 0.2 * 100) / 100,
    gradeWriteDownShare:
      Math.round(Math.min(0.5, severity / 200) * 1000) / 1000,
    residualSeverity,
    history: [...history, residualSeverity].slice(-DAIRY_INCIDENT_HISTORY_CAP),
  };
}

/* ---------------- product-spill lot/herd seam (state-derived authority) -------------- */

/** Provisional severity points per released litre of product (estimate/low). */
export const PRODUCT_SPILL_POINTS_PER_LITRE = 2;
/** Bound on one product-spill severity stamp. */
export const PRODUCT_SPILL_MAX_POINTS = 40;
/** Caller keys that cannot assert or clear a product spill. */
export const PRODUCT_SPILL_CALLER_KEYS: readonly string[] = [
  'clean',
  'cleaned',
  'severityPoints',
  'grade',
  'label',
];

/** Persisted product-spill stamp on a milk lot. */
export interface MilkProductSpillStamp {
  readonly sourceId: string;
  readonly severityPoints: number;
  readonly herdId?: string;
  readonly quarantinedBefore: boolean;
}

type ProductSpillLot = InventoryLotState & {
  readonly productSpill?: MilkProductSpillStamp;
};

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly productSpillSourceId?: string;
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly ignoredArgs?: readonly string[];
  }
}

/** Bounded integer severity for a product release; non-positive releases read clean. */
export function productSpillSeverityPoints(litres: number): number {
  if (!Number.isFinite(litres) || litres <= 0) return 0;
  return Math.min(
    PRODUCT_SPILL_MAX_POINTS,
    Math.max(1, Math.floor(litres * PRODUCT_SPILL_POINTS_PER_LITRE)),
  );
}

/**
 * Creates one bounded product spill on the dairy herd and its held milk lots.
 * Purpose: a release from a worked machine contaminates the product until a
 * paid cleanup clears it, so no caller label can regrade or clear the lot.
 * Owner: dairy operations; Sync: source id is an engine machine/spill identity,
 * severity and quarantine are state-derived, and a repeated source is a no-op.
 */
export function createDairyProductSpill(
  state: FarmState,
  clock: SimClock,
  sourceId: string,
  litres: number,
): FarmState {
  const severity = productSpillSeverityPoints(litres);
  if (severity <= 0 || sourceId.length === 0) return state;
  const herds = state.livestock.filter(
    (herd) => herd.speciesId === 'dairy_cow' && herd.head > 0,
  );
  const lots = state.inventory.filter(
    (lot) => lot.productId === 'milk' && lot.quantity > 0,
  );
  if (herds.length === 0 && lots.length === 0) return state;
  if (
    herds.some((herd) => herd.productSpillSourceId === sourceId) ||
    lots.some((lot) => (lot as ProductSpillLot).productSpill?.sourceId === sourceId)
  ) {
    return state;
  }
  const herdId = herds[0]?.id;
  let next = state;
  for (const herd of herds) {
    next = registerHerdIncident(next, herd.id, 'spill', severity);
    const stamped = next;
    next = {
      ...stamped,
      livestock: stamped.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, productSpillSourceId: sourceId }
          : candidate,
      ),
    };
  }
  for (const lot of lots) {
    if ((lot as ProductSpillLot).productSpill !== undefined) continue;
    const stamped = next;
    next = {
      ...stamped,
      inventory: stamped.inventory.map((candidate) =>
        candidate.id === lot.id
          ? {
              ...candidate,
              quarantined: true,
              productSpill: {
                sourceId,
                severityPoints: severity,
                ...(herdId === undefined ? {} : { herdId }),
                quarantinedBefore: candidate.quarantined === true,
              },
            }
          : candidate,
      ),
    };
  }
  const noticeId = uniqueNoticeId(
    `NOTICE-DAIRY-PRODUCT-SPILL-${sourceId}`,
    next.notices,
  );
  if (next.notices.some((entry) => entry.id === noticeId)) return next;
  return {
    ...next,
    notices: [
      ...next.notices,
      {
        id: noticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'DAIRY_PRODUCT_SPILL',
        enablingTool: 'manage_livestock action=clean_spill',
        message:
          `Product spill ${sourceId} contaminated ${lots.length} milk lot(s) ` +
          `and ${herds.length} dairy herd(s) at ${severity} points; ` +
          'clean_spill is required before any outlet can settle the lot.',
      },
    ],
  };
}

/**
 * Pays for and clears one persisted product spill. Purpose: the quarantine is
 * released only after one balanced integer-cent posting keyed to the source,
 * and the caller's clean/severity/grade labels are ignored and echoed.
 */
export function cleanDairyProductSpill(
  state: FarmState,
  clock: SimClock,
  sourceId: string,
  overrides?: Readonly<Record<string, unknown>>,
): FarmState {
  const lots = state.inventory.filter(
    (lot) => (lot as ProductSpillLot).productSpill?.sourceId === sourceId,
  );
  const herds = state.livestock.filter(
    (herd) => herd.productSpillSourceId === sourceId,
  );
  if (lots.length === 0 && herds.length === 0) return state;
  const ignoredArgs = PRODUCT_SPILL_CALLER_KEYS.filter(
    (key) => overrides?.[key] !== undefined,
  );
  const points = Math.max(
    0,
    ...lots.map((lot) => (lot as ProductSpillLot).productSpill?.severityPoints ?? 0),
    ...herds.map((herd) => herd.incident?.severityPoints ?? 0),
  );
  const costCents = dairyIncidentCleanupCostCents(points);
  if (costCents <= 0) return state;
  const onceKey = `dairy-product-spill-cleanup:${sourceId}`;
  if (state.ledger.postings.some((posting) => posting.onceKey === onceKey)) {
    return state;
  }
  if (state.finance.cashCents < costCents) {
    const deferId = uniqueNoticeId(
      `NOTICE-DAIRY-PRODUCT-SPILL-DEFERRED-${sourceId}`,
      state.notices,
    );
    return state.notices.some((entry) => entry.id === deferId)
      ? state
      : {
          ...state,
          notices: [
            ...state.notices,
            {
              id: deferId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'DAIRY_PRODUCT_SPILL_CLEANUP_DEFERRED',
              ignoredArgs,
              message: `Product spill ${sourceId} cleanup deferred: ${costCents}c exceeds cash`,
            },
          ],
        };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Dairy product spill cleanup: ${sourceId}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    onceKey,
  );
  let next: FarmState = {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: accountBalanceCents(ledger, 'cash') },
  };
  const inventory = next.inventory.map((rawLot) => {
    const lot = rawLot as ProductSpillLot;
    const spill = lot.productSpill;
    if (spill?.sourceId !== sourceId) return lot;
    const { productSpill: _spill, ...cleared } = lot;
    void _spill;
    return { ...cleared, quarantined: spill.quarantinedBefore };
  });
  next = { ...next, inventory };
  const livestock = next.livestock.map((herd: HerdState) => {
    if (herd.productSpillSourceId !== sourceId) return herd;
    const incident = herd.incident;
    if (incident === undefined) {
      const { productSpillSourceId: _source, ...cleared } = herd;
      void _source;
      return cleared;
    }
    const consumed = consumeDairyIncidentTick(
      incident.severityPoints,
      incident.history,
    );
    const { productSpillSourceId: _source, ...withoutSource } = herd;
    void _source;
    return {
      ...withoutSource,
      incident: {
        ...incident,
        severityPoints: consumed.residualSeverity,
        history: consumed.history,
      },
    };
  });
  next = { ...next, livestock };
  const noticeId = uniqueNoticeId(
    `NOTICE-DAIRY-PRODUCT-SPILL-CLEANED-${sourceId}`,
    next.notices,
  );
  if (next.notices.some((entry) => entry.id === noticeId)) return next;
  return {
    ...next,
    notices: [
      ...next.notices,
      {
        id: noticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'DAIRY_PRODUCT_SPILL_CLEANED',
        ignoredArgs,
        message:
          `Product spill ${sourceId} cleaned for ${costCents}c; ` +
          `${lots.length} milk lot(s) released from quarantine once.`,
      },
    ],
  };
}
