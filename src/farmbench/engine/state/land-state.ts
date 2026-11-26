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
   * Installed-field seam for self-propelled irrigation kit.
   * Purpose: binds a pivot to one field so a configure step is required before
   * it can irrigate another field; read by the shared work-order capability gate.
   * Owner: tools/registry/machinery-configure.ts stamps it from a real field id;
   * the field rate is a bounded, state-derived mm/hour setting, never a caller
   * price. Sync: `installedFieldId` must match an existing field id in state.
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
   * T8 upkeep observer seams (additive only, absent in standard opens).
   * `odometerKm` accumulates field-work distance in every ruleset at the
   * published 10 km/h seam and resets to 0 when a service clears the clock, so
   * the 500 km interval is reachable. `laidUp` marks a machine winter-stored
   * by the Night lay-up event; `layUpThroughYearIndex` keeps that protection
   * across the crop-year boundary so a spring freeze cannot charge a second
   * storage fee on the same physical lay-up.
   */
  readonly odometerKm?: number;
  readonly laidUp?: boolean;
  /**
   * Covered-storage structure holding this machine. Purpose: a laid-up
   * implement must occupy a real `machine_shed` so cover condition and floor
   * area gate winter protection and lay-up capacity. Owner: machinery logistics
   * writes it from a live structure id; the sale handler clears it. Sync:
   * `applyMachineColdExposure` reads the referenced structure's condition, and
   * the invariant hub rejects a dangling id.
   */
  readonly layUpStructureId?: string;
  readonly layUpYearIndex?: number;
  readonly layUpThroughYearIndex?: number;
  readonly layUpDay?: number;
}
