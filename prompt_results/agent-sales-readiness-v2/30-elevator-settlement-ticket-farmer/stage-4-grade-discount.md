# Stage 4 — Grade discount

**Status: helper is live but not authoritative; numeric agreement is not guaranteed.**

`gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:145-151`) returns `round(price × quantity × gradeDiscountRate(grade))` from the canonical haircut table. It has a live caller: `settle_elevator` at `tools/registry/logistics.ts:1735-1739`, which stores the value in `canonicalGradeHaircutCents` (echoed at `:1964`).

The amount actually deducted is different. The ticket's `gradeHaircutCents` is computed at `logistics.ts:1748-1753` as `ticketGrossCents - ticketShrinkCents - round(paidQuantityBu × priceBeforeCertification)`, where `priceBeforeCertification` comes from `settledLotPriceCents` (`:1627-1665`) — which applies the grade haircut, caps it by the lot's booked value, then applies reputation and delivery-miss terms. `buildSettlementTicket` deducts that computed value (`:1832`), and the dockage ledger post reduces cash (`:1776-1799`).

**Finding (medium, source-verified):** the published helper and the live ticket can disagree numerically, for example when a lot's booked value is below the graded market quote (`market-sale-paths.ts:271-276`) or when `applyReputationTermsToSettlement` scales the price (`logistics.ts:1662-1665`). The doc `lat.md/marketing-channels.md#Elevator and freight` correctly calls the helper "the live grade discount", but an agent recomputing with it will not match the posted amount. Fix: make `buildSettlementTicket` consume `gradeDiscountFromPriceCents(effectiveGrade, ticketPriceCentsPerBu, quantity)` as the single grade line and derive the paid price from the ticket net (or delete the reported `canonicalGradeHaircutCents` if it is only advisory).

Live-caller chain: `settle_elevator` (`:1735`) → `gradeDiscountFromPriceCents` (`market-sale-paths.ts:145`); posted haircut (`:1748-1753,1832`). Source-verified, not runtime-probed.
