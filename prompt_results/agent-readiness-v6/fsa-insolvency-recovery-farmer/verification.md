# Verification - FSA insolvency-recovery farmer

## Recorded inputs

Seed `121`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**, and no insolvency day was produced.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `bankruptcyReason` and the four reason strings | `src/farmbench/engine/scoring.ts:1779-1792` |
| `isInsolvent`, `liquidationPriority`, `debtDischarge`, `insolvencyRecovery` | `src/farmbench/engine/fsa.ts:189,212,227,257` |
| `terminalSettlementPayout` | `src/farmbench/engine/scoring.ts:1691` |
| `get_insolvency_status` (read-only) | `src/farmbench/tools/registry/finance.ts:1770` |
| `terminalSettlementPosting` and its only caller | `src/farmbench/season/attempt.ts:159,582` |
| Terminal freeze predicate | `src/farmbench/runner/invoke-guards.ts:17`; `src/farmbench/runner/dispatcher.ts:1286,1724` |

## What the source establishes

- The terminal basis, liquidation priority, discharge and mutation freeze are implemented with one bankruptcy authority.
- The settlement posting is reachable only from the season harness.

## What the source cannot establish

- The exact insolvency day or recovery amount for a seed, since no run was executed.
- That a dispatcher run survives to the terminal state without harness faults.
