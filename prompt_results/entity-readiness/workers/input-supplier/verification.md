# Verification ledger — input supplier counterparty

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.inputSupplier` exists and is pre-seeded | source-verified | `reputation.ts:41`, `#createReputationState:383-391` |
| Neutral 50 service-fee factor is exactly 1.0 | source-verified | arithmetic: `reputation.ts#reputationServiceFeeMultiplier:124-126` → 2 − 1.0 |
| Neutral availability factor is 0.5, not 0.9 | source-verified | `input-market.ts:623` (`supplierScore/100`) |
| Availability scales with persisted score | source-verified | `input-market.ts:622-628` (`#inputAvailability`) |
| Service fee multipliers the quote | source-verified | `input-market.ts:624-625,737` |
| Single standing writer exists | source-verified | `reputation.ts#recordInputSupplierStanding:316-322` |
| Settled order credits standing once | source-verified | `input-supplier-standing.ts:12-51`, called at `input-market.ts:915` |
| Cancellation docks standing once | source-verified | `input-market.ts:392-411` |
| One key per supplier | source-verified (absent) | global `COUNTERPARTY.inputSupplier` only (I-01) |
| Comment matches code | source-verified (absent) | `input-market.ts:620-621` names 0.9 (I-02) |
| Fixed-seed 365-day input path succeeds | not re-probed | no operator authorization |
| Prior design notes | committed-artifact | dated evidence only |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical** (stale report lead). No file outside this output folder was modified.
