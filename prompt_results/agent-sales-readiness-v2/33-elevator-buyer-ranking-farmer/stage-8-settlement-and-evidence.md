# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show ranking-derived value landing in cash/NAV.

**Status: value is real; ranking-specific evidence is missing. (source-verified + committed-artifact)**

When the ranked buyer is used, `settle_elevator` prices from `destinationRealizedPriceCents` (`logistics.ts:1452-1457`), applies grade/dockage/queue lines, posts cash through `sellSpotLot` (`:1764-1799`), reconciles the ticket (`:1838-1863`), and updates standing via `recordBuyerSale` (`:1800`). The result reports `buyerId`, `rankedBuyerId`, `premiumCentsPerBu`, `basisCentsPerBu`, `realizedPriceCentsPerBu` and `rankedNetRevenueCents` (`:1915-1927`), so the realised buyer/price are observable.

Committed evidence: `docs/reference/scripted-year-baseline.json` `grade_moisture_settlement` (seed 1) records `settle_elevator OK`, but asserts neither `buyerId == rankedBuyerId` nor a net-revenue comparison; the per-lens `33-elevator-buyer-ranking-farmer` counterfactual records only a cash delta.

**Finding (medium, source-verified):** no fixed-seed reference proves the top-ranked buyer received grain or that cash matched its net revenue. Fix: add a seed-1 case with two differentiated buyers, `dest:'best'`, asserting `buyerId === rankedBuyerId` and `settlementCents === ticket.netCents`.

**Probe note:** no dispatcher run was executed; no runtime cash figure is claimed.

Live chain: `settle_elevator` (`:1292`) → `rankHaulDestinations` (`:1444`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) → ticket (`:1838`) → receipt (`:1870`).
