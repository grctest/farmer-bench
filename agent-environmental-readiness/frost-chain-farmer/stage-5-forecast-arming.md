# Stage 5 — Forecast arming

The persona arms protection ahead of a cold night and expects the night advance to consume it correctly. Arming is a real priced state mutation and the Night pass does resolve it, but the temperature used to price protection is the wrong night's, the agent cannot express a forecast, and the helper's returned cost is ignored.

## What works

- `armFrostProtection` (`src/farmbench/engine/water-operations.ts:120-165`) is a real mutation: it rejects unknown fields, same-field duplicate arms for a target day (`ALREADY_CONTAINED`) and insufficient cash, then posts an 18,000-cent ledger debit (`pay` at `:97-117`) and appends a `FrostArmRecord` to `state.extendedSystems.waterOps.frostArms` (`:142-163`). It returns the arm id and cost. [[lat.md/land-water#Water operations]]
- It is reachable through the public tool: `manage_water_ops action='frost'` calls it (`src/farmbench/tools/registry/water-operations.ts:42-57`); the tool is phase-gated `M/A/E` (`:30`) so the agent can arm in the Evening before Night, and it is assembled into the registry (`src/farmbench/tools/registry.ts:83,178`). The fallback schema exposes `action` and `field_id`/`fieldId` (`input-schema-fallbacks.json`).
- `advanceWaterOpsNight` (`water-operations.ts:168-213`) resolves due arms (target ordinal ≤ now), calls `frostProtectionOutcome`, writes a `FROST_PROTECTION_RESULT` notice, marks each arm `resolved:true`, and writes `frostGuardOrdinal` plus `frostGuardSurvivalFactor` onto the guarded fields (`:192-211`).
- It actually runs at Night on every farm: `runNightDomainPasses` calls it (`src/farmbench/engine/labor-system.ts:537-559,555`), and the owner-only branch at `:588-605` also invokes the night passes, so hired labour is not required.
- The guard is genuinely consumed: `agronomy.ts:1035-1054` reads `frostGuardOrdinal === now - 1`, adds `FROST_GUARD_BUFFER_C = 3` (`water-operations.ts:23`) to the kill gate, and multiplies `frostSurvivalFactor` into `thermalQuality` (`agronomy.ts:1150`). Because `agronomy` precedes `labor` in `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-35`), an arm booked in Evening N resolves at Night N and first protects day N+1 — which is the "arm the night before" cadence.

## What is broken or missing for an AI agent

- **F-03: protection is priced from the wrong night.** `advanceWaterOpsNight` calls `dailyWeather(seed, clock.day)` at `:179` — the temperature of the **arming** day, when it resolves — and passes that `tMinC` to `frostProtectionOutcome` (`:180-183`). The guard, however, protects the following day's frost (`agronomy.ts:1035-1052`). The survival factor (0.7 if that day was ≤ 0 °C, else 0.85; `water-rights.ts:711-721`) is therefore derived from a night the crop was not protected against. [[lat.md/land-water#Irrigation hazards and frost]]
- **The agent cannot express the forecast.** `manage_water_ops action='frost'` takes only `fieldId` (`registry/water-operations.ts:43-45`); it never passes `forecastMinC` or a target day. Arming is a blind $180 purchase — the agent reads `get_weather_forecast` but cannot feed that information into the action.
- **The helper's cost is dead/duplicated.** `frostProtectionOutcome` returns `costCents: 18_000` (`water-rights.ts:720`), but `advanceWaterOpsNight` uses only `survivalFactor`, and `armFrostProtection` charges a separately declared `FROST_PROTECTION_COST_CENTS = 18_000` (`water-operations.ts:25`). Two sources of truth; one return value never consumed.
- **Arming is binary and nearly pointless.** Because the kill threshold is ~−6 °C (Stage 3), a guard usually protects against a frost that would not kill anyway; its only visible effect is the 0.7–0.85 `thermalQuality` multiplier, which *reduces* quality relative to an unarmed night that had no frost stress. Arming can be net-negative unless an actual hard kill was imminent.
- **F-04: no pre-night arming alert.** `waterOpsAlerts` only flags arms already due (`water-operations.ts:421-432`), and `buildObservation` has no forecast-frost alert source (`observe.ts:885-963`), so the agent gets no prompt at the right time.

## How to fix

- Resolve the arm against the **target** night's weather: compute `frostProtectionOutcome` from `dailyWeather(seed, targetDay)` (or the persisted forecast used to arm) rather than `clock.day`, and use one shared cost constant (delete the duplicate return or consume `costCents`).
- Extend `manage_water_ops action='frost'` to accept `forecastMinC` and `targetDay`; store them on `FrostArmRecord` and include them in `manage_water_ops status` and the result data.
- Add a `frostAlerts()` source to `buildObservation` that fires on a forecast night low at/below the tender hardiness threshold with no arm, naming `manage_water_ops` and `action:'frost'` as the enabling tool.
- Add a fixed-seed counterfactual: on a cold night, a guarded stand must retain higher `cumulativeQuality` / avoid `deathCause:'frost'` versus an unguarded control, and an unneeded arm must not silently cut quality.

## Evidence

Source-verified: `water-operations.ts:23-25,97-117,120-165,168-213,407-432`; `registry/water-operations.ts:30,42-57,136-162`; `registry.ts:83,178`; `labor-system.ts:537-559,588-605`; `agronomy.ts:1035-1054,1150`; `tick.ts:18-35`; `water-rights.ts:711-721`; `observe.ts:885-963`. [[lat.md/land-water#Water operations]] [[lat.md/simulation#Phase clock]] Runtime probe unavailable (environment EIO), see folder README.
