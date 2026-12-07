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

## F12-02 - No way to cancel a resting limit order

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** only `place_limit_order` exists (`src/farmbench/tools/registry/markets.ts:339-397`); `settleLimitOrdersNight` removes only on fill/due (`market-system.ts:1709-1714`); the only `cancel_order` action is machinery (`src/farmbench/tools/registry/machinery.ts:1304`)
- **Why it matters:** an agent that mispriced an order cannot withdraw it before the Night fill; it may be forced to sell inventory at an unintended time. This is material agent friction and a risk-control gap.
- **Exact fix:** add `cancel_limit_order(orderId)` that removes the `limit_order` scheduled item, returning `UNKNOWN_ORDER`/`ALREADY_FILLED` codes and no cash movement.
- **Positive regression:** place then cancel before Night; no sale occurs.
- **Negative regression:** cancelling a filled id returns `ALREADY_FILLED`.

## F12-03 - Unnamed limit orders can sell an unrelated crop

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts:1591-1600`
- **Why it matters:** lot selection falls back to `saleable[0]` when neither `inventoryLotId` nor `productId` matches. An order with no product (or a typo'd product) can sell whatever lot happens to be first, which is materially misleading and economically lossy.
- **Exact fix:** require `productId` or `inventoryLotId` at placement, or restrict the fallback to the declared crop and reject when it has no saleable lot.
- **Positive regression:** an order for corn never sells a soybean lot.
- **Negative regression:** an order that names a valid corn lot still fills it.

## F12-04 - Placement accepts an invalid expiry and a zero limit

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:353-383`
- **Why it matters:** `expiresDay` is not range-checked and `priceCents` defaults to 0. A zero-limit order can never fill (`limitCents > 0` required at `market-system.ts:1634`) but is still queued and later reported as expired, which wastes a slot and confuses the agent.
- **Exact fix:** return `VALIDATION_ERROR` unless `expiresDay` is an integer 1..365 and `priceCents > 0`.
- **Positive regression:** `expiresDay: 0` is refused.
- **Negative regression:** a valid order is unchanged.

## F12-05 - Stop orders do not exist, and fallback base prices are unregistered/misattributed

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** no stop tool in `src/farmbench`; `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` `src/farmbench/engine/markets.ts:232-394`; fallback provenance `markets.ts:396-404`; registers `src/farmbench/catalog/provisional.ts:53`, `src/farmbench/catalog/source-register.ts:63`
- **Why it matters:** the lens says "limit/stop", but only limit exists. Separately, most default-profile base prices are not in `BASE_PRICES_CENTS` yet all are attributed to it, and none are in either register.
- **Exact fix:** either implement stop orders or drop the claim; move all literal base prices into one table (or make provenance per profile); register the fallback constants.
- **Positive regression:** a queried provenance for a fallback crop names a row that actually contains its price.
- **Negative regression:** catalog-backed crops keep `catalog:<id>#provenance.economics`.

## F12-06 - The committed limit scenario cannot fill

- **Severity:** Low
- **Evidence class:** source-verified (runner source) plus source-derived arithmetic
- **Location:** `src/farmbench/runner/scripted.ts:1107-1114`; corn base `src/farmbench/engine/markets.ts:232-238`
- **Why it matters:** the sell limit is 50,000 c/bu while corn trades around 500 c/bu, so the crossing condition never holds. The scenario proves placement and expiry, not the fill/settlement path.
- **Exact fix:** place the limit below the quote (e.g. 400c) so the Night close crosses it, and assert the cash/inventory delta.
- **Positive regression:** the scenario observes `LIMIT_ORDER_FILLED` and increased cash.
- **Negative regression:** an above-market limit still expires.

## Severity counts

Critical 0, High 0, Medium 3, Low 3.
