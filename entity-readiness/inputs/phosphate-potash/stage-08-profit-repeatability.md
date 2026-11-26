# Stage 8 — Profit, invariants and repeatability — `fertilizer-p2o5 / fertilizer-k2o`

Ledger/inventory/soil post once and persist across ticks; invariants validate P/K work orders and soil pools. A second cycle is structurally supported; no fixed-seed run or P/K profitability counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per purchase/application | source-verified | PASS | src/farmbench/engine/ledger.ts#postLedgerEntry:141; input-market.ts:800; crop-operations.ts:284 |
| P/K soil survives tick/phase/year boundary | source-verified | PASS | src/farmbench/engine/tick.ts#runTick:80; systems.ts:144 |
| `assertStateInvariants` validates fertilizer effectData/pools | source-verified | PASS | src/farmbench/engine/state/invariants.ts:98, :715-730 |
| NAV includes inventory/prepaid | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930, :537-604 |
| Second-season persistence | source-verified (structural) | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe run |
| P/K profitability | not verifiable | UNVERIFIED | no P/K counterfactual in reference artifact |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `fertilise_field`, `harvest_field`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single postings at purchase and completion.
- **Engine mutation.** Soil P/K persists; harvest removes capped export; next season re-enters same path.
- **Scheduler/Night caller.** `runTick:80`; year-boundary via clock and delivery rollover.
- **Persisted state/invariants.** `assertStateInvariants` on validated ticks.
- **Observation/alert.** `navCents`, inventory disclosed.
- **Ledger/NAV.** `scoreFarmRun` inventory/prepaid buckets.
- **Exact source symbols.** `ledger.ts:141,203`; `tick.ts:80`; `scoring.ts:930`; `invariants.ts:98`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability and runtime not claimed.
