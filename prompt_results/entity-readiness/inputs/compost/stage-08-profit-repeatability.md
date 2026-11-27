# Stage 8 — Profit, invariants and repeatability — `compost`

The record persists across year boundaries via `untilYearIndex`; invariants bound record count/uptake. No fixed-seed run or compost counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per application | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:132-144; ledger.ts#postLedgerEntry:141 |
| Record survives tick/year boundary | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:82-96, 121-131 |
| Bounded records/uptake invariants | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:57-60; state invariants |
| NAV includes cash/soil quality | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| Compost profitability | not verifiable | UNVERIFIED | no compost counterfactual; 4200¢/ac engine constant |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single posting per application.
- **Engine mutation.** Record persists; N credit amortized; factors active until expiry.
- **Scheduler/Night caller.** `runTick:80`; year rollover in `isActive`.
- **Persisted state/invariants.** `field.amendments`, ledger, cash.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** `scoreFarmRun` buckets; quality at sale.
- **Exact source symbols.** `soil-amendments.ts:82-160`; `ledger.ts:141`; `scoring.ts:930`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability and runtime not claimed.
