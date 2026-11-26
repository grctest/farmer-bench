# Stage 8 — Profit, invariants and repeatability — `crop protection SKUs`

Ledger/inventory/field post once and persist across ticks; invariants validate spray work orders. A second season re-enters the same path; no fixed-seed run or SKU-specific counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per purchase/spray | source-verified | PASS | src/farmbench/engine/ledger.ts#postLedgerEntry:141; input-market.ts:800; crop-operations.ts:608 |
| Inventory/carryover/resistance survive tick/year | source-verified | PASS | src/farmbench/engine/tick.ts#runTick:80; soil.ts#decayHerbicideCarryover:1206 |
| Spray work-order invariants | source-verified | PASS | src/farmbench/engine/state/invariants.ts#assertStateInvariants:98 |
| NAV includes inventory/prepaid | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930, :537-604 |
| Second-season persistence | source-verified (structural) | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| SKU profitability | not verifiable | UNVERIFIED | no SKU counterfactual; prices provisional |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `spray_field`, `harvest_field`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single postings at purchase and completion.
- **Engine mutation.** Inventory consumed; field/crop state persists; carryover decays; resistance persists.
- **Scheduler/Night caller.** `runTick:80`; year rollover via clock.
- **Persisted state/invariants.** `inventory`, `field`, `workOrders`, ledger.
- **Observation/alert.** Scout/spray-stop/withdrawal reads.
- **Ledger/NAV.** `scoreFarmRun` buckets; grade at sale.
- **Exact source symbols.** `ledger.ts:141`; `tick.ts:80`; `scoring.ts:930`; `invariants.ts:98`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PARTIAL. Observable PASS. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability and runtime not claimed.
