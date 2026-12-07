# Findings and fixes — value-added goods farmer

Ranked Critical / High / Medium / Low. No Critical or High findings: the core loop (build line → process batch → sell finished lot → spoilage block) is wired end to end in current source. Runtime was not probed, so economic severity is capped at the source-verified level.

---

## F41-1 (Low) — Pending-expiry alert `deadlineDay` ignores year rollover

- **Evidence class:** source-verified
- **Exact location:** `valueAddedAlerts` in `src/farmbench/engine/observe-alerts.ts:2016` (`deadlineDay: row.batch.producedDay + row.batch.shelfLifeDays`)
- **Why it matters:** for a batch produced late in the year (e.g. day 340 with a 60-day shelf life) the reported deadline is 400, which is not a valid day-of-year. The alert is otherwise correct (`daysToExpiry` is computed on absolute ordinals at :1968-1974), so an agent that trusts `deadlineDay` is misled about when to act.
- **Exact fix:** compute the deadline as an absolute ordinal and convert back with the same 365-day helper used elsewhere, returning `{ deadlineYearIndex, deadlineDay }` (or report `daysToExpiry` only).
- **Positive regression:** produce a batch on day 340 with shelf 60; assert the alert deadline is year+1 day 35 (not 400) and `daysToExpiry` is 60.
- **Negative regression:** produce a batch on day 10 with shelf 5; assert deadline stays day 15 and no year increment is introduced.

---

## F41-2 (Low) — Finished-good sale is gated by elevator buyer standing

- **Evidence class:** source-verified
- **Exact location:** `sellFinishedGoodLot` in `src/farmbench/tools/registry/markets.ts:166-167` (`buyerStandingBlock(state, 'elevator')`)
- **Why it matters:** a finished good is not a grain delivery to an elevator. If the elevator counterparty is suspended, every `sell_product` finished-good sale is refused with `BUYER_SUSPENDED` (or the standing code) even though a direct/finished-good channel could clear it. The rejection data carries no `enablingTool`, so the agent cannot see how to recover.
- **Exact fix:** use the counterparty that the finished-good outlet actually settles against (the direct/food-hub key used by `sell_direct`), or keep the elevator check only for the grain branch. When returning `standingBlock.code`, include `enablingTool: standingBlock.enablingTool` in `data`.
- **Positive regression:** suspend the elevator counterparty; assert a finished-good sale through a direct channel still succeeds, or is refused with an explicit `enablingTool`.
- **Negative regression:** a blacklisted buyer key that the finished-good path actually uses still returns `BUYER_SUSPENDED` before any cash moves.

---

## F41-3 (Low) — The two finished-good outlets settle different unit prices

- **Evidence class:** source-verified
- **Exact location:** `sell_product` finished path `src/farmbench/tools/registry/markets.ts:159,215-231` vs `sell_direct` `src/farmbench/tools/registry/market-channels.ts:1054-1137`
- **Why it matters:** `sell_product` settles exactly at `finishedGoodPriceCentsPerKg`. `sell_direct` takes that same register price as a base, applies the channel premium and buyer standing (`directSalePriceCents`, :1095-1099), then passes it through `settledLotPriceCents` (:1100-1115), which can further reduce or grade-adjust it. `get_value_added_status.expectedRevenueCents` (tools/registry/value-added-processing.ts:180-183) matches only the `sell_product` case, so the agent's expected revenue can be wrong for the direct outlet. Both outlets are engine-derived (no caller mark), so this is a consistency/disclosure defect, not a mint.
- **Exact fix:** either document `expectedRevenueCents` as the `sell_product` quote, or return per-outlet expected prices (`sellProductExpectedCents`, `sellDirectExpectedCents`) computed from the same helpers the outlets use.
- **Positive regression:** for one finished lot, assert `expectedRevenueCents` equals the actual `sell_product` revenue, and a separately reported direct estimate equals the `sell_direct` revenue under neutral standing.
- **Negative regression:** a caller-supplied `priceCentsPerKg` still changes neither outlet's revenue.

---

## F41-4 (Low) — Finished-good sale cannot choose which lot to sell

- **Evidence class:** source-verified
- **Exact location:** `sellFinishedGoodLot` in `src/farmbench/tools/registry/markets.ts:170-175`
- **Why it matters:** the handler finds the first inventory lot whose `productId` matches and whose quantity is positive. If two batches of the same product exist (one near expiry, one fresh), the agent cannot name the older lot; it may sell the fresh one while the older spoils and is haircut. The prompt's shelf-life stage is therefore harder to exercise than it should be.
- **Exact fix:** accept an optional `lotId` argument, validate it belongs to the product, and default to FIFO by `batch.producedYearIndex/producedDay` when omitted.
- **Positive regression:** two same-product lots with different production days; passing the older `lotId` sells the older lot and leaves the fresh one.
- **Negative regression:** an unknown or wrong-product `lotId` returns `UNKNOWN_LOT` and moves no cash or inventory.
