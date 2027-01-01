// @lat: [[crops#Crops and soil#Crop development]]
/**
 * Shared chilling and photoperiod constants used by both the whole-field
 * agronomy path and the zoned-stand path.
 */

/** Soil temperature below which a Night earns full chilling credit (°C). */
export const CHILLING_SOIL_TEMP_C = 7;

/**
 * Share of full chilling earned on a warm Night. A mild Iowa winter spends
 * many nights above the cold band; keeping the warm share low lets the
 * 600-hour requirement actually fail in a warm winter instead of clearing on
 * calendar length alone.
 */
export const WARM_NIGHT_CHILL_SHARE = 0.05;

/** Critical day length for winter wheat photoperiod response in hours. */
export const WINTER_WHEAT_CRITICAL_DAY_HOURS = 12;

/** Photoperiod sensitivity for winter wheat (provisional, pending M13-10 review). */
export const WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY = 0.5;

/** Deterministic light-response class used to pick solar GDD sensitivity. */
export type CropPhotoperiodResponseClass = 'long_day' | 'day_neutral';

/** Solar scaling sensitivity of thermal time by photoperiod response class. */
export const SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS: Readonly<
  Record<CropPhotoperiodResponseClass, number>
> = {
  long_day: 0.15,
  day_neutral: 0.1,
};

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
