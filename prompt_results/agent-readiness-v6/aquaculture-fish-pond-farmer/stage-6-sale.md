# Stage 6 — Sale

Stage verdict: **Partially functional** (F14-04, Medium). Evidence: **source-verified**.

## Scope

`sell_fish`; lien guard, integer pounds, exact lot consumption, health-derived grade/value, cash/ledger synchronization and whether the requested `lotId` is honored. No `sell_spot`/`sell_product` substitution.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `sell_fish` registered once in markets domain. | source-verified |
| Reachable | Requires a fish lot and lien release. | source-verified |
| Executed | `sellFish` (976-1069) validates safe-integer positive pounds; rejections non-destructive. | source-verified |
| Effective | `lotId` used only by `lienSaleGuard`; lots consumed FIFO, so requested lot may not be sold (F14-04). | source-verified |
| Observable/recoverable | Dead fish and lien blockers give specific codes with enabling tools. | source-verified |
| Settled/durable | `settledLotPriceCents` derives a graded quote from catalog provisional price; no caller price. | source-verified |
| Repeatable/economical | Second sale beyond inventory → `INSUFFICIENT_INVENTORY`; cash posts once. | source-verified |

## Complete trace

- **Public tool / action and schema:** `sell_fish` (`quantityLb`, optional `lotId`/`lot_id`) at crop-animal-expansion.ts:600-630.
- **Registration and availability predicate:** Markets domain; fish inventory present; lien guard.
- **Handler:** `lotId` read at 607 and passed only to `lienSaleGuard` (608-611); `sellFish` called with quantity only (619-623).
- **Engine mutation:** `sellFish` filters `productId === 'fish'` lots, consumes FIFO, credits cash via `postLedgerEntry`.
- **Scheduler / Night caller:** None; synchronous sale.
- **Persisted state and invariants:** Integer pounds; `consumeInventoryQuantity` removes lots; no caller price/quantity forgery.
- **Observation / alert:** `DEAD_FISH_NOT_SALEABLE` and `SALE_REQUIRES_LIEN_RELEASE` codes with enabling tools.
- **Ledger / NAV / settlement:** `settledLotPriceCents` uses catalog quote and lot value; cash posts once.

Exact source symbols: src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:600-630; src/farmbench/engine/animal-enterprises.ts#sellFish:976-1069; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity; src/farmbench/engine/ledger.ts#postLedgerEntry.

## Positive path

Sell from a specified grade-A fish lot; assert exactly that lot's quantity/value consumed and cash matches its prorated price.

## Negative / guard path

Request a nonexistent or pledged `lotId`; assert `NO_SUCH_LOT` or `SALE_REQUIRES_LIEN_RELEASE` with unchanged inventory (current source consumes a different lot — F14-04).

## Findings raised in this stage

F14-04. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; fish price and pond-water changes do not touch `sellFish`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
