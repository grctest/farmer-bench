# Stage 3 - Holiday pulse

- Status: **advisory-only** as a holiday mechanic (a generic seasonal pulse exists).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets.ts#seasonalMarketFactor` (541-565), `#DEFAULT_PRICE_PROFILES` flower rows (434-448), `PRE_HARVEST_PREMIUM` (479), `HARVEST_DISCOUNT` (480).

## What works

`seasonalMarketFactor` does place a flower-specific pulse into the quoted close: for `cut_flowers` the pre-harvest Gaussian peak is day 45 and the harvest discount peak day 250; for `sunflower_flowers` 130 and 215. The factor is `1 + 0.04·pulse(45-day σ) - 0.10·pulse(36-day σ)`, and `stepMarketPrices` multiplies the target by it, so the flower quote genuinely rises and falls with the season.

## What is broken

- There is no holiday demand model: the peaks are generic pre-harvest/harvest days, not holidays (Valentine's, Mother's Day), and the maximum pre-harvest premium is 4% - a small bump, not a demand spike. The peaks are provisional code literals with no catalog provenance.
- Both pulses use the same Gaussian shape for every crop; nothing is flower-holiday-specific.

## Fix

Add explicit holiday demand windows to the flower profile (e.g. `holidayPeakDays` with per-holiday multipliers), calibrate them against a buyer quote, and publish them through the market readout so an agent can cut into them.
