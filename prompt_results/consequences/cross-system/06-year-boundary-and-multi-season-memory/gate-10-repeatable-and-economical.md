# Gate 10 — Repeatable and economical

Gate 10 requires that a 730-day continuation reaches terminal state without harness faults.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| 730-day | A 730-day continuation reaches terminal state | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Seeds | Seeds 2 and 3 repeat deterministically | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Guards | Guard paths fail safe with domain codes | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` |
| Support split | Support cost is separate from economic viability | `src/farmbench/engine/scoring.ts#computeNav` |
| No double | No boundary double-posts debt or liability | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Terminal2 | Terminal settlement completes without harness faults | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` |
| Frost parity | Frost-harvest gate parity holds across the boundary | `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` |
| Water gate | Frost-harvest water gate reads the same truth | `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` |
| Phase | Phase close plus rollover preserves all stamps | `src/farmbench/engine/facade.ts#endPhase` |
| Invariants | State invariants hold after rollover | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass

Evidence class: source-verified
