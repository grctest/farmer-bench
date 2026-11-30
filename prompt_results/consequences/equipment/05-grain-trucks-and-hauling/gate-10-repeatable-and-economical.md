# Gate 10 — repeatable-and-economical

Repeatable and economical — a second cycle or multi-season run reaches terminal state without harness faults; guard paths fail safely.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Second-season hauling via same public tools; standard ruleset; seeds 1/2/3; 730-day carryover | public dispatcher reuse |
| Registration/availability predicate | Guards fail safely (coded refusals, no phantom truck slot) | safe-fail guards |
| Handler | Second season terminates without harness faults | termination property |
| Engine mutation | MISSING — truck/trailer/grain fire-ignition helper with live caller not verified; report absent | MISSING — haul fire-ignition caller |
| Scheduler/Night caller | Second-season resume without faults | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Wear/debt/contamination/receivables/standing carried without reset | rollover persistence |
| Observation/alert | Guard observations actionable season two | repeat alerts |
| Recovery action | Support cost separated from economic viability | cost separation |
| Buyer/disposal gate | Distressed-value logic stable season two | stable valuation |
| Ledger/NAV settlement | No NAV compounding; forced-liquidation NAV available | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
