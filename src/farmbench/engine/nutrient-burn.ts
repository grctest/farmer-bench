/**
 * Shared nutrient-burn thresholds and curve, imported by both the field
 * scalar path and the spatial per-cell kernel so the two cannot drift.
 */

export const N_BURN_RATIO_TRIGGER = 1.4;
export const N_BURN_FLOOR = 0.3;
export const N_BURN_SLOPE = 0.25;
/**
 * P/K burn starts once the soil pool exceeds 4× the crop's seasonal demand and
 * clears 200 kg/ha. Purpose: a reachable over-application band (two or three
 * maximum-rate passes in one season) rather than a pool no season can build;
 * Owner: nutrient burn; Sync: calibration row `pk-burn-ratio-trigger`.
 */
export const PK_BURN_RATIO_TRIGGER = 4;
export const PK_BURN_FLOOR = 0.7;
export const PK_BURN_SLOPE = 0.05;
export const PK_BURN_MIN_SOIL_KGHA = 200;

/** Burn factors for one cell — identical math to the legacy scalar. */
export function burnFactorsForSoil(input: {
  readonly soilNitrogenKgHa: number;
  readonly soilPhosphorusKgHa: number;
  readonly soilPotassiumKgHa: number;
  readonly totalNitrogen: number;
  readonly totalPhosphorus: number;
  readonly totalPotassium: number;
}): {
  readonly burnFactor: number;
  readonly phosphorusBurn: number;
  readonly potassiumBurn: number;
} {
  let burnFactor = 1;
  if (input.totalNitrogen > 0) {
    const ratio = input.soilNitrogenKgHa / input.totalNitrogen;
    if (ratio > N_BURN_RATIO_TRIGGER) {
      burnFactor = Math.max(
        N_BURN_FLOOR,
        1 - (ratio - N_BURN_RATIO_TRIGGER) * N_BURN_SLOPE,
      );
    }
  }
  const phosphorusBurn =
    input.totalPhosphorus > 0 &&
    input.soilPhosphorusKgHa > PK_BURN_MIN_SOIL_KGHA &&
    input.soilPhosphorusKgHa / input.totalPhosphorus > PK_BURN_RATIO_TRIGGER
      ? Math.max(
          PK_BURN_FLOOR,
          1 -
            (input.soilPhosphorusKgHa / input.totalPhosphorus -
              PK_BURN_RATIO_TRIGGER) *
              PK_BURN_SLOPE,
        )
      : 1;
  const potassiumBurn =
    input.totalPotassium > 0 &&
    input.soilPotassiumKgHa > PK_BURN_MIN_SOIL_KGHA &&
    input.soilPotassiumKgHa / input.totalPotassium > PK_BURN_RATIO_TRIGGER
      ? Math.max(
          PK_BURN_FLOOR,
          1 -
            (input.soilPotassiumKgHa / input.totalPotassium -
              PK_BURN_RATIO_TRIGGER) *
              PK_BURN_SLOPE,
        )
      : 1;
  return { burnFactor, phosphorusBurn, potassiumBurn };
}
