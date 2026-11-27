# Stage 2 — Freeze fraction

**Verdict: Fully ready.** `waterFreezeFraction` is shared between reserve reporting, rotation gating and the nightly drinkable-water settlement, and its bands are reachable with real weather.

## What works

- `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` (`:100-110`) returns 0 above 0 °C, a linear 0.25→0.75 band from 0 to −5 °C, 0.75 below −5 °C and 1 below −15 °C; `heated` returns 0.
- It is called by `checkStockWater` (`water-operations.ts:260-268`), `checkRotation` (`grazing.ts:381-387`), `paddockWaterShare` (`:400-408`), `winterRationForHousing` (`:470`), `thermalReserveForHerd` (`livestock-tick.ts:225-233`) and `waterAvailabilityForHerd` (`livestock-tick-helpers.ts:195-205`) — one shared curve.
- The nightly frozen share is persisted on `herd.waterQuality.frozenFraction` (`livestock-tick.ts:225-233`), so the alert and observation read settled state.
- Fixed-seed probe: 73 days on seed 1 (67–79 across seeds 1–3) at tMin ≤−5 °C → frozen share ≥0.75; rotation refusal (≥0.5) starts near −2.5 °C, so the gate is reachable.

## What is broken / missing for an agent

- The curve is provisional hard-coded constants with no `CALIBRATION_BANDS` entry, so reserve days and projected mortality cannot be validated against a published band.
- The full-freeze band (≤−15 °C) is unreachable on published seeds (min tMin −9.5…−11.3 °C); only the 0.75 plateau is exercised.

## How to fix

- Move the curve into `calibrated-livestock.ts`, register a `CALIBRATION_BANDS` entry and assert it in the calibration report; document the ≤−15 °C leg as multi-year-only.

## Citations

`lat.md/nutrient-herd-detail#Reserves and mortality`; `lat.md/weather#Daily weather`; `src/farmbench/engine/livestock-reserves.ts:99-110`; `src/farmbench/engine/water-operations.ts:251-279`; `src/farmbench/engine/grazing.ts:360-408,458-500`; `src/farmbench/engine/livestock-tick.ts:225-233`; `src/farmbench/engine/livestock-tick-helpers.ts:195-205`.
