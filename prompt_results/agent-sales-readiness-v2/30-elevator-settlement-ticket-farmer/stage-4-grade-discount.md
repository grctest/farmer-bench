# Stage 4 — Grade discount

Design intent: `marketing-channels#Elevator and freight` names `gradeDiscountFromPriceCents` as the canonical grade haircut; an agent recomputing the ticket should match the posted amount.

**Status: helper is live but not authoritative; numeric agreement is not guaranteed. (source-verified)**

`gradeDiscountFromPriceCents` (`src/farmbench/engine/market-sale-paths.ts:145-151`) returns `round(price × quantity × gradeDiscountRate(grade))` from the canonical table. It has a live caller: `settle_elevator` at `tools/registry/logistics.ts:1735-1739`, which stores it in `canonicalGradeHaircutCents` (echoed at `:1964`).

The amount actually deducted differs: the ticket's `gradeHaircutCents` is computed at `logistics.ts:1748-1753` as `ticketGrossCents − ticketShrinkCents − round(paidQuantityBu × priceBeforeCertification)`, where `priceBeforeCertification` already embeds `settledLotPriceCents` (`:1627-1665`) — grade haircut, lot-value cap and reputation/delivery-miss terms. `buildSettlementTicket` deducts that computed value at `:1832`.

**Finding (medium, source-verified):** the two numbers can disagree (e.g. lot booked value below graded quote at `market-sale-paths.ts:271-276`, or reputation scaling at `logistics.ts:1662-1665`). Fix: derive the ticket grade line from `gradeDiscountFromPriceCents(effectiveGrade, ticketPriceCentsPerBu, quantity)` and settle the paid price from ticket net, or delete `canonicalGradeHaircutCents` so no second number is advertised.

Live chain: `settle_elevator` (`:1735`) → `gradeDiscountFromPriceCents` (`market-sale-paths.ts:145`); posted haircut (`:1748-1753,1832`).
