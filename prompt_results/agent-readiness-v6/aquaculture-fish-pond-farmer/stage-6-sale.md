# Stage 6 — Sale

Stage verdict: **Partially functional**.

## Scope

`sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash synchronization, requested `lotId` honored.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash synchronization, requested `lotId` honored. | source-verified |
| Reachable | `sell_fish` (order 152, markets domain, phase M/A/E) registered once; no `sell_spot`/`sell_product` fish substitute. | source-verified |
| Executed | Lien guard runs before `sellFish`; caller price is not accepted by the handler. | source-verified |
| Effective | `sellFish` validates safe-integer positive pounds, rejects dead fish, consumes lots FIFO and derives a graded quote from catalog provisional price via `settledLotPriceCents`. | source-verified |
| Observable/recoverable | Insufficient inventory and lien codes are specific with enabling tools. | source-verified |
| Settled/durable | Cash debit and sales credit post once; caller `lotId` is not used for consumption (F14-04). | source-verified |
| Repeatable/economical | Sell the full harvest; assert exact inventory removal, one cash posting and A-grade premium when health qualifies. / Name a nonexistent lot id or a pledged lot; assert the requested lot is not silently substituted (F14-04). | source-verified |

## Complete trace

- **Public tool / action and schema:** `sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash synchronization, requested `lotId` honored.
- **Registration and availability predicate:** `sell_fish` (order 152, markets domain, phase M/A/E) registered once; no `sell_spot`/`sell_product` fish substitute.
- **Handler:** Lien guard runs before `sellFish`; caller price is not accepted by the handler.
- **Engine mutation:** `sellFish` validates safe-integer positive pounds, rejects dead fish, consumes lots FIFO and derives a graded quote from catalog provisional price via `settledLotPriceCents`.
- **Scheduler / Night caller:** No Night dependency; sale is synchronous.
- **Persisted state and invariants:** Inventory lot quantities are integers; `consumeInventoryQuantity` keeps identity.
- **Observation / alert:** Insufficient inventory and lien codes are specific with enabling tools.
- **Ledger / NAV / settlement:** Cash debit and sales credit post once; caller `lotId` is not used for consumption (F14-04).

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#sellFish; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/tools/registry/crop-animal-expansion.ts.

## Positive path

Sell the full harvest; assert exact inventory removal, one cash posting and A-grade premium when health qualifies.

## Negative / guard path

Name a nonexistent lot id or a pledged lot; assert the requested lot is not silently substituted (F14-04).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
