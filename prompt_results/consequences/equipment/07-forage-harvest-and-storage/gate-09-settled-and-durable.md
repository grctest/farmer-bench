# Gate 09 — Settled and durable

Lots, testing, fuel, repair, feed, cash, receivables, liabilities, and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Forage, haul, feed, repair, and sale tools post through one ledger path | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Deterministic lot ids and blocked-result stamps stop duplicate use | `src/farmbench/engine/forage.ts#isForageBaleBlockedResult` |
| Handler | Completion and test handlers are single-shot on order/lot ids | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/forage.ts#testForageLot` |
| Engine mutation | Integer kg/cents math on every lot, fuel, and fee move | `src/farmbench/engine/forage.ts#forageBaleQualityFactor` |
| Scheduler/Night caller | Dual hooks share idempotency keys; turnaround spans ticks exactly once | `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS` |
| Persisted state | Test state, feed-cover days, repair debt, and grades persist | `src/farmbench/engine/forage.ts#testForageLot`, `src/farmbench/engine/forage.ts#forageCoverDays` |
| Observation/alert | NAV breakdown and balance-sheet views read posted truth | `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` |
| Recovery action | Repair jobs open, order parts, and complete with single postings | `src/farmbench/engine/shop.ts#orderParts`, `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Sale-block gate is deterministic on replay | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` |
| Ledger/NAV settlement | Ledger, NAV, forced-liquidation NAV, scoring, and invariants hold | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
