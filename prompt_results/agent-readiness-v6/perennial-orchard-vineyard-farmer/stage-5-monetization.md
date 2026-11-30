# Stage 5 — Monetization

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source (strawberry only)** — F17-01 blocks the four named crops.

## Scope

`harvest_perennial_block` → `sell_perennial_fruit`; fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, cash posting, rejection before bearing or after annual harvest.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Both tools registered once. | `src/farmbench/tools/registry/perennial-blocks.ts:337-396` | source-verified | Pass |
| Reachable | Bearing gate (`age < bearingAgeYears` → `NOT_BEARING`) and annual harvest once-per-year gate. | `perennial-blocks.ts#harvestBlock:463-477` | source-verified | Pass (F17-01) |
| Executed | Harvest creates a graded fruit lot; sale consumes it and posts cash. | `perennial-blocks.ts#harvestBlock` / `#sellPerennialFruitLot`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | Value from engine grade/quality factor; caller price not accepted; lien guard applied. | `perennial-blocks.ts#perennialBlockFactor:720-729`; `lender.ts#lienSaleGuard`; `registry/perennial-blocks.ts:386-390` | source-verified | Pass |
| Observable / recoverable | `NOT_BEARING` and lot rejection codes with enabling tools. | `perennial-blocks.ts:461-497` | source-verified | Pass |
| Settled / durable | Lot consumed exactly once; cash/ledger synchronized; unique lot ids. | `storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Repeatable / economical | Only `strawberry` (bearing 1) monetizable in-run; named crops structurally blocked (F17-01). | `perennial-blocks.ts:36-115` | source-verified (arithmetic) | Partial |

## Complete trace

- **Public tool / action and schema:** `harvest_perennial_block`, `sell_perennial_fruit` (`lotId`).
- **Registration / availability predicate:** bearing age, annual harvest stamp, lien state.
- **Handler:** harvest creates lot; sale selects named lot and posts cash.
- **Engine mutation:** inventory lot created/consumed; cash posted.
- **Scheduler / Night caller:** none (synchronous).
- **Persisted state / invariants:** unique lot ids; annual stamp.
- **Observation / alert:** enabling tools on rejection.
- **Ledger / NAV / settlement:** engine-derived price; cash/receivable posted once.

## Positive path (strawberry)

Establish strawberry, prune/thin in-window, harvest at age 1, sell the lot; assert positive fruit cash and correct NAV.

## Negative / guard path (named crops)

Attempt harvest of apple/grape/peach/cherry at day 365; assert `NOT_BEARING` and `paybackBeyondHorizon === true` (F17-01, arithmetic from source).

## Findings raised in this stage

- **F17-01 (High)** — bearing-age impossibility for named crops; see [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
