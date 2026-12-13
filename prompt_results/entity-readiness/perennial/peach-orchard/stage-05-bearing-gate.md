# Stage 05 - Multi-year maturation and the bearing gate

Verdict: **Fully functional** as an honest multi-year gate. Peach cannot bear inside a 365-day run, and the source says so rather than faking a harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), `M/A/E`; status/profiles expose bearing age/years-to-bearing (`:473-498`, `:536-547`). |
| Reachable | pass | Establish/query work; harvest only when old enough. |
| Executed | pass | `harvestBlock` returns `NOT_BEARING` while `age < bearingAgeYears` (`perennial-blocks.ts:986-987`); establishment-day guard (`:988-993`). |
| Effective | pass | Peach bearing age 3 (`:154`); horizon 1 (`:111`); new block `yearsToBearing = 2`, `bearsWithinHorizon = false` (`:1557-1559`). |
| Observable | pass | View (`:1533-1601`); advisory labels (`observe.ts:3533-3536`); payback alert (`observe-alerts.ts:1033-1063`). |
| Settled | n/a | No state change on rejection. |
| Repeatable | pass | Arithmetic on persisted `establishedYearIndex`. |

## Trace

- Gate: `:986-993`.
- Profile bearing age: 3 (`:154`).
- Horizon: `PERENNIAL_RUN_HORIZON_YEARS` (`:111`), `:1558-1559`, `observe-alerts.ts:1044-1045`.
- View: `yearsToBearing` (`:1557`), `nextHarvestYearIndex` (`:1597-1601`).
- Status: `registry/perennial-blocks.ts:536-595`.
- Profiles: `noMonetizationPath`, `inHorizonSaleOutlet` (`:495-498`).

## Findings

None specific to this stage.

## Not verified

- A multi-year run: fixed setup is 365 days. No peach sale in one run is source arithmetic, not a runtime observation; **runtime not re-probed**.
