# Stage 2 — Thermal band detection

**Question:** where do `thermalBandsForDay`, `heatIntakeFactor` thresholds and heat stress begin?

## Source-verified bands

- `thermalBandsForDay(dailyWx)` (`src/farmbench/engine/livestock-ration.ts:905-946`) requires a weather callback (fails loudly on missing weather):
  - `tMaxC >= 35` → `thermalMortality += 0.02/365`, `thermalHealthPenalty += 1`.
  - `tMaxC >= 32` → `thermalHealthPenalty += 0.5`.
  - `tMaxC >= 32` with RH ≥55 → +0.2 / +0.6 / +1.0 at RH 55/70/80.
  - `tMinC <= -20` → `+0.03/365` mortality and +1.5 health; `<= -15` → +0.5 health.
- `heatIntakeFactor` starts at `tMaxC >= 32` with factor 0.95, falls linearly to 0.7 at 38 °C, then humidity uplift widens the loss, airflow adds up to +0.12, crowding subtracts up to 0.15, absent water subtracts 0.1, floored at 0.35 (`livestock-ration.ts:811-845`).
- `heatFertilityFactor` starts at 27 °C and reaches 0.5 at 38 °C (`livestock-ration.ts:768-772`).
- The tick consumes the bands via `thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:197-201`) using regime-aware `runWx` from `livestock.ts:381-386`.

## Gaps / broken

- Thresholds are duplicated across three separate helpers (32 °C intake, 32/35 °C health bands, 27 °C fertility) with no shared constant, so a calibration change must be made in three places.
- `get_herd_status` uses the THI threshold (`heatStressThresholdForHumidity`) while the tick uses dry-bulb 32/35 °C bands; they can disagree on the same day even without a regime difference.

**Verdict:** works; thresholds are source-verified and diverge by read surface. **Runtime-probed: none.**
