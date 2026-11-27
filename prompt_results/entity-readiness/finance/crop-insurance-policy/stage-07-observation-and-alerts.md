# Stage 7 — Observation and alerts (`crop insurance policy`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_insurance_status` (phase `*`, no arguments — `observe.ts:1139`), `get_upcoming_obligations`, `buildObservation` deadlines. |
| Handler | Publishes adjuster descriptor, `rmaDeadlines`, all policies with `holdActive`/`holdCleared`, premium totals, decoded non-crop policies and claim counts (`observe.ts:1141-1208`). |
| Engine | `cropClaimReadiness` and denial notices are the claim-side authorities; observation discloses the 7-day hold. |
| Scheduler/Night | Night notices for premium due and fraud feed observation. |
| State/invariants | Read-only. |
| Ledger/NAV | No posting. |
| Symbols | `tools/registry/observe.ts#observeToolEntries` (`get_insurance_status`); `insurance-engine.ts#cropClaimReadiness`. |

**Evidence matrix:** position/terms/deadline/collateral-equivalent (active coverage, hold) and next enabling tool disclosed — source-verified. Unlike `get_credit_status`, this handler accepts no caller override arguments, so there is no observation-forgery gap here.

**No finding at this stage.** **Regressions:** positive — status deadlines equal `RMA_INSURANCE_DEADLINES`; negative — a cancelled policy is reported inactive and cannot claim.
