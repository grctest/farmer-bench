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
