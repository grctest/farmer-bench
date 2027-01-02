/** Water rights, wells, and irrigation state.
 *
 * Purpose: owns WaterState and its allocation/well/event records.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

// @lat: [[state-seams#State seams#Herds, community, and compliance]]
export interface WaterAllocationState {
  readonly id: string;
  readonly sourceType: 'well' | 'surface' | 'reclaimed';
  /**
   * Catalog source id the right was purchased from (for example
   * `domestic_well`). Purpose: resolves the drought availability curve by the
   * purchased source row instead of the first row of the same source type.
   * Owner: tools/registry/water.ts (purchase) / engine/water-rights.ts
   * (acquire). Sync: optional for legacy and implicit rights, which fall back
   * to the source-type curve.
   */
  readonly sourceId?: string;
  /**
   * True for the lazily created legacy farmstead well credited from parcel
   * features rather than bought. Purpose: keeps an unbought allowance out of
   * the `waterRights` NAV bucket. Owner: engine/water-rights.ts. Sync:
   * `acquireWaterRight` always writes an explicit purchase (implicit absent).
   */
  readonly implicit?: boolean;
  readonly acres: number;
  /** Annual allocation in megalitres. */
  readonly annualLimitMl: number;
  readonly usedMl: number;
  readonly priorityYear?: number;
  readonly expiresYearIndex?: number;
  /**
   * Catalog electricity tariff fixed at purchase (cents per kWh).
   * Purpose: the posted irrigation bill reads this instead of a second
   * hardcoded tariff authority, so catalog edits reach settlement.
   * Owner: engine/state/. Sync: written by buy_water_right from the catalog
   * row; a right without it falls back to the legacy source-type tariff.
   */
  readonly energyCostCentsPerKwh?: number;
  /** Foundation seam (05): curtailment + metered use; undefined means unmetered. */
  readonly allocationMl?: number;
  readonly curtailmentPct?: number;
  readonly meterReadingMl?: number;
}

/** One well/pump and its measured capacity, energy draw and condition. */
export interface WellCapacityState {
  readonly id: string;
  readonly waterRightId?: string;
  readonly capacityLpm: number;
  readonly staticLevelM?: number;
  readonly pumpingLevelM?: number;
  readonly pumpEfficiency?: number;
  readonly energyKwhPerMl?: number;
  readonly condition?: number;
  readonly lastTestYearIndex?: number;
  readonly lastTestDay?: number;
}

/**
 * One completed irrigation application retained for water/energy accounting.
 * Purpose: records the pumped volume and the depth the soil could not retain,
 * so over-application is inspectable instead of a silent cost.
 * Owner: engine/water-rights.ts. Sync: `wastedWaterMm` is bounded by the passed
 * depth and never changes the permit volume already charged for the pumped water.
 */
export interface IrrigationEventState {
  readonly id: string;
  readonly fieldId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly volumeMl: number;
  readonly energyKwh: number;
  readonly costCents: number;
  readonly wastedWaterMm?: number;
}

/** Water rights, well capacity and irrigation energy state. */
export interface WaterState {
  readonly rights?: readonly WaterAllocationState[];
  readonly wells?: readonly WellCapacityState[];
  readonly irrigationEvents?: readonly IrrigationEventState[];
  readonly lastIrrigationYearIndex?: number;
  readonly lastIrrigationDay?: number;
}
