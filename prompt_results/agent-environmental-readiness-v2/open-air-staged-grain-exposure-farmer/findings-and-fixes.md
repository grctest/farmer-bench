# Findings and fixes — open-air staged grain exposure

Verdict **READY-WITH-GAPS**: hourly wet-bin spoilage, the one-time Night posting and stored-lot readouts are resolved; staged exposure is one fixed formula.

## F1 [High] Staged outdoor lots always pay uncovered × vermin

- **Where:** `src/farmbench/engine/drying.ts:668-679` (`grainNightShrinkLossBase` staged branch) passing `OPEN_AIR_UNCOVERED_MULTIPLIER` and `OPEN_AIR_VERMIN_MULTIPLIER` unconditionally.
- **Why:** no cover or vermin state exists on a lot and no tool sets one, so an agent can never mitigate the 2.1× combined penalty; the prompt notes it.
- **Fix:** add a persisted cover/bait state and a storage action, then read the multipliers from it.
- **Evidence:** source-verified.

## F2 [Medium] Staged exposure ignores weather
- **Where:** `openAirExposureLossBu` call with a flat `0.001/day` rate.
- **Why:** rain, humidity and temperature do not change the loss, so a rain night is not different from a dry one.
- **Fix:** derive the rate from the day's precipitation and humidity.
- **Evidence:** source-verified.

## F3 [Medium] No paired staged-vs-binned lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `grain_staged`/`grain_binned` with a harvested opening lot and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Exposure has no hourly term
- **Where:** `openAirExposureLossBu` called with `days = 1`.
- **Fix:** price staged hours (the lot's staged clock) instead of a whole day.
- **Evidence:** source-verified.

## F5 [Low] Wet-bin rate unregistered
- **Where:** `WET_BIN_SPOILAGE_RATE_PER_HOUR` (`src/farmbench/engine/drying.ts:607`).
- **Fix:** add a provisional register row and calibration band.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `openAirExposureLossBu` compounds a bounded loss with cover/vermin/prep multipliers and safe-integer output.
- **source-verified** wet-bin spoilage runs hourly on accumulated wet hours at the Night cadence.
- **source-verified** the Night pass writes the shrink into lot quantity/value/grade once, and NAV and the outlets read that same lot.
