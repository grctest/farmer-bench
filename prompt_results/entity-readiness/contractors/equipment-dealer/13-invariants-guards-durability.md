# Stage 13 - Invariants, guard paths and 365-day durability

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Does `assertStateInvariants` hold after advice, quote, order, delivery and loan, after `runTick` and across the year boundary? Do late-order, insufficient-cash, duplicate-order and wrong-phase paths fail safely? Does a fixed-seed 365-day run using the dealer reach terminal state without harness faults or money minting?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Per-tool invariant check | every dealer tool | dispatcher | after the handler, `assertStateInvariants(nextState)` and `assertNoCatalogReferences` run before commit; a violation becomes `VALIDATION_ERROR` `INVARIANT_VIOLATION` | n/a | shape, bounds, ledger, finance, machinery, auction, term loan | rejection envelope | no commit | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1618-1640) | source-verified |
| Engine-level checks | `applyEffects`, `repair_machine` | engine helpers | `applyEffects` asserts invariants after each effect list; `repair_machine` calls `assertStateInvariants(nextState)` before returning | n/a | same hub | throws -> dispatcher rejection | no partial state escapes the handler | `src/farmbench/engine/effects.ts#applyEffects` (106-117), `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (449-463) | source-verified |
| Machine and auction seams | machinery purchase/list/settle | n/a | bounds on condition, dates, calibration weight, auction ids/cents, `relistCostCents` | n/a | `assertMachineSeams`, `assertAuctionSeams` | n/a | n/a | `src/farmbench/engine/state/invariants-foundation.ts` (280-383, 625-661) | source-verified |
| Money invariants | purchase/repair/auction/loan | n/a | ledger balanced; `finance.cashCents` equals ledger cash; ledger `term_loan` equals loan balances | n/a | `assertLedger` | n/a | no mint by construction | `src/farmbench/engine/state/invariants.ts#assertLedger` (1232-1271) | source-verified |
| Advice read invariants | `get_advice` | n/a | bounded array (16), id/source/topic/date/finite value checked; the `recommendation` fields are not checked | n/a | `adviceReads` | n/a | none | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState` (582-617), `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` (1482-1561) | source-verified |
| Late-order guard | `buy_machine` | `M/A/E` | `LEAD_TIME_EXCEEDS_HORIZON` / `LEAD_TIME_AFTER_PLANTING_WINDOW` / `OUTSIDE_LIFTING_WINDOW` before cash | none | none | specific codes | no cash change | `src/farmbench/tools/registry/machinery.ts#buy_machine` (970-998) | source-verified (committed-artifact: ED-07) |
| Insufficient cash | `buy_machine`, `repair_machine`, `configure_machine` | `M/A/E` | `INSUFFICIENT_CASH` with `enablingTool: borrow_operating_line`; state unchanged | none | none | specific code | no posting | `src/farmbench/tools/registry/machinery.ts` (1146-1156), `machinery-repair.ts` (342-351) | source-verified (committed-artifact: ED-13) |
| Duplicate order | `buy_machine` | `M/A/E` | `DUPLICATE_EQUIPMENT` / `DUPLICATE_MACHINE` / `DUPLICATE_FINANCING`; state unchanged | none | none | specific code | no posting | `src/farmbench/tools/registry/machinery.ts` (958-969, 1109-1118) | source-verified (committed-artifact: ED-01) |
| Wrong phase | all dealer mutation tools | `M/A/E` | `PHASE_NOT_ALLOWED` at Night with a reason and `enablingTool: end_phase` | n/a | none | specific envelope | none | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1242-1262) | source-verified |
| Tick and year boundary | `runTick` | n/a | systems run in canonical order, then `assertSummaryInvariants` and (default) `assertStateInvariants`; dates are absolute ordinals | machinery/finance/scoring systems | all persisted seams | n/a | n/a | `src/farmbench/engine/tick.ts#runTick` (83-120) | source-verified |
| 365-day fixed-seed run | full harness | n/a | **not run** - no dispatcher probe was authorized | n/a | n/a | n/a | n/a | n/a | not verified |

## Full trace

1. Every dealer tool is invoked through the dispatcher, which checks the returned state against the full invariant hub before committing. Engine helpers that postings pass through (`applyEffects`) and the repair handler also assert locally.
2. The invariant hub ties cash to the ledger, term loans to their ledger balance, machine fields to bounds, and auction listings to bounded ids and cents. A dealer purchase, loan, repair or auction that broke one of these would be rejected with no state committed.
3. The guard paths inspected - late order, insufficient cash, duplicate order, wrong phase - all return specific codes with the input state unchanged.
4. Advice reads are bounded and shape-checked, but the embedded `recommendation` (equipment id, new/used, confidence, enabling tool) is not validated (EQD-15-adjacent, recorded under EQD-15).
5. Durability across the year boundary is structural: dates are year-index/day pairs converted to absolute ordinals, and the loan due date is absolute. No unbounded loop or non-terminating path exists in the dealer handlers.
6. The 365-day fixed-seed run itself was not performed, so terminal-state durability is **not verified**. Source analysis finds no dealer-specific crash or mint path, which is not the same as a runtime pass.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | All tools and fields registered. |
| Reachable | **Pass** | Guards are explicit. |
| Executed | **Pass (source-verified)** | Handlers are real and terminating. |
| Effective | **Partial** | Stages 2, 6, 7, 10. |
| Observable/recoverable | **Pass** | Specific rejection codes; `adviceReads` recommendation unvalidated is a minor gap. |
| Settled/durable | **Pass (source-verified)** | Invariants, once-keys, absolute dates. |
| Repeatable/economical | **Not verifiable** | No 365-day run. |

## Findings touched

- All findings; EQD-06 and EQD-02 are the ones with invariant/NAV relevance.

## Verdict

**Source-verified durable with a not-verifiable runtime verdict.** Invariants and guard paths hold by construction for the dealer operations inspected, but a fixed-seed 365-day run reaching terminal state is not established without a run, and none was authorized. No money-minting path was found in the inspected dealer operations.
