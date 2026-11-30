# Gate 10 — repeatable-and-economical

Repeatable and economical — a second cycle or multi-season run reaches terminal state without harness faults; guard paths fail safely.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Second-season spray cycle via the same public tools; standard ruleset | public dispatcher reuse |
| Registration/availability predicate | Guards fail safely (NOT_FOUND/refusal codes; no phantom sprayer slot) | safe-fail guards |
| Handler | Harness terminates across 365/730-day horizons; no crash on missing machine/chemical paths | termination property |
| Engine mutation | MISSING — machine/chemical fire ignition helper for sprayers was not verified with a live caller; report absent rather than assume | MISSING — sprayer fire-ignition caller |
| Scheduler/Night caller | Scheduler second-season resume without faults | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Year-boundary state carried without silent reset | rollover persistence |
| Observation/alert | Guard-path observations remain actionable in season two | repeat observations |
| Recovery action | Support cost (calibration/cleanout/repair) reported separately from economic viability | cost separation |
| Buyer/disposal gate | Distressed-value logic stable across seasons | stable valuation |
| Ledger/NAV settlement | No NAV compounding across seasons; forced-liquidation NAV available | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
