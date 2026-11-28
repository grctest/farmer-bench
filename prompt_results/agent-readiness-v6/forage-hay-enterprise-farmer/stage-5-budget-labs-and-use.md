# Stage 5 — Budget, labs and use

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `manage_forage action=budget|test` resolve once; `mix_tmr` and `manage_livestock action=feed` exist as optional home-use paths. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Budget requires a stored lot; test requires a lot and started turnaround. | src/farmbench/engine/forage.ts#testForageLot | source-verified | Pass |
| Executed | `setForageBudget` persists head-day budget; `testForageLot` stamps a due day `+FORAGE_TEST_TURNAROUND_DAYS`. | src/farmbench/engine/forage.ts#setForageBudget / #testForageLot | source-verified | Pass |
| Effective | `forageCoverDays` and `dailyForageAllowanceKgPerHead` derive feed coverage; delayed RFV result revalues the lot; no second feed ledger invented. | src/farmbench/engine/livestock-nutrition.ts#dailyForageAllowanceKgPerHead | source-verified | Pass |
| Observable / recoverable | `get_amendment_status`-style forage status and lab due dates published in observation. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Inventory consumption posts once; forage state validated at commit. | src/farmbench/engine/state/invariants-extra.ts#assertForageState | source-verified | Pass |
| Repeatable / economical | Repeatable test/feed cycle; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
