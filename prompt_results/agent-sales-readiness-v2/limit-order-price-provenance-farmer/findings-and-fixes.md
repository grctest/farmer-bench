# Findings and fixes - limit-order price provenance

Ranking: Critical / High / Medium / Low. All findings are source-verified unless marked otherwise.

## F12-01 - Resting limit orders have no due year, so cross-year orders expire immediately

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** placement `src/farmbench/tools/registry/markets.ts:373-383`; consumption `src/farmbench/engine/market-system.ts:1609-1612`
- **Why it matters:** the scheduled item stores only `dueDay`. The fill engine uses `item.dueYearIndex ?? clock.yearIndex`. An order placed on day 350 with `expiresDay: 10` is therefore judged due on day 350 (`10 <= 350`) and expires that night instead of resting into the next year. The agent gets no error and loses the order.
- **Exact fix:** at placement compute `dueYearIndex = expiresDay < clock.day ? clock.yearIndex + 1 : clock.yearIndex` and persist it (the same rule `buy_futures` uses for delivery).
- **Positive regression:** on day 350, place with `expiresDay: 10`; the order still rests on day 351 and fills or expires on day 10 of the next year.
- **Negative regression:** `expiresDay` later this year still expires on that day.
- **Re-verified (enhancement pass):** placement still writes only `dueDay` (`src/farmbench/tools/registry/markets.ts:373-383`); the due test is still `item.dueYearIndex ?? clock.yearIndex` with `item.dueDay <= clock.day` (`src/farmbench/engine/market-system.ts:1609-1612`). The rollover convention exists elsewhere, e.g. `input-market.ts:891-896` rolls a forward day to the next year. (source-verified)

## F12-02 - No way to cancel a resting limit order

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** only `place_limit_order` exists (`src/farmbench/tools/registry/markets.ts:339-397`); `settleLimitOrdersNight` removes only on fill/due (`market-system.ts:1709-1714`); the only `cancel_order` action is machinery (`src/farmbench/tools/registry/machinery.ts:1304`)
- **Why it matters:** an agent that mispriced an order cannot withdraw it before the Night fill; it may be forced to sell inventory at an unintended time. This is material agent friction and a risk-control gap.
- **Exact fix:** add `cancel_limit_order(orderId)` that removes the `limit_order` scheduled item, returning `UNKNOWN_ORDER`/`ALREADY_FILLED` codes and no cash movement.
- **Positive regression:** place then cancel before Night; no sale occurs.
- **Negative regression:** cancelling a filled id returns `ALREADY_FILLED`.
- **Re-verified (enhancement pass):** no limit-order cancel action exists; the only `cancel_order` action in `src/farmbench` is machinery (`src/farmbench/tools/registry/machinery.ts:1304`), and settlement removes orders only on fill/rejection/due (`market-system.ts:1655-1658`, `:1709-1714`). (source-verified)

## F12-03 (Medium; scope corrected) - Unnamed limit orders can sell an unrelated crop

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1591-1600`
- **Why it matters:** lot selection falls back to `saleable[0]` when neither `inventoryLotId` nor `productId` matches. An order with no product (or a typo'd product) can sell whatever lot happens to be first, which is materially misleading and economically lossy.
- **Exact fix:** require `productId` or `inventoryLotId` at placement, or restrict the fallback to the declared crop and reject when it has no saleable lot.
- **Positive regression:** an order for corn never sells a soybean lot.
- **Negative regression:** an order that names a valid corn lot still fills it.
- **Corrected (enhancement pass):** the fallback is narrower than stated. `saleable[0]` is used only when `productId` is absent; a typo'd `productId` leaves `lot` undefined and fills nothing (`market-system.ts:1595-1600`). The real defect is the no-product case, plus a named-but-missing `inventoryLotId` combined with no product. (source-verified)

## F12-04 - Placement accepts an invalid expiry and a zero limit

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:353-383`
- **Why it matters:** `expiresDay` is not range-checked and `priceCents` defaults to 0. A zero-limit order can never fill (`limitCents > 0` required at `market-system.ts:1634`) but is still queued and later reported as expired, which wastes a slot and confuses the agent.
- **Exact fix:** return `VALIDATION_ERROR` unless `expiresDay` is an integer 1..365 and `priceCents > 0`.
- **Positive regression:** `expiresDay: 0` is refused.
- **Negative regression:** a valid order is unchanged.
- **Re-verified (enhancement pass):** `dueDay` defaults to the current day and `amountCents` to 0 (`src/farmbench/tools/registry/markets.ts:375,377`); a zero limit can never fill because `limitCents > 0` is required (`market-system.ts:1634`). The state invariant only rejects negative `dueDay`/`amountCents`, so 0 and >365 pass (`src/farmbench/engine/state/invariants.ts:1495-1526`). (source-verified)

## F12-05 - Stop orders do not exist, and fallback base prices are unregistered/misattributed

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** no stop tool in `src/farmbench`; `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` `src/farmbench/engine/markets.ts:232-394`; fallback provenance `markets.ts:396-404`; registers `src/farmbench/catalog/provisional.ts:53`, `src/farmbench/catalog/source-register.ts:63`
- **Why it matters:** the lens says "limit/stop", but only limit exists. Separately, most default-profile base prices are not in `BASE_PRICES_CENTS` yet all are attributed to it, and none are in either register.
- **Exact fix:** either implement stop orders or drop the claim; move all literal base prices into one table (or make provenance per profile); register the fallback constants.
- **Positive regression:** a queried provenance for a fallback crop names a row that actually contains its price.
- **Negative regression:** catalog-backed crops keep `catalog:<id>#provenance.economics`.
- **Re-verified (enhancement pass):** `BASE_PRICES_CENTS` still holds only corn/soybean/wheat/oats/barley (`src/farmbench/engine/markets.ts:232-238`) while `DEFAULT_PRICE_PROFILES` covers ~19 crops (`:285-394`), and every profile without catalog provenance gets the single `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` object citing `#BASE_PRICES_CENTS` (`:397-404`, `:443-447`). No stop-order symbol exists in `src/farmbench`. (source-verified)

## F12-06 - The committed limit scenario cannot fill

- **Severity:** Low
- **Evidence class:** source-verified (runner source) plus source-derived arithmetic
- **Location:** `src/farmbench/runner/scripted.ts:1107-1114`; corn base `src/farmbench/engine/markets.ts:232-238`
- **Why it matters:** the sell limit is 50,000 c/bu while corn trades around 500 c/bu, so the crossing condition never holds. The scenario proves placement and expiry, not the fill/settlement path.
- **Exact fix:** place the limit below the quote (e.g. 400c) so the Night close crosses it, and assert the cash/inventory delta.
- **Positive regression:** the scenario observes `LIMIT_ORDER_FILLED` and increased cash.
- **Negative regression:** an above-market limit still expires.
- **Re-verified (enhancement pass):** the committed scenario is still `{ priceCents: 50_000, expiresDay: 30 }` with no product or lot (`src/farmbench/runner/scripted.ts:1107-1114`); corn's fallback base is still 500c (`markets.ts:232-238`). (source-verified, committed-artifact)
- **Improved fix:** the current fix is incomplete because the order names no product. Set `productId: 'corn'` (or an explicit `inventoryLotId`), pick a limit below the corn Night close (e.g. 400c), and assert both the `LIMIT_ORDER_FILLED` notice and the cash/inventory delta. Add a second case that rests across a year boundary to cover F12-01. Regression risk: naming a product changes lot selection, so the negative case (above-market limit expires) must keep the same product.

## New findings (enhancement pass)

## NEW-01 - Scheduled order ids are derived from array length and can collide after a removal

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:374` (`SCHED-${state.scheduled.length + 1}`); removals at `src/farmbench/engine/market-system.ts:1709-1714`; uniqueness invariant `src/farmbench/engine/state/invariants.ts:1294-1297`; dispatcher rejection `src/farmbench/runner/dispatcher.ts:1518-1534`.
- **Why it matters:** place A (`SCHED-1`), place B (`SCHED-2`), let A fill or expire: the array is length 1 again, so the next placement reuses `SCHED-2`. The duplicate id fails `assertUnique` and the placement is rejected with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`; because the id is deterministic from the unchanged length, every retry produces the same collision, so limit-order placement is dead until another scheduled item appears or disappears. On any path without the invariant, `scheduled.filter((entry) => entry.id !== item.id)` in settlement removes both orders at once. Only limit orders use the `SCHED-` prefix, so the blast radius is the limit-order queue, but the failure is silent and confusing to an agent.
- **Exact fix:** derive the id from a persisted monotonic counter or from `max(existing numeric suffix) + 1` (same pattern as `workOrderIdSequence`), never from array length.
- **Positive regression:** place, remove, place again: three distinct ids and the third placement succeeds.
- **Negative regression:** ids of other scheduled kinds (`PO-...`, `input_delivery`) are unchanged.

## NEW-02 - A partial lot fill silently retires the whole order

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1613-1623` (`fillQuantity` capped by the lot), `:1659-1671` (sale of `fillQuantity`), `:1709-1714` (order removed when `canFill`).
- **Why it matters:** when the order quantity exceeds the selected lot's unreserved quantity, the `Math.min` fills only what the lot holds, yet the order is removed as if complete. The agent sees a `LIMIT_ORDER_FILLED` notice for the smaller amount and loses the unfilled remainder with no `PARTIAL_FILL` status.
- **Exact fix:** when `fillQuantity < orderedQuantity`, reduce the persisted `quantity` by the filled amount and keep the order resting (or emit an explicit partial-fill notice with `remainingQuantity`); remove it only when fully filled, rejected or due.
- **Positive regression:** a 1,000 bu order against a 400 bu lot sells 400 and leaves a 600 bu order resting.
- **Negative regression:** a full fill still removes the order and posts exactly one sale.

## Severity counts (enhanced)

Critical 0, High 0, Medium 5, Low 3.

## Enhancement pass summary

- F12-01 Confirmed (Medium) - `Re-verified`.
- F12-02 Confirmed (Medium) - `Re-verified`.
- F12-03 Corrected (Medium, scope) - fallback applies only to orders with no `productId`.
- F12-04 Confirmed (Low) - `Re-verified`.
- F12-05 Confirmed (Low) - `Re-verified`.
- F12-06 Confirmed (Low) - `Re-verified`; fix improved to name the product/lot.
- NEW-01 New (Medium) - scheduled-id collision.
- NEW-02 New (Medium) - partial fill retires the remainder.
- Fix dispositions: F12-01 Valid as written; F12-02 Valid as written; F12-03 Valid as written; F12-04 Valid as written; F12-05 Valid as written (split into a stop-order decision and a per-profile provenance table); F12-06 Needs improvement (see Improved fix).
- Collisions: none with the other three enh-090 reports; F12-01 and NEW-01 both touch `scheduled` ids/metadata, so fix them together with one persisted sequence.
