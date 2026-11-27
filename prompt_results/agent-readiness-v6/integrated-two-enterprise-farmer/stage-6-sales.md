# Stage 6 — Sales

Stage verdict: **Partially functional**.

## Scope

`sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale; separate lots, no cross-contamination, withdrawal/lien/quality gates, combined NAV.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale; separate lots, no cross-contamination, withdrawal/lien/quality gates, combined NAV. | source-verified |
| Reachable | Markets tools (markets.ts:513 sell_forage, 654 sell_product), apiary sale paths. | source-verified |
| Executed | Registered once each; crop products redirect from `sell_product` with unit-aware hints. | source-verified |
| Effective | `sellSpotLot` and product handlers consume the named lots via `consumeInventoryQuantity`; grade/withdrawal/lien gates are shared. | source-verified |
| Observable/recoverable | Sale blockers name specific enabling tools. | source-verified |
| Settled/durable | Cash/receivable and inventory post once per lot; combined NAV includes both enterprises' assets (source-verified). | source-verified |
| Repeatable/economical | Sell forage and the partner enterprise's product; assert separate lots settle and NAV includes both. / Feed beyond the forage budget and sell the partner product; assert no cross-lot contamination (F19-02: the budget itself is not enforced). | source-verified |

## Complete trace

- **Public tool / action and schema:** `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale; separate lots, no cross-contamination, withdrawal/lien/quality gates, combined NAV.
- **Registration and availability predicate:** Markets tools (markets.ts:513 sell_forage, 654 sell_product), apiary sale paths.
- **Handler:** Registered once each; crop products redirect from `sell_product` with unit-aware hints.
- **Engine mutation:** `sellSpotLot` and product handlers consume the named lots via `consumeInventoryQuantity`; grade/withdrawal/lien gates are shared.
- **Scheduler / Night caller:** No Night dependency for spot sales; receivables settle on pickup day where applicable.
- **Persisted state and invariants:** Lot identity and integer quantities pass invariants; caller prices are ignored.
- **Observation / alert:** Sale blockers name specific enabling tools.
- **Ledger / NAV / settlement:** Cash/receivable and inventory post once per lot; combined NAV includes both enterprises' assets (source-verified).

Exact source symbols: src/farmbench/engine/markets.ts#sellSpotLot; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path

Sell forage and the partner enterprise's product; assert separate lots settle and NAV includes both.

## Negative / guard path

Feed beyond the forage budget and sell the partner product; assert no cross-lot contamination (F19-02: the budget itself is not enforced).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
