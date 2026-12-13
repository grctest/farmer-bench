/**
 * Shared chilling and photoperiod constants used by both the whole-field
 * agronomy path and the zoned-stand path.
 *
 * Purpose: one authority for the vernalization chill band and winter-wheat
 * photoperiod values, so a zone and its whole field can never drift apart on
 * a copied constant. Owner: engine chill-photoperiod. Sync: agronomy.ts
 * re-exports these names for its existing consumers; crop-zones.ts imports
 * them directly (a leaf module with no engine imports keeps both paths
 * cycle-free).
 */

/** Soil temperature below which a Night earns full chilling credit (°C). */
export const CHILLING_SOIL_TEMP_C = 7;

/** Share of full chilling earned on a warm Night. */
export const WARM_NIGHT_CHILL_SHARE = 0.15;

/** Critical day length for winter wheat photoperiod response in hours. */
export const WINTER_WHEAT_CRITICAL_DAY_HOURS = 12;

/** Photoperiod sensitivity for winter wheat (provisional, pending M13-10 review). */
export const WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5;

/** Chilling hours earned by one Night at a soil temperature. */
export function nightChillHoursForSoilTemp(soilTempC: number): number {
  return 24 * (soilTempC < CHILLING_SOIL_TEMP_C ? 1 : WARM_NIGHT_CHILL_SHARE);
}

/** Day length in hours from day of year at a latitude. */
export function dayLengthHours(dayOfYear: number, latitudeDeg: number): number {
  if (!Number.isInteger(dayOfYear) || dayOfYear < 1 || dayOfYear > 365) {
    throw new RangeError('day of year must be an integer within 1-365');
  }
  if (!Number.isFinite(latitudeDeg) || Math.abs(latitudeDeg) > 66.5) {
    throw new RangeError('latitude must be within the agricultural range');
  }
  const latitude = (latitudeDeg * Math.PI) / 180;
  const declination =
    -0.4093 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const cosHourAngle = Math.max(
    -1,
    Math.min(1, -Math.tan(latitude) * Math.tan(declination)),
  );
  return (24 / Math.PI) * Math.acos(cosHourAngle);
}
