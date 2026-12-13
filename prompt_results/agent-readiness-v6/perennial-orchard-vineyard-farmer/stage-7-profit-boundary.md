# Stage 7 - Profit and boundary

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Bearing impossibility | Proven (arithmetic) | apple/grape/peach/cherry | `age = yearIndex - est + 1`; first bearing year = `est + bearingAge - 1`; horizon is one crop year (`PERENNIAL_RUN_HORIZON_YEARS = 1`). For est = year 0: apple year 3, grape/peach year 2, cherry year 4 - all after the scored year | `perennial-blocks.ts:111,986-993,1479` | source-verified arithmetic |
| In-window option | Pass | strawberry | bearing age 1, first harvest in the establishment year after the establishment day; quality/training/care factors apply; provisional 50% haircut disclosed | `perennial-blocks.ts:184-232,968-1124` | source-verified |
| Pre-commitment honesty | Pass | disclosure | `noMonetizationPath`, `inHorizonSaleOutlet`, `paybackBeyondHorizon` and the alert text state the boundary before capital | `tools/registry/perennial-blocks.ts:494-506,555-606`; `observe-alerts.ts:1033-1064` | source-verified |
| Capital recovery | Pass | exit | removal returns the carried structure resale as cash; a same-year harvest zeroes it | `perennial-blocks.ts:1339-1467` | source-verified |
| Cost reconciliation | Pass | within-year ledger | establishment debits `equipment`; care debits `labor`; sale credits `crop_sales`; disposal debits `losses`; removal credits `equipment` - each posted once | `perennial-blocks.ts:468-480,625-632,1208-1220,1296-1304,1423-1442` | source-verified |
| Both NAV bases | Pass | holding and forced | block structure in the structures bucket (condition-scaled), fruit lots in inventory; forced-liquidation haircuts apply to structures/inventory | `src/farmbench/engine/scoring.ts:805-840,1085-1120,1270-1276` | source-verified |
| Duplicate/missing NAV | Pass | one structure per block | deterministic `PERENNIAL-<fieldId>` id, removed with the block; no second valuation of the same block | `perennial-blocks.ts:274-277,481-488,1449-1451` | source-verified |
| Terminal run | Not verified | 365-day run | no run executed | - | runtime not re-probed |
| Profitability | Not established | - | only strawberry can produce revenue; the long-payback profiles are a documented dead end inside the year, not a hidden one | - | not executed |

## Assessment

Technical support is real for establishment, care, harvest, sale and exit,
and the boundary is disclosed. Economic viability for apple/grape/peach/cherry
inside one scored year is **impossible by bearing age**, which is F17-01 and is
reported, not "fixed" by moving the horizon. Strawberry is the only profile
that can be profitable in-window, and that remains unproven without a run.
