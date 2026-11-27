# Stage 8 — Settlement and evidence

**Status: value is real; ranking-specific evidence is missing.**

When the ranked buyer is used, `settle_elevator` prices from `destinationRealizedPriceCents` (`tools/registry/logistics.ts:1452-1457`), applies grade/dockage/queue lines, posts cash through `sellSpotLot` (`:1764-1799`), reconciles the ticket to cash (`:1838-1863`), and updates buyer standing via `recordBuyerSale` (`:1800`). The result reports `buyerId`, `rankedBuyerId`, `premiumCentsPerBu`, `basisCentsPerBu`, `realizedPriceCentsPerBu` and `rankedNetRevenueCents` (`:1915-1927`), so the realised buyer and price are observable.

Committed reference evidence: `docs/reference/scripted-year-baseline.json:126-143` records `grade_moisture_settlement` seed 1 with `settle_elevator OK`, `ledgerBalanced:true` and `targetValueFlowCents:43691`, but it does not assert `buyerId == rankedBuyerId` or a net-revenue comparison.

**Finding (medium, source-verified):** no fixed-seed reference proves that the top-ranked buyer received the grain or that cash matched its quoted net revenue. Fix: add a seed-1 reference case with two buyers (one near/idle, one distant/busy), call `get_elevator_matrix` then `haul_load`/`settle_elevator` with `dest:'best'`, and assert `buyerId === rankedBuyerId` plus `settlementCents === ticket.netCents`.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime cash figure is claimed.

Live-caller chain: `settle_elevator` (`:1292`) → `rankHaulDestinations` (`:1444`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) → ticket (`:1838`) → receipt (`:1870`). Source-verified, not runtime-probed.
