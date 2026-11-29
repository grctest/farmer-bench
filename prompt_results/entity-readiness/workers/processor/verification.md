# Verification ledger — processor counterparty

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.processor` exists and is pre-seeded | source-verified | `reputation.ts:28`, `#createReputationState` |
| Processor is not a catalog NPC | source-verified | `catalog/data/community/neighbours.json`, `landlords.json` (no id) |
| `send_to_processing` prices with processor standing | source-verified | `markets.ts:1300-1303`, applied `:1376-1378` |
| Completed sales write processor standing | source-verified | `markets.ts:1426-1434` → `recordWelfareReputation` → `recordProcessorStanding` |
| `recordWelfareReputation` has a live caller | source-verified | `markets.ts:1426` (P-04 resolved) |
| `recordProcessorStanding` has a live caller | source-verified | `programs.ts:990`; `markets.ts:1426` via helper |
| Processor outlet applies terms | source-verified (absent) | no `termsMultiplier` in `markets.ts` (P-03) |
| Observation discloses base multiplier only | source-verified | `observe-views.ts:754-763` vs `buyer-standing.ts:100-113` (P-05) |
| Reputation survives an immutable state update | source-verified | `reputation.ts:233-242` |
| A fixed-seed 365-day processor run succeeds | not re-probed | no operator authorization |
| P-02 and P-04 no longer reproduce | source-verified | re-derived by direct reads; two findings marked resolved |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only |

Every stage evidence matrix uses **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior report, lead only). No file outside this output folder was modified.
