# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show value landing in cash/receivables/NAV, not a cosmetic notice.

**Status: real cash, receivable and standing effects; committed seed-1 case exists but lacks a ticket assertion. (source-verified + committed-artifact)**

On success `settle_elevator` returns `OK` (`:1908`) with `ticketId`, `workOrderId`, `buyerId`, `realizedPriceCentsPerBu`, `grade`, all dockage lines, `settlementCents`, `settlementTicket` and `ticketLines` (`:1909-2006`). State changes are concrete: cash recomputed from the ledger (`:1891`), receipt appended to `state.elevator.settlements` (`:1868-1880`), standing updated by `recordBuyerSale` (`:1800`), notices appended (`:1892-1906`).

Committed evidence (not a probe run here): `docs/reference/scripted-year-baseline.json` `mechanicScenarios` `grade_moisture_settlement` (seed 1) records a `settle_elevator OK` call; the per-lens counterfactual `30-elevator-settlement-ticket-farmer` records a positive cash delta with `pass:true`.

**Finding (low, source-verified):** the committed scenario records settlement and a cash value flow but no assertion that `settlementTicket.netCents` equals the value flow; the in-tool reconciliation (`logistics.ts:1844-1863`) compares cash delta to ticket net only. Fix: extend the seed-1 case with `settlementTicket.netCents` and `ticketLines` assertions and tell agents the ticket is authoritative.

**Probe note:** no dispatcher run was executed; no runtime figure beyond committed data is claimed.

Live chain: `settle_elevator` (`:1292`) → `sellSpotLot` (`:1764`) → ledger (`:1781,1803`) → `buildSettlementTicket` (`:1838`) → reconciliation (`:1847`) → receipt (`:1870`).
