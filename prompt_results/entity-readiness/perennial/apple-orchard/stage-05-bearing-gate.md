# Stage 05 - Multi-year maturation and the bearing gate

Verdict: **Fully functional** as an honest multi-year gate. For apple the gate cannot open inside a 365-day run, and the source says so rather than faking a harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), phase `M/A/E`; `get_perennial_status` / `get_perennial_profiles` expose bearing age and years-to-bearing (`:473-498`, `:536-547`). |
| Reachable | pass | A block can be established and queried; harvest is reachable only when the block is old enough. |
| Executed | pass | `harvestBlock` computes `age = clock.yearIndex - establishedYearIndex + 1` and returns `NOT_BEARING` while `age < bearingAgeYears` (`perennial-blocks.ts:986-987`); it also refuses the establishment day (`:988-993`). |
| Effective | pass | Apple `bearingAgeYears = 4` (`:122`); `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` (`:111`); a newly established apple block reports `yearsToBearing = 3`, `bearsWithinHorizon = false` (`:1557-1559`). |
| Observable | pass | Block view publishes `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `nextHarvestYearIndex` (`:1533-1601`); observation labels these as advisory (`observe.ts:3533-3536`); the payback alert states the horizon comparison (`observe-alerts.ts:1044-1060`). |
| Settled | n/a | No state change on a rejected harvest. |
| Repeatable | pass | The gate is arithmetic on persisted `establishedYearIndex`; it re-evaluates every year and does not depend on a hidden stamp. |

## Trace

- Gate: `harvestBlock` age check (`perennial-blocks.ts:986-987`).
- Establishment-day guard: `:988-993`.
- Profile: apple bearing age 4 (`:122`).
- Horizon: `PERENNIAL_RUN_HORIZON_YEARS` (`:111`), consumed by `perennialBlockView` (`:1558-1559`) and `perennialPaybackAlerts` (`observe-alerts.ts:1044-1045`).
- View arithmetic: `yearsToBearing = max(0, bearingAgeYears - ageYears)` (`:1557`); `nextHarvestYearIndex` (`:1597-1601`).
- Status tool: `yearsToBearing`, `paybackBeyondHorizon`, `warning` (`registry/perennial-blocks.ts:536-595`).
- Profiles tool: `noMonetizationPath: bearingAgeYears > 1`, `inHorizonSaleOutlet: null` for apple (`:495-498`).

## Findings

None specific to this stage.

## Not verified

- An actual multi-year run (the fixed setup is one 365-day year). The conclusion that no apple sale is possible inside one run is source-derived arithmetic, not a runtime observation; runtime behaviour was **not re-probed**.
