/** Models subsurface tile drainage, wet spots, and grassed waterways. */

import { contractorRate } from './commercial-helpers.ts';
import { BASE_RATE_CENTS } from './contractor-capacity.ts';
import { isTrafficable, type SoilState } from './soil.ts';
import { controlledDrainageRetention } from './water-operations.ts';
import { fieldSetbackDistancesFromFeatures } from './water-rights.ts';

/** Fraction of design flow a controlled outlet passes after water-table retention. */
function outletControlFactor(
  field: FieldDrainage,
  currentDay?: number,
  wetness?: { readonly waterMm: number; readonly fieldCapacityMm: number },
): number {
  if (field.outletControl !== 'controlled') return 1;
  const retention = controlledDrainageRetention(
    field,
    currentDay ?? field.outletSetDay ?? 0,
    wetness,
  );
  return Math.max(0, 1 - retention);
}

/**
 * Drainage factor for a blocked outlet. A freshly blocked outlet keeps the
 * 0.25 legacy throttle; every further blocked day adds retention until a 0.10
 * floor, so a long-blocked outlet retains more of each rainfall event.
 */
export function blockedOutletFactor(
  field: Pick<FieldDrainage, 'outletBlocked' | 'outletBlockedSinceDay'>,
  currentDay?: number,
): number {
  if (field.outletBlocked !== true) return 1;
  const blockedSince = field.outletBlockedSinceDay;
  if (
    currentDay === undefined ||
    blockedSince === undefined ||
    !Number.isFinite(currentDay) ||
    !Number.isFinite(blockedSince)
  ) {
    return 0.25;
  }
  const daysBlocked = Math.min(30, Math.max(0, currentDay - blockedSince));
  return Math.min(0.25, Math.max(0.1, 0.25 - daysBlocked * 0.005));
}

export interface TileSystem {
  readonly spacingM: number;
  readonly depthM: number;
  readonly drainageCoefficientMmPerDay: number;
  readonly installCostCentsPerAcre: number;
}

/** Structured field drainage exchanged between tile drainage callers. */
export interface FieldDrainage {
  readonly acres: number;
  readonly tileInstalled: boolean;
  readonly tile: TileSystem | null;
  readonly wetSpotFraction: number;
  readonly waterwayFraction: number;
  /** Tile working condition 0..1; omitted means as-new. Provisional. */
  readonly tileCondition?: number;
  /** Roots/rodents/collapse has blown out a tile run until repaired. */
  readonly tileBlowout?: boolean;
  /** What the storm did when it blew the tile out, for the repair receipt. */
  readonly tileBlowoutDetail?: {
    readonly cause: string;
    readonly drainageCoefficientBeforeMmPerDay: number;
    readonly drainageCoefficientAfterMmPerDay: number;
    readonly wetSpotFraction: number;
    readonly repairCostCents: number;
    readonly yearIndex: number;
    readonly day: number;
  };
  /** Outlet is blocked or submerged, throttling the whole system. */
  readonly outletBlocked?: boolean;
  /** Outlet height control: free drainage or water-table retention. */
  readonly outletControl?: 'free' | 'controlled';
  /** Day the outlet setting was last changed. */
  readonly outletSetDay?: number;
  /** Crop-year day the outlet was blocked, so the throttle can age. */
  readonly outletBlockedSinceDay?: number;
  /**
   * Service derate 0..1 persisted from failed ditch/culvert/lane/entrance
   * assets. Purpose: agronomy reads this seam directly, so the published
   * infrastructure derate must travel with the field. Owner: infrastructure.
   * Sync: written by `applyInfrastructureServiceDerates`; 1 means no asset
   * derate, so legacy fields are unchanged.
   */
  readonly assetServiceFactor?: number;
  /** Grassed waterway condition 0..1; omitted means fully functional. */
  readonly waterwayCondition?: number;
  /** Last night's remaining surface pond depth (mm) after drainage. */
  readonly pondDepthMm?: number;
  /**
   * Last night's persisted trafficability gain (0..0.25).
   * Purpose: a Night pass records the drained reopening benefit once so the
   * trafficability gate can read it without re-deriving the curve.
   * Owner: engine/tile-drainage.ts. Sync: `drainageNightEffects` writes it on
   * its decayed field; blowout/blocked outlets drive it toward 0.
   */
  readonly trafficabilityGain?: number;
  /** Crop-year day of the last tile inspection or repair. */
  readonly lastTileInspectionDay?: number;
  readonly lastTileInspectionYear?: number;
  /**
   * Crop year the current tile run was installed. Purpose: age-aware blowout
   * probability needs a persisted install year so the live path supplies
   * `yearsSinceInstall` instead of always defaulting to zero. Owner:
   * engine/tile-drainage.ts. Sync: set by `installTile` callers; absent on
   * legacy fields means age is not penalized.
   */
  readonly installYearIndex?: number;
  /**
   * Crop year of the last storm blowout on this field. Purpose: the nightly
   * storm roll is at most once per field per season; a repaired run cannot be
   * blown out again the same year. Owner: engine/tile-drainage.ts. Sync: read
   * by `tileBlowoutCooldownActive`, written by `stampTileBlowoutSeason` in the
   * Night settlement pass. Absent means no blowout has been persisted yet.
   */
  readonly lastBlowoutYearIndex?: number;
}

/**
 * Surface pond depth at which standing water blocks field work even when the
 * soil profile itself is still below the wetness threshold. Published so the
 * trafficability gate, alerts and tools read one number.
 */
export const TRAFFICABILITY_POND_MM = 1;

/**
 * WFPS relief a fully effective tile run gives before the waterlogging stress
 * curve: 0.10 of the 0.55–0.80 onset/full band, so a healthy tile moves the
 * factor by more than a token amount without erasing the stress channel.
 */
export const DRAINED_WATERLOGGING_RELIEF_WFPS = 0.1;

/** Conventional pattern tile for heavy soils: 15 m spacing at 1.1 m depth. */
export const DEFAULT_TILE_SYSTEM: TileSystem = {
  spacingM: 15,
  depthM: 1.1,
  drainageCoefficientMmPerDay: 12,
  installCostCentsPerAcre: 95000,
};

/**
 * Provisional physical envelope around the published 15 m / 1.1 m / 12 mm/day
 * design. Purpose: reject an unbounded caller-supplied drain at a fixed price.
 * Owner: engine/tile-drainage.ts; validation limits, estimate/low, not claimed
 * calibrated catalog values (pending M2-14/M2-20). Sync: the shipped default
 * must remain inside every band.
 */
export const TILE_DESIGN_BOUNDS: Readonly<{
  readonly spacingM: readonly [number, number];
  readonly depthM: readonly [number, number];
  readonly drainageCoefficientMmPerDay: readonly [number, number];
}> = {
  spacingM: [5, 60],
  depthM: [0.3, 3],
  drainageCoefficientMmPerDay: [1, 50],
};

/** Validates a tile design before it is applied to a field. */
export function validateTileSystem(system: TileSystem): void {
  if (!Number.isFinite(system.spacingM) || system.spacingM <= 0) {
    throw new RangeError('tile spacing must be finite and positive');
  }
  if (
    system.spacingM < TILE_DESIGN_BOUNDS.spacingM[0] ||
    system.spacingM > TILE_DESIGN_BOUNDS.spacingM[1]
  ) {
    throw new RangeError(
      `tile spacing must be within ${TILE_DESIGN_BOUNDS.spacingM.join('..')} m`,
    );
  }
  if (!Number.isFinite(system.depthM) || system.depthM <= 0) {
    throw new RangeError('tile depth must be finite and positive');
  }
  if (
    system.depthM < TILE_DESIGN_BOUNDS.depthM[0] ||
    system.depthM > TILE_DESIGN_BOUNDS.depthM[1]
  ) {
    throw new RangeError(
      `tile depth must be within ${TILE_DESIGN_BOUNDS.depthM.join('..')} m`,
    );
  }
  if (
    !Number.isFinite(system.drainageCoefficientMmPerDay) ||
    system.drainageCoefficientMmPerDay <= 0
  ) {
    throw new RangeError('drainage coefficient must be finite and positive');
  }
  if (
    system.drainageCoefficientMmPerDay <
      TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay[0] ||
    system.drainageCoefficientMmPerDay >
      TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay[1]
  ) {
    throw new RangeError(
      `drainage coefficient must be within ${TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay.join('..')} mm/day`,
    );
  }
  if (
    !Number.isSafeInteger(system.installCostCentsPerAcre) ||
    system.installCostCentsPerAcre <= 0
  ) {
    throw new RangeError('tile install cost must be a positive safe integer');
  }
}

/**
 * Bounded default waterway/wet-spot geometry for a newly tiled field.
 *
 * Purpose: geometry was unreachable — the public `install_tile` path pinned
 * both fractions to 0, so waterway conveyance, waterway maintenance and
 * wet-spot ponding could never fire. These provisional defaults are derived
 * from persisted field slope and soil class so an install always carries a
 * positive geometry, and every value stays inside [0, `*_FRACTION_MAX`].
 * Owner: engine/tile-drainage.ts. Sync: the public tool may override either
 * fraction with a caller value validated to the same [0, 1] band.
 */
export const WATERWAY_FRACTION_MAX = 0.25;
export const WET_SPOT_FRACTION_MAX = 0.35;

export function derivedDrainageGeometry(input: {
  readonly slopePct: number;
  readonly soilClass: string;
}): { readonly waterwayFraction: number; readonly wetSpotFraction: number } {
  const slopePct = Number.isFinite(input.slopePct)
    ? Math.max(0, input.slopePct)
    : 0;
  const waterwayFraction =
    Math.round(Math.min(WATERWAY_FRACTION_MAX, slopePct / 40) * 1000) / 1000;
  const soilClass = typeof input.soilClass === 'string' ? input.soilClass : '';
  const wetSpotFraction = soilClass.startsWith('C')
    ? 0.2
    : soilClass.startsWith('B')
      ? 0.12
      : 0.06;
  return {
    waterwayFraction: Math.max(
      0,
      Math.min(WATERWAY_FRACTION_MAX, waterwayFraction),
    ),
    wetSpotFraction: Math.max(
      0,
      Math.min(WET_SPOT_FRACTION_MAX, wetSpotFraction),
    ),
  };
}

/** Per-acre rate scaled to the chosen design coefficient (published 12 mm/day = base). */
export function tileInstallRateCentsPerAcre(system: TileSystem): number {
  validateTileSystem(system);
  const ratio = Math.max(
    0.25,
    system.drainageCoefficientMmPerDay /
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
  );
  return Math.max(1, Math.round(system.installCostCentsPerAcre * ratio));
}

/** Catalog-cost installation for tile: acres multiplied by the design-scaled rate. */
export function tileInstallationCostCents(
  acres: number,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
  remainingCapacityPct?: number,
): number {
  validateTileSystem(system);
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('tile acres must be finite and positive');
  }
  const ratio = Math.max(
    0.25,
    system.drainageCoefficientMmPerDay /
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
  );
  const ratePerAcre =
    remainingCapacityPct === undefined
      ? tileInstallRateCentsPerAcre(system)
      : Math.max(
          1,
          Math.round(
            contractorRate(BASE_RATE_CENTS.tiling, remainingCapacityPct) *
              ratio,
          ),
        );
  return Math.round(acres * ratePerAcre);
}

/**
 * Condition- and blowout-priced residual of installed tile drainage. This is
 * the single tile valuation seam: scored NAV carries it in the `structures`
 * bucket and a land sale pays it out to the seller rather than writing it off.
 */
export function fieldTileDrainageValueCents(
  drainage: FieldDrainage | null | undefined,
): number {
  if (!drainage?.tileInstalled || drainage.tile === null) return 0;
  const design = drainage.tile.drainageCoefficientMmPerDay;
  if (!Number.isFinite(design) || design <= 0) return 0;
  const condition = Math.max(0, Math.min(1, drainage.tileCondition ?? 1));
  const blowout = drainage.tileBlowout === true ? 0.15 : 1;
  const basis = tileInstallationCostCents(drainage.acres, drainage.tile);
  return Math.round(basis * condition * blowout);
}

// @lat: [[land-water#Land, leases, and water#Drainage]]
/** Installs tile on a field, returning the updated drainage record. */
export function installTile(
  field: FieldDrainage,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
  geometry?: {
    readonly waterwayFraction?: number;
    readonly wetSpotFraction?: number;
  },
): FieldDrainage {
  validateTileSystem(system);
  const candidate: FieldDrainage = {
    ...field,
    waterwayFraction: Math.max(
      0,
      Math.min(
        WATERWAY_FRACTION_MAX,
        geometry?.waterwayFraction ?? field.waterwayFraction,
      ),
    ),
    wetSpotFraction: Math.max(
      0,
      Math.min(
        WET_SPOT_FRACTION_MAX,
        geometry?.wetSpotFraction ?? field.wetSpotFraction,
      ),
    ),
  };
  assertFieldDrainage(candidate);
  return {
    ...candidate,
    tileInstalled: true,
    tile: { ...system },
    waterwayCondition: candidate.waterwayCondition ?? 1,
  };
}

/** Sets or clears a blocked outlet so throttling can arise outside a blowout. */
export function setOutletBlocked(
  field: FieldDrainage,
  blocked: boolean,
  currentDay?: number,
): FieldDrainage {
  assertFieldDrainage(field);
  if (!blocked) {
    const { outletBlockedSinceDay: _cleared, ...rest } = field;
    return { ...rest, outletBlocked: false };
  }
  return {
    ...field,
    outletBlocked: true,
    ...(currentDay === undefined
      ? field.outletBlockedSinceDay === undefined
        ? {}
        : { outletBlockedSinceDay: field.outletBlockedSinceDay }
      : { outletBlockedSinceDay: currentDay }),
  };
}

/**
 * Effective drainage coefficient after condition, blowout, blocked-outlet and
 * controlled-outlet retention losses. Controlled outlets hold part of the flow
 * for water-table management; a blocked outlet or blown run still drains a
 * little, never more than design.
 */
export function effectiveDrainageCoefficientMmPerDay(
  field: FieldDrainage,
  currentDay?: number,
  wetness?: { readonly waterMm: number; readonly fieldCapacityMm: number },
): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled || field.tile === null) return 0;
  const condition = Math.max(0, Math.min(1, field.tileCondition ?? 1));
  const blowout = field.tileBlowout === true ? 0.15 : 1;
  const outlet = blockedOutletFactor(field, currentDay);
  // A blocked outlet is fully throttled; the controlled-outlet retention must
  // not compound its 0.25 legacy throttle into a second reduction.
  const control =
    field.outletBlocked === true
      ? 1
      : outletControlFactor(field, currentDay, wetness);
  const assetService = Math.max(0, Math.min(1, field.assetServiceFactor ?? 1));
  return (
    field.tile.drainageCoefficientMmPerDay *
    condition *
    blowout *
    outlet *
    control *
    assetService
  );
}

/** Subsurface drainage in mm over `hours`, capped by the design coefficient. */
export function dailyTileDrainageMm(
  field: FieldDrainage,
  excessWaterMm: number,
  hours = 24,
  currentDay?: number,
): number {
  assertFieldDrainage(field);
  if (!Number.isFinite(excessWaterMm) || excessWaterMm < 0) {
    throw new RangeError('excess water must be finite and non-negative');
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('drainage hours must be finite and non-negative');
  }
  const capacityMm =
    effectiveDrainageCoefficientMmPerDay(field, currentDay) *
    Math.min(1, hours / 24);
  return Math.min(excessWaterMm, capacityMm);
}

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Tile drainage, soil water, and pollination]]
/**
 * Live-path seam: daily tile drainage for the current soil-water surplus.
 * Uses the design coefficient after condition, blowout, blocked-outlet and
 * controlled-outlet losses, so installing/repairing tile changes the soil
 * water pool that drives WFPS, denitrification and leaching.
 */
export function tileDrainageForSoilWater(input: {
  readonly field: FieldDrainage;
  readonly waterMm: number;
  readonly fieldCapacityMm: number;
  readonly drainageRetentionFactor?: number;
  readonly hours?: number;
  readonly currentDay?: number;
}): number {
  const hours = input.hours ?? 24;
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('drainage hours must be finite and non-negative');
  }
  const retention =
    input.drainageRetentionFactor === undefined
      ? undefined
      : Math.max(0, Math.min(0.9, input.drainageRetentionFactor));
  assertFieldDrainage(input.field);
  // Drainage only starts at field capacity; retention never lowers that
  // threshold. A controlled outlet holds water by passing a smaller share of
  // the drainable excess, never by draining sooner.
  const excessMm = Math.max(0, input.waterMm - input.fieldCapacityMm);
  const capacity =
    effectiveDrainageCoefficientMmPerDay(input.field, input.currentDay) *
    Math.min(1, hours / 24);
  if (input.field.outletControl !== 'controlled') {
    return Math.min(excessMm, capacity);
  }
  const ageRetention = controlledDrainageRetention(
    input.field,
    input.currentDay ?? input.field.outletSetDay ?? 0,
  );
  const tickRetention = retention ?? ageRetention;
  const ageGate = Math.max(0.05, 1 - ageRetention);
  const capacityWithTickRetention = capacity * ((1 - tickRetention) / ageGate);
  return Math.min(excessMm, Math.max(0, capacityWithTickRetention));
}

/**
 * Waterlogging relief attributable to a persisted tile system.
 * Purpose: settlement of a drainage hire reads this from the installed field's
 * drainage seam instead of any caller-supplied economics label.
 * Owner: tile-drainage; derived from drainedWaterloggingFactor, zero until
 * `tileInstalled` is true. Sync: keep the WFPS band shared with that helper.
 */
export function contractorTileWaterloggingRelief(
  field: FieldDrainage,
  waterFilledPoreSpace = 0.7,
): number {
  assertFieldDrainage(field);
  const drained = drainedWaterloggingFactor(waterFilledPoreSpace, field);
  const undrained = drainedWaterloggingFactor(waterFilledPoreSpace, {
    ...field,
    tileInstalled: false,
    tile: null,
    outletBlocked: false,
    outletControl: 'free',
  });
  return Math.round((drained - undrained) * 1000) / 1000;
}

/**
 * Surface pond depth remaining after the wet-spot fraction and drainage gain,
 * expressed in mm. Sound tile clears the wet spots faster than an undrained
 * field, so this feeds both trafficability and the ponding observation.
 */
export function pondDepthMmForField(
  field: FieldDrainage,
  runoffMm: number,
  infiltrationMmPerDay: number,
  currentDay?: number,
): number {
  const days = wetSpotPondingDays(field, runoffMm, infiltrationMmPerDay);
  const gain = drainageTrafficabilityGain(field, currentDay);
  return Math.max(
    0,
    Math.min(runoffMm, days * infiltrationMmPerDay * (1 - gain) * 0.5),
  );
}

/**
 * Waterlogging stress factor with tile relief: a drained field sheds the
 * ponded fraction before the stress curve applies, so drained land always
 * scores at least as well as the same undrained field.
 */
export function drainedWaterloggingFactor(
  waterFilledPoreSpace: number,
  field: FieldDrainage,
  onsetWfps = 0.55,
  fullWfps = 0.8,
  currentDay?: number,
): number {
  assertFieldDrainage(field);
  if (
    !Number.isFinite(waterFilledPoreSpace) ||
    waterFilledPoreSpace < 0 ||
    waterFilledPoreSpace > 1
  ) {
    throw new RangeError('water-filled pore space must be between 0 and 1');
  }
  const reliefShare =
    field.tileInstalled && field.tile !== null
      ? Math.max(
          0,
          Math.min(
            1,
            effectiveDrainageCoefficientMmPerDay(field, currentDay) /
              Math.max(1, field.tile.drainageCoefficientMmPerDay),
          ),
        )
      : 0;
  if (
    !Number.isFinite(onsetWfps) ||
    !Number.isFinite(fullWfps) ||
    onsetWfps < 0 ||
    fullWfps > 1 ||
    fullWfps <= onsetWfps
  ) {
    throw new RangeError('waterlogging WFPS band is invalid');
  }
  const relieved = Math.max(
    0,
    waterFilledPoreSpace - DRAINED_WATERLOGGING_RELIEF_WFPS * reliefShare,
  );
  if (relieved <= onsetWfps) return 1;
  return Math.max(0, 1 - (relieved - onsetWfps) / (fullWfps - onsetWfps));
}

/** Ponded days on the undrained wet-spot fraction after a rain event. */
function wetSpotPondingDays(
  field: FieldDrainage,
  pondedWaterMm: number,
  infiltrationMmPerDay: number,
): number {
  assertFieldDrainage(field);
  if (!Number.isFinite(pondedWaterMm) || pondedWaterMm < 0) {
    throw new RangeError('ponded water must be finite and non-negative');
  }
  if (!Number.isFinite(infiltrationMmPerDay) || infiltrationMmPerDay <= 0) {
    throw new RangeError('infiltration rate must be finite and positive');
  }
  if (field.wetSpotFraction <= 0 || pondedWaterMm <= 0) return 0;
  const drainedShare =
    field.tileInstalled && field.tile !== null
      ? Math.min(1, field.tile.drainageCoefficientMmPerDay / 25 + 0.5)
      : 0;
  return (
    (pondedWaterMm / infiltrationMmPerDay) *
    field.wetSpotFraction *
    (1 - drainedShare)
  );
}

/**
 * Grassed-waterway conveyance share: the fraction of surface runoff the
 * waterway carries without gullying, rising with the waterway fraction.
 */
export function waterwayConveyanceShare(field: FieldDrainage): number {
  assertFieldDrainage(field);
  const condition = Math.max(0, Math.min(1, field.waterwayCondition ?? 1));
  return Math.max(0, Math.min(1, field.waterwayFraction * 8 * condition));
}

/** Trafficability gain from drainage: drained fields reopen sooner when wet. */
export function drainageTrafficabilityGain(
  field: FieldDrainage,
  currentDay?: number,
): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled || field.tile === null) return 0;
  const design = Math.max(1, field.tile.drainageCoefficientMmPerDay);
  return (
    Math.round(
      Math.min(
        0.25,
        0.25 *
          (effectiveDrainageCoefficientMmPerDay(field, currentDay) / design),
      ) * 10_000,
    ) / 10_000
  );
}

/**
 * True when tile clears today's saturation excess: water above the 0.95
 * trafficability threshold drains within one design-coefficient day. Frozen
 * soils never reopen, tiled or not.
 */
export function tileReopensField(
  waterMm: number,
  wiltingPointMm: number,
  fieldCapacityMm: number,
  soilTempC: number,
  field: FieldDrainage,
  currentDay?: number,
): boolean {
  assertFieldDrainage(field);
  for (const [label, value] of [
    ['water', waterMm],
    ['wilting point', wiltingPointMm],
    ['field capacity', fieldCapacityMm],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  if (!Number.isFinite(soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
  if (!field.tileInstalled || field.tile === null) return false;
  if (soilTempC < 2) return false;
  const span = fieldCapacityMm - wiltingPointMm;
  if (span <= 0) return false;
  const excessMm = waterMm - (wiltingPointMm + 0.95 * span);
  if (excessMm <= 0) return true;
  // A persisted Night gain is authoritative when present; otherwise derive it.
  // A blowout or blocked outlet cuts the gain to 0.0375 / 0.0625 of the 0.25
  // design gain, so a stale high reading can never exceed the live coefficient.
  const gain = Math.max(
    0,
    Math.min(
      0.25,
      field.trafficabilityGain ?? drainageTrafficabilityGain(field, currentDay),
    ),
  );
  const gainCapacity = field.tile.drainageCoefficientMmPerDay * (gain / 0.25);
  return (
    excessMm <=
    Math.min(
      effectiveDrainageCoefficientMmPerDay(field, currentDay, {
        waterMm,
        fieldCapacityMm,
      }),
      gainCapacity,
    )
  );
}

/**
 * Single trafficability authority for field work: raw soil conditions plus a
 * tile system that can reopen a saturated profile. Gates must call this rather
 * than re-deriving raw soil or trusting only the persisted field flag.
 */
export function fieldTrafficableForWork(
  field: {
    readonly soil: SoilState;
    readonly drainage?: FieldDrainage;
    readonly trafficOverride?: boolean;
  },
  currentDay?: number,
): boolean {
  if (
    field.drainage?.pondDepthMm !== undefined &&
    field.drainage.pondDepthMm >= TRAFFICABILITY_POND_MM
  ) {
    return false;
  }
  if (isTrafficable(field.soil)) return true;
  if (field.drainage === undefined) return false;
  return tileReopensField(
    field.soil.waterMm,
    field.soil.wiltingPointMm,
    field.soil.fieldCapacityMm,
    field.soil.temperatureC,
    field.drainage,
    currentDay,
  );
}

/**
 * Live workability shared by the scheduler and order tools: the live soil (with
 * tile reopening) is authoritative, so a cached `trafficable` flag cannot hold
 * a one-tick stale true (frozen/saturated) or stale false (just dried). An
 * active flood still blocks regardless of the soil profile.
 */
export function fieldWorkable(
  field: {
    readonly soil: SoilState;
    readonly drainage?: FieldDrainage;
    readonly trafficable?: boolean;
  },
  currentDay?: number,
  floodActive = false,
): boolean {
  if (floodActive) return false;
  return fieldTrafficableForWork(field, currentDay);
}

/**
 * Estimated whole days until a field reopens for work. Purpose: lets an agent
 * plan around a saturated or ponded field instead of re-polling. Returns 0 when
 * already trafficable, null when the field cannot reopen from drainage (frozen
 * ground, no tile, or no flowing capacity).
 */
export function estimatedDaysToTrafficable(
  field: {
    readonly soil: SoilState;
    readonly drainage?: FieldDrainage;
  },
  currentDay?: number,
): number | null {
  if (fieldTrafficableForWork(field, currentDay)) return 0;
  if (field.soil.temperatureC < 2) return null;
  const drainage = field.drainage;
  if (
    drainage === undefined ||
    !drainage.tileInstalled ||
    drainage.tile === null
  ) {
    return null;
  }
  const rate = effectiveDrainageCoefficientMmPerDay(drainage, currentDay);
  if (rate <= 0) return null;
  const span = field.soil.fieldCapacityMm - field.soil.wiltingPointMm;
  const thresholdMm = field.soil.wiltingPointMm + 0.95 * span;
  const excessSoilMm = Math.max(0, field.soil.waterMm - thresholdMm);
  const pondMm = Math.max(0, drainage.pondDepthMm ?? 0);
  // Pond volume drains one-for-one, soil excess at the design coefficient.
  const days = Math.max(excessSoilMm / rate, pondMm > 0 ? 1 : 0);
  return Math.max(1, Math.ceil(days));
}

/** Rejects drainage records with impossible areas or fractions. */
function assertFieldDrainage(field: FieldDrainage): void {
  if (!Number.isFinite(field.acres) || field.acres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  for (const [label, value] of [
    ['wetSpotFraction', field.wetSpotFraction],
    ['waterwayFraction', field.waterwayFraction],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`${label} must be between 0 and 1`);
    }
  }
  if (field.tileInstalled && field.tile !== null) {
    validateTileSystem(field.tile);
  }
  for (const [label, value] of [
    ['tileCondition', field.tileCondition],
    ['waterwayCondition', field.waterwayCondition],
    ['assetServiceFactor', field.assetServiceFactor],
    ['trafficabilityGain', field.trafficabilityGain],
  ] as const) {
    if (
      value !== undefined &&
      (!Number.isFinite(value) || value < 0 || value > 1)
    ) {
      throw new RangeError(`${label} must be between 0 and 1`);
    }
  }
  const blockedSince = field.outletBlockedSinceDay;
  if (
    blockedSince !== undefined &&
    (!Number.isSafeInteger(blockedSince) || blockedSince < 0)
  ) {
    throw new RangeError(
      'outlet blocked day must be a non-negative safe integer',
    );
  }
  const blowoutYear = field.lastBlowoutYearIndex;
  if (
    blowoutYear !== undefined &&
    (!Number.isSafeInteger(blowoutYear) || blowoutYear < 0)
  ) {
    throw new RangeError(
      'last blowout year must be a non-negative safe integer',
    );
  }
  for (const [label, value] of [
    ['last tile inspection day', field.lastTileInspectionDay],
    ['last tile inspection year', field.lastTileInspectionYear],
  ] as const) {
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 0)) {
      throw new RangeError(`${label} must be a non-negative safe integer`);
    }
  }
}

/**
 * Blowout probability per wet season from rain, slope, tile age/condition and
 * a blocked outlet. Older, shallower, poorly maintained runs fail first.
 */
export function tileBlowoutProbability(input: {
  readonly rainMm: number;
  readonly slopePct: number;
  readonly tileCondition?: number;
  readonly outletBlocked?: boolean;
  /** Outlet height control: free drainage or water-table retention. */
  readonly outletControl?: 'free' | 'controlled';
  /** Day the outlet setting was last changed. */
  readonly outletSetDay?: number;
  readonly yearsSinceInstall?: number;
}): number {
  for (const [label, value] of [
    ['rain', input.rainMm],
    ['slope', input.slopePct],
    ['tile condition', input.tileCondition ?? 1],
    ['years since install', input.yearsSinceInstall ?? 0],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const conditionPenalty =
    1 - Math.max(0, Math.min(1, input.tileCondition ?? 1));
  const agePenalty = Math.min(0.35, (input.yearsSinceInstall ?? 0) * 0.02);
  const rainPush = Math.min(1, input.rainMm / 120);
  const slopePush = Math.min(1, input.slopePct / 15);
  const outlet = input.outletBlocked === true ? 0.08 : 0;
  const retention =
    input.outletControl === 'controlled'
      ? controlledDrainageRetention(input, input.outletSetDay ?? 0)
      : 0;
  const controlPush = retention * 0.08;
  return Math.max(
    0,
    Math.min(
      0.9,
      0.01 +
        rainPush * 0.1 +
        slopePush * 0.04 +
        conditionPenalty * 0.2 +
        agePenalty +
        outlet +
        controlPush,
    ),
  );
}

/**
 * Published storm trigger shared by the nightly blowout roll. Purpose: a dry,
 * calm night must never roll a blowout — the old unguarded 1% floor produced
 * ~99% blowout chances per season. Owner: engine/tile-drainage.ts. Sync: the
 * nightly settlement passes the resolved field rain/wind through this gate
 * before rolling `stormTileBlowoutProbability`. The wind gate sits at the
 * generator's upper tail (~12.5 m/s on the documented seeds) so a high-wind
 * event can qualify without heavy rain.
 */
export const STORM_RAIN_MM = 25;
export const STORM_WIND_MS = 12;

function isBlowoutStormNight(input: {
  readonly rainMm: number;
  readonly windMs?: number;
}): boolean {
  return input.rainMm >= STORM_RAIN_MM || (input.windMs ?? 0) >= STORM_WIND_MS;
}

/**
 * Per-storm-night blowout probability, zero on dry/calm nights. A qualifying
 * heavy-rain or high-wind event multiplies the base failure rate; the
 * once-per-season key (`tileBlowoutCooldownActive`) bounds the roll to at most
 * one field-visible blowout per year. Provisional.
 */
export function stormTileBlowoutProbability(input: {
  readonly rainMm: number;
  readonly windMs: number;
  readonly slopePct: number;
  readonly tileCondition?: number;
  readonly outletBlocked?: boolean;
  /** Outlet height control: free drainage or water-table retention. */
  readonly outletControl?: 'free' | 'controlled';
  /** Day the outlet setting was last changed. */
  readonly outletSetDay?: number;
  readonly yearsSinceInstall?: number;
}): number {
  if (!Number.isFinite(input.rainMm) || input.rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!Number.isFinite(input.windMs) || input.windMs < 0) {
    throw new RangeError('wind must be finite and non-negative');
  }
  if (!isBlowoutStormNight({ rainMm: input.rainMm, windMs: input.windMs })) {
    return 0;
  }
  const stormIntensity = Math.max(
    Math.min(1, input.rainMm / 25),
    Math.min(1, Math.max(0, input.windMs - 8) / 12),
  );
  const base = tileBlowoutProbability({
    rainMm: input.rainMm,
    slopePct: input.slopePct,
    ...(input.tileCondition === undefined
      ? {}
      : { tileCondition: input.tileCondition }),
    ...(input.outletBlocked === undefined
      ? {}
      : { outletBlocked: input.outletBlocked }),
    ...(input.outletControl === undefined
      ? {}
      : { outletControl: input.outletControl }),
    ...(input.outletSetDay === undefined
      ? {}
      : { outletSetDay: input.outletSetDay }),
    ...(input.yearsSinceInstall === undefined
      ? {}
      : { yearsSinceInstall: input.yearsSinceInstall }),
  });
  return Math.max(0, Math.min(0.95, base * (1 + stormIntensity * 1.4)));
}

/** Repair cost for a blown tile run, cents; smaller than full installation. */
export function tileBlowoutRepairCostCents(
  field: FieldDrainage,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
): number {
  assertFieldDrainage(field);
  const installedSystem = field.tile ?? system;
  validateTileSystem(installedSystem);
  return Math.round(
    field.acres * installedSystem.installCostCentsPerAcre * 0.08,
  );
}

/** Degrades a drainage record after a blowout and reports the repair bill. */
export function applyTileBlowout(
  field: FieldDrainage,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
): { readonly field: FieldDrainage; readonly repairCostCents: number } {
  assertFieldDrainage(field);
  const repairCostCents = tileBlowoutRepairCostCents(field, system);
  return {
    field: {
      ...field,
      tileBlowout: true,
      outletBlocked: false,
      tileCondition: Math.max(0, (field.tileCondition ?? 1) * 0.6),
      waterwayCondition: Math.max(0.2, (field.waterwayCondition ?? 1) * 0.7),
    },
    repairCostCents,
  };
}

/**
 * True when this field has already had its storm blowout in the crop year.
 * Purpose: a bounded, state-derived cooldown for the per-night storm roll;
 * the calibrated probability and repair severity are unchanged. Owner:
 * engine/tile-drainage.ts. Sync: keyed by the field record plus year index,
 * so a repair in the same season does not re-arm the roll.
 */
export function tileBlowoutCooldownActive(
  field: FieldDrainage,
  yearIndex: number,
): boolean {
  return field.lastBlowoutYearIndex === yearIndex;
}

/**
 * Persists the season key after a blowout. Additive-only: the once-per-season
 * guard survives a repair work order and clears naturally next crop year.
 */
export function stampTileBlowoutSeason(
  field: FieldDrainage,
  yearIndex: number,
): FieldDrainage {
  assertFieldDrainage(field);
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'blowout year index must be a non-negative safe integer',
    );
  }
  return { ...field, lastBlowoutYearIndex: yearIndex };
}

/** Clears a blowout/outlet and restores condition after a repair work order. */
export function repairTileBlowout(field: FieldDrainage): FieldDrainage {
  assertFieldDrainage(field);
  const {
    tileBlowoutDetail: _blowoutDetail,
    // A shaken-down/blown-out run carries a low persisted gain; clearing it on
    // repair lets `tileReopensField` re-derive the healthy gain on the same
    // tick instead of waiting for the next Night sweep.
    trafficabilityGain: _staleGain,
    ...rest
  } = field;
  return {
    ...rest,
    tileBlowout: false,
    outletBlocked: false,
    tileCondition: Math.max(0.9, field.tileCondition ?? 1),
    // The blowout also damaged the waterway (applyTileBlowout multiplies its
    // condition by 0.7); a paid repair restores both assets together.
    waterwayCondition: Math.max(0.9, field.waterwayCondition ?? 1),
  };
}

/** Annual tile-condition wear from roots, silt and traffic. */
export const TILE_CONDITION_DECAY_PER_YEAR = 0.015;

/**
 * Stamps the crop day and year of a tile inspection or repair. Purpose: the
 * inspection record was write-only dead state (no live path wrote it and no
 * reader exposed it), so the read-out could never show when a run was last
 * checked. Owner: engine/tile-drainage.ts; callers are `repair_tile` and
 * `manage_water_ops action=inspect`.
 */
export function recordTileInspection(
  field: FieldDrainage,
  clock: { readonly day: number; readonly yearIndex: number },
): FieldDrainage {
  assertFieldDrainage(field);
  if (!Number.isSafeInteger(clock.day) || clock.day < 0) {
    throw new RangeError('inspection day must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(clock.yearIndex) || clock.yearIndex < 0) {
    throw new RangeError('inspection year must be a non-negative safe integer');
  }
  return {
    ...field,
    lastTileInspectionDay: clock.day,
    lastTileInspectionYear: clock.yearIndex,
  };
}

/** Slow annual tile-condition decay from roots, silt and traffic. */
function decayTileCondition(field: FieldDrainage, years = 1): FieldDrainage {
  assertFieldDrainage(field);
  if (!Number.isFinite(years) || years < 0) {
    throw new RangeError('years must be finite and non-negative');
  }
  if (!field.tileInstalled) return field;
  return {
    ...field,
    tileCondition: Math.max(
      0.35,
      (field.tileCondition ?? 1) - TILE_CONDITION_DECAY_PER_YEAR * years,
    ),
  };
}

/**
 * Per-event waterway sediment coefficient. Raised from 2 so a storm's waterway
 * loss is visible against the annual erosion rate (~4.4 kg/ha/day) instead of
 * an invisible rounding error. Purpose: make a blown waterway an economically
 * meaningful per-event debit. Owner: engine/tile-drainage.ts.
 */
export const WATERWAY_SEDIMENT_COEFFICIENT = 6;

/** Sediment/erosion loss from a degraded waterway; sound grass holds soil. */
export function waterwaySedimentLossKgHa(input: {
  readonly rainMm: number;
  readonly slopePct: number;
  readonly waterwayFraction: number;
  readonly waterwayCondition?: number;
}): number {
  if (!Number.isFinite(input.rainMm) || input.rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!Number.isFinite(input.slopePct) || input.slopePct < 0) {
    throw new RangeError('slope must be finite and non-negative');
  }
  const fraction = Math.max(0, Math.min(1, input.waterwayFraction));
  const condition = Math.max(0, Math.min(1, input.waterwayCondition ?? 1));
  const exposure = 1 - fraction * condition;
  return Math.round(
    Math.max(
      0,
      Math.min(
        5_000,
        input.rainMm *
          input.slopePct *
          WATERWAY_SEDIMENT_COEFFICIENT *
          exposure,
      ),
    ),
  );
}

/**
 * Live-path seam for waterway sediment: the grassed-waterway conveyance share
 * is routed into the sediment curve, so a maintained waterway carries more
 * flow without gullying and loses less soil than a degraded one.
 */
export function waterwaySedimentLossForField(input: {
  readonly field: FieldDrainage;
  readonly runoffMm: number;
  readonly slopePct: number;
}): number {
  const conveyance = waterwayConveyanceShare(input.field);
  const loss = waterwaySedimentLossKgHa({
    rainMm: input.runoffMm,
    slopePct: input.slopePct,
    waterwayFraction: input.field.waterwayFraction,
    ...(input.field.waterwayCondition === undefined
      ? {}
      : { waterwayCondition: input.field.waterwayCondition }),
  });
  return Math.round(loss * (1 - 0.25 * conveyance) * 100) / 100;
}

/** Provisional annual tile maintenance cost, cents. */
export function tileAnnualMaintenanceCents(field: FieldDrainage): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled) return 0;
  return Math.round(field.acres * 250);
}

/** Provisional annual waterway maintenance cost, cents. */
export function waterwayAnnualMaintenanceCents(field: FieldDrainage): number {
  assertFieldDrainage(field);
  if (field.waterwayFraction <= 0) return 0;
  return Math.round(field.acres * field.waterwayFraction * 1_200);
}

/** Structured yard runoff routing exchanged between tile drainage callers. */
export interface YardRunoffRouting {
  readonly routedToDitch: boolean;
  readonly contaminationRisk: number;
  /** Conveyance share of the yard-to-ditch run, 0..1. */
  readonly conveyanceShare: number;
  /** Waterway sediment loss carried by a routed yard run, kg/ha. */
  readonly sedimentLossKgHa: number;
  readonly warnings: readonly string[];
}

/** Persisted yard containment, ditch proximity and last rain/contamination read. */
export interface YardRunoffState {
  readonly contained: boolean;
  readonly distanceToDitchM: number;
  readonly yardRunoffTowardDitch?: boolean;
  /** Stored silage/slurry effluent nutrient load feeding the runoff term. */
  readonly effluentNutrientLoadKgHa?: number;
  readonly lastRainDay?: number;
  readonly lastRainYearIndex?: number;
  readonly lastRainMm?: number;
  readonly lastContaminationYearIndex?: number;
  readonly lastContaminationDay?: number;
  readonly lastContaminationRisk?: number;
  readonly lastSedimentLossKgHa?: number;
}

/** Distance past which yard runoff no longer reaches the ditch. */
export const YARD_DITCH_RANGE_M = 100;
/** Published ditch slope used by the yard conveyance/sediment curve. */
export const YARD_DITCH_SLOPE_PCT = 2;
/** Rain (mm) below which a dry yard cannot drive runoff to the ditch. */
export const YARD_RUNOFF_RAIN_THRESHOLD_MM = 1;
/** Risk at or above which a routed yard files a neighbour runoff complaint. */
export const YARD_RUNOFF_COMPLAINT_RISK_THRESHOLD = 0.5;
/** One-time cost to install containment on an uncontained yard, cents. */
export const YARD_CONTAINMENT_INSTALL_COST_CENTS = 25_000;

export function yardRunoffState(
  input: Partial<YardRunoffState> = {},
): YardRunoffState {
  const distanceToDitchM = Math.max(
    0,
    Math.min(
      YARD_DITCH_RANGE_M * 10,
      Number.isFinite(input.distanceToDitchM)
        ? (input.distanceToDitchM as number)
        : YARD_DITCH_RANGE_M,
    ),
  );
  return {
    ...input,
    contained: input.contained === true,
    distanceToDitchM,
    yardRunoffTowardDitch:
      input.yardRunoffTowardDitch ?? distanceToDitchM <= YARD_DITCH_RANGE_M,
  };
}

/**
 * Resolves the farm's persisted yard record, deriving the default ditch
 * distance from the same water-setback geometry the spray/irrigation gate uses.
 * An absent record means the yard is still uncontained beside the ditch.
 */
export function yardRunoffStateForFarm(state: {
  readonly yard?: YardRunoffState;
  readonly fields?: readonly {
    readonly distanceToWaterM?: number;
    readonly parcelFeatures?: readonly string[];
    readonly id?: string;
  }[];
}): YardRunoffState {
  const field = state.fields?.[0];
  const geometry = fieldSetbackDistancesFromFeatures(field?.parcelFeatures);
  const distanceToDitchM =
    state.yard?.distanceToDitchM ??
    field?.distanceToWaterM ??
    geometry.distanceToWaterM;
  return yardRunoffState({ ...state.yard, distanceToDitchM });
}

/** Yard runoff conveyance share: proximity to the ditch, 0..1. */
export function yardRunoffConveyanceShare(
  yard: Pick<YardRunoffState, 'distanceToDitchM'>,
): number {
  const proximity = Math.max(
    0,
    Math.min(1, 1 - yard.distanceToDitchM / YARD_DITCH_RANGE_M),
  );
  return (
    Math.round(
      waterwayConveyanceShare({
        acres: 1,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0,
        waterwayFraction: proximity * 0.125,
        waterwayCondition: 1,
      }) * 1000,
    ) / 1000
  );
}

/** Yard runoff sediment carried into the ditch by a routed run, kg/ha. */
export function yardRunoffSedimentLossKgHa(
  yard: Pick<YardRunoffState, 'distanceToDitchM'>,
  rainMm: number,
): number {
  const conveyance = yardRunoffConveyanceShare(yard);
  const loss = waterwaySedimentLossKgHa({
    rainMm,
    slopePct: YARD_DITCH_SLOPE_PCT,
    waterwayFraction: conveyance * 0.125,
    waterwayCondition: 1,
  });
  return Math.round(loss * (1 - 0.25 * conveyance) * 100) / 100;
}

/** Yard effluent nutrient load (kg/ha) derived from livestock/manure/spills. */
export function yardEffluentNutrientLoadKgHa(input: {
  readonly livestockHead?: number;
  readonly storedManureKg?: number;
  readonly spillQuantityKg?: number;
}): number {
  const head = Math.max(0, input.livestockHead ?? 0);
  const stored = Math.max(0, input.storedManureKg ?? 0);
  const spill = Math.max(0, input.spillQuantityKg ?? 0);
  return Math.round(head * 1.5 + stored * 0.01 + spill);
}

// @lat: [[environmental-systems#Environmental systems#Weather, physics and reachability]]
/**
 * Yard-runoff routing: silage effluent, slurry splash and fuel-pad runoff
 * draining toward the ditch writes the contamination event itself. Contained
 * yards keep it out of ditches by design, not by apology. Routing is gated on
 * current rainfall or a real nutrient load so a dry yard never reports runoff.
 */
export function yardRunoffRouting(input: {
  readonly yardRunoffTowardDitch?: boolean;
  readonly contained?: boolean;
  readonly rainMm: number;
  readonly runoffNutrientLossKgHa?: number;
  readonly yard?: YardRunoffState;
  readonly distanceToDitchM?: number;
}): YardRunoffRouting {
  if (!Number.isFinite(input.rainMm) || input.rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  const yard = input.yard ?? yardRunoffState();
  const contained = input.contained ?? yard.contained;
  const distanceToDitchM = input.distanceToDitchM ?? yard.distanceToDitchM;
  const toward =
    input.yardRunoffTowardDitch ??
    yard.yardRunoffTowardDitch ??
    distanceToDitchM <= YARD_DITCH_RANGE_M;
  const nutrientLoad = Math.max(0, input.runoffNutrientLossKgHa ?? 0);
  const rainDriven = input.rainMm >= YARD_RUNOFF_RAIN_THRESHOLD_MM;
  if (!toward || contained || (!rainDriven && nutrientLoad <= 0)) {
    return {
      routedToDitch: false,
      contaminationRisk: 0,
      conveyanceShare: 0,
      sedimentLossKgHa: 0,
      warnings: [],
    };
  }
  const contaminationRisk =
    Math.round(
      Math.min(1, 0.3 + input.rainMm / 50 + nutrientLoad / 100) * 100,
    ) / 100;
  const yardGeometry = { distanceToDitchM };
  return {
    routedToDitch: true,
    contaminationRisk,
    conveyanceShare: yardRunoffConveyanceShare(yardGeometry),
    sedimentLossKgHa: yardRunoffSedimentLossKgHa(yardGeometry, input.rainMm),
    warnings: ['yard_runoff:effluent_splash_routed_to_ditch_contain_yard'],
  };
}

/** Nightly cleanup debit for one routed yard event, cents. */
export function yardRunoffCleanupCostCents(contaminationRisk: number): number {
  if (!Number.isFinite(contaminationRisk) || contaminationRisk < 0) {
    throw new RangeError('contamination risk must be finite and non-negative');
  }
  return Math.round(Math.max(0, Math.min(1, contaminationRisk)) * 1_500);
}

/** Structured yard readout for orientation tools and observations. */
export interface YardRunoffObservation {
  readonly contained: boolean;
  readonly distanceToDitchM: number;
  readonly yardRunoffTowardDitch: boolean;
  readonly lastRainDay: number | null;
  readonly lastRainYearIndex: number | null;
  readonly lastRainMm: number | null;
  readonly contaminationRisk: number;
  readonly lastContaminationDay: number | null;
  readonly lastContaminationYearIndex: number | null;
  readonly lastSedimentLossKgHa: number;
  readonly enablingTool: 'set_yard_containment';
}

/** Builds the public yard containment/ditch-proximity/last-rain readout. */
export function yardRunoffObservation(
  yard: YardRunoffState,
): YardRunoffObservation {
  const resolved = yardRunoffState(yard);
  return {
    contained: resolved.contained,
    distanceToDitchM: resolved.distanceToDitchM,
    yardRunoffTowardDitch:
      resolved.yardRunoffTowardDitch ??
      resolved.distanceToDitchM <= YARD_DITCH_RANGE_M,
    lastRainDay: resolved.lastRainDay ?? null,
    lastRainYearIndex: resolved.lastRainYearIndex ?? null,
    lastRainMm: resolved.lastRainMm ?? null,
    contaminationRisk: resolved.lastContaminationRisk ?? 0,
    lastContaminationDay: resolved.lastContaminationDay ?? null,
    lastContaminationYearIndex: resolved.lastContaminationYearIndex ?? null,
    lastSedimentLossKgHa: resolved.lastSedimentLossKgHa ?? 0,
    enablingTool: 'set_yard_containment',
  };
}

/** Inputs for one field-night's published drainage effects. */
interface DrainageNightInput {
  readonly waterMm: number;
  readonly fieldCapacityMm: number;
  readonly runoffMm: number;
  readonly infiltrationMmPerDay: number;
  readonly rainMm: number;
  readonly yardRunoffTowardDitch: boolean;
  readonly contained: boolean;
  readonly yard?: YardRunoffState;
  readonly distanceToDitchM?: number;
  readonly years?: number;
  readonly drainageRetentionFactor?: number;
  readonly runoffNutrientLossKgHa?: number;
  readonly currentDay?: number;
}

/** Pure drainage effects a night pass can apply without duplicating the curves. */
interface DrainageNightEffects {
  /**
   * Advisory mm computed from the same curve as the agronomy quarter-day flux;
   * that flux is the sole writer of soil water, so a Night pass must not apply
   * this value again.
   */
  readonly drainedMm: number;
  readonly pondDepthMm: number;
  readonly trafficabilityGain: number;
  readonly tileAnnualMaintenanceCents: number;
  readonly waterwayAnnualMaintenanceCents: number;
  readonly annualMaintenanceCents: number;
  readonly yardRunoff: YardRunoffRouting;
  readonly decayed: FieldDrainage;
}

/**
 * Published pure seam over the caller-free drainage helpers. Night soil,
 * trafficability and upkeep passes can read one field-night's drainage,
 * ponding, maintenance, decay and yard-runoff outcome without re-deriving any
 * of the individual curves. No state is mutated here: `decayed` carries the
 * computed trafficability gain so the Night caller can persist it in one write.
 */
export function drainageNightEffects(
  field: FieldDrainage,
  input: DrainageNightInput,
): DrainageNightEffects {
  const drainedMm = tileDrainageForSoilWater({
    field,
    waterMm: input.waterMm,
    fieldCapacityMm: input.fieldCapacityMm,
    ...(input.drainageRetentionFactor === undefined
      ? {}
      : { drainageRetentionFactor: input.drainageRetentionFactor }),
    ...(input.currentDay === undefined ? {} : { currentDay: input.currentDay }),
  });
  const pondDepthMm = pondDepthMmForField(
    field,
    input.runoffMm,
    input.infiltrationMmPerDay,
    input.currentDay,
  );
  const trafficabilityGain = drainageTrafficabilityGain(
    field,
    input.currentDay,
  );
  const tileMaintenance = tileAnnualMaintenanceCents(field);
  const waterwayMaintenance = waterwayAnnualMaintenanceCents(field);
  return {
    drainedMm,
    pondDepthMm,
    trafficabilityGain,
    tileAnnualMaintenanceCents: tileMaintenance,
    waterwayAnnualMaintenanceCents: waterwayMaintenance,
    annualMaintenanceCents: tileMaintenance + waterwayMaintenance,
    yardRunoff: yardRunoffRouting({
      yardRunoffTowardDitch: input.yardRunoffTowardDitch,
      contained: input.contained,
      rainMm: input.rainMm,
      ...(input.yard === undefined ? {} : { yard: input.yard }),
      ...(input.distanceToDitchM === undefined
        ? {}
        : { distanceToDitchM: input.distanceToDitchM }),
      ...(input.runoffNutrientLossKgHa === undefined
        ? {}
        : { runoffNutrientLossKgHa: input.runoffNutrientLossKgHa }),
    }),
    decayed: {
      ...decayTileCondition(field, input.years ?? 1),
      trafficabilityGain,
    },
  };
}
