# Gate 10 — Repeatable and economical

Gate 10 requires that a second cycle and 730-day run terminate without harness faults with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second cycle | A second storage cycle reaches terminal state | `src/farmbench/engine/tick.ts#runTick` |
| 730-day | A 730-day continuation terminates without harness faults | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Guard paths | Guard paths fail safe with domain codes | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` |
| Support split | Technical support evidence is reported separately from economic viability | `src/farmbench/engine/scoring.ts#computeNav` |
| No mint | No retry mints cash, quantity or NAV | `src/farmbench/engine/ledger.ts#assertLedgerBalanced` |
| Terminal | Terminal payout uses one basis | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` |
| Replay | Replay preserves settlement identity | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` |
| Capacity | Cooler and bin capacity gates stay bounded on repeat | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` |
| Seed repeat | Seeds 2 and 3 repeat deterministically | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Phase close | Phase close does not heal stored damage | `src/farmbench/engine/facade.ts#endPhase` |

Verdict: Pass

Evidence class: source-verified
