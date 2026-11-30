# Gate 10 — Repeatable and economical

Gate 10 requires that a second season terminates without harness faults with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second season2 | A second season terminates without harness faults | `src/farmbench/engine/tick.ts#runTick` |
| Seeds3 | Seeds 2 and 3 repeat deterministically | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Guards3 | Guard paths fail safe with domain codes | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` |
| Support split3 | Support cost is separate from economic viability | `src/farmbench/engine/scoring.ts#computeNav` |
| No double2 | No retry double-charges, double-removes or double-pays | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Terminal4 | Terminal payout uses one basis | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` |
| Horizon3 | Season horizon bounds repeat runs | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Phase3 | Phase close does not clear unsound or waste state | `src/farmbench/engine/facade.ts#endPhase` |
| Invariants4 | State invariants hold after repeat | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Year reset | Intake-capacity reset preserves history on repeat | `src/farmbench/engine/community.ts#resetFoodBankIntake` |

Verdict: Pass

Evidence class: source-verified
