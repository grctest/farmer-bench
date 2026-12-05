# Stage 7 — Florist sale

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `sell_direct` channel `florist_direct` (+18%, 2,400 bunch/day, grades a/b/c) / `flower_cull` (−60%, 900/day, cull only) (`catalog/data/markets/markets.json:101-132`); `get_market_channels`/`get_market_standing` reads | `sell_direct` order 78 phase M/A/E (`market-channels.ts:403-408`); channel_type must be direct/contract (`463-475`) | `buyerStandingBlock` before pricing (`427-438`) — AUD-03 resolved; capacity check `directCapacityRemaining` (`857-871`) | Standing published in sale result | Labour 2 min/bunch deducted (`1093-1143` area) | source-verified | Pass |
| Effective (price) | Caller price/grade ignored, echoed (`market-channels.ts:833-843`) | Lot must be bunch unit for flower crop (`534-548,584-603` ornamental cannot enter non-flower channel) | `settledLotPriceCents` with market=`directSalePriceCents(base, premium, standing)` + persisted grade (`1073-1092`; engine `market-sale-paths.ts:396+`); grade discounts a0/b8/c22/cull65 via GRADE_DISCOUNTS (lat flowers.md:37) | `priceCentsPerUnit`, `remainingCapacity` returned | `sellSpotLot` cash settlement, one-time lot consumption (`1102-1173`) | source-verified | Pass |
| Effective (gates) | Grade gate via `persistedFlowerSaleGrade` (direct path, `market-channels.ts:604-619`); cull refused on florist channel (`610`) | Cooler-exists gate on sell_direct (`681-696`) | Traceability/moisture gates with ornamental carve-out (`737-758`) | `UNACCEPTED_GRADE` codes | Lien guard (`720-736`) | source-verified | Pass |
| Parity (specialty) | `settle_specialty_contract` florist programme `florist_recurring` (`specialty-contracts.ts:543,972-999`: docs grade cert/variety/slot/cool-holding log, +18¢/bunch premium field, shortfall 15¢) | Requires signed contract (`markets-specialty.ts:1037-1072`) | Unit/grade gates (`1112-1159`); **no `flowerCoolingGate` call found** in specialty handler (grep: gate only in storage/market-channels/crop-completion); failed-holding downgrade exists only in `settle_florist_demand` (`flower-enterprise.ts:312`) | — | Shortfall priced (`1417-1429`) | source-verified | Partial (F92-03) |
| Parity (demand tool) | `settle_florist_demand`: seed-derived cap 120–480 bunches/yr-crop (`flower-enterprise.ts:24-25,215-230`), once/crop/day (`281-285`) | Caller headroom/price ignored (tool desc `diversification.ts:606`) | Failed-holding ⇒ cull (`309-325`); leftover of partially taken lots forced to cull grade (`367-397`) | Headroom returned | Cash/crop_sales posting (`398-425`) | source-verified | Pass (own gates) |
| Settled | — | — | Direct: counter key per channel/crop/unit/day (`849-850,1159-1164`) prevents same-day over-capacity | — | Revenue memo `Direct sale <channel>: <crop>` feeds enterprise budget (`flower-enterprise.ts:176-191`) | source-verified | Pass |

## Trace

Three florist outlets with three gate sets: `sell_direct` (strictest: standing block, cooler-exists, capacity, settled price), `settle_specialty_contract` (contract+documents, no cooler-exists check in traced handler), `settle_florist_demand` (annual demand cap, failed-holding cull). All price from persisted grade via `settledLotPriceCents` family; none accepts caller price. The parity issue is the cooler: a lot whose cooler failed after harvest can still settle specialty at its (night-decayed) grade, while `sell_direct` refuses outright if no serviceable cooler exists anywhere.

Findings: F92-03, F92-08.
