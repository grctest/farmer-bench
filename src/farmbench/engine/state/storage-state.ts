/**
 * Storage state (split from `types.ts` for the 1,250-line file-size gate).
 * Pure move with re-exports; no behavior change (POST hardening).
 */
import type { FlowerQualityState } from '../flower-quality.ts';
import type { SpecialtyIdentityRecord } from '../specialty-contracts.ts';
import type { QualityGrade, SeedLotState } from './foundation-seams.ts';

// @lat: [[state-seams#State seams#Field and records]]
/** Structured structure state exchanged between storage state callers. */
export interface StructureState {
  id: string;
  name: string;
  capacity: number;
  capacityUnit: string;
  condition: number;
  resaleValueCents: number;
  /**
   * T4 bin-prep ritual (optional, bounded, JSON-safe plain numbers/booleans).
   * Absent = never prepped (unprepped multiplier 1.0); canonical JSON omits
   * absent keys so legacy hashes are unchanged.
   */
  lastBinPrepYearIndex?: number;
  lastBinPrepDay?: number;
  binBaited?: boolean;
  /**
   * Optional link from a bushel structure to its `grain_bin`/`silo`
   * infrastructure asset. Purpose: failed-storage spoilage and store refusals
   * must price the bin the lot actually occupies, not every failed asset on the
   * farm. Owner: infrastructure/storage; Sync: an absent link means no failure
   * penalty; canonical JSON omits it so legacy openings keep their hash.
   */
  readonly infrastructureAssetId?: string;
  readonly bunchCapacity?: number;
  readonly holdingTempC?: number;
  readonly holdingRhPct?: number;
}

/** Persisted open-air staging record for an unstored grain/oilseed lot. */
export interface StagedExposureState {
  readonly sinceYearIndex: number;
  readonly sinceDay: number;
  readonly nightsPriced: number;
  readonly covered: boolean;
  readonly verminControlled: boolean;
  readonly coveredYearIndex?: number;
  readonly coveredDay?: number;
  readonly verminControlledYearIndex?: number;
  readonly verminControlledDay?: number;
  readonly inCart?: boolean;
}

/** Structured inventory lot state exchanged between storage state callers. */
export interface InventoryLotState {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  valueCents: number;
  /** Field the lot originated from, when known; lets sales attribute to a field. */
  readonly fieldId?: string;
  /**
   * Farm-mixed TMR ration seam: a `tmr-ration` lot carries the components and
   * setting it was actually mixed from, so feeding it later cannot invent
   * completeness or erase an overdue mixer calibration. `components` uses
   * catalog feed SKU ids; `grainSharePct` is the grain kg share at mix time.
   */
  readonly components?: readonly string[];
  readonly grainSharePct?: number;
  readonly tmrMix?: {
    readonly mixedByMachineId: string;
    readonly componentKg: Readonly<Record<string, number>>;
    readonly grainSharePct: number;
    readonly calibrationDebitPct: number;
    readonly mixingHours: number;
    readonly fuelBurnL: number;
    readonly wearPoints: number;
    readonly frozenSilage?: boolean;
    readonly soakedHay?: boolean;
    readonly pad?: {
      readonly waterFraction?: number;
      readonly temperatureC?: number;
      readonly trafficOverride?: boolean;
    };
  };
  readonly specialtyIdentity?: SpecialtyIdentityRecord;
  /** Foundation seam (02): seed-lot identity; undefined means ungraded bulk. */
  readonly seedLot?: SeedLotState;
  /** Foundation seam (02): named lot id minted at order time. */
  readonly seedLotId?: string;
  storageStructureId?: string;
  /**
   * Cold-holding structure stamped on a finished processed lot whose raw
   * source was cooler-held. Purpose: finished goods are kg-denominated and
   * cannot share a bunch-capacity cooler's `storageStructureId` accounting,
   * but the shelf-life multiplier still needs the holding temperature.
   * Owner: value-added processing; Sync: read by finishedShelfLifeMultiplier.
   */
  coldHoldingStructureId?: string;
  /** Persisted staging state: present only while a grain lot sits outdoors. */
  stagedExposure?: StagedExposureState;
  /** Fractional bushels carried between Night storage settlements. */
  storageLossRemainderBu?: number;
  /** Ordinal of the last completed Night storage settlement for this lot. */
  lastNightStorageOrdinal?: number;
  /** Wet-holding hours actually priced by the most recent Night settlement. */
  lastWetHoursPriced?: number;
  wetHoldingHours?: number;
  wetHoldingLimitHours?: number;
  /**
   * Pre-drying wet-holding snapshot. Purpose: drying removes the live wet
   * clock (a dry lot must stop paying wet-bin spoilage), but the mycotoxin
   * risk accumulated before drying must still cap the sale grade (GD-07).
   * Owner: drying; Sync: written once by `dryGrainLot`, read by
   * `ownMycotoxinRiskIndexForCoStorage`.
   */
  dryingRiskSnapshot?: {
    readonly moisturePct: number;
    readonly grainTemperatureC: number;
    readonly wetHoldingHours: number;
  };
  moisturePct?: number | null;
  testWeight?: number | null;
  /**
   * Harvest protein carried beside `harvestReport.proteinPct`. Purpose: the
   * malting gate reads the lot-carried measurement without a caller claim.
   * Owner: the harvest writer; Sync: absent on non-grain lots.
   */
  readonly proteinPct?: number | null;
  /** Grain temperature and humidity captured at bin entry, used by dust-fire and spoilage gates. */
  readonly grainTemperatureC?: number;
  readonly grainHumidityPct?: number;
  grade?: string | null;
  /**
   * Grade the lot carried before a processing/grading step changed it.
   * Written at the step that changes `grade`, so a readout can show was→now.
   */
  preProcessingGrade?: string | null;
  /**
   * Disclosure-only settlement basis for perennial fruit lots: an instant sale
   * at recorded book value, with no cooler read and no holding-time discount.
   * Written at harvest, read at sale, never caller-supplied, so a lot cannot be
   * relabelled as cooled; the literals are fixed disclosures.
   */
  readonly fruitSaleBasis?: {
    readonly saleBasis: 'instant-sale';
    readonly holdingWindow: 'none';
    readonly holdingTimeDiscountCents: 0;
  };
  /**
   * State-derived Fusarium/DON risk captured at harvest. Purpose: a high-pressure,
   * unsprayed head-blight window must reject malting grade and premium at every
   * later sale, even if paperwork still says in-spec. Owner: harvest grading;
   * Sync: written once from disease pressure, bounded 0..100, and read by the
   * malting quality/contract gates and inventory observations.
   */
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
  /**
   * Pesticide-profile economics settled on this lot. Purpose: a spray booked
   * from a `PEST_PROFILES` entry carries its cost and efficacy into grading so
   * advisory profile figures cannot diverge from the paid treatment.
   * Owner: the spray work-order completion path; Sync: profile id must resolve
   * in `PEST_PROFILES` and the figures stay bounded to that entry.
   */
  readonly pestEconomics?: import('../pests.ts').PestSettlementEconomics;
  /**
   * Combine-loss idempotency stamp. Purpose: a repeated completion cannot
   * apply the same rotor/header loss twice to one harvested lot.
   * Owner: the harvest completion path; Sync: written once per harvest work
   * order and read by later sale and NAV consumers.
   */
  readonly combineLossApplied?: boolean;
  /**
   * Forage price factor captured at cutting. Purpose: stage and curing quality
   * must persist on the lot so a later sale cannot regrade it from a caller
   * label. Owner: the forage cutting/termination path; Sync: bounded to the
   * published forage price band and read by storage/spoilage settlement.
   */
  readonly foragePriceFactor?: number;
  /**
   * State-derived settlement value multiplier stamped at harvest. Purpose: a
   * root crop quality factor above 1 (high-sucrose sugar beet) must reach
   * settlement, but no sale caller may raise the payable from a label. Owner:
   * harvest settlement; Sync: written once at harvest from the same factor that
   * computed `valueCents`, read by `settledLotPriceCents` and capped at 1.2.
   */
  readonly settledValueFactor?: number;
  /**
   * Persisted pond identity for a harvested fish lot. Purpose: the fish grade
   * gate resolves the lot back to its pond without trusting a caller id.
   * Owner: animal enterprises; Sync: written once at harvest, absent on legacy
   * fish lots which stay gated by their stamped lot grade.
   */
  readonly sourcePondId?: string;
  /** Foundation seam (06): explicit degrade ladder for settlement. */
  readonly qualityGrade?: QualityGrade;
  harvestReport?: import('../harvest.ts').CropHarvestReport;
  /** Crop-specific quality and storage state retained with the lot. */
  storageQuality?: InventoryStorageQualityState;
  /**
   * Zone provenance from a zoned harvest. Purpose: a per-zone lot must stay
   * attributable to its field, zone and cut on every later read, never a
   * whole-field id. Owner: zone harvest commit; Sync: absent on whole-field
   * lots, and the lot id already carries the same field/zone/year scope.
   */
  readonly fieldId?: string;
  readonly zoneId?: string;
  readonly cutNumber?: number;
  /**
   * Heat-damage idempotency stamp. Purpose: a repeated or no-op `dry_batch`
   * call cannot haircut the same lot twice; only a genuinely wetter batch may
   * replace it. Owner: the drying tool; Sync: `moisturePct` is the pre-dry
   * moisture and `share` the discount applied by that one batch.
   */
  readonly heatDamageApplied?: {
    readonly tempC: number;
    readonly share: number;
    readonly moisturePct: number;
  };
  readonly sourceHerdId?: string;
  readonly headAlreadyRemoved?: number;
  /** Weaned-stock premium transferred from live head into this lot. */
  readonly weanedPremiumCents?: number;
  readonly quarantined?: boolean;
  /** Persisted floor-egg contamination share (0..1) stamped at collection. */
  readonly eggContaminationPct?: number;
  readonly origin?: {
    readonly herdId: string;
    readonly day: number;
    readonly yearIndex: number;
  };
  /** State-derived quality captured at processing, so removing the herd cannot
   * upgrade a meat lot by forgetting its health, weight or welfare history. */
  readonly processingQuality?: {
    readonly grade: string;
    readonly welfareScore: number;
    readonly avgWeightKg: number;
    readonly healthPct: number;
    readonly diseaseActive: boolean;
    /** Observed/derived feed conversion captured at processing, when priced. */
    readonly feedConversionRatio?: number;
  };
  readonly processedFromLotId?: string;
  readonly testedRfv?: number;
  readonly lotHoldUntilTick?: number | undefined;
  /**
   * Replay-stable residue outcome persisted by the lab/sale gate. Purpose: a
   * retry reads the same result instead of re-rolling a seeded draw. Owner:
   * food-safety; Sync: shape matches `ResidueTestResult` and is validated by
   * `assertFoodSafetyState` so a forged label cannot enter persisted state.
   */
  readonly residueTestResult?: {
    readonly tested: boolean;
    readonly passed: boolean;
    readonly reason: 'OK' | 'RESIDUE' | 'FOREIGN_MATTER';
    readonly riskPct: number;
    readonly fineCents: number;
  };
  /**
   * Number of paid re-screens run on a residue-failed lot (H-01). Purpose:
   * allow one re-test after the treatment withdrawal clears; a second failure
   * leaves disposal as the only lawful exit.
   */
  readonly residueTestRetests?: number;
  /**
   * Milk quality settled at collection. Purpose: grade and component truth
   * ride the lot so a later herd-state change or caller label cannot reprice
   * an already-collected shipment. Owner: livestock collection; Sync: values
   * are written once by `collectLivestock` from the single pricing authority.
   */
  readonly milkFatPct?: number;
  readonly milkProteinPct?: number;
  readonly scc?: number;
  readonly componentMultiplier?: number;
  readonly sccDiscount?: number;
  readonly netPriceMultiplier?: number;
  /**
   * Collection-time milk gate snapshot. Purpose: a hold, positive antibiotic
   * screen or warm-tank reading must survive the source herd row being culled
   * or reduced to zero head; the sale gate falls back to these persisted
   * values when the origin herd is gone. Owner: livestock collection.
   */
  readonly milkHoldUntilTick?: number;
  readonly antibioticScreenPositive?: boolean;
  readonly tankTempC?: number;
  readonly fireQuarantinedBy?: string;
  readonly collectedOrdinal?: number;
  readonly expiryDay?: number;
  /**
   * Absolute day ordinal (yearIndex * 365 + day) after which a delivered
   * crop-protection lot is past its label shelf life and must not be applied.
   * Purpose: expiry is a clock fact, not a lot-id substring. Owner: the input
   * delivery path; Sync: written once from `CROP_PROTECTION_LABELS` shelf life
   * and read by the `spray_field` expiry gate and `get_inventory`.
   */
  readonly shelfLifeExpiresOrdinal?: number;
  // @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Timing and retention]]
  readonly productExpiryDay?: number;
  /** Resolved aeration air and the day-bounded fan-hour counter; written only by `aerateGrainLot`. */
  readonly lastAerationAir?: {
    readonly airTemperatureC: number;
    readonly relativeHumidityPct: number;
    readonly day: number;
    readonly yearIndex: number;
    readonly source: 'weather';
  };
  readonly aerationFanHoursOnDay?: number;
  readonly aerationFanHoursDay?: number;
  readonly aerationFanHoursYearIndex?: number;
  /** Co-stored mates' risk indexes, refreshed by the Night storage pass. */
  readonly coStoredMateRiskIndexes?: readonly number[];
  /**
   * Root harvest lot an onboard tank remainder descends from. Always the root
   * `L-<order id>`, so one lookup reaches every descendant after a partial unload.
   */
  readonly grainTankRemainderOf?: string;
  /**
   * Truck machine currently carrying this lot after an `unload_grain` to a
   * truck. Purpose: a truck load is neither a bin nor a combine-tank onboard
   * lot, so this stamp keeps it out of the onboard set while a `haul_grain`
   * order can still pick the lot up by id. Owner: machinery logistics.
   */
  readonly truckLoadMachineId?: string;
}

/** Crop-specific handling and storage state for an inventory lot. */
export interface InventoryStorageQualityState {
  /** Crop the quality record belongs to; must match the lot's product. */
  readonly cropId?: string;
  /** Curing/holding days completed before storage. */
  readonly curingDays?: number;
  /**
   * Days of the post-harvest cure completed (0..curingDays). Purpose: the
   * 13-16 C wound-healing cure is a clock, not a static harvest stamp, so the
   * Night pass advances it and the storage readouts disclose the phase.
   * Owner: crop quality; Sync: written by `advanceStoredCropQuality`.
   */
  readonly cureElapsedDays?: number;
  /**
   * Absolute day ordinal (`yearIndex * 365 + day`) the cure completes.
   * Purpose: lets the storage view say when curing finishes without
   * recomputing the calendar from storedDay. Owner: crop quality; Sync:
   * written with `cureElapsedDays`.
   */
  readonly curedAtOrdinal?: number;
  /** Storability index 0..1 (potato/root crops); higher holds longer. */
  readonly storability?: number;
  /** Cumulative storage loss share 0..1. */
  readonly storageLossPct?: number;
  /**
   * Share of `storageLossPct` already applied to the lot's quantity/value by a
   * physical shrink pass. Owner: crop quality; Sync: the settlement dock
   * subtracts this share so an already value-reduced lot is not docked twice.
   */
  readonly settledLossPct?: number;
  /** Sugar content share 0..1 (sugar beet). */
  readonly sugarContentPct?: number;
  /** Tare/soil share 0..1 (sugar beet). */
  readonly tarePct?: number;
  /**
   * Root-clamp condition at storage entry. Purpose: lets the Night pass price
   * warm/wet/frozen holding instead of treating every clamp as ideal, and keeps
   * a protected lot inside its catalog holding window. Owner: storage; Sync:
   * written once by `store_root_crop` from the chosen condition/protection
   * argument, never inferred from a later sale label.
   */
  readonly clampCondition?: 'protected' | 'warm' | 'wet' | 'frozen';
  /**
   * Published clamp-hold duration in days. Purpose: bounds a root lot's planned
   * stay in the clamp to the catalog 10-30 day window so an out-of-band hold is
   * refused before the lot is accepted. Owner: storage; Sync: validated by
   * `store_root_crop` and read by the storage-status/observation view.
   */
  readonly clampHoldDays?: number;
  /** First day the lot entered storage. */
  readonly storedYearIndex?: number;
  readonly storedDay?: number;
  /**
   * Calendar day the lot was lifted. Purpose: the decay/holding clock starts
   * at cellaring, not harvest, so field-to-store lag stays visible without
   * charging the storage window. Absent on legacy lots. Owner: storage; Sync:
   * stamped by `store_root_crop` when it restamps `storedYearIndex`.
   */
  readonly harvestYearIndex?: number;
  readonly harvestDay?: number;
  /**
   * Grade the lot carried when it entered storage. Purpose: lets drying recover
   * at most one age-lost ladder step without upgrading a harvest-grade lot that
   * was never downgraded by storage age. Owner: storage; Sync: stamped once by
   * `storageQualityAtBinEntry`.
   */
  readonly gradeAtStorageEntry?: string;
  /**
   * Handling class of the stored lot. Purpose: lets one night pass apply the
   * correct loss curve (root/grain shrink vs produce rot, chilling injury and
   * ornamental vase-life decay) without trusting a caller label. Owner: crop
   * quality; Sync: must match the catalog grain-handling profile's
   * `handling_class` for `cropId`, including `ornamental` for cut flowers.
   */
  readonly handlingClass?:
    | 'grain'
    | 'oilseed'
    | 'root'
    | 'produce'
    | 'forage'
    | 'ornamental';
  /** Forage bale moisture percent at storage entry. */
  readonly moisturePct?: number;
  /** Forage storage kind; selects the published monthly loss band. */
  readonly storageId?: string;
  /** True when a nightly forage pass already owns quantity shrink. */
  readonly nightlySpoilageOwned?: boolean;
  /** Actual holding temperature in Celsius recorded at cool store entry. */
  readonly holdingTempC?: number;
  /** Actual holding relative humidity in percent recorded at cool store entry. */
  readonly holdingRhPct?: number;
  /**
   * Persisted holding tier for ornamental lots. Purpose: an ambient/no-cooler
   * lot must remain distinguishable from a cooler-held lot after the cooler is
   * removed or fails. Owner: storage/flower holding; Sync: written by harvest
   * and `hold_flowers`, read by decay, sale gates and observation.
   */
  readonly holdingMode?: 'cooler' | 'no_cooler';
  /**
   * Forced ventilation state of a root cellar. Purpose: the authoritative Night
   * decay path prices an unventilated cellar above the catalog band; a later
   * `configure_root_store` correction is visible on the same lot. Owner:
   * storage; Sync: defaults to on at store entry and is bounded to a boolean.
   */
  readonly ventilationOn?: boolean;
  /** Persisted floor-egg contamination share (0..1) stamped at collection. */
  readonly eggContaminationPct?: number;
  /**
   * Immutable-at-harvest flower grade snapshot decayed by the Night pass.
   * Purpose: a later sale cannot regrade a bunch by caller label, and vase-life
   * decay has a persisted starting point. Owner: crop quality/flower quality;
   * Sync: written by `harvestQualityOverlay` and advanced by
   * `advanceStoredCropQuality`; validated by the storage invariant.
   */
  readonly flowerQuality?: FlowerQualityState;
  /**
   * Ordinal of the last Night flower-decay pass. Purpose: a repeated Night tick
   * cannot decay the same bunch twice. Owner: crop quality; Sync: written with
   * `flowerQuality` and bounded to a non-negative safe integer.
   */
  readonly lastFlowerDecayOrdinal?: number;
  /**
   * Ordinal of the last Night sugar/tare clamp-decay pass. Purpose: sugar and
   * tare decay are applied only incrementally, so a repeated Night tick cannot
   * compound the full elapsed-day decrement onto already-decayed values.
   * Owner: crop quality; Sync: written by `advanceStoredCropQuality` and
   * bounded to a non-negative safe integer.
   */
  readonly lastSugarDecayOrdinal?: number;
}
