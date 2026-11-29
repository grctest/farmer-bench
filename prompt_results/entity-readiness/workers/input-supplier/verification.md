# Verification ledger — input supplier counterparty

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.inputSupplier` exists and is pre-seeded | source-verified | `reputation.ts:41`, `#createReputationState` |
| Per-supplier keys exist and resolve | source-verified | `reputation.ts#inputSupplierReputationKey:309-313`, `#getInputSupplierReputationScore:315-324` |
| Per-supplier keys are live at availability/price | source-verified | `input-market.ts:624-625` |
| Per-supplier settlement/cancellation credit is live | source-verified | `input-supplier-standing.ts:34-39`, `input-market.ts:400-405` |
| Availability is no longer hard-coded 1.0 | source-verified | `input-market.ts:626,631` |
| Neutral 50 → availability 0.5, service fee 1.0 | source-verified | `input-market.ts:626`, `reputation.ts:124-126` arithmetic |
| Stale comment claims 0.9 neutral factor | source-verified | `input-market.ts:622-623` (I-02) |
| Reputation survives an immutable state update | source-verified | `reputation.ts:233-242` |
| A fixed-seed 365-day input run succeeds | not re-probed | no operator authorization |
| I-01 no longer reproduces; I-02 still does | source-verified | re-derived by direct reads |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only |

Every stage evidence matrix uses **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior report, lead only). No file outside this output folder was modified.
