# Stage 8 — Profit, invariants and repeatability — `fertilizer-n`

Cash/inventory/NAV post once and survive the tick; invariants hold in source. A second cycle is structurally supported (inventory delivery + work-order lifecycle), but no fixed-seed 365-day run was executed and no N-specific profitability counterfactual exists.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Ledger posts once per purchase/application | source-verified | PASS | src/farmbench/engine/ledger.ts#postLedgerEntry:141; input-market.ts:800; crop-operations.ts:284 |
| Inventory, cash and soil survive tick/phase/year boundary | source-verified | PASS | src/farmbench/engine/tick.ts#runTick:80; src/farmbench/engine/systems.ts#standardSystemNames:144 |
| `assertStateInvariants` validates fertilizer work orders and pools | source-verified | PASS | src/farmbench/engine/state/invariants.ts#assertStateInvariants:98, :715-730 |
| NAV includes inventory and prepaid inputs | source-verified | PASS | src/farmbench/engine/scoring.ts#scoreFarmRun:930, :537-604 |
| Second-season persistence (delivery/order lifecycle) | source-verified | PASS (structural) | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912 |
| Fixed-seed 365-day run reaches terminal state | not re-probed | UNVERIFIED | no dispatcher probe run by contract |
| Entity profitability vs purchase+application cost | not verifiable | UNVERIFIED | no `fertilizer-n` counterfactual in docs/reference/scripted-year-baseline.json |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `fertilise_field`, `harvest_field`, read tools.
- **Registration/availability.** As prior stages.
- **Handler.** Purchase and application post ledger lines once; `postLedgerEntry` appends immutable postings.
- **Engine mutation.** Soil N persists into next tick; harvest removes capped export; next season order re-enters the same path.
- **Scheduler/Night caller.** `runTick` ordered systems; year-boundary handled by clock (`clock.ts`) and delivery due-day rollover (`input-market.ts:778-785`).
- **Persisted state/invariants.** `assertStateInvariants` called on validated ticks; checks safe integers, ledger/cash and fertilizer effectData.
- **Observation/alert.** `navCents` and inventory disclosed.
- **Ledger/NAV.** `scoreFarmRun` sums inventory/prepaid at par/85% haircut per ruleset (`scoring.ts:749-791`).
- **Exact source symbols.** `ledger.ts#postLedgerEntry:141`, `#accountBalanceCents:203`; `tick.ts#runTick:80`; `scoring.ts#scoreFarmRun:930`; `invariants.ts#assertStateInvariants:98`.
- **Evidence class.** Source-verified for wiring; runtime and economics unverified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS (source). Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS (structural); economics UNVERIFIED.

## Stage verdict

**Partially functional** — durability/invariants source-passing; profitability and runtime not claimed.
