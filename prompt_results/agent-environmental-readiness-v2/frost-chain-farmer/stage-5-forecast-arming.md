# Stage 5 — Forecast arming

**Verdict: Arming is paid and resolves into a real guard, but it has no forecast lead time and targets the current day.** The description says "for the following night"; the implementation resolves the same night from the same temperature reading.

## Design intent

`lat.md/land-water#Water operations` says `armFrostProtection` books a priced Evening arm and `advanceWaterOpsNight` resolves it against actual temperature; the persona arms ahead of a forecast cold night.

## Traced caller chain

`manage_water_ops` action `frost` (`tools/registry/water-operations.ts:49-82`) → `frostProtectionEligibility({cropId, forecastMinC: dailyWeather(seed, state.clock.day).tMinC})` (`water-rights.ts:988-1004`) → `armFrostProtection(state, fieldId, clock, cropId)` (`water-operations.ts:272-319`, sets `targetDay = clock.day`, charges 18,000¢) → `advanceWaterOpsNight(state, clock, seed)` (`:322-394`) resolves due arms using `dailyWeather(seed, clock.day).tMinC` and stamps `frostGuardOrdinal`/`frostGuardSurvivalFactor`.

## What works (source-verified)

- Eligibility is bounded: only a tender standing crop with forecast ≤ hardiness + 3 °C can buy a guard (`water-rights.ts:988-1004`).
- `frostProtectionOutcome` lifts survival to at most 0.85 (0.5 + 0.35 on a freeze) for the published 18,000-cent price (`water-rights.ts:1007-1020,962`).
- Re-resolution cannot overwrite a stronger previous-night guard (`water-operations.ts:333-343,377-391`), so a stale arm cannot weaken protection.

## What is broken / missing for an AI agent (source-verified)

- No target-night argument: the tool never accepts a `forecastMinC`/`targetDay`, and `armFrostProtection` sets `targetDay = clock.day` (`water-operations.ts:281,300-301`). The "next night" promise in the tool description (`registry/water-operations.ts:38`) is not implemented; the arm resolves in the same night's `advanceWaterOpsNight`.
- Both eligibility and resolution read `dailyWeather(seed, day).tMinC` (`registry/water-operations.ts:56`, `water-operations.ts:343`), not `forecastWeather`: an Evening arm cannot use a forecast of tomorrow night's low.
- `[runtime-probed]` No frost event on seed `"1"` and tMin ≤ 2 only on days 1–31, so the arm is rarely purchasable.

## How to fix

Add `targetDay` and a forecast-sourced `forecastMinC` argument to `manage_water_ops frost`; set `targetDay = clock.day + 1` when armed in Evening/Afternoon and resolve against the target night's actual tMin. Keep the stronger-guard invariant. Add a band test showing an arm bought on a forecast night changes survival versus no arm.
