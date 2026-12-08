# Verification record — field microclimate

## Method

Static verification by reading `lat.md` design docs and the cited source symbols. This audit session had no code-execution capability (no shell), so no farmbench run, seed replay, or test suite was executed. Each claim below is traceable to a file/line inspected; runtime behavior is inferred from the code paths, not observed.

## Docs read

- `lat.md/weather.md` (Daily weather, Forecasts, Field weather, Per-field weather and soil settlement)
- `lat.md/spatial-realism.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` (consulted for field-observation and drydown context)
- `README.md` of the environmental prompts (structure of the audit)

## Claims checked

| Claim | Method | Status |
|---|---|---|
| `get_field_microclimate` registered and read-only | `observability.ts:2334-2407`, `:2852` | Verified |
| `get_field_status` publishes implicit and explicit profiles | `observe-views.ts:2350-2362`; `weather.ts:924-936` | Verified — older caveat stale |
| `set_field_microclimate` persists bounded profile | `quotes.ts:982-1074` | Verified |
| `fieldWeather` applies elevation and frost pocket | `weather.ts:843-899` | Verified |
| `frostPocketOffsetForProfile` clamps to ±3 and adds elevation | `weather.ts:767-781` | Verified |
| Harvest frost gate uses regional `tMinC` | `registry-work-order-harvest.ts:535`, `:876` | Verified by inspection |
| Cell profile coupling opt-in | `grid-tick.ts:1240-1246`; `run-config.ts:360-363` | Verified |
| `cellDelta` omits elevation | `weather-field.ts:228-232` vs `:402-414` | Verified |
| Hail damage uses swath × multiplier | `weather.ts:1519-1573`; `agronomy.ts:1688-1722` | Verified |
| Drydown override reaches harvest completion | `crop-completion-harvest.ts:515-534` | Verified |
| Outlook zero-rate override bug | `quotes.ts:1110-1113` vs `crop-completion-harvest.ts:521-526` | Verified by inspection |

## Not verified (residual uncertainty)

- Actual magnitude of profit difference between two fields under one seed (requires a run).
- Whether any test already pins the harvest gate to regional weather (tests not in scope of this session).
- Runtime values of `microclimateForIdentity` for the shipped scenario fields (catalog index depends on hashing; code path is deterministic but not executed here).

## Evidence status

All findings in `findings-and-fixes.md` are source-level. H1, M1-M4 are behavior gaps visible in the call graph; L1-L3 are code-quality/API-clarity issues.

## Enhancement pass

Re-derived every material claim against current source; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).

- Re-verified (source-verified): `registry-work-order-harvest.ts:517-536`, `:855-877` (regional `tMinC`, dead forecast variable); `frostHarvestGateForField` (`water-operations.ts:718`) and `frostHarvestGate` (`weather.ts:1414`); `grid-tick.ts:1240-1246`; `weather-field.ts:228-232` vs `:402-414`; `quotes.ts:1110-1113` vs `crop-completion-harvest.ts:521-526`; `fieldWeatherProfileForField` (`weather.ts:902-913`); `fieldWeather` (`weather.ts:843-899`) vs `frostPocketOffsetForProfile` (`:767-781`); setter bounds (`quotes.ts:1026-1052`); hail guards (`weather.ts:1552-1555`); row-level `enablingTool` (`observability.ts:2401`); `get_field_microclimate` registration (`observability.ts:2334-2345`); scenario identity profile (`scenario.ts:717`).
- Corrected: the 01-orientation claim that implicit catalog/id-derived profiles are now published. `publishedFieldWeatherForField` (`weather.ts:924-936`) delegates to `fieldWeatherProfileForField`, which does not fall back to `microclimateForIdentity`; a field without an explicit profile is published as neutral with `explicit: false`.
- New: N1 (farm-wide work-window verdict repeated in per-field rows), N2 (outlook year wrap).
- Not verified: the magnitude of the profit difference between two fields under one seed, and `microclimateForIdentity` runtime values for shipped fields - runtime not re-probed.
- Queries used: `weatherForField|fieldWeatherProfileForField|frostHarvestGateForField|dailyWeather|forwardHarvestForecastMinC` in `src/farmbench/tools/registry-work-order-harvest.ts`; `microclimate:` and `microclimateForIdentity` across `src/farmbench`; direct reads of `weather.ts`, `weather-field.ts`, `grid-tick.ts`, `quotes.ts`, `crop-completion-harvest.ts`, `agronomy-field-weather.ts`, `observability.ts`, `observe-views.ts`, `scenario.ts`.
- Evidence-class summary: 8 original findings - 8 confirmed, 0 corrected, 0 invalidated; 2 new; all source-verified.
