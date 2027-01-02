/** Land and machinery shell state.
 *
 * Purpose: owns Tenure, LandParcelState, and MachineState.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type {
  CombineSettingsState,
  MachineConfigureState,
  RockTrapState,
} from './foundation-seams.ts';

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
export type Tenure = 'leased' | 'owned';

/** Structured land parcel state exchanged between types callers. */
export interface LandParcelState {
  parcelId: string;
  acres: number;
  soilClass: string;
  tenure: Tenure;
  annualRentCents: number | null;
  marketValueCents?: number;
  mortgageBalanceCents?: number;
}

/** Structured machine state exchanged between types callers. */
export interface MachineState {
  machineId: string;
  equipmentId?: string;
  purchaseCostCents?: number;
  condition: number;
  engineHours: number | null;
  outOfService?: boolean;
  /** Neighbour id while this machine is lent out; cleared on return. */
  onLoanTo?: string;
  lastServiceEngineHours?: number;
  maintenanceScheduled?: boolean;
  resaleValueCents: number;
  /** Stable full-condition value basis; resale and repair quotes scale from it. */
  readonly fullConditionValueCents?: number;
  leased?: boolean;
  leaseExpiryYearIndex?: number;
  leaseExpiryDay?: number;
  /** Foundation seams (09): configure/attach, lead times, parts/workshop, combine setup. */
  readonly attachmentId?: string;
  readonly headerId?: string;
  readonly configure?: MachineConfigureState;
  readonly leadTimeDays?: number;
  readonly orderedYearIndex?: number;
  readonly orderedDay?: number;
  readonly availableYearIndex?: number;
  readonly availableDay?: number;
  readonly readyTick?: number;
  readonly partsStatus?: string;
  readonly workshopJobId?: string;
  readonly expressRequested?: boolean;
  readonly fuelTankL?: number;
  readonly fuelCapacityL?: number;
  readonly winterDiesel?: boolean;
  readonly combineSettings?: CombineSettingsState;
  /**
   * Onboard grain-tank seam: bushels cut this pass and still awaiting unload.
   * Purpose: gives the catalog `grain_tank_bu` capacity an operational gate so a
   * full combine must call `unload_grain` before it binds another harvest pass.
   * Owner: harvest completion fills it; the unload tool drains it. Sync: capacity
   * comes from the catalog row and both values stay in whole bushels.
   */
  readonly grainTankBu?: number;
  readonly grainTankCapacityBu?: number;
  /**
   * Installed-field seam for self-propelled irrigation kit: binds a pivot to one
   * field, stamped from a real field id. `installedFieldId` must exist in state.
   */
  readonly installedFieldId?: string;
  readonly applicationRateMmPerHour?: number;
  /** Foundation seam: rock-trap state; damage and downtime stay in crop protection. */
  readonly rockTrap?: RockTrapState;
  /** Foundation seam (09): repair-as-time days with the yard-vs-dealer split. */
  readonly repairTimeDays?: number;
  readonly repairVendor?: 'yard' | 'dealer';
  /**
   * Foundation seam (09): last calibration day ordinal (yearIndex * 365 + day)
   * by calibration kind. A missing kind means never calibrated and the debit
   * bites from the first day. Owned keys are planter/sprayer/combine/tyres,
   * irrigation, tmr_mixer and thermostat; the closed list lives in
   * CALIBRATION_KINDS.
   */
  readonly calibrationDays?: Readonly<Record<string, number>>;
  /**
   * Upkeep observer seams (additive, absent in standard opens): `odometerKm`
   * accumulates field-work distance and resets on service, and `laidUp` plus
   * `layUpThroughYearIndex` keep winter storage across the crop-year boundary.
   */
  readonly odometerKm?: number;
  readonly laidUp?: boolean;
  /**
   * Covered-storage structure holding this machine: a laid-up implement must
   * occupy a real `machine_shed`, whose condition gates winter protection. The sale
   * handler clears it and the invariant hub rejects a dangling id.
   */
  readonly layUpStructureId?: string;
  readonly layUpYearIndex?: number;
  readonly layUpThroughYearIndex?: number;
  readonly layUpDay?: number;
  /**
   * Milking-parlor winterisation seam: the crop-year/day the water line was
   * drained and heat-traced. A freezing-day collect is refused with
   * `WATER_FROZEN` until this matches the current crop year; the winter-grade
   * cold-start readiness is carried by the existing `winterDiesel` flag.
   */
  readonly winterisedYearIndex?: number;
  readonly winterisedDay?: number;
  /**
   * Latched cold-start refusal stamp so the failed start stays observable
   * until the caller clears it with `manage_dairy action=winterise_parlor`.
   */
  readonly coldStartFailedYearIndex?: number;
  readonly coldStartFailedDay?: number;
  /**
   * Days the fitted RTK guidance signal has been lapsed. Purpose: lets the
   * sprayer overlap charge read guidance strength rather than kit presence
   * alone. Owner: calibration. Sync: sprayer calibration clears it; absent
   * means fresh (or no kit).
   */
  readonly rtkLapsedDays?: number;
}
