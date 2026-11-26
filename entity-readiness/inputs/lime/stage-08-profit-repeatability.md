# Stage 8 — Profit, invariants and repeatability — `lime`

Lime pH and record persist across ticks and years; invariants validate the lime seam; the three-season staleness rule cannot mature within the 365-day horizon (disclosed in source). No fixed-seed run or lime profitability counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per purchase/application | source-verified | PASS | src/farmbench/engine/ledger.ts#postLedgerEntry:141; input-market.ts:800; crop-operations.ts:442 |
| pH/lime record survives tick/phase/year boundary | source-verified | PASS | src/farmbench/engine/tick.ts#runTick:80; systems.ts:144; soil-grading.ts:347 |
| Lime seam invariants | source-verified | PASS | src/farmbench/engine/state/invariants-foundation.ts:72-76 |
| NAV includes inventory/prepaid and soil | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930, :537-604 |
| Three-season payback beyond 365-day horizon | source-verified | PARTIAL | src/farmbench/engine/soil-grading.ts:347-380 (`PAYBACK_BEYOND_HORIZON`) |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| Lime profitability | not verifiable | UNVERIFIED | no lime counterfactual in reference artifact |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `apply_lime`, harvest/read tools.
- **Registration/availability.** As prior stages.
- **Handler.** Single postings; pH mutation on completion.
- **Engine mutation.** pH persists; tillage upgrade; year rollover in clock.
- **Scheduler/Night caller.** `runTick:80`; `systems.ts:144`.
- **Persisted state/invariants.** `field.lime`, soil pH; invariant checks on status/date.
- **Observation/alert.** `limeStaleStatus` disclosure.
- **Ledger/NAV.** `scoreFarmRun` buckets; quality at sale.
- **Exact source symbols.** `ledger.ts:141`; `tick.ts:80`; `scoring.ts:930`; `invariants-foundation.ts:72-76`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability and runtime not claimed.
