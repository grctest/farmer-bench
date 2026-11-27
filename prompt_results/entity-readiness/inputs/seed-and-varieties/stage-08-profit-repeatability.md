# Stage 8 — Profit, invariants and repeatability — `seed-* / variety ids`

Seed inventory and stand state persist across ticks; invariants validate lots/planting; a second season re-enters the same purchase/plant path. No fixed-seed run or seed/variety profitability counterfactual was executed.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per purchase/licence | source-verified | PASS | src/farmbench/engine/ledger.ts#postLedgerEntry:141; input-market.ts:800; inputs.ts:540 |
| Seed inventory/stand survives tick/phase/year | source-verified | PASS | src/farmbench/engine/tick.ts#runTick:80; systems.ts:144 |
| Planting invariants | source-verified | PASS | src/farmbench/engine/state/invariants.ts:704-712; invariants-foundation.ts |
| NAV includes seed inventory/prepaid | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930, :537-604 |
| Second-season persistence | source-verified (structural) | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912 |
| Fixed-seed 365-day terminal state | not re-probed | UNVERIFIED | no dispatcher probe |
| Seed/variety profitability | not verifiable | UNVERIFIED | no counterfactual; prices provisional per-seed floors |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `plant_field`, `harvest_field`, reads.
- **Registration/availability.** As prior stages.
- **Handler.** Single postings; seed lot consumed once.
- **Engine mutation.** Stand persists; harvest clears stand; next season re-orders.
- **Scheduler/Night caller.** `runTick:80`.
- **Persisted state/invariants.** `inventory` seed lots, `field.cropStand`, ledger, cash.
- **Observation/alert.** Shortage alerts, status reads.
- **Ledger/NAV.** `scoreFarmRun` buckets; graded lots at sale.
- **Exact source symbols.** `ledger.ts:141`; `tick.ts:80`; `scoring.ts:930`; `invariants.ts:98,704-712`.
- **Evidence class.** Source-verified wiring; runtime/economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability source-passing; profitability and runtime not claimed.
