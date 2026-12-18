# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only; no fixed-seed 365-day run was executed).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `postLedgerEntry` is double-entry and cash is derived from the journal | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey` | source-verified | Pass |
| `assertStateInvariants` runs on post-invoke state in the dispatcher | `runner/dispatcher.ts:45` import, `:1620` call | source-verified | Pass (resolved) |
| `runTick` persists machinery/dairy state across tick and year boundary | `engine/tick.ts#runTick`; `engine/machinery-system.ts#createMachinerySystem`; `engine/livestock-tick.ts#advanceHerdForTick` | source-verified | Pass |
| `scoreFarmRun` counts parlor resale and milk-related cash/receivables in NAV | `engine/scoring.ts:780`, `:893`, `:952`; `engine/state/invariants.ts` | source-verified | Pass |
| Second-year carryover of condition, mastitis history and withdrawal | `MachineState.fullConditionValueCents`/`condition`/`layUpThroughYearIndex`; `HerdState.scc`/`mastitis`/`treatments`; `AnimalState.scc`/`lactationDay` are persisted seams | source-verified | Structurally present; not runtime-verified |
| Fixed-seed 365-day reconciliation of purchase → maintenance → repairs → lay-up → discarded milk → shipped receipts → ending NAV | Would require a dispatcher run | runtime-probed | **Not probed** |
| Entity profitability | Would require a seeded season and economic reconciliation | runtime-probed | **Not established** (MP-USED-NAV is a source-verified distortion) |

## Complete trace

- **Tool/action/schema.** No single "profit" tool; the relevant tools are `buy_machine`/`lease_machine`, `manage_livestock action:collect/treat`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_product`, `list/settle/relist_machine_auction`, `sell_machine`, and the `get_*` reads.
- **Registration/availability.** All resolve through `TOOL_REGISTRY`/`providerVisibleTools`/`availableToolsForState` (stages 1–11).
- **Handler/mutation.** Each synchronous action posts its own balanced ledger entries and mutates persisted seams; none trusts caller economics for price/hours/cadence.
- **Scheduler/Night.** `tick.ts#runTick` drives the systems including `createMachinerySystem` (wear/service/cold exposure/lease return/repair completion), `advanceHerdForTick` (lactation/mastitis/SCC/tank/product units), and the labour/finance passes. Four phases/day, 365 days.
- **Persisted state/invariants.** `assertStateInvariants` is invoked after each invoke in `dispatcher.ts`; `postLedgerEntry` balances; `postOnceKeyedLedgerEntry` and once-key stamps guard repair/fuel/auction double posting. No snapshot corruption is provable from source alone.
- **Observation/alert.** `get_observation`, `get_machinery_status`, `get_dairy_status`, `Observation.parlourCrew` disclose the state needed to plan the next cycle.
- **Settlement/NAV.** `scoreFarmRun` sums machinery resale (`scoring.ts:780`) and applies haircuts/liquidation marks; leases carry no machinery asset and lease rent is a memo line excluded from liabilities to avoid double counting.
- **Repeat/economical.** Structurally repeatable: condition/hours/resale are recomputed from a stable `fullConditionValueCents` basis (`withRecomputedResale`), mastitis/SCC/treatment clocks persist, and lay-up spans `layUpThroughYearIndex`. But a second season's actual arithmetic, guard-path stability and parlor profitability were not executed; a generic dairy margin is not attributed to this entity.

## Required next verification (not performed here)

With explicit operator authorization only: run a fixed-seed 365-day dispatcher session (`farmbench-2026-mp-01`, `realism_v1`, `individual`), reconcile every equipment/repair/lay-up/milk posting against `scoreFarmRun`, repeat for year 2, and drive the stage-11 guard paths. Until then, runtime success is not claimed.

Back to [pack index](README.md).
