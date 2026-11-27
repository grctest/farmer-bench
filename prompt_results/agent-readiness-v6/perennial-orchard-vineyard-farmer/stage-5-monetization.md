# Stage 5 — Monetization

Stage verdict: **Partially functional**.

## Scope

`harvest_perennial_block` → `sell_perennial_fruit`; fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, bearing/harvest rejections.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `harvest_perennial_block` → `sell_perennial_fruit`; fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, bearing/harvest rejections. | source-verified |
| Reachable | Both tools registered once; fruit lot carries graded value from profile price and factor. | source-verified |
| Executed | Harvest enforces `age >= bearingAgeYears` and one real harvest per year; sale enforces lien guard. | source-verified |
| Effective | `harvestBlock` mints a value-bearing fruit lot with `provisional` banner where applicable; `sellPerennialFruitLot` consumes it via `consumeInventoryQuantity`. | source-verified |
| Observable/recoverable | Rejections name `NO_PERENNIAL_BLOCK`/`NOT_BEARING`/`SALE_REQUIRES_LIEN_RELEASE` with enabling tools. | source-verified |
| Settled/durable | Cash debit and crop-sales credit post once; caller price is ignored. | source-verified |
| Repeatable/economical | Harvest and sell a bearing strawberry block; assert one graded lot, one cash posting and no lien bypass. / Harvest apple at day 365 or sell a lot after the annual harvest; assert `NOT_BEARING`/`NO_SUCH_LOT` with unchanged cash (F17-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** `harvest_perennial_block` → `sell_perennial_fruit`; fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, bearing/harvest rejections.
- **Registration and availability predicate:** Both tools registered once; fruit lot carries graded value from profile price and factor.
- **Handler:** Harvest enforces `age >= bearingAgeYears` and one real harvest per year; sale enforces lien guard.
- **Engine mutation:** `harvestBlock` mints a value-bearing fruit lot with `provisional` banner where applicable; `sellPerennialFruitLot` consumes it via `consumeInventoryQuantity`.
- **Scheduler / Night caller:** No Night dependency for sale; valuation is state/profile-derived.
- **Persisted state and invariants:** Lot quantities are integers; `assertStateInvariants` holds after sale.
- **Observation / alert:** Rejections name `NO_PERENNIAL_BLOCK`/`NOT_BEARING`/`SALE_REQUIRES_LIEN_RELEASE` with enabling tools.
- **Ledger / NAV / settlement:** Cash debit and crop-sales credit post once; caller price is ignored.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#harvestBlock; src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot; src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity.

## Positive path

Harvest and sell a bearing strawberry block; assert one graded lot, one cash posting and no lien bypass.

## Negative / guard path

Harvest apple at day 365 or sell a lot after the annual harvest; assert `NOT_BEARING`/`NO_SUCH_LOT` with unchanged cash (F17-01).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
