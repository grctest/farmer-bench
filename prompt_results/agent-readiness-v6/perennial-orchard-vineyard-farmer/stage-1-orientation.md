# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: read bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon` and overdue-care alerts before committing capital.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Profiles | `get_perennial_profiles` (`src/farmbench/tools/registry/perennial-blocks.ts:555`) -> `PERENNIAL_PROFILES` (`src/farmbench/engine/perennial-blocks.ts`) | source-verified |
| Bearing ages | apple `bearingAgeYears: 4` (`:121`), grape 3 (`:137`), peach 3 (`:153`), cherry 5 (`:169`), strawberry 1 (`:190`) | source-verified |
| Horizon disclosure | `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` (`:110`); `perennialBlockView` states `yearsToBearing` against `horizonYears` and `bearsWithinHorizon` | source-verified |
| Payback alerts | `perennialPaybackAlerts` (`src/farmbench/engine/observe-alerts.ts:1099`) | source-verified |
| Status/field reads | `get_perennial_status` (`perennial-blocks.ts:612`), `get_field_status`, `get_observation` | source-verified |
| Overdue care | `perennialBlockAlerts` (`perennial-blocks.ts`) with next care tool | source-verified |

## Gate results

- Exposed: pass - profiles/status are ordinary read entries.
- Reachable: pass - read-only.
- Effective: pass - the one-year horizon is disclosed rather than implied.
- Observable: pass - bearing/payback warnings precede capital commitment.

No findings at this stage (the impossibility itself is reported at stage 7).
