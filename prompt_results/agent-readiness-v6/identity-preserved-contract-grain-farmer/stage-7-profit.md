# Stage 7 — Profit

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher run was authorized, so persona profitability is **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Revenue and cost surfaces exist (seed, N, isolation/cleanout labour, storage, delivery) | source-verified | stages 3-6 |
| Reachable | Premium settlement requires all identity gates | source-verified | `specialty-contracts.ts#specialtyIdentityGates` |
| Executed | Settlement helper pays premium or failed-lot discount | source-verified (symbol) | `specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents` |
| Effective | IP premium ceiling 500 c/bu; failed lot = commodity − 40 c/bu | source-verified | `lat.md/marketing-channels.md#Specialty contracts` |
| Observable/recoverable | Failed gate names the enabling tool | source-verified | `markets-specialty.ts` |
| Settled/durable | NAV from `computeNav`/`scoreFarmRun` | source-verified | `src/farmbench/engine/scoring.ts` |
| Repeatable/economical | Not established | not re-probed | — |

## Trace

- **Tool/schema / registration:** same settlement path as stage 6.
- **Handler / engine mutation:** premium or discount settles into cash.
- **Scheduler/Night caller:** delivery deadline and misses.
- **Persisted state/invariants:** terminal invariants at commit.
- **Observation/alert:** deadline and identity failure notices.
- **Ledger/NAV:** one settlement per lot.
- **Source symbol:** `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Verdict

Technical support for a contract year: **present**. Economic viability: **not established**. Premium is capped and the failed-lot path is a real discount, so profit depends on passing every gate; no run demonstrates it.
