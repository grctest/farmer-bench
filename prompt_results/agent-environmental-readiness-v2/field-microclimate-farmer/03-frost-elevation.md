# Stage 3 — Frost pockets, elevation and stand risk

Do a field's `frostPocketOffsetC` and `relativeElevationM` change its night temperature and stand risk?

## What the docs promise

- `lat.md/weather.md#Field weather` — `frostPocketOffsetForProfile` computes the frost floor (clamped `[-5.5, -0.5] °C` from `-2.2 + frostExposureC`); `settleFieldWeatherAndSoil` is the field-level bridge into soil, drainage and pest outcomes.
- `lat.md/weather.md#Daily weather` — `frostHarvestGate` gates frost-sensitive work; `frostKillGate` lives in the shared kill-gate verdict.
- `lat.md/spatial-realism.md#Field zones` — zoned stands obey the same kill gates, with the field frost-adjusted minimum plus the shelter buffer.

## What works (`source-verified` + `runtime-probed` unit tests)

- `fieldWeather` adds `clamp(elevation*0.01, ±1.5)` and the raw frost pocket to `tMinC` and `tMaxC`, and scales precip by `1 - elevation*0.01` (`weather.ts:961-1018`).
- `frostPocketOffsetForProfile` clamps the pocket to ±3 °C and adds `elevation*0.01` (`weather.ts:885-899`).
- `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:112-170`) resolves the profile, computes `frostFloorC = clamp(-2.2 + frostExposureC, -5.5, -0.5)` and `frostKillMinC = min(localWeather.tMinC, frostFloorC)` on frost-event days.
- That `frostKillMinC` reaches both the whole-field verdict (`agronomy.ts:1902-1927`) and every zone (`agronomy.ts:2169`).
- `observe-views.ts:6007-6018` publishes a `frostEscape` projection using `profile.frostPocketOffsetC` (advisory, `settlementInput: false`).
- Unit tests pass: `tests/unit/microclimate-tails.test.ts` (10/10) pins "frost pocket and elevation shift field temperature in reachable bounds" and "frost settlement keeps the field pocket instead of a global floor".

## What is broken / missing

1. **The harvest frost gate ignores the field's frost pocket.** (`runtime-probed`)
   `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` computes
   `forecastMinC = dailyWeather(seed, clock.day).tMinC` (or `forwardHarvestForecastMinC`, also
   regional) and then calls `frostHarvestGate` with `protectedBufferC: frostBufferC(field)` — the
   buffer only accounts for a protected structure (`protected-cultivation.ts:117`), never the
   `frostPocketOffsetC`/`relativeElevationM`.
   Probe (seed 1, day 226): regional `tMinC = 4.9 °C` (no gate) while the same field with
   `{ relativeElevationM: -12, frostPocketOffsetC: -3 }` had `weatherForField → tMinC = 1.6 °C`
   (at corn's `+2 °C` hardiness threshold). `harvestFrostOutcome` still returned
   `{ gated: false }` for the pocketed field — identical to neutral.
   The same regional read is used by `src/farmbench/tools/registry/perennial-blocks.ts:403-415`
   (`harvestBlock`) and by the `adviceSaleDecision` seam in `registry-work-orders.ts:1136`.
2. **`harvestFrostRefusal` has no `enablingTool` for annual crops.** (`runtime-probed`)
   `harvestFrostRefusal('F-001','corn', …)` returns `{ fieldId, cropId, forecastMinC, qualityRisk,
   warnings, requiresOverride: true }` with no `enablingTool`. Only the `sugar_beet` branch adds
   the `notice.enablingTool: 'harvest_field'`. The remediation note that "two live harvest callers
   return `FROST_RISK` with an enabling tool" holds only for sugar beet.
3. **`frostKillMinC` is only floored on `frost`-event days** (`agronomy.ts:1313`), so a pocket-only
   freeze on a day without a `frost` event uses `localWeather.tMinC` (which still reflects the
   pocket) but not the `frostFloorC` cushion. Minor: local `tMinC` still carries the pocket.
4. **Grid `cellDelta` ignores the profile's elevation/pocket unless `microclimateGridCouplingEnabled`.**
   `spatial/weather-field.ts#cellDelta` has `boundedProfileTempDeltaC(elevation, pocket)` but
   `grid-tick.ts` only passes `microclimateRelativeElevationM`/`microclimateFrostPocketOffsetC`
   when the opt-in flag is set.

## Fixes

- `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` — replace
  `dailyWeather(...).tMinC` with `weatherForField({ seed, climate, yearIndex, day, fieldId: field.id, profile: fieldWeatherProfileForField(field) }).tMinC`
  (and pass the profile into `forwardHarvestForecastMinC`), so the field pocket drives the gate.
  Reuse the same helper in `registry/perennial-blocks.ts` and the advice gate in
  `registry-work-orders.ts`.
- `src/farmbench/tools/harvest-gates.ts#harvestFrostRefusal` — add
  `enablingTool: 'harvest_field'` (and `overrideArg: 'frostOverride'`) to the refusal payload for
  every crop, not just sugar beet.
- `src/farmbench/engine/spatial/grid-tick.ts` — pass the profile into `cellDelta` unconditionally
  (or default `microclimateGridCouplingEnabled` on) and delete the advisory-only
  `standardCellWeatherFor` path once nothing depends on it.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-frost-gate.ts`, `probe-frost-gate2.ts`, `probe-frost-refusal.ts`; `bun test tests/unit/microclimate-tails.test.ts` → 10 pass.
- `source-verified`: `src/farmbench/engine/weather.ts:885-899, 961-1018, 1546-1605`; `src/farmbench/engine/agronomy-field-weather.ts:112-170`; `src/farmbench/engine/agronomy.ts:1809-1840, 1902-1927, 2148-2175`; `src/farmbench/tools/harvest-gates.ts:109-230`; `src/farmbench/engine/protected-cultivation.ts:117-120`.

