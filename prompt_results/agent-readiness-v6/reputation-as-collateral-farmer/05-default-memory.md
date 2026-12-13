# Stage 5 - Default memory

Defaults are written by the engine's single authority, persist as a score plus
counters across the year boundary, and no tool accepts a value that clears them.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Writer | No direct tool; written on a real default | Forward delivery / contract settlement | `recordDefaultReputation(next, buyer, haircutCents)` | `hit = lost > 100,000c ? 30 : 25`; score decreases; `defaults` counter increments | Contract settlement | Persisted `CounterpartyReputationState` | Band can fall to watch/blacklisted | Default loss posted by the contract path | `src/farmbench/engine/reputation.ts#recordDefaultReputation`; `src/farmbench/engine/marketing-contracts.ts:1018,1403` | source-verified |
| One reason authority | - | - | `adjustReputation` | `defaults + (reason.includes('default') ? 1 : 0)` | - | - | - | - | `src/farmbench/engine/reputation.ts:246` | source-verified |
| Caller cannot clear | All tools | - | - | No tool argument maps to a reputation score or reset; reads are read-only | - | - | - | - | `src/farmbench/tools/registry/community.ts`; `src/farmbench/engine/buyer-standing.ts` | source-verified |
| Cross-season | - | - | - | State persists; no annual reset of counterparties | - | - | - | - | `src/farmbench/engine/reputation.ts#createReputationState` | source-verified |
| Processor standing | - | - | `recordProcessorStanding`, `resolveProcessorReputationKey` | Writes one keyed record, mirroring per-id and base keys | - | - | - | - | `src/farmbench/engine/reputation.ts#recordProcessorStanding:322-353` | source-verified |

## Walk decision

- A default is remembered across seasons and cannot be cleared by a caller:
  **present**.
- Fully functional: **yes**.
