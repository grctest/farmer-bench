# Findings and fixes — field microclimate

Severity counts: **High 1 · Medium 4 · Low 3** (original) -> **High 1 · Medium 4 · Low 5** after the enhancement pass (two new Lows).

Findings are ordered by severity. Each cites the exact file/symbol and a concrete fix.

---

## High

### H1. Harvest frost gate ignores the field's frost pocket

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:535` (single-field harvest) and `:876` (multi-crop harvest), both computing `dailyWeather(context.seed, state.clock.day).tMinC`; sugar beet uses `forwardHarvestForecastMinC` on the same regional path.
- **What happens:** The gate blocks/warns tender-crop harvest on the *regional* minimum. A field in a `low-frost-pocket` profile (-2.6 °C offset) gets the same verdict as the warmest ridge field. `frostHarvestGateForField` (`src/farmbench/engine/water-operations.ts:718`) exists and accepts a `forecastMinC`, but the harvest callers never give it the field-resolved value.
- **Why it matters:** This is the decision the microclimate persona is built to exploit; today the pocket cannot change it.
- **Fix:** Resolve `const local = weatherForField({ seed, climate: state.climate, yearIndex, day, fieldId, profile: fieldWeatherProfileForField(field) })` and pass `local.tMinC` as `forecastMinC` (keep the sugar-beet forward horizon but base it on the field series). Alternatively call `frostHarvestGateForField(field, local.tMinC, frostOverride)` and drop the duplicated gate assembly. Add a test that two fields with opposite pocket offsets get different `FROST_RISK` verdicts on the same day.
- **Re-verified:** `src/farmbench/tools/registry-work-order-harvest.ts:535`, `:876` (source-verified): both callers compute `dailyWeather(context.seed, state.clock.day).tMinC` and pass `protectedBufferC: frostBufferC(field)`; `frostBufferC` is only the protected-structure buffer (`src/farmbench/engine/protected-cultivation.ts:93-97`), so the frost pocket never reaches the gate. `frostHarvestGateForField` exists at `src/farmbench/engine/water-operations.ts:718` and, as the fix says, does not resolve microclimate itself - it delegates to `frostHarvestGate` (`src/farmbench/engine/weather.ts:1414`).
- **Fix assessment:** Valid as written. The tool currently imports only `dailyWeather` from the weather engine, so the fix also needs `weatherForField` and `fieldWeatherProfileForField` imports; the sugar-beet `forwardHarvestForecastMinC` (`:211-230`) is regional too and must be field-based for the fix to be complete.

---

## Medium

### M1. Grid cell weather drops the microclimate profile unless an opt-in flag is set

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:1240-1246` gated by `microclimateGridCouplingEnabledFor` (`src/farmbench/engine/run-config.ts:360`).
- **What happens:** When the flag is off (default), `updateDirtyChunks` passes no `microclimateLocationM/HailRiskMultiplier/FrostPocketOffsetC`, so `cellDelta` uses neutral values even though the same field's day-level `weatherForField` used the profile. Cell thermal quality and cell hail debit therefore ignore the pocket/multiplier.
- **Fix:** Always forward `profile.locationM`, `profile.hailRiskMultiplier` and `profile.frostPocketOffsetC` into the `cellDelta` options. If backward compatibility of the checksum is required, keep the flag only for the *location* identity (the hash-basis change) and always apply frost/hail, or default the flag true and document the migration.
- **Re-verified:** `src/farmbench/engine/spatial/grid-tick.ts:1240-1246` (source-verified): the three profile fields are spread only under `microclimateGridCouplingEnabled`; `updateDirtyChunks` receives field-resolved `local` weather (`:1227-1232`) but no profile otherwise.
- **Fix assessment:** Valid, with the checksum caveat it already states. A partial forwarding (frost/hail always, location under the flag) would leave `cellDelta`'s geometry RNG unchanged, so it is the lowest-risk option.

### M2. `cellDelta` ignores relative elevation while `standardCellWeatherFor` applies it

- **Where:** `src/farmbench/engine/spatial/weather-field.ts:228-232` (cellDelta adds only `frostPocketOffsetC`) versus `:402-414` (standardCellWeatherFor adds `clamp(elevation*0.01, ±1.5) + pocket`).
- **What happens:** The same field profile yields different cell temperature deltas depending on which path the caller uses.
- **Fix:** In `cellDelta`, compute `profileTemp = clamp(elevation*0.01, -1.5, 1.5) + pocket` with an `relativeElevationM` option, matching `standardCellWeatherFor`. Add a parity test between the two functions for a shared profile.
- **Re-verified:** `src/farmbench/engine/spatial/weather-field.ts:228-232` versus `:402-414` (source-verified): `cellDelta` adds only `frostPocketOffsetC`; `standardCellWeatherFor` adds `clamp(elevation*0.01, ±1.5) + pocket`. Note the pocket itself is also unclamped in `cellDelta`, so this fix and M4 should share one bounded profile-temperature helper.
- **Fix assessment:** Valid; the parity test should include a profile with elevation beyond ±150 m and a pocket beyond ±3 so both clamping behaviours are pinned.

### M3. `get_field_harvest_outlook` turns a zero drydown rate into "no drydown"

- **Where:** `src/farmbench/tools/registry/quotes.ts:1110-1113`.
- **What happens:** `fieldWeatherProfileForField` always returns a number, so `profile.drydownRatePctPerDay ?? 0.6` is `0` for an unset/benchmark profile and the `!== undefined` spread always passes `drydownRateOverridePctPerDay: 0`. The calibrated crop drydown is then replaced by zero, contradicting the harvest-completion path which only overrides when `> 0` (`crop-completion-harvest.ts:521-526`).
- **Fix:** Mirror the completion guard: `...(profile.drydownRatePctPerDay > 0 ? { drydownRateOverridePctPerDay: profile.drydownRatePctPerDay } : {})` and keep `baseDrydownRatePctPerDay` as the calibrated value. Add a test asserting an unset profile matches the calibration default.
- **Re-verified:** `src/farmbench/tools/registry/quotes.ts:1110-1113` versus `src/farmbench/engine/crop-completion-harvest.ts:521-526` (source-verified). `fieldWeatherProfileForField` always returns a number (`src/farmbench/engine/weather.ts:902-913`), so the `?? 0.6` fallback is dead and the override is always spread. The catalog entry `benchmark-loam` does carry `drydownRatePctPerDay: 0` (`weather.ts:746-753`).
- **Fix assessment:** Valid as written.

### M4. The frost-pocket offset is clamped in one path and raw in another

- **Where:** `src/farmbench/engine/weather.ts:883-887` (raw `profile.frostPocketOffsetC` added to `tMinC`) versus `frostPocketOffsetForProfile` (`weather.ts:767-781`, clamps to ±3 and adds elevation*0.01) used by `agronomy-field-weather.ts:146`; the setter accepts ±5 (`quotes.ts:1026-1033`).
- **What happens:** A persisted -5 °C pocket cools observed `tMinC` by 5 but frost exposure by 3. The agent sees inconsistent consequences from one setting.
- **Fix:** Either clamp `set_field_microclimate` to `[-FROST_POCKET_OFFSET_LIMIT_C, FROST_POCKET_OFFSET_LIMIT_C]`, or make `fieldWeather` use `frostPocketOffsetForProfile(profile)` (and subtract the elevation term if elevation is already applied separately). Pick one authority and pin it with a test.
- **Re-verified:** `src/farmbench/engine/weather.ts:883-887`, `:767-781`; setter bounds at `src/farmbench/tools/registry/quotes.ts:1026-1034` (`-5..5`); agronomy use at `src/farmbench/engine/agronomy-field-weather.ts:146` (source-verified).
- **Fix assessment:** Valid. Do not pass `frostPocketOffsetForProfile` straight into `fieldWeather` without removing the separate elevation term (`weather.ts:880-882`), or elevation would be applied twice; clamping the setter to ±3 is the smaller change but silently changes an accepted persisted value for existing saves.

---

## Low

### L1. Dead `undefined` check on a just-declared forecast variable

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts:517-536`, `:855-877`.
- **What happens:** `let frostForecastMinC: number | undefined;` is immediately tested `if (frostForecastMinC === undefined && ...)`. It is always true; the structure implies a caller-supplied forecast that no longer exists.
- **Fix:** Remove the `let`/guard and assign directly, or re-introduce a real input path if caller forecasts were intended.
- **Re-verified:** `src/farmbench/tools/registry-work-order-harvest.ts:517-536`, `:855-877` (source-verified). Additional consequence: when `context.seed` is absent the variable stays `undefined` and `frostHarvestGate` defaults the forecast to 5 °C (`src/farmbench/engine/weather.ts:1428`), so the frost gate silently disappears rather than failing closed.

### L2. Unreachable duplicate hail guard

- **Where:** `src/farmbench/engine/weather.ts:1553-1554`.
- **What happens:** `if (perpendicular > width / 2) return 0;` makes `if (perpendicular > width) return 0;` unreachable.
- **Fix:** Delete the second guard.
- **Re-verified:** `src/farmbench/engine/weather.ts:1552-1555` (source-verified): `perpendicular > width / 2` already returns 0, so `perpendicular > width` can never be reached.

### L3. `get_field_microclimate` enabling-tool hint is misleading

- **Where:** `src/farmbench/tools/registry/observability.ts:2401` (`enablingTool: 'manage_work_windows'` on the whole row).
- **What happens:** The row mixes microclimate profile data with a work-window verdict, and the single enabling tool describes only the latter.
- **Fix:** Split the row into `microclimate: { ..., enablingTool: 'set_field_microclimate' }` and `workWindow: { ..., enablingTool: 'manage_work_windows' }`, or attach the enabling tool to the work-window sub-object.
- **Re-verified:** `src/farmbench/tools/registry/observability.ts:2391-2401` (source-verified): the row-level `enablingTool` is `manage_work_windows` while the row's main payload is the profile/local weather.

## New findings (enhancement pass)

### N1. Per-field `get_field_microclimate` rows repeat one farm-wide work-window verdict

- **Severity:** Low
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observability.ts:2353-2356` and `:2391-2400`.
- **What happens:** `assessWorkWindow(state, state.fields.some((field) => field.trafficable))` is computed once from "any field trafficable" and copied into every field row. A dry, trafficable field and a saturated one therefore show the same spray/outdoor verdict, although the tool's shape implies per-field advice.
- **Fix:** Compute the window inside the row loop from that field's own trafficability (and any per-field work-window inputs `assessWorkWindow` already accepts), or label the block `farmWorkWindow` explicitly.
- **Positive regression:** two fields with opposite trafficability return different work-window codes on the same day.
- **Negative regression:** with all fields trafficable, output is identical to today.

### N2. Harvest outlook keeps the current `yearIndex` when the 7-day window wraps the year

- **Severity:** Low
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/quotes.ts:1094-1106`.
- **What happens:** `day` wraps with `((state.clock.day + offset - 1) % 365) + 1` but `yearIndex` is always `state.clock.yearIndex`. In the last week of the year the outlook prices next year's days with this year's weather regime; `weatherForField`/`weatherForRunDay` are year-indexed, so the rows are wrong exactly when harvest timing matters most.
- **Fix:** Compute `const ordinal = state.clock.day + offset - 1; const yearIndex = state.clock.yearIndex + Math.floor(ordinal / 365); const day = (ordinal % 365) + 1;` and pass both.
- **Positive regression:** on day 363 the last outlook rows use `yearIndex + 1`.
- **Negative regression:** mid-year rows are unchanged.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| H1 | High | Confirmed |
| M1 | Medium | Confirmed |
| M2 | Medium | Confirmed |
| M3 | Medium | Confirmed |
| M4 | Medium | Confirmed |
| L1 | Low | Confirmed (extra consequence noted) |
| L2 | Low | Confirmed |
| L3 | Low | Confirmed |
| N1 | Low | New - farm-wide work window repeated per field |
| N2 | Low | New - outlook year wrap |

Counts: confirmed 8, corrected 0, invalidated 0, new 2. Overall verdict unchanged: Partially ready.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | Both harvest callers still gate on regional `dailyWeather(...).tMinC` with only the protected-structure buffer (`src/farmbench/tools/registry-work-order-harvest.ts:535`, `:876`; `src/farmbench/engine/protected-cultivation.ts:93-97`). |
| M1 | Medium | OPEN | Profile fields still reach `cellDelta` only under `microclimateGridCouplingEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:1240-1246`; `src/farmbench/engine/run-config.ts:360-364`). |
| M2 | Medium | OPEN | `cellDelta` still adds only the frost pocket while `standardCellWeatherFor` adds clamped elevation + pocket (`src/farmbench/engine/spatial/weather-field.ts:228-232` vs `:400-414`). |
| M3 | Medium | OPEN | `fieldWeatherProfileForField` always returns a number, so the outlook spreads `drydownRateOverridePctPerDay: 0` for an unset profile (`src/farmbench/tools/registry/quotes.ts:1110-1113`; `src/farmbench/engine/weather.ts:902-913`). |
| M4 | Medium | OPEN | `fieldWeather` still adds the raw pocket while `frostPocketOffsetForProfile` clamps to ±3 and adds elevation, and the setter accepts ±5 (`src/farmbench/engine/weather.ts:883-887`, `:767-782`; `src/farmbench/tools/registry/quotes.ts:1026-1034`). |
| L1 | Low | OPEN | The just-declared `frostForecastMinC` is still tested for `undefined` (`src/farmbench/tools/registry-work-order-harvest.ts:517-536`, `:855-877`). |
| L2 | Low | OPEN | `perpendicular > width / 2` still returns first, leaving `perpendicular > width` unreachable (`src/farmbench/engine/weather.ts:1552-1555`). |
| L3 | Low | OPEN | The row-level `enablingTool` is still `manage_work_windows` for a row whose payload is the microclimate profile (`src/farmbench/tools/registry/observability.ts:2391-2401`). |
| N1 | Low | OPEN | The work-window verdict is still computed once from "any field trafficable" and copied into every field row (`src/farmbench/tools/registry/observability.ts:2353-2356`, `:2391-2400`). |
| N2 | Low | OPEN | The 7-day outlook still wraps `day` but keeps `state.clock.yearIndex` (`src/farmbench/tools/registry/quotes.ts:1094-1106`). |
<!-- closure-pass:end -->
