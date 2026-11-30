# Gate 10 — Repeatable and economical

Gate 10 requires that a second season reaches terminal state without harness faults.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second season | A second season reaches terminal state | `src/farmbench/engine/tick.ts#runTick` |
| Seeds2 | Seeds 2 and 3 repeat deterministically | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Guards2 | Guard paths fail safe with domain codes | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` |
| Support split2 | Support cost is separate from economic viability | `src/farmbench/engine/scoring.ts#computeNav` |
| No crash | No harness faults on repeat or bypass | `src/farmbench/engine/facade.ts#stateHash` |
| Terminal3 | Terminal payout uses one basis | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` |
| Bankruptcy | Bankruptcy reason classifies terminal failure | `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Invariants3 | State invariants hold after repeat | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Phase2 | Phase close does not heal grade or standing | `src/farmbench/engine/facade.ts#endPhase` |
| Horizon2 | Season horizon bounds repeat runs | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |

Verdict: Pass

Evidence class: source-verified
