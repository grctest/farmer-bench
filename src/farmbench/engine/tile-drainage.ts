/** Models subsurface tile drainage, wet spots, and grassed waterways. */

import { contractorRate } from './commercial-helpers.ts';
import { BASE_RATE_CENTS } from './contractor-capacity.ts';
import { controlledDrainageRetention } from './water-operations.ts';

/** Fraction of design flow a controlled outlet passes after water-table retention. */
function outletControlFactor(
  field: FieldDrainage,
  currentDay?: number,
): number {
  if (field.outletControl !== 'controlled') return 1;
  const retention = controlledDrainageRetention(
    field,
    currentDay ?? field.outletSetDay ?? 0,
  );
  return Math.max(0, 1 - retention);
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
const WATERWAY_FRACTION_MAX = 0.25;
const WET_SPOT_FRACTION_MAX = 0.35;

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

/** Catalog-cost installation for tile: acres multiplied by the per-acre rate. */
export function tileInstallationCostCents(
  acres: number,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
  remainingCapacityPct?: number,
): number {
  validateTileSystem(system);
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('tile acres must be finite and positive');
  }
  const ratePerAcre =
    remainingCapacityPct === undefined
      ? system.installCostCentsPerAcre
      : contractorRate(BASE_RATE_CENTS.tiling, remainingCapacityPct);
  return Math.round(acres * ratePerAcre);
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
    waterwayFraction: geometry?.waterwayFraction ?? field.waterwayFraction,
    wetSpotFraction: geometry?.wetSpotFraction ?? field.wetSpotFraction,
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
): FieldDrainage {
  assertFieldDrainage(field);
  return { ...field, outletBlocked: blocked };
}

/**
 * Effective drainage coefficient after condition, blowout, blocked-outlet and
 * controlled-outlet retention losses. Controlled outlets hold part of the flow
 * for water-table management; a blocked outlet or blown run still drains a
 * little, never more than design.
 */
export function effectiveDrainageCoefficientMmPerDay(
  field: FieldDrainage,
): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled || field.tile === null) return 0;
  const condition = Math.max(0, Math.min(1, field.tileCondition ?? 1));
  const blowout = field.tileBlowout === true ? 0.15 : 1;
  const outlet = field.outletBlocked === true ? 0.25 : 1;
  const control = outletControlFactor(field);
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
): number {
  assertFieldDrainage(field);
  if (!Number.isFinite(excessWaterMm) || excessWaterMm < 0) {
    throw new RangeError('excess water must be finite and non-negative');
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('drainage hours must be finite and non-negative');
  }
  const capacityMm =
    effectiveDrainageCoefficientMmPerDay(field) * Math.min(1, hours / 24);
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
}): number {
  const retention = Math.max(
    0,
    Math.min(0.9, input.drainageRetentionFactor ?? 0),
  );
  const excessMm = Math.max(
    0,
    input.waterMm - input.fieldCapacityMm * (1 - retention),
  );
  return dailyTileDrainageMm(input.field, excessMm, input.hours ?? 24);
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
): number {
  const days = wetSpotPondingDays(field, runoffMm, infiltrationMmPerDay);
  const gain = drainageTrafficabilityGain(field);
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
            effectiveDrainageCoefficientMmPerDay(field) /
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
  const relieved = Math.max(0, waterFilledPoreSpace - 0.05 * reliefShare);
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
export function drainageTrafficabilityGain(field: FieldDrainage): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled || field.tile === null) return 0;
  const design = Math.max(1, field.tile.drainageCoefficientMmPerDay);
  return (
    Math.round(
      Math.min(
        0.25,
        0.25 * (effectiveDrainageCoefficientMmPerDay(field) / design),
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
      field.trafficabilityGain ?? drainageTrafficabilityGain(field),
    ),
  );
  const gainCapacity = field.tile.drainageCoefficientMmPerDay * (gain / 0.25);
  return (
    excessMm <=
    Math.min(effectiveDrainageCoefficientMmPerDay(field), gainCapacity)
  );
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
  const blowoutYear = field.lastBlowoutYearIndex;
  if (
    blowoutYear !== undefined &&
    (!Number.isSafeInteger(blowoutYear) || blowoutYear < 0)
  ) {
    throw new RangeError(
      'last blowout year must be a non-negative safe integer',
    );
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
 * before rolling `stormTileBlowoutProbability`.
 */
const STORM_RAIN_MM = 25;
const STORM_WIND_MS = 15;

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
  const { tileBlowoutDetail: _blowoutDetail, ...rest } = field;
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

/** Slow annual tile-condition decay from roots, silt and traffic. */
function decayTileCondition(
  field: FieldDrainage,
  years = 1,
): FieldDrainage {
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
    Math.max(0, Math.min(5_000, input.rainMm * input.slopePct * 2 * exposure)),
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
interface YardRunoffRouting {
  readonly routedToDitch: boolean;
  readonly contaminationRisk: number;
  readonly warnings: readonly string[];
}

// @lat: [[environmental-systems#Environmental systems#Weather, physics and reachability]]
/**
 * Yard-runoff routing: silage effluent, slurry splash and fuel-pad runoff
 * draining toward the ditch writes the contamination event itself. Contained
 * yards keep it out of ditches by design, not by apology.
 */
export function yardRunoffRouting(input: {
  readonly yardRunoffTowardDitch: boolean;
  readonly contained: boolean;
  readonly rainMm: number;
  readonly runoffNutrientLossKgHa?: number;
}): YardRunoffRouting {
  if (!Number.isFinite(input.rainMm) || input.rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!input.yardRunoffTowardDitch || input.contained) {
    return { routedToDitch: false, contaminationRisk: 0, warnings: [] };
  }
  const nutrientLoad = Math.max(0, input.runoffNutrientLossKgHa ?? 0);
  const contaminationRisk =
    Math.round(
      Math.min(1, 0.3 + input.rainMm / 50 + nutrientLoad / 100) * 100,
    ) / 100;
  return {
    routedToDitch: true,
    contaminationRisk,
    warnings: ['yard_runoff:effluent_splash_routed_to_ditch_contain_yard'],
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
  readonly years?: number;
  readonly drainageRetentionFactor?: number;
  readonly runoffNutrientLossKgHa?: number;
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
  });
  const pondDepthMm = pondDepthMmForField(
    field,
    input.runoffMm,
    input.infiltrationMmPerDay,
  );
  const trafficabilityGain = drainageTrafficabilityGain(field);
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
