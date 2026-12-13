# Stage 05 - Multi-year maturation and the bearing gate

Verdict: **Fully functional** as an honest multi-year gate. For grape the gate cannot open inside a 365-day run, and the source says so instead of faking a harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), phase `M/A/E`; status/profiles expose bearing age and years-to-bearing (`:473-498`, `:536-547`). |
| Reachable | pass | Establish and query work; harvest only when old enough. |
| Executed | pass | `harvestBlock` computes `age = yearIndex - establishedYearIndex + 1` and returns `NOT_BEARING` while `age < bearingAgeYears` (`perennial-blocks.ts:986-987`); establishment-day guard (`:988-993`). |
| Effective | pass | Grape bearing age 3 (`:138`); run horizon `ceil(365/365) = 1` (`:111`); a new grape block reports `yearsToBearing = 2`, `bearsWithinHorizon = false` (`:1557-1559`). |
| Observable | pass | Block view (`:1533-1601`); advisory labels (`observe.ts:3533-3536`); payback alert (`observe-alerts.ts:1033-1063`). |
| Settled | n/a | No state change on rejection. |
| Repeatable | pass | Arithmetic on persisted `establishedYearIndex`. |

## Trace

- Gate: `harvestBlock` (`perennial-blocks.ts:986-987`); establishment day (`:988-993`).
- Profile bearing age: 3 (`:138`).
- Horizon: `PERENNIAL_RUN_HORIZON_YEARS` (`:111`) consumed at `:1558-1559` and `observe-alerts.ts:1044-1045`.
- View: `yearsToBearing` (`:1557`), `nextHarvestYearIndex` (`:1597-1601`).
- Status: `registry/perennial-blocks.ts:536-595`.
- Profiles: `noMonetizationPath: bearingAgeYears > 1`, `inHorizonSaleOutlet: null` (`:495-498`).

## Findings

None specific to this stage.

## Not verified

- A multi-year run: the fixed setup is 365 days. No grape sale inside one run is source-derived arithmetic, not a runtime observation; **runtime not re-probed**.
