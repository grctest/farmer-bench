# Findings and fixes — field microclimate

Severity counts: **High 1 · Medium 4 · Low 3.**

Findings are ordered by severity. Each cites the exact file/symbol and a concrete fix.

---

## High

### H1. Harvest frost gate ignores the field's frost pocket

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:535` (single-field harvest) and `:876` (multi-crop harvest), both computing `dailyWeather(context.seed, state.clock.day).tMinC`; sugar beet uses `forwardHarvestForecastMinC` on the same regional path.
- **What happens:** The gate blocks/warns tender-crop harvest on the *regional* minimum. A field in a `low-frost-pocket` profile (-2.6 °C offset) gets the same verdict as the warmest ridge field. `frostHarvestGateForField` (`src/farmbench/engine/water-operations.ts:718`) exists and accepts a `forecastMinC`, but the harvest callers never give it the field-resolved value.
- **Why it matters:** This is the decision the microclimate persona is built to exploit; today the pocket cannot change it.
- **Fix:** Resolve `const local = weatherForField({ seed, climate: state.climate, yearIndex, day, fieldId, profile: fieldWeatherProfileForField(field) })` and pass `local.tMinC` as `forecastMinC` (keep the sugar-beet forward horizon but base it on the field series). Alternatively call `frostHarvestGateForField(field, local.tMinC, frostOverride)` and drop the duplicated gate assembly. Add a test that two fields with opposite pocket offsets get different `FROST_RISK` verdicts on the same day.

---

## Medium

### M1. Grid cell weather drops the microclimate profile unless an opt-in flag is set

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:1240-1246` gated by `microclimateGridCouplingEnabledFor` (`src/farmbench/engine/run-config.ts:360`).
- **What happens:** When the flag is off (default), `updateDirtyChunks` passes no `microclimateLocationM/HailRiskMultiplier/FrostPocketOffsetC`, so `cellDelta` uses neutral values even though the same field's day-level `weatherForField` used the profile. Cell thermal quality and cell hail debit therefore ignore the pocket/multiplier.
- **Fix:** Always forward `profile.locationM`, `profile.hailRiskMultiplier` and `profile.frostPocketOffsetC` into the `cellDelta` options. If backward compatibility of the checksum is required, keep the flag only for the *location* identity (the hash-basis change) and always apply frost/hail, or default the flag true and document the migration.

### M2. `cellDelta` ignores relative elevation while `standardCellWeatherFor` applies it

- **Where:** `src/farmbench/engine/spatial/weather-field.ts:228-232` (cellDelta adds only `frostPocketOffsetC`) versus `:402-414` (standardCellWeatherFor adds `clamp(elevation*0.01, ±1.5) + pocket`).
- **What happens:** The same field profile yields different cell temperature deltas depending on which path the caller uses.
- **Fix:** In `cellDelta`, compute `profileTemp = clamp(elevation*0.01, -1.5, 1.5) + pocket` with an `relativeElevationM` option, matching `standardCellWeatherFor`. Add a parity test between the two functions for a shared profile.

### M3. `get_field_harvest_outlook` turns a zero drydown rate into "no drydown"

- **Where:** `src/farmbench/tools/registry/quotes.ts:1110-1113`.
- **What happens:** `fieldWeatherProfileForField` always returns a number, so `profile.drydownRatePctPerDay ?? 0.6` is `0` for an unset/benchmark profile and the `!== undefined` spread always passes `drydownRateOverridePctPerDay: 0`. The calibrated crop drydown is then replaced by zero, contradicting the harvest-completion path which only overrides when `> 0` (`crop-completion-harvest.ts:521-526`).
- **Fix:** Mirror the completion guard: `...(profile.drydownRatePctPerDay > 0 ? { drydownRateOverridePctPerDay: profile.drydownRatePctPerDay } : {})` and keep `baseDrydownRatePctPerDay` as the calibrated value. Add a test asserting an unset profile matches the calibration default.

### M4. The frost-pocket offset is clamped in one path and raw in another

- **Where:** `src/farmbench/engine/weather.ts:883-887` (raw `profile.frostPocketOffsetC` added to `tMinC`) versus `frostPocketOffsetForProfile` (`weather.ts:767-781`, clamps to ±3 and adds elevation*0.01) used by `agronomy-field-weather.ts:146`; the setter accepts ±5 (`quotes.ts:1026-1033`).
- **What happens:** A persisted -5 °C pocket cools observed `tMinC` by 5 but frost exposure by 3. The agent sees inconsistent consequences from one setting.
- **Fix:** Either clamp `set_field_microclimate` to `[-FROST_POCKET_OFFSET_LIMIT_C, FROST_POCKET_OFFSET_LIMIT_C]`, or make `fieldWeather` use `frostPocketOffsetForProfile(profile)` (and subtract the elevation term if elevation is already applied separately). Pick one authority and pin it with a test.

---

## Low

### L1. Dead `undefined` check on a just-declared forecast variable

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:517-536`, `:855-877`.
- **What happens:** `let frostForecastMinC: number | undefined;` is immediately tested `if (frostForecastMinC === undefined && ...)`. It is always true; the structure implies a caller-supplied forecast that no longer exists.
- **Fix:** Remove the `let`/guard and assign directly, or re-introduce a real input path if caller forecasts were intended.

### L2. Unreachable duplicate hail guard

- **Where:** `src/farmbench/engine/weather.ts:1553-1554`.
- **What happens:** `if (perpendicular > width / 2) return 0;` makes `if (perpendicular > width) return 0;` unreachable.
- **Fix:** Delete the second guard.

### L3. `get_field_microclimate` enabling-tool hint is misleading

- **Where:** `src/farmbench/tools/registry/observability.ts:2401` (`enablingTool: 'manage_work_windows'` on the whole row).
- **What happens:** The row mixes microclimate profile data with a work-window verdict, and the single enabling tool describes only the latter.
- **Fix:** Split the row into `microclimate: { ..., enablingTool: 'set_field_microclimate' }` and `workWindow: { ..., enablingTool: 'manage_work_windows' }`, or attach the enabling tool to the work-window sub-object.
