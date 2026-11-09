/** Models subsurface tile drainage, wet spots, and grassed waterways. */

export interface TileSystem {
  readonly spacingM: number;
  readonly depthM: number;
  readonly drainageCoefficientMmPerDay: number;
  readonly installCostCentsPerAcre: number;
}

export interface FieldDrainage {
  readonly acres: number;
  readonly tileInstalled: boolean;
  readonly tile: TileSystem | null;
  readonly wetSpotFraction: number;
  readonly waterwayFraction: number;
}

/** Conventional pattern tile for heavy soils: 15 m spacing at 1.1 m depth. */
export const DEFAULT_TILE_SYSTEM: TileSystem = {
  spacingM: 15,
  depthM: 1.1,
  drainageCoefficientMmPerDay: 12,
  installCostCentsPerAcre: 95000,
};

/** Validates a tile design before it is applied to a field. */
export function validateTileSystem(system: TileSystem): void {
  if (!Number.isFinite(system.spacingM) || system.spacingM <= 0) {
    throw new RangeError('tile spacing must be finite and positive');
  }
  if (!Number.isFinite(system.depthM) || system.depthM <= 0) {
    throw new RangeError('tile depth must be finite and positive');
  }
  if (
    !Number.isFinite(system.drainageCoefficientMmPerDay) ||
    system.drainageCoefficientMmPerDay <= 0
  ) {
    throw new RangeError('drainage coefficient must be finite and positive');
  }
  if (
    !Number.isSafeInteger(system.installCostCentsPerAcre) ||
    system.installCostCentsPerAcre <= 0
  ) {
    throw new RangeError('tile install cost must be a positive safe integer');
  }
}

/** Catalog-cost installation for tile: acres multiplied by the per-acre rate. */
export function tileInstallationCostCents(
  acres: number,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
): number {
  validateTileSystem(system);
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('tile acres must be finite and positive');
  }
  return Math.round(acres * system.installCostCentsPerAcre);
}

/** Installs tile on a field, returning the updated drainage record. */
export function installTile(
  field: FieldDrainage,
  system: TileSystem = DEFAULT_TILE_SYSTEM,
): FieldDrainage {
  validateTileSystem(system);
  assertFieldDrainage(field);
  return { ...field, tileInstalled: true, tile: { ...system } };
}

/** Daily subsurface drainage in mm, capped by the design coefficient. */
export function dailyTileDrainageMm(
  field: FieldDrainage,
  excessWaterMm: number,
): number {
  assertFieldDrainage(field);
  if (!Number.isFinite(excessWaterMm) || excessWaterMm < 0) {
    throw new RangeError('excess water must be finite and non-negative');
  }
  if (!field.tileInstalled || field.tile === null) return 0;
  return Math.min(excessWaterMm, field.tile.drainageCoefficientMmPerDay);
}

/**
 * Waterlogging stress factor with tile relief: a drained field sheds the
 * ponded fraction before the stress curve applies, so drained land always
 * scores at least as well as the same undrained field.
 */
export function drainedWaterloggingFactor(
  waterFilledPoreSpace: number,
  field: FieldDrainage,
): number {
  assertFieldDrainage(field);
  if (
    !Number.isFinite(waterFilledPoreSpace) ||
    waterFilledPoreSpace < 0 ||
    waterFilledPoreSpace > 1
  ) {
    throw new RangeError('water-filled pore space must be between 0 and 1');
  }
  const relieved =
    field.tileInstalled && field.tile !== null
      ? Math.max(0, waterFilledPoreSpace - 0.05)
      : waterFilledPoreSpace;
  if (relieved <= 0.85) return 1;
  return Math.max(0, 1 - (relieved - 0.85) / 0.15);
}

/** Ponded days on the undrained wet-spot fraction after a rain event. */
export function wetSpotPondingDays(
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
  return Math.max(0, Math.min(1, field.waterwayFraction * 8));
}

/** Trafficability gain from drainage: drained fields reopen sooner when wet. */
export function drainageTrafficabilityGain(field: FieldDrainage): number {
  assertFieldDrainage(field);
  if (!field.tileInstalled) return 0;
  return 0.25;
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
  return excessMm <= field.tile.drainageCoefficientMmPerDay;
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
}
