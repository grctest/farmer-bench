# Stage 6 — Action

Can the agent take the enabling action before the deadline and settle it in state?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | enabling tools named on many deadlines (`give_lease_notice`, `report_crop_loss`, `enroll_insurance`, `file_acreage_report`, `get_upcoming_obligations`); some named deadlines have none (NEW-01) |
| Reachable | Pass | tools validated against the live registry (`validateRegisteredToolReference`) |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Pass (source) | settlement paths exist: lease rent/notice (obligations-night.ts:332-425), insurance billing/settlement (insurance-night.ts) |
| Observable/recoverable | Pass | `enablingTool` on most deadlines |
| Settled/durable | Pass | postings via the ledger; completion keys (finance.md:73) |
| Repeatable/economical | Pass | annual cycle |

- The action tools are registered (registry/finance.ts, registry/insurance.ts:314 publishes `RMA_INSURANCE_DEADLINES`).
- Source arithmetic can prove the deadline is exposed; it cannot prove a particular dispatcher path succeeds (not probed).
- Source symbol: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/finance/obligations-night.ts`.
- Evidence class: source-verified (settlement), runtime-probed: no.
