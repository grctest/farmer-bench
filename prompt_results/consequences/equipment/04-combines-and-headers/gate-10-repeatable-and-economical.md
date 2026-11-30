# Gate 10 — repeatable-and-economical

Repeatable and economical — a second cycle or multi-season run reaches terminal state without harness faults; guard paths fail safely.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Second-season harvest via same public tools; standard ruleset; seeds 1/2/3 | public dispatcher reuse |
| Registration/availability predicate | Guards fail safely (mismatch refusal, tank-full, grounded-machine) | safe-fail guards |
| Handler | 365/730-day horizons terminate; zoned harvest under realism_v1 terminates | termination property |
| Engine mutation | MISSING — combine/header/grain fire ignition helper with live caller not verified; report absent | MISSING — harvest fire-ignition caller |
| Scheduler/Night caller | Second-season resume without harness faults | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Wear/settings/debt/lot quality carried without reset | rollover persistence |
| Observation/alert | Guard observations remain actionable season two | repeat alerts |
| Recovery action | Support cost separated from economic viability | cost separation |
| Buyer/disposal gate | Distressed-value logic stable season two | stable valuation |
| Ledger/NAV settlement | No NAV compounding; forced-liquidation NAV available | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
