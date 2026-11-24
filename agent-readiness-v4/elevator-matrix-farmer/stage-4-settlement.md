# Stage 4 — Settlement

Settlement tickets, grade discounts, moisture disposition and inspection defects must reach cash on the live path.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight` and `lat.md/events-markets#Markets and prices` describe scale tickets, grade/moisture dockage and defect reveals settled against graded lots.

## What works now (source-verified)

- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:666`) builds a line-item ticket through `buildSettlementTicket` (`:1109`), prices via `settledLotPriceCents` (`:932`) with the buyer premium/basis (`:735-751`), ignores caller price marks (`:742-749`), and remains reachable now that the haul-lot invariant exemption landed (F-01).
- Grade/moisture/dockage helpers (`src/farmbench/engine/market-sale-paths.ts`), shrink/drying fees, cracked/bin-mixing/mycotoxin/inspection dockage (`src/farmbench/engine/elevator.ts`) remain live. **F-11 verified working.**
- Inspection defect reveal is seeded, opt-in and downgrade-only. **F-13 verified working.**

## What is broken or missing now

- No settlement-blocker remains from v3's F-01 (fixed). F-03/F-06 residuals apply: destination is not a first-class settlement argument and reputation/terms wiring is partial.
- **New caveat (landed change):** `settle_elevator` now consults `lienSaleGuard` (`src/farmbench/tools/registry/logistics.ts:694-701`) and returns `SALE_REQUIRES_LIEN_RELEASE` while a lot carries a lien, so a pledged lot must be released before it can settle. This is honest enforcement, not a bug, but it is a new prerequisite for the delivery loop.

## Exact fixes

1. Add `dest` to `settle_elevator` and apply the chosen buyer's premium/basis (F-03).
2. Apply the reputation/terms multiplier after the settled-price floor (F-06).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
