/** Field, zone, scouting, and crop-quality state.
 *
 * Purpose: owns FieldState and its bounded sub-records.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { PaddockState } from '../grazing.ts';
import type { CropStand } from '../phenology.ts';
import type { SoilState } from '../soil.ts';
import type { SoilTestRecord } from '../soil-test.ts';
import type {
  ZoneApplicationLogEntry,
  ZonePlot,
} from '../spatial-nutrients-spray-health.ts';
import type { SpecialtyIdentityRecord } from '../specialty-contracts.ts';
import type { FieldDrainage } from '../tile-drainage.ts';
import type { VriZoneSettlement } from '../variable-irrigation.ts';
import type { FieldWeatherProfile } from '../weather.ts';
import type {
  LimeIncorporationState,
  ProteinInputState,
  ReiBlockState,
  SoilCeilingState,
  TileRepairSeamState,
  WeedSeedBankState,
} from './foundation-seams.ts';
import type { GridRef, ZoneState } from './realism-contracts.ts';

// @lat: [[state-seams#State seams#Field and records]]
/** Structured field state exchanged between types callers. */
export interface FieldState {
  readonly id: string;
  readonly parcelId: string;
  readonly acres: number;
  readonly widthM: number;
  readonly lengthM: number;
  readonly soilClass: string;
  /**
   * Catalog parcel features carried onto the field at opening, giving labels
   * like `flood_risk`, `program_eligible` and `home_yard` live readers in
   * observation and CRP eligibility checks. Tool readers must treat an absent
   * list as "no published features" and never invent one.
   */
  readonly parcelFeatures?: readonly string[];
  readonly trafficable: boolean;
  /**
   * Tick of the agronomy/field-conditions pass that last wrote `trafficable`.
   * Absent until the first settlement pass; observation copies it as
   * `trafficableSourceTick` and derives `trafficableAsOf` from it.
   */
  readonly trafficabilityWrittenTick?: number;
  readonly trafficOverride?: boolean;
  readonly gddAccrued: number;
  readonly soil: SoilState;
  readonly soilTests?: readonly SoilTestRecord[];
  readonly cropStand?: CropStand;
  readonly drainage?: FieldDrainage;
  /** Surface pond depth carried between settlement ticks (mm). */
  readonly pondDepthMm?: number;
  /** Post-harvest straw/stover fate for this field. */
  readonly strawFate?: 'bale' | 'chop' | 'graze';
  /** Optional greenhouse climate and IPM state. */
  readonly greenhouseClimate?: {
    readonly mode: 'vent' | 'heat' | 'closed';
    readonly setpointC: number;
    readonly humidityPct: number;
    readonly targetHumidityPct?: number;
    readonly degreeHours: number;
    readonly stickyCount: number;
    readonly lastScoutYearIndex?: number | undefined;
    readonly lastScoutDay: number;
    readonly beneficialReleases: number;
    readonly beneficialReleaseRecords?: readonly {
      readonly releasedOrdinal: number;
      readonly expiresOrdinal: number;
    }[];
    /**
     * Active controller fault: the named component cannot hold the setpoint
     * until its absolute day ordinal expires. `untilDay` is an absolute
     * `yearIndex * 365 + day` ordinal, never a caller-supplied calendar label.
     */
    readonly fault?: {
      readonly kind: 'heater' | 'vent' | 'sensor';
      readonly untilDay: number;
    };
    /** Absolute day ordinal of the last paid controller service (idempotency). */
    readonly lastServiceOrdinal?: number;
  };
  /** Surface residue carried after harvest (kg/ha); consumed by baling/mulch/till. Provisional. */
  readonly residueKgHa?: number;
  /** Compaction index 0..1 from wet-field work; decays nightly, eased by cover. Provisional. */
  readonly compaction?: number;
  /**
   * Deep (subsoil) compaction index 0..1. Purpose: carries the layer a shallow
   * pass cannot reach, so deep ripping has a distinct, durable consequence.
   * Owner: tillage completion writes it; harvest grading and NAV soil quality
   * read it. Sync: bounded to [0,1] like `compaction`; defaults to the surface
   * reading so legacy fields keep their prior behaviour.
   */
  readonly deepCompaction?: number;
  /** Effective rooting depth in cm; deep ripping extends it. Provisional. */
  readonly rootingDepthCm?: number;
  /** Phytotoxicity from over-rate spray (0..0.5); decays nightly. Provisional. */
  readonly sprayDamage?: number;
  /** Cumulative completed spray passes on this field (resistance selection). Provisional. */
  readonly sprayApplications?: number;
  /** Season cumulative label rate by product (L/ac) for annual-rate ceilings. */
  readonly sprayRateByProduct?: Readonly<Record<string, number>>;
  /**
   * Crop year `sprayRateByProduct` belongs to. Purpose: annual label ceilings
   * reset each crop year instead of accumulating for the run lifetime. Owner:
   * spray completion stamps it; label checks read the map only for this year.
   */
  readonly sprayRateYearIndex?: number;
  /** First crop-year day on which a follow-on crop may be planted after a labelled spray. */
  readonly plantBackUntilDay?: number;
  readonly plantBackUntilYear?: number;
  /** Day/crop-year the longest plant-back label was applied and its interval. */
  readonly plantBackAppliedDay?: number;
  readonly plantBackAppliedYear?: number;
  readonly plantBackRequiredDays?: number;
  /** Weed seedbank pressure 0..1; escapes raise it, controls lower it. Provisional. */
  readonly weedSeedbank?: number;
  /** Foundation seam (04): per-species seed counts; pressure stays derived in crop protection. */
  readonly weedSeedBankState?: readonly WeedSeedBankState[];
  /** Herbicide carryover risk 0..1; decays with time and organic matter. Provisional. */
  readonly herbicideCarryover?: number;
  /** Phosphorus stratification index 0..1 (surface enrichment under no-till). Provisional. */
  readonly phosphorusStratification?: number;
  /** Provisional annual erosion loss (kg/ha) from slope x rain x cover. */
  readonly erosionLossKgHa?: number;
  /**
   * Last night's settled soil-loss split (kg/ha) from the annual erosion rate
   * plus the per-event waterway sediment debit. Purpose: makes the realized
   * debit observable so an agent can see what was actually charged. Owner:
   * agronomy settlement; Sync: written on the Night phase from the same
   * `eventSoilLossKgHa` that debits soil nutrients.
   */
  readonly lastNightlySoilLoss?: {
    readonly totalKgHa: number;
    readonly erosionKgHa: number;
    readonly waterwaySedimentKgHa: number;
    readonly day: number;
    readonly yearIndex: number;
  };
  /** Acres of this field managed as pasture rather than cropland. */
  readonly pastureAcres?: number;
  readonly enrolledAcres?: number;
  /** Standing forage dry matter on pasture (kg/ha). */
  readonly forageKgHa?: number;
  /**
   * Crop year in which this field's one-time cover-mix soil-service credit
   * was posted. Purpose: makes the 5,000¢/ac ledger posting idempotent across
   * duplicate terminations and phase/year boundaries. Owner: engine cover
   * termination; Sync: compare against `SimClock.yearIndex`, never a caller
   * label, and leave absent on fields that never grew a service-credit crop.
   */
  readonly serviceCreditPostedYearIndex?: number;
  /** Identity-preserved contract traits carried on the field across settlement. */
  readonly specialtyIdentity?: SpecialtyIdentityRecord;
  /** Last pasture/forage cut on this field (the mower takes the flowers too). */
  readonly lastForageCutYearIndex?: number;
  readonly lastForageCutDay?: number;
  /** Bounded prior-season crop history used by rotation and carryover rules. */
  readonly fieldHistory?: readonly FieldHistoryEntry[];
  /**
   * REALISM (§A owner): per-zone crop history keyed by zone id.
   * Always materialized in the single realism mode; `fieldHistory` is the
   * merged view of these per-zone series (latest record per year, bounded to 4).
   */
  readonly zoneHistories?: Readonly<
    Record<string, readonly FieldHistoryEntry[]>
  >;
  /** Bounded scouting observations retained per field. */
  readonly scoutingHistory?: readonly ScoutingObservationState[];
  /** Crop-specific quality, curing and stand-age state for the field. */
  readonly cropQuality?: FieldCropQualityState;
  /** Optional 2–6 management zones for zonal observations and operations. */
  readonly managementZones?: readonly ManagementZoneState[];
  /** Optional variable-rate prescription maps keyed to management zones. */
  readonly prescriptions?: readonly ManagementPrescriptionState[];
  /** REALISM (PRE) reserved: 1..6 zones, always materialized in the single realism mode. */
  readonly zones?: readonly ZoneState[];
  /** REALISM (PRE) reserved: grid ref, always materialized in the single realism mode. */
  readonly gridRef?: GridRef;
  /**
   * Per-field memory ceiling for the LOD guard (MB). Absent uses the run-wide
   * `DEFAULT_MAX_GRID_MB`; set through `configure_field_grid`.
   */
  readonly gridMaxMB?: number;
  /**
   * REALISM (spatial systems owner): per-zone soil truth keyed by zone id.
   * Always materialized in the single realism mode; a present entry overrides
   * the field mean for that zone.
   */
  readonly zoneSoils?: Readonly<Record<string, SoilState>>;
  /**
   * REALISM (spatial systems owner): per-zone spray/pest truth keyed by zone id
   * (damage, seedbank, passes, annual rates, MOA resistance, REI/PHI).
   * Always materialized in the single realism mode.
   */
  readonly zoneSpray?: Readonly<Record<string, ZonePlot>>;
  /**
   * REALISM (spatial systems owner): per-zone application log for NMP/label audits
   * (product, rate, date, wind, PHI/REI). Surfaced by reporting. Always
   * materialized in the single realism mode.
   */
  readonly zoneApplicationLogs?: Readonly<
    Record<string, readonly ZoneApplicationLogEntry[]>
  >;
  /** Foundation seams (01/04/05): stones, plough flag, lime, REI, water setbacks, prep passes. */
  readonly stoneLoad?: number;
  readonly plowRequiredNext?: boolean;
  readonly plowRequiredSinceYearIndex?: number;
  readonly plowRequiredSinceDay?: number;
  readonly lime?: LimeIncorporationState;
  readonly rei?: ReiBlockState;
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly lastMulchYearIndex?: number;
  readonly lastMulchDay?: number;
  readonly lastRollYearIndex?: number;
  readonly lastRollDay?: number;
  readonly lastTillageYearIndex?: number;
  readonly lastTillageDay?: number;
  /**
   * Bounded record of completed tillage passes keyed by work-order id.
   * Purpose: makes a replayed till completion idempotent and gives the field a
   * readable per-pass history without overloading the crop-rotation history.
   * Owner: engine crop-operations (the till completion is the only writer).
   */
  readonly tillageHistory?: readonly TillageHistoryEntry[];
  /**
   * Seedbed readiness stamped by a completed cultivation pass. Owner:
   * crop-operations (the till completion is the only writer). Sync: only a
   * same-year flag earns a planting bonus; `seedbedYearIndex` is the authority
   * for the current-year check and `seedbedQuality` is bounded 0..1.
   */
  readonly seedbedPrepared?: boolean;
  readonly seedbedQuality?: number;
  readonly seedbedYearIndex?: number;
  readonly establishmentBonusPct?: number;
  readonly soilCeiling?: SoilCeilingState;
  readonly tileRepair?: TileRepairSeamState;
  readonly proteinInputs?: ProteinInputState;
  readonly frostRiskFlag?: boolean;
  readonly winterisedYearIndex?: number;
  readonly winterisedDay?: number;
  /**
   * Owned irrigation pivot that carried the field's winterisation. Purpose:
   * binds the winterisation fee to a delivered, installed pivot asset instead
   * of a field-only stamp. Owner: engine/water-rights applyWinteriseCompletion.
   * Sync: must resolve to a machine in `state.machinery.machines`.
   */
  readonly winterisedMachineId?: string;
  readonly pivotUniformityPct?: number;
  /** Crop-year ordinal (year*365+day) of the last armed frost-protection night. */
  readonly frostGuardOrdinal?: number;
  readonly frostGuardSurvivalFactor?: number;
  /** Whole-field tillage strategy; absent means legacy conventional behaviour. */
  readonly tillageSystem?: TillageSystem;
  /** Dated record of the last `set_tillage_system` change (free, any M/A/E phase). */
  readonly tillageSystemChangedYearIndex?: number;
  readonly tillageSystemChangedDay?: number;
  /** Bounded beneficial-insect releases active on this field. */
  readonly beneficials?: readonly BeneficialRelease[];
  /** Bounded vertebrate depredation state; absent means no wildlife model applies. */
  readonly wildlife?: WildlifeFieldState;
  /** Bounded organic/biological soil amendments applied to this field. */
  readonly amendments?: readonly AmendmentRecord[];
  /** Optional managed orchard/vineyard block on this field. */
  readonly perennialBlock?: PerennialBlockState;
  /** Optional companion-crop / cover-crop grazing state on this field. */
  readonly intercrop?: IntercropState;
  /**
   * Crop year in which a companion crop was last terminated on this field.
   * Purpose: enforces the one-time N-credit bank per crop year even after a
   * replant overwrites `intercrop`. Owner: engine/intercropping termination.
   * Sync: compared against `SimClock.yearIndex`.
   */
  readonly intercropTerminatedYearIndex?: number;
  /**
   * Durable last companion-termination stamp (survives replant). Purpose:
   * feeds the corn N recommendation `coverTerminationDaysBeforePlanting` so
   * a quick-terminated rye companion triggers the immobilization penalty.
   * Owner: engine/intercropping termination.
   */
  readonly lastIntercropTerminationYearIndex?: number;
  readonly lastIntercropTerminationDay?: number;
  readonly lastIntercropTerminationCompanionId?: string;
  /** Persisted rotational paddock view used by cover-crop grazing. */
  readonly coverGrazingPaddock?: PaddockState;
  /**
   * Grazing bouts on a whole-field cover_mix stand (no companion seam).
   * Purpose: keeps the grazing rest/cap rule working when a cover is planted
   * through `plant_field` instead of `plant_intercrop`.
   * Owner: engine/intercropping. Sync: identical CoverGrazingRecord shape to
   * `intercrop.grazing`; termination reads the reduced `forageKgHa`.
   */
  readonly coverGrazingHistory?: readonly CoverGrazingRecord[];
  /** Land-use restriction from an enrolled conservation enterprise. */
  readonly enterpriseUse?: 'conservation_easement';
  /** Energy installation that has replaced cropping on this field. */
  readonly energyUse?: {
    readonly technology: 'solar' | 'wind';
    readonly installedYearIndex: number;
    readonly installedDay: number;
  };
  /** Protected structure covering this field, when one is installed. */
  readonly protectedStructure?: {
    readonly kind: 'greenhouse' | 'high_tunnel' | 'nursery' | 'cold_frame';
    readonly installedYearIndex: number;
    readonly installedDay: number;
    /** Latest condition percent of the owning structure; absent prices at full. */
    readonly conditionPct?: number;
    /** Total covered footprint in acres; absent legacy rows use the profile. */
    readonly coveredAcres?: number;
  };
  /** Establishment benefit from nursery-raised transplants, consumed at planting. */
  readonly transplantBonusPct?: number;
  /** Zone-scoped irrigation multipliers for variable-rate passes. */
  readonly variableIrrigation?: readonly {
    readonly zoneId: string;
    readonly factor: number;
    /** Provenance of the multiplier: manual entry, imagery or soil test. */
    readonly source?: 'manual' | 'imagery' | 'soil_test';
    /** Source record id (imagery order id or soil-test id) when derived. */
    readonly sourceRef?: string;
  }[];
  readonly vriSettlement?: readonly VriZoneSettlement[];
  /** Last digestate application, for bounded reporting. */
  readonly lastDigestateDay?: number;
  readonly lastDigestateYearIndex?: number;
  /** Per-field microclimate profile; absent fields keep neutral weather. */
  readonly microclimate?: FieldWeatherProfile;
  /** Realized field rain over the last one and two days, and the season. */
  readonly rainMmLast24h?: number;
  readonly rainMmLast48h?: number;
  readonly seasonPrecipMm?: number;
  readonly burstUntilDay?: number;
}

/** Published whole-field tillage strategies. */
export const TILLAGE_SYSTEMS = [
  'no_till',
  'strip_till',
  'reduced',
  'conventional',
  'ridge',
] as const;

/** One whole-field tillage strategy. */
export type TillageSystem = (typeof TILLAGE_SYSTEMS)[number];

/** One bounded beneficial-insect release on a field. */
export interface BeneficialRelease {
  readonly id: string;
  readonly beneficialId: string;
  /** Target pest guilds captured at release time for historical provenance. */
  readonly targetPestIds?: readonly string[];
  readonly releasedYearIndex: number;
  readonly releasedDay: number;
  readonly untilDay: number;
  /** Inventory lot consumed by this release, when one was drawn down. */
  readonly consumedLotId?: string;
}

/** One bounded managed orchard or vineyard block on a field. */
export interface PerennialBlockState {
  readonly cropId: string;
  readonly trainingSystem: string;
  readonly establishedYearIndex: number;
  readonly establishedDay: number;
  readonly lastPruneYearIndex?: number;
  readonly lastPruneDay?: number;
  readonly lastThinYearIndex?: number;
  readonly lastThinDay?: number;
  readonly cropLoadPct?: number;
  readonly yieldHistory: readonly PerennialYieldRecord[];
}

/** One bounded grazing bout on a cover-crop field. */
export interface CoverGrazingRecord {
  readonly id: string;
  readonly herdId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly forageConsumedKgHa: number;
  readonly manureKgHa: number;
}

/** Optional companion crop and cover-crop grazing record for a field. */
export interface IntercropState {
  readonly companionId: string;
  readonly plantedYearIndex: number;
  readonly plantedDay: number;
  readonly terminatedYearIndex?: number;
  readonly terminatedDay?: number;
  readonly grazing: readonly CoverGrazingRecord[];
}

/** One bounded annual yield observation for a perennial block. */
export interface PerennialYieldRecord {
  readonly year: number;
  readonly score: number;
}

/** One bounded soil-amendment application on a field. */
export interface AmendmentRecord {
  readonly id: string;
  readonly amendmentId: string;
  readonly appliedYearIndex: number;
  readonly appliedDay: number;
  readonly untilDay: number;
  /**
   * Slow-release N credit override (kg/ha). Present when the caller already
   * applied the nutrient mass directly (an on-farm compost windrow), so the
   * amendment record must not credit the same nitrogen a second time.
   */
  readonly nitrogenCreditKgHa?: number;
  /**
   * Applied mass (kg) when the caller spreads its own amendment (an on-farm
   * compost windrow). Absent for catalog-priced per-acre applications.
   */
  readonly appliedKg?: number;
}

/** One bounded installed wildlife control on a field. */
export interface WildlifeControlRecord {
  readonly id: string;
  readonly controlId: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
}

/** One bounded wildlife scouting record on a field. */
export interface WildlifeObservationRecord {
  readonly id: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly values: Readonly<Record<string, number>>;
}

/** Field-local wildlife truth; absent keys are canonically omitted. */
export interface WildlifeFieldState {
  readonly controls: readonly WildlifeControlRecord[];
  readonly observations: readonly WildlifeObservationRecord[];
  /** Expired controls retired by a later install, kept readable as history. */
  readonly controlHistory?: readonly WildlifeControlRecord[];
}

/** One bounded management zone within a field. */
export interface ManagementZoneState {
  readonly id: string;
  readonly name?: string;
  /** Stable parent zone id for nested zone definitions. */
  readonly parentZoneId?: string;
  readonly acres: number;
  readonly soilClass?: string;
  readonly slopePct?: number;
  readonly drainageClass?: 'poor' | 'moderate' | 'good' | 'excessive';
  /** Relative yield potential index 0..200 (100 = field average). */
  readonly yieldPotentialPct?: number;
  readonly cropId?: string;
  /** Soil samples aggregated into this zone, when built from grid sampling. */
  readonly sampleCount?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
  readonly ph?: number;
  readonly organicMatterPct?: number;
}

/** One planned or applied variable-rate prescription line for a zone. */
export interface ManagementPrescriptionState {
  readonly id: string;
  readonly zoneId: string;
  readonly productId: string;
  readonly ratePerAcre: number;
  readonly unit: string;
  readonly status: 'planned' | 'applied' | 'failed';
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
}

/** One dated scouting observation for a field. */
export interface ScoutingObservationState {
  readonly id: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly focus?: 'pest' | 'weed' | 'nutrient' | 'moisture' | 'stand';
  /** Zone this read was scoped to; absent means a whole-field read. */
  readonly zoneId?: string;
  /** Observed pest/weed/disease pressure 0..1. */
  readonly pressure: number;
  /**
   * Per-guild noised observation 0..1. Purpose: a mixed-guild walk stores the
   * disease reading beside the weed reading so a higher weed pressure never
   * hides a disease threshold (or misnames the alert profile).
   */
  readonly guildPressure?: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  };
  /** Observation noise band 0..1; lower is more confident. */
  readonly uncertainty: number;
  readonly source: 'walk' | 'trap' | 'sensor' | 'drone' | 'report';
  readonly treatment?: {
    readonly treat: boolean;
    readonly economicThreshold: number;
    readonly currentPressure: number;
    readonly profileId: string;
  } | null;
  readonly note?: string;
}

/** Crop-specific quality state carried by a field/lot. */
export interface FieldCropQualityState {
  readonly cropId: string;
  /** Alfalfa and other perennial stand age in completed years. */
  readonly standAgeYears?: number;
  /** Potato curing days accumulated since lifting. */
  readonly curingDays?: number;
  /** Potato blight pressure 0..1 (latest Night reading). */
  readonly blightPressure?: number;
  /**
   * Season-peak potato blight pressure 0..1. Purpose: the harvest blight-timing
   * grade and cure penalty must remember a wet blight season even if the final
   * night is dry, so the nightly writer ratchets this to the maximum seen.
   */
  readonly peakBlightPressure?: number;
  /** Day of the season-peak blight reading (crop-year run day). */
  readonly peakBlightDay?: number;
  /** Sugar-beet sugar content share 0..1. */
  readonly sugarContentPct?: number;
  /** Sugar-beet tare/soil share 0..1. */
  readonly tarePct?: number;
  /** Expected storability index 0..1. */
  readonly storability?: number;
}

/** One bounded prior-season record for rotation, yield and carryover. */
export interface FieldHistoryEntry {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly yieldPerAcre?: number;
  /**
   * Banked cover-crop nitrogen credit (lb/ac) at termination. Purpose: keeps
   * the cover-mix credit out of the harvest `yieldPerAcre` slot. Owner:
   * engine cover termination; Sync: legacy rows fall back to `yieldPerAcre`.
   */
  readonly nitrogenCreditLbAc?: number;
}

/** One bounded completed tillage pass record (depth, passes, seedbed). */
export interface TillageHistoryEntry {
  readonly orderId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly depthCm: number;
  readonly passes: number;
  readonly seedbedQuality: number;
}
