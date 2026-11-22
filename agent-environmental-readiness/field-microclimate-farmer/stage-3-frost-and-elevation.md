# Stage 3 — Frost and elevation

The persona expects a low-lying frost pocket and relative elevation to change a field's night temperature and stand risk. The formulas exist inside `fieldWeather`, but no caller supplies a profile; the live planting gate is regional and structure-only, and the harvest frost gate is explicitly unwired.

## What works

- `fieldWeather` implements the intended physics when a profile is supplied: `elevationTemp = clamp(relativeElevationM * 0.01, ±1.5 °C)` is added to both `tMinC` and `tMaxC`; `frostPocketOffsetC` is added to `tMinC`; precipitation is scaled by `clamp(1 - elevation * 0.01, 0.5, 1.5)` (`weather.ts:348-394`, profile reads at `:369-384`). Ridges run warmer/drier, low pockets colder/wetter, exactly as [[lat.md/weather#Field weather]] describes.
- The frost **kill** gate is live and consumes local field weather: `frostKillGate({ forecastMinC: localWeather.tMinC, hardinessC, winterWheat, protectedBufferC })` can set `failedStand = true` with `killCause:'frost'` (`agronomy.ts:1046-1057`), so a genuinely colder field can lose a stand.
- Planting into forecast frost is gated: `createPlantingWorkOrder` returns `FROST_RISK` with `failedStandRisk`, `protectedBufferC`, `coveredAcres` and warnings unless `frostOverride` is passed, for tender crops (`tools/registry-work-order-planting.ts:700-740`). A structure buffer can raise the effective forecast (`protected-cultivation.ts:92-95,114-119`). [[lat.md/crops#Planting timing and weather losses]]
- Frost-protection arming exists as real state: `frostGuardOrdinal`, `frostGuardSurvivalFactor` and `FROST_GUARD_BUFFER_C` improve survival when armed the previous night (`agronomy.ts:1035-1054`).

## What is broken or missing for an AI agent

- **Elevation and frost pocket never reach the season.** Every `fieldWeather` caller passes four arguments (`agronomy.ts:551-556,1185-1190`; `scouting.ts:103-113`; `field-work.ts:515-525,1473-1483`; `spray-ticket-terms.ts:231-236`), so the profile block at `weather.ts:369-384` is inert. `frostKillGate` therefore sees only regional tMin plus the ±1 °C id noise.
- **The planting gate is regional and structure-only.** When no `forecastMinC` is supplied it falls back to `dailyWeather(context.seed, state.clock.day).tMinC` (`registry-work-order-planting.ts:714`) — the regional generator, not `weatherForRunDay` and not `fieldWeather`. `frostAdjustedForecastMinC` adds only `frostBufferC(field)`, which is zero unless a greenhouse/high-tunnel/cold-frame structure is installed (`protected-cultivation.ts:92-95,114-119`). A frost-pocket field and a ridge field face identical planting gates.
- **The harvest frost gate is dead.** `frostHarvestGate` (`weather.ts:670-718`) is documented "helper only ... Wiring into harvest creation belongs to the harvest owner (seam request)" and has no caller anywhere in `src/`. Tender crops can be lifted into a freeze with no grade-risk warning. [[lat.md/crops#Yield and harvest]]
- **Event clamp erases local cold for soil temperature.** When a frost event is active, `fieldAirTemp` is forced to `Math.min(-2, (localWeather.tMinC + localWeather.tMaxC)/2)` for every field (`agronomy.ts:557-559`); soil thermal settlement at `:694-702` sees the same floor everywhere. Frost *kill* still uses raw `localWeather.tMinC`, but soil temperature no longer differentiates fields on frost days.
- No tool or alert reports effective per-field night temperature, frost-pocket offset, elevation or stand frost risk; Stage 1's observation gap applies in full.

## How to fix

- Feed the profile into `fieldWeather` at all call sites (Stage 2 fix) so `relativeElevationM` and `frostPocketOffsetC` reach `frostKillGate` and GDD via `localWeather`.
- Replace the planting fallback at `registry-work-order-planting.ts:714` with `fieldWeather(weatherForRunDay({...}), seed, fieldId, day, field.microclimate).tMinC`, and add a `frostPocketOffsetC` term to `frostAdjustedForecastMinC` (`protected-cultivation.ts:114-119`) with a documented override.
- Wire `frostHarvestGate` into `createHarvestWorkOrder` (`tools/registry/field-work.ts:428-435`) using the field's forecast min, returning a domain rejection with `enablingTool` and a bounded `qualityRisk` when an override is used.
- Publish `effectiveTMinC` and `frostRisk` per field through `FieldObservation` (`observe.ts:173-190`) with an alert that names the enabling tool. Add a seeded two-field test: same regional day, profiles differing by ≥2 °C frost pocket → different stand survival or a different planting gate verdict.

## Evidence

Source-verified: `weather.ts:370-394,670-718`; `agronomy.ts:551-559,694-702,1035-1057`; `registry-work-order-planting.ts:700-740`; `protected-cultivation.ts:92-95,114-119`; `field-work.ts:428-435`; full-tree caller search found no `frostHarvestGate` caller. Runtime probes unavailable (EIO); see folder README.
