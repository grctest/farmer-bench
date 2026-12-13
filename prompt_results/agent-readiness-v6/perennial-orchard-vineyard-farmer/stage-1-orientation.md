# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_perennial_profiles`, `get_perennial_status`, `get_field_status`,
`get_observation`.

## Evidence matrix

| Gate | Result | Tool | Registration | Handler | Disclosed state | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_perennial_profiles` | one entry, domain `field_work`, phase `*`, read-only | profile listing | bearing age, care windows, establishment cost, yield/price bands, `noMonetizationPath`, `inHorizonSaleOutlet`, training factors, provisional strawberry disclosure | `src/farmbench/tools/registry/perennial-blocks.ts:458-513` | source-verified |
| Exposed | Pass | `get_perennial_status` | one entry, phase `*`, read-only | block listing | age, years to bearing, salvage, realizable value, establishment cost, `paybackBeyondHorizon` + warning, horizon warning | `perennial-blocks.ts:514-612` | source-verified |
| Exposed | Pass | `get_field_status` | one entry | field read | lists the block view via `perennialBlockView` (age, years to bearing, horizon, next tool, next harvest year) | `engine/perennial-blocks.ts:1521-1603`; `tools/registry/observability.ts` | source-verified |
| Exposed | Pass | `get_observation` | one entry | observation build | merges `perennialBlockAlerts` and `perennialPaybackAlerts` | `engine/observe-views.ts:4416-4417`; `engine/observe.ts:3783` | source-verified |
| Reachable | Pass | pre-commitment disclosure | profiles are readable before capital: apple bearing 4 / grape 3 / peach 3 / cherry 5 / strawberry 1; `noMonetizationPath: bearingAgeYears > 1` | - | a fresh block cannot pay back inside the year | `perennial-blocks.ts:114-200`; `tools/registry/perennial-blocks.ts:494-506` | source-verified |
| Effective | Pass | bearing arithmetic | `ageYears = yearIndex - establishedYearIndex + 1`; `yearsToBearing = max(0, bearingAgeYears - ageYears)`; horizon years = 1 | - | consistent between status tool, field view and alerts | `engine/perennial-blocks.ts:1479,1554-1557,1042-1043` | source-verified |
| Effective | Partial | horizon comparison | `bearsWithinHorizon = yearsToBearing <= horizonYears` treats one year to bearing as in-horizon (PB-03) | - | off-by-one at the boundary | `perennial-blocks.ts:1559`; `observe-alerts.ts:1044` | source-verified |
| Observable | Pass | overdue care | prune/thin alerts carry window, days late, severity, next open day/year and the enabling tool; frost injury and disease alerts are separate | - | - | `perennial-blocks.ts:1649-1786` | source-verified |
| Observable | Pass | payback warning | alert text says "horizon ends before bearing" with realizable vs establishment cents, marked `advisory-projection` and `settlementInput: false` | - | - | `observe-alerts.ts:1033-1064` | source-verified |

## Notes

- The boundary is disclosed before capital is committed: profiles name the
  no-monetization path, and status names `paybackBeyondHorizon`. That makes
  F17-01 an honest dead end rather than a hidden one.
