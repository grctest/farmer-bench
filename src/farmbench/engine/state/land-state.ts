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
  /** Foundation seam: rock-trap state; damage and downtime stay in crop protection. */
  readonly rockTrap?: RockTrapState;
  /** Foundation seam (09): repair-as-time days with the yard-vs-dealer split. */
  readonly repairTimeDays?: number;
  readonly repairVendor?: 'yard' | 'dealer';
  /**
   * Foundation seam (09): last calibration day ordinal (yearIndex * 365 + day)
   * by calibration kind. A missing kind means never calibrated and the debit
   * bites from the first day. Chunk 09 owns the keys planter/sprayer/combine/tyres.
   */
  readonly calibrationDays?: Readonly<Record<string, number>>;
  /**
   * T8 upkeep observer seams (additive only, absent in standard opens).
   * `odometerKm` accumulates field-work distance in realism_v1; standard
   * leaves it absent so engineHours remains the sole hour meter.
   * `laidUp` marks a machine winter-stored by the Night lay-up event.
   */
  readonly odometerKm?: number;
  readonly laidUp?: boolean;
  readonly layUpYearIndex?: number;
  readonly layUpDay?: number;
}
