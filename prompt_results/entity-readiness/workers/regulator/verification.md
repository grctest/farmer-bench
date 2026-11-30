# Verification ledger — regulator counterparty

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.regulator` exists and is pre-seeded | source-verified | `reputation.ts:37`, `#createReputationState` |
| Regulator standing changes price and terms | source-verified | `buyer-standing.ts#regulatorComplianceFactor:60-72`, applied `:100,112,115` |
| Violation hit −12/−4 with keyed marks | source-verified | `reputation.ts#recordViolationReputation:270-293` |
| Filing double-count avoided at filing path | source-verified | `compliance.ts#sweepComplianceFilings` |
| One-hit-per-day suppression unreachable | source-verified | reason `violation: <kind>` at `:281` vs mark key `<kind>` at `:289`; match at `:217-220` |
| No regulator-specific status slice | source-verified | `observe-views.ts:754-763` generic only |
| Reputation survives an immutable state update | source-verified | `reputation.ts:233-242` |
| A fixed-seed 365-day regulator run succeeds | not re-probed | no operator authorization |
| Prior reports' two findings still reproduce | source-verified | re-derived by direct reads; none dropped |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only |

Every stage evidence matrix uses **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior report, lead only). No file outside this output folder was modified.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/community.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/workforce.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 2 prior finding(s) resolved, 0 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
