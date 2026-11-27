# Stage 8 — Settlement and evidence

**Status: real cash, receivable and standing effects; committed seed-1 case exists.**

On success, `settle_elevator` returns `OK` (`:1908`) with `ticketId`, `workOrderId`, `quantity`, `dest`, `buyerId`, `premiumCentsPerBu`, `basisCentsPerBu`, `realizedPriceCentsPerBu`, `grade`, all dockage lines, `queueCostCents`, `revenueCents`, `settlementCents`, `settlementTicket` and `ticketLines` (`tools/registry/logistics.ts:1909-2006`). State changes are concrete: cash recomputed from the ledger (`:1891`), a receipt appended to `state.elevator.settlements` (`:1868-1880`), buyer standing updated by `recordBuyerSale` (`:1800`), and inspection/delivery notices appended (`:1892-1906`).

Committed reference evidence (not a probe run here): `docs/reference/scripted-year-baseline.json:126-143` records the seed-1 `grade_moisture_settlement` scenario as `completed` with a single `settle_elevator` call returning `OK`, `ledgerBalanced:true` and `targetValueFlowCents:43691`. `README.md:3` notes that `bun run reference:check` re-verifies these committed NAVs and hashes.

**Finding (low, source-verified):** the committed reference scenario exercises one settlement call but does not assert that the printed `settlementTicket.netCents` equals the scenario's `targetValueFlowCents`; the in-tool reconciliation (`logistics.ts:1844-1863`) is the only equality check, and it compares cash delta to ticket net rather than to the published `elevatorSettlementCents`. Fix: add a reference assertion on `settlementTicket.netCents` for the seed-1 grade/moisture case, and agent guidance to treat the ticket as authoritative.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime figure beyond the committed baseline is claimed.

Live-caller chain: `settle_elevator` (`:1292`) → `sellSpotLot` (`:1764`) → ledger (`:1781,1803`) → `buildSettlementTicket` (`:1838`) → reconciliation (`:1847`) → receipt (`:1870`). Source-verified, not runtime-probed.
