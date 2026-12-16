# Stage 7 - Profit, invariants, repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: keep both domains valid through the year, reconcile combined NAV and shared costs, and repeat the seam cycle - a coexistence count is not proof the cross-domain flow changed production or cash.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Invariants | `assertStateInvariants` on Night close and snapshot reads; per-domain modules (livestock, manure, community, advanced) | source-verified |
| Cross-domain validity | `domainCapabilityMap`/`assertDomainCapabilities` - a system cannot run without its domain evidence | source-verified |
| NAV | `scoreFarmRun` folds herd, inventory, structures, obligations once in each basis; `reconcileNavBreakdown` keeps parts summing to the whole | source-verified |
| Shared costs | payroll, rent, fuel, upkeep settle once on Night clocks regardless of enterprise | source-verified |
| Production coupling | pollination factor feeds yield; manure nutrients feed soil; feed consumption reduces reserves - each is a persisted-state consumer (F19-01 resolved at harvest settlement) | source-verified |
| Forage budget alerts | `forageBudgetClosure` (`src/farmbench/engine/forage.ts:1610`) uses `winterStoredForageDemand` and a per-species daily allowance, not the herd's actual ration/consumption records (F19-02) | source-verified |
| Repeat cycle | second season re-plants and re-buys; annual gates reset | source-verified structurally |
| Profit | requires a fixed-seed run | not established |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the trace.
- Repeatable: pass structurally.
- Economical: **not established**.

Finding: F19-02 (Medium).
