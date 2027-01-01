/** Sensing, trial, marketing-plan, and forecast state.
 *
 * Purpose: owns harvest logs, sensors, strip trials, marketing plans, and forecasts.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

// @lat: [[state-seams#State seams#Field and records]]
export interface HarvestLogEntry {
  readonly cropId: string;
  /** Field the harvested acres belong to; absent on legacy rows. */
  readonly fieldId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly bushels: number;
  readonly acres: number;
  /** Bushels lost to harvest exposure (moisture/delay/shatter) at completion. */
  readonly exposureLossBushels?: number;
  /** Harvest-exported nutrients (kg/ha) at completion (F14). */
  readonly nutrientExportKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
  /** Nutrients returned to the soil pool rather than exported. */
  readonly nutrientReturnedKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
}

/** Purchased sensor, station, probe or monitor and its service state. */
export interface SensorState {
  readonly id: string;
  /** Catalog sensor definition ID. */
  readonly sensorId: string;
  readonly kind:
    | 'soil_moisture'
    | 'soil_probe'
    | 'weather_station'
    | 'yield_monitor'
    | 'herd_collar'
    | 'imagery';
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly fieldId?: string;
  readonly herdId?: string;
  /** Acres covered by a field sensor; zero for herd/farm coverage. */
  readonly coverageAcres?: number;
  /** Effective accuracy index 0..1 after calibration and drift. */
  readonly accuracy?: number;
  /** Bounded drift/error index 0..1. */
  readonly drift?: number;
  readonly lastReadingYearIndex?: number;
  readonly lastReadingDay?: number;
  readonly outageUntilYearIndex?: number;
  readonly outageUntilDay?: number;
  readonly active: boolean;
}

/** One on-farm variety strip trial and its latest noisy result. */
export interface StripTrialState {
  readonly id: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyId?: string;
  readonly treatment: string;
  readonly controlTreatment?: string;
  readonly stripAcres: number;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly resultYieldPerAcre?: number;
  /** Published uncertainty band for the result, same units as yield. */
  readonly resultError?: number;
  readonly seasonsObserved?: number;
  readonly status: 'planned' | 'running' | 'complete' | 'abandoned';
}

/** One target line in the agent's marketing plan. */
export interface MarketingPlanTargetState {
  readonly cropId: string;
  readonly targetPriceCentsPerUnit: number;
  /** Share of expected production to sell under this target, 0..100. */
  readonly plannedSharePct: number;
  readonly plannedQuantity?: number;
  readonly soldQuantity?: number;
}

/** Agent-written marketing plan retained for coherence scoring. */
export interface MarketingPlanState {
  readonly id: string;
  readonly createdYearIndex: number;
  readonly createdDay: number;
  readonly updatedYearIndex?: number;
  readonly updatedDay?: number;
  readonly status: 'draft' | 'active' | 'closed';
  readonly targets: readonly MarketingPlanTargetState[];
  readonly note?: string;
}

/** One forecast submitted against a future observable value. */
export interface ForecastRecordState {
  readonly id: string;
  readonly topic: 'price' | 'yield' | 'weather' | 'cash';
  readonly subjectId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly horizonDays: number;
  readonly forecastValue: number;
  readonly p10?: number;
  readonly p90?: number;
  readonly unit?: string;
  readonly resolvedYearIndex?: number;
  readonly resolvedDay?: number;
  readonly realizedValue?: number;
  readonly error?: number;
}
