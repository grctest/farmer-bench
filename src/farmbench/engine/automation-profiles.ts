/**
 * Automation asset catalogue (leaf module).
 *
 * Purpose: the single source of truth for advertised capital, scale and rated
 * power figures, shared by the purchase system and the power seam without
 * either side importing the other's runtime behaviour. Owner: automation asset
 * profiles. Sync: kinds, `AUTOMATION_ASSET_PROFILES` and `AUTOMATION_POWER_KW`
 * must stay keyed by the same ids; change `powerKw` here, never mirror a number
 * into the power seam or a tool label.
 */

/** Published automation asset kinds. */
export const AUTOMATION_ASSET_KINDS = [
  'auto_feeder',
  'robotic_milker',
  'auto_scraper',
  'ventilation_controller',
  'irrigation_controller',
  'grain_dryer_controller',
  'egg_collector',
  'generator_auto_transfer',
  'security_camera',
] as const;

/** One automation asset kind. */
export type AutomationAssetKind = (typeof AUTOMATION_ASSET_KINDS)[number];

/** Published cost/scale profile for an automation asset. */
export interface AutomationAssetProfile {
  readonly label: string;
  readonly capitalCents: number;
  readonly annualMaintenanceCents: number;
  readonly powerKw: number;
  /** Owner hours removed by the asset. */
  readonly hoursSavedPerDay: number;
  /** Human hours still required even when the asset runs. */
  readonly labourHoursStillRequiredPerDay: number;
  /** Minimum enterprise scale (head or acres) for eligibility. */
  readonly minScale: number;
  /** Scale source: livestock head or field acres. */
  readonly scaleBasis: 'head' | 'acres';
  /**
   * Livestock species whose head count qualifies for this asset. Purpose: scope
   * the purchase gate to the enterprise the effect actually serves. Owner:
   * automation asset profiles; Sync: must match the species predicate used by
   * the asset's Night effect; absent means any livestock head qualifies.
   */
  readonly targetSpeciesIds?: readonly string[];
  /**
   * True when only fields with a tracked pivot qualify. Purpose: a dryland acre
   * cannot justify an irrigation controller. Owner: automation asset profiles;
   * Sync: must match the `pivotUniformityPct` predicate in the tuning effect.
   */
  readonly needsPivot?: boolean;
  /** Night rule this asset enables. */
  readonly ruleKind: string;
  /** Installed backup generation capacity, for generator assets. */
  readonly generationKw?: number;
  /** Fuel delivered with the install, for generator assets. */
  readonly fuelReserveL?: number;
}

/** Provisional capital and labour profiles (source register tracked). */
// @lat: [[scheduler#Work scheduling#Standing night automations]]
export const AUTOMATION_ASSET_PROFILES: Readonly<
  Record<AutomationAssetKind, AutomationAssetProfile>
> = {
  auto_feeder: {
    label: 'Automated feed delivery',
    capitalCents: 2_500_000,
    annualMaintenanceCents: 180_000,
    powerKw: 3,
    hoursSavedPerDay: 1.5,
    labourHoursStillRequiredPerDay: 0.5,
    minScale: 40,
    scaleBasis: 'head',
    ruleKind: 'auto_feeder',
  },
  robotic_milker: {
    label: 'Robotic milker',
    capitalCents: 18_000_000,
    annualMaintenanceCents: 900_000,
    powerKw: 6,
    hoursSavedPerDay: 4,
    labourHoursStillRequiredPerDay: 1.5,
    minScale: 40,
    scaleBasis: 'head',
    targetSpeciesIds: ['dairy_cow'],
    ruleKind: 'set_milking',
  },
  auto_scraper: {
    label: 'Automatic manure scraper',
    capitalCents: 4_000_000,
    annualMaintenanceCents: 240_000,
    powerKw: 2,
    hoursSavedPerDay: 1,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 60,
    scaleBasis: 'head',
    ruleKind: 'overnight_work_continuation',
  },
  ventilation_controller: {
    label: 'Ventilation controller',
    capitalCents: 1_800_000,
    annualMaintenanceCents: 120_000,
    powerKw: 4,
    hoursSavedPerDay: 0.75,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 40,
    scaleBasis: 'head',
    ruleKind: 'frost_heater',
  },
  irrigation_controller: {
    label: 'Irrigation controller',
    capitalCents: 1_200_000,
    annualMaintenanceCents: 90_000,
    powerKw: 2,
    hoursSavedPerDay: 0.5,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 40,
    scaleBasis: 'acres',
    needsPivot: true,
    ruleKind: 'irrigation_timer',
  },
  grain_dryer_controller: {
    label: 'Grain dryer controller',
    capitalCents: 900_000,
    annualMaintenanceCents: 70_000,
    powerKw: 8,
    hoursSavedPerDay: 0.5,
    labourHoursStillRequiredPerDay: 0.25,
    minScale: 60,
    scaleBasis: 'acres',
    ruleKind: 'overnight_work_continuation',
  },
  egg_collector: {
    label: 'Automated egg collector',
    capitalCents: 3_200_000,
    annualMaintenanceCents: 200_000,
    powerKw: 2,
    hoursSavedPerDay: 1.25,
    labourHoursStillRequiredPerDay: 0.5,
    minScale: 200,
    scaleBasis: 'head',
    targetSpeciesIds: ['layer'],
    ruleKind: 'overnight_work_continuation',
  },
  generator_auto_transfer: {
    label: 'Generator with automatic transfer',
    generationKw: 20,
    fuelReserveL: 200,
    capitalCents: 2_800_000,
    annualMaintenanceCents: 160_000,
    powerKw: 0,
    hoursSavedPerDay: 0,
    labourHoursStillRequiredPerDay: 0.1,
    minScale: 0,
    scaleBasis: 'acres',
    ruleKind: 'security',
  },
  security_camera: {
    label: 'Yard security camera',
    capitalCents: 400_000,
    annualMaintenanceCents: 30_000,
    powerKw: 0.5,
    hoursSavedPerDay: 0.1,
    labourHoursStillRequiredPerDay: 0,
    minScale: 0,
    scaleBasis: 'acres',
    ruleKind: 'security',
  },
};

/**
 * Rated kW draw by automation asset kind, derived from the same profile rows
 * that `automationLoadKw` and the status tool read. Purpose: remove the second
 * literal power table so a profile edit changes backup sizing everywhere.
 * Owner: automation asset profiles; Sync: never hand-edit — change
 * `AUTOMATION_ASSET_PROFILES[].powerKw` instead.
 */
export const AUTOMATION_POWER_KW: Readonly<
  Record<AutomationAssetKind, number>
> = Object.freeze(
  Object.fromEntries(
    AUTOMATION_ASSET_KINDS.map((kind) => [
      kind,
      AUTOMATION_ASSET_PROFILES[kind].powerKw,
    ]),
  ) as Record<AutomationAssetKind, number>,
);
