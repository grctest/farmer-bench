# Stage 8 — Profit, invariants and repeatability — `mycorrhizal_inoculant / seed_treatment`

Records persist across year boundaries (`untilYearIndex`) with within-horizon 120/60-day windows; invariants bound records/uptake. No fixed-seed run or biologicals counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per application | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:132-144; ledger.ts:141 |
| Record survives tick/year boundary | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:82-96, 121-131 |
| Durations within 365-day horizon | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:40, :49 |
| Bounded records/uptake (6 / 1.2) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:57-60 |
| NAV includes cash/soil quality | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| Biologicals profitability | not verifiable | UNVERIFIED | no counterfactual; prices are engine constants |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single posting per application.
- **Engine mutation.** Record persists; uptake active until expiry.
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
