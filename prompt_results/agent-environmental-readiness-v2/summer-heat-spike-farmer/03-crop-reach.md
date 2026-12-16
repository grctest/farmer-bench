# Stage 3 — Crop reach

Question: does the higher maximum temperature change flowering heat loss and final grade on the affected field?

## What works

- **source-verified** `floweringHeatYieldFactor` (and `floweringHeatMinimumHotDays`) read the day's tMax and the stand's flowering stage; the agronomy pass receives the regime-adjusted weather (including the spike), so a hot spike during flowering lowers yield.
- **source-verified** the kill-gate path also reads hot days (`evaluateCropKillGates`, `FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT`), so a spike can contribute to a flowering kill when the streak requirement is met.
- **source-verified** the effect reaches final grade through the stand's daily quality product and harvest overlay.

## Gaps

- The spike is a farm-wide uplift applied before per-field microclimate, so a field in a cool frost pocket still gets the full +5..9 °C; there is no spatial gradation.
- The hot-day streak for heat-dome gating (`HEAT_DOME_REQUIRED_HOT_DAYS`, 1 day) and the routine spike share the same tMax, so a spike can arm a heat dome; that coupling is not documented as intended.
- Flowering crops are the only crop path that reads it strongly; vegetative crops barely respond.

## Fix

- Apply the uplift through `weatherForField` per field (or document the regional assumption), and record the spike day on the observation so the agent can tie a yield drop to it.

## Evidence

source-verified (helpers and call sites named in lat.md `crops#Planting timing and weather losses` and `weather#Daily weather`).
