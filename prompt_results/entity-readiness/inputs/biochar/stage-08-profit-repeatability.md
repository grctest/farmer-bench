# Stage 8 — Profit, invariants and repeatability — `biochar`

The record persists across years via `untilYearIndex`; invariants bound records/uptake. The 730-day benefit is truncated by the expiry cap and cannot fully mature in a 365-day scored horizon. No fixed-seed run or biochar counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per application | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:132-144; ledger.ts:141 |
| Record survives year boundary | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:82-96, 121-131 |
| 730-day truncation by absolute cap | source-verified | FINDING (High) | src/farmbench/engine/soil-amendments.ts:123 |
| Bounded records/uptake | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:57-60 |
| NAV includes cash/soil quality | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| Biochar profitability | not verifiable | UNVERIFIED | no counterfactual; 730-day benefit exceeds horizon |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single posting per application.
- **Engine mutation.** Record persists; factors active until capped expiry.
- **Scheduler/Night caller.** `runTick:80`; year rollover in `isActive`.
- **Persisted state/invariants.** `field.amendments`, ledger, cash.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** `scoreFarmRun` buckets; quality at sale.
- **Exact source symbols.** `soil-amendments.ts:82-160`; `ledger.ts:141`; `scoring.ts:930`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability/runtime not claimed.
