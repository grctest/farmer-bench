/**
 * Seasonal market calibration authority.
 *
 * Purpose: the seeded evening-close model's noise band, mean-reversion rate
 * and seasonal pulse amplitudes are published once here (paired with
 * `PROVISIONAL_REGISTER` rows in `catalog/provisional.ts`) instead of hiding as
 * unprovenanced literals in `engine/markets.ts`. Owner: catalog; Sync:
 * `engine/markets.ts#stepMarketPrices` and `#seasonalMarketFactor` read these
 * constants, and `lat.md/events-markets.md` documents the same 4%/10% pulses.
 */
export const MARKET_SEASONAL_CALIBRATION = {
  /** Shared market-wide daily log volatility applied to every crop. */
  commonDailyVolatility: 0.006,
  /** Per-crop daily log volatility used when a profile has no override. */
  cropDailyVolatility: 0.012,
  /** Fraction of the log deviation reverted to the seasonal target each day. */
  meanReversion: 0.12,
  /** Pre-harvest premium amplitude (fraction above the base price). */
  preHarvestPremium: 0.04,
  /** Harvest discount amplitude (fraction below the base price). */
  harvestDiscount: 0.1,
  /** Gaussian width in days of the pre-harvest pulse. */
  preHarvestWidthDays: 45,
  /** Gaussian width in days of the harvest discount pulse. */
  harvestWidthDays: 36,
} as const;

/** Stable provisional/source register ids for the seasonal calibration rows. */
export const MARKET_SEASONAL_CALIBRATION_IDS = {
  commonDailyVolatility: 'market-common-daily-volatility',
  cropDailyVolatility: 'market-crop-daily-volatility',
  meanReversion: 'market-daily-mean-reversion',
  preHarvestPremium: 'market-pre-harvest-premium',
  harvestDiscount: 'market-harvest-discount',
  preHarvestWidthDays: 'market-pre-harvest-width-days',
  harvestWidthDays: 'market-harvest-width-days',
} as const;

/** One registered seasonal calibration constant with its prose value text. */
export interface SeasonalCalibrationEntry {
  readonly constantId: string;
  readonly value: string;
  readonly unit: string;
  readonly tolerancePct: number;
  readonly limitation: string;
}

/** The registered seasonal calibration rows (one per scalar above). */
export const MARKET_SEASONAL_CALIBRATION_ENTRIES: readonly SeasonalCalibrationEntry[] =
  [
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.commonDailyVolatility,
      value: String(MARKET_SEASONAL_CALIBRATION.commonDailyVolatility),
      unit: 'fraction/day',
      tolerancePct: 50,
      limitation:
        'Internal seeded AR(1) market model parameter; no external volatility series is registered.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.cropDailyVolatility,
      value: String(MARKET_SEASONAL_CALIBRATION.cropDailyVolatility),
      unit: 'fraction/day',
      tolerancePct: 50,
      limitation:
        'Internal seeded AR(1) market model parameter; no external volatility series is registered.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.meanReversion,
      value: String(MARKET_SEASONAL_CALIBRATION.meanReversion),
      unit: 'fraction/day',
      tolerancePct: 50,
      limitation:
        'Internal seeded AR(1) market model parameter; no external reversion estimate is registered.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.preHarvestPremium,
      value: String(MARKET_SEASONAL_CALIBRATION.preHarvestPremium),
      unit: 'fraction',
      tolerancePct: 50,
      limitation:
        'Provisional seasonal pulse amplitude pending a sourced crop-price seasonality series.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.harvestDiscount,
      value: String(MARKET_SEASONAL_CALIBRATION.harvestDiscount),
      unit: 'fraction',
      tolerancePct: 50,
      limitation:
        'Provisional seasonal pulse amplitude pending a sourced crop-price seasonality series.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.preHarvestWidthDays,
      value: String(MARKET_SEASONAL_CALIBRATION.preHarvestWidthDays),
      unit: 'days',
      tolerancePct: 50,
      limitation:
        'Provisional seasonal pulse width pending a sourced crop-price seasonality series.',
    },
    {
      constantId: MARKET_SEASONAL_CALIBRATION_IDS.harvestWidthDays,
      value: String(MARKET_SEASONAL_CALIBRATION.harvestWidthDays),
      unit: 'days',
      tolerancePct: 50,
      limitation:
        'Provisional seasonal pulse width pending a sourced crop-price seasonality series.',
    },
  ];
