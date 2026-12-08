# Findings and fixes — value-added goods farmer

Ranked Critical / High / Medium / Low. One High finding after the enhancement pass (F41-3: the `sell_direct` finished-good outlet cannot settle): the core loop (build line → process batch → sell finished lot via `sell_product` → spoilage block) is wired end to end in current source, but the advertised direct outlet and the guidance that points to it are not. Runtime was not probed, so economic severity is capped at the source-verified level.

---

## F41-1 (Low) — Pending-expiry alert `deadlineDay` ignores year rollover

- **Evidence class:** source-verified
- **Exact location:** `valueAddedAlerts` in `src/farmbench/engine/observe-alerts.ts:2016` (`deadlineDay: row.batch.producedDay + row.batch.shelfLifeDays`)
- **Why it matters:** for a batch produced late in the year (e.g. day 340 with a 60-day shelf life) the reported deadline is 400, which is not a valid day-of-year. The alert is otherwise correct (`daysToExpiry` is computed on absolute ordinals at :1968-1974), so an agent that trusts `deadlineDay` is misled about when to act.
- **Exact fix:** compute the deadline as an absolute ordinal and convert back with the same 365-day helper used elsewhere, returning `{ deadlineYearIndex, deadlineDay }` (or report `daysToExpiry` only).
- **Positive regression:** produce a batch on day 340 with shelf 60; assert the alert deadline is year+1 day 35 (not 400) and `daysToExpiry` is 60.
- **Negative regression:** produce a batch on day 10 with shelf 5; assert deadline stays day 15 and no year increment is introduced.
- **Re-verified:** `src/farmbench/engine/observe-alerts.ts:2016` still emits `deadlineDay: row.batch.producedDay + row.batch.shelfLifeDays`, while `daysToExpiry` at :1973 is computed on absolute ordinals (`source-verified`). `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` at :1962. Fix is valid as written; `deadlineDay` has no 1..365 invariant, so the bad value is silently sorted by providers/prompt.ts:425-431.

---

## F41-2 (Low) — Finished-good sale is gated by elevator buyer standing

- **Evidence class:** source-verified
- **Exact location:** `sellFinishedGoodLot` in `src/farmbench/tools/registry/markets.ts:166-167` (`buyerStandingBlock(state, 'elevator')`)
- **Why it matters:** a finished good is not a grain delivery to an elevator. If the elevator counterparty is suspended, every `sell_product` finished-good sale is refused with `BUYER_SUSPENDED` (or the standing code) even though a direct/finished-good channel could clear it. The rejection data carries no `enablingTool`, so the agent cannot see how to recover.
- **Exact fix:** use the counterparty that the finished-good outlet actually settles against (the direct/food-hub key used by `sell_direct`), or keep the elevator check only for the grain branch. When returning `standingBlock.code`, include `enablingTool: standingBlock.enablingTool` in `data`.
- **Positive regression:** suspend the elevator counterparty; assert a finished-good sale through a direct channel still succeeds, or is refused with an explicit `enablingTool`.
- **Negative regression:** a blacklisted buyer key that the finished-good path actually uses still returns `BUYER_SUSPENDED` before any cash moves.
- **Re-verified:** `src/farmbench/tools/registry/markets.ts:166-167` still reads `buyerStandingBlock(state, 'elevator')`, and `sell_product` returns only `{ product, quantity }` at :866, dropping `standingBlock.enablingTool` (`appeal_contract_default`, engine/buyer-standing.ts:148-155) (`source-verified`). `sell_direct` does include it (market-channels.ts:436-447).
- **Scope correction:** the same missing-`enablingTool` defect applies to the `contractReviewBlock` rejection at markets.ts:168-169 and to the sale-gate rejections at :203-214 (`EXPIRED_PRODUCT`, `WITHDRAWAL_ACTIVE`, `RESIDUE_REJECTED`) - all collapse to `{ product, quantity }`.
- **Improved fix:** changing the counterparty key from `elevator` is a product decision, not a clear bug: `sellFinishedGoodLot` records the sale against `'elevator'` at :232-236, so read and write are consistent. If the key changes, `recordBuyerSale` must change with it or standing is written to one key and read from another. Fix the disclosure first (echo `enablingTool` for every rejection), then decide the outlet's counterparty in the authority registry.

---

## F41-3 (Low -> High) — The two finished-good outlets settle different unit prices

- **Evidence class:** source-verified
- **Exact location:** `sell_product` finished path `src/farmbench/tools/registry/markets.ts:159,215-231` vs `sell_direct` `src/farmbench/tools/registry/market-channels.ts:1054-1137`
- **Why it matters:** `sell_product` settles exactly at `finishedGoodPriceCentsPerKg`. `sell_direct` takes that same register price as a base, applies the channel premium and buyer standing (`directSalePriceCents`, :1095-1099), then passes it through `settledLotPriceCents` (:1100-1115), which can further reduce or grade-adjust it. `get_value_added_status.expectedRevenueCents` (tools/registry/value-added-processing.ts:180-183) matches only the `sell_product` case, so the agent's expected revenue can be wrong for the direct outlet. Both outlets are engine-derived (no caller mark), so this is a consistency/disclosure defect, not a mint.
- **Exact fix:** either document `expectedRevenueCents` as the `sell_product` quote, or return per-outlet expected prices (`sellProductExpectedCents`, `sellDirectExpectedCents`) computed from the same helpers the outlets use.
- **Positive regression:** for one finished lot, assert `expectedRevenueCents` equals the actual `sell_product` revenue, and a separately reported direct estimate equals the `sell_direct` revenue under neutral standing.
- **Negative regression:** a caller-supplied `priceCentsPerKg` still changes neither outlet's revenue.
- **Correction (Low -> High):** the direct outlet does not merely settle a different price - in a normal run it cannot settle a finished good at all. `sell_direct` reaches `sellSpotLot` (market-channels.ts:1148-1161) without an `authoritativePriceCentsPerUnit`; `sellSpotLot` then derives one via `spotQuoteForLot` (engine/markets.ts:924-941), which reads `marketPrice(market, 'processed_cheese')` (markets.ts:782-787). No `processed_*` key exists in the market: the opening scenario seeds only catalog crop prices (engine/scenario.ts:638-646), `DEFAULT_PRICE_PROFILES` has no processed rows (engine/markets.ts:285-394), and Night only steps existing keys. The quote therefore resolves to zero and `sellSpotLot` throws `UNSELLABLE_CROP`/`UNPRICED_CROP`, which `sell_direct` converts to `INVALID_SALE` (market-channels.ts:1260-1265). The only reason existing tests pass is that they inject `processed_cheese` into `market.pricesCents` (`tests/unit/tools/wave-a-value-added.test.ts:60-68`) (`source-verified`; runtime not re-probed). With such a quote injected, the test at :165-172 proves the second half of the finding: the direct outlet pays `min(book value/kg, channel price)`, not the register price. The processing tool also redirects canning/freezing batches to `sell_direct` (tools/registry/value-added-processing.ts:129-132).
- **Improved fix:** fix the outlet before documenting the quote. Either pass the same engine mark used by the sale band as `authoritativePriceCentsPerUnit` (or a finished-good register price) into `sellSpotLot`, or make `spotQuoteForLot` recognise `processed_*` products via `finishedGoodPriceCentsPerKg`. Then make `expectedRevenueCents` outlet-aware. Do not simply inject a market price in production code: that would give processed goods a spot quote that Night would then step like a crop.

---

## F41-4 (Low -> Medium) — Finished-good sale cannot choose which lot to sell

- **Evidence class:** source-verified
- **Exact location:** `sellFinishedGoodLot` in `src/farmbench/tools/registry/markets.ts:170-175`
- **Why it matters:** the handler finds the first inventory lot whose `productId` matches and whose quantity is positive. If two batches of the same product exist (one near expiry, one fresh), the agent cannot name the older lot; it may sell the fresh one while the older spoils and is haircut. The prompt's shelf-life stage is therefore harder to exercise than it should be.
- **Exact fix:** accept an optional `lotId` argument, validate it belongs to the product, and default to FIFO by `batch.producedYearIndex/producedDay` when omitted.
- **Positive regression:** two same-product lots with different production days; passing the older `lotId` sells the older lot and leaves the fresh one.
- **Negative regression:** an unknown or wrong-product `lotId` returns `UNKNOWN_LOT` and moves no cash or inventory.
- **Correction (Low -> Medium):** two details are wrong. First, the chosen lot is the first match in inventory array order (`markets.ts:170-175`), and inventory is append-ordered with no engine path reordering it (finance-system.ts:75 sorts a copy for NAV only), so it is effectively the oldest lot, not a random/fresh one. The real failure is stronger: if that oldest lot is spoiled or under withdrawal, `finishedGoodSaleGate` returns `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` (`value-added-processing.ts:434-469`) and the handler stops at :203-214 - a fresh lot of the same product can never be sold through `sell_product` until the older lot is disposed. Second, `sell_direct` already accepts `lotId`/`lot_id` (`market-channels.ts:538-573`), so the capability gap is `sell_product` only (`source-verified`).
- **Improved fix:** in `sell_product`'s finished branch, prefer a lot that passes `finishedGoodSaleGate` (or accept an optional `lotId` as proposed and default to the oldest sellable lot), and when the chosen lot is blocked, return the enabling disposal tool. Keep `sell_direct`'s `lotId` behaviour unchanged.

---

## New findings (enhancement pass)

### NEW-01 (Medium) — Finished-good expiry guidance points at an outlet that cannot settle

- **Evidence class:** source-verified
- **Exact location:** `valueAddedAlerts` in `src/farmbench/engine/observe-alerts.ts:2013-2015` (message "sell through the direct channel before the haircut", `enablingTool: 'sell_direct'`); `process_value_added_batch` redirect at `src/farmbench/tools/registry/value-added-processing.ts:129-132` (canning/freezing → `redirect: ['sell_direct']`) and its description at :104 ("Sell finished lots with sell_direct"); `sell_direct`'s finished-good block at `src/farmbench/tools/registry/market-channels.ts:819-822`.
- **Why it matters:** every agent-facing hint for an in-date finished lot names `sell_direct`, but that outlet cannot settle a finished good in a normal run (F41-3) and returns `INVALID_SALE`. An agent that follows the hint loses the selling window while the batch ages. Separately, when the direct outlet does block an expired lot it reports `enablingTool: 'get_food_safety_status'` (a read-only diagnostic) even though `get_value_added_status` reports the actionable exit `dispose_expired_finished_good` (tools/registry/value-added-processing.ts:184-189).
- **Exact fix:** point the pending-expiry alert at `sell_product` (the outlet that settles at the register) or repair `sell_direct` first (F41-3); change the canning/freezing redirect accordingly; map `EXPIRED_PRODUCT` to `dispose_expired_finished_good` and `WITHDRAWAL_ACTIVE` to the withdrawal-clearing tool in both outlets.
- **Positive regression:** starting from the alert's `enablingTool` alone, an in-date finished lot can be sold and cash rises; an expired lot's block names a tool that actually disposes it.
- **Negative regression:** a caller-supplied price still cannot change either outlet's proceeds, and a clean in-date lot is never routed to disposal.

---

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F41-1 (Low), F41-2 (Low; fix improved, scope extended) |
| Corrected | F41-3 (Low -> High), F41-4 (Low -> Medium) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none (all claims re-derived from source) |
| New | NEW-01 (Medium) |

Runtime was not re-probed: no dispatcher probe was authorized, so the economic outcomes remain `not re-probed` under seed 42 / "standard diversified farm" / 365 days.
