# 06 · Intent versus settlement — `place_limit_order` intent-only? Live executor?

**Verdict: PASS with HIGH parity finding — executor is live (suspect half-refuted), fill price is wrong (F-01)** `[source-verified]`

## Placement (intent only — correctly labelled)

`place_limit_order` (phase `M/A/E`, `tools/registry/markets.ts:327-384`) parks a
`scheduled` item `{kind:'limit_order', amountCents: priceCents (threshold),
productId, quantity, inventoryLotId, dueDay: expiresDay}` and returns
`{status:'resting', fillSimulated:false, fillsAt:'night_close', cashEffectCents:0}`.
No cash, no inventory reservation. Bushel-only gate at placement
(`bushelOnlyCropBlock`/`bushelOnlyLotBlock`, :349-359).

## Executor (live)

`settleLimitOrdersNight` (`engine/market-system.ts:1524-1688`), called every
Night from `createMarketSystem` (`:435`):

- Rejects ornamental crops at queue head (:1535-1557); resolves lot by id →
  product → first saleable `bu` lot, net of crop-share/haul reservations
  (:1558-1594).
- Applies the same structural gates as daytime outlets via
  `limitOrderFillHandling` (:1349-1513): grade-hold/quarantine, byproduct,
  lien, buyer blacklist, specialty identity, finished-good, severe moisture —
  each rejection removes the order with a specific code + enabling tool.
- Fills when `quoteCents >= limitCents` at the Night close; expiry on due day
  with `LIMIT_ORDER_EXPIRED` notice (:1661-1679); fill notice + `recordBuyerSale`
  (:1643-1660). Fills settle through `sellSpotLot` → cash (`:1631-1642`).

## The parity defect (F-01, HIGH)

Fill price passed to `sellSpotLot` is the **raw close** `quoteCents`
(`market-system.ts:1579,1636`), not `spotQuoteForLot(...)`. Inside `sellSpotLot`
any price ≤2× authoritative settles as-is (`engine/markets.ts:872-879`), so
Night fills bypass grade discounts, lot book cap and buyer-standing multiplier
that bind every daytime outlet. The observation slice even displays parked
orders against the raw `engineQuoteCents` (`engine/observe-views.ts:955-977`),
consistent with the executor — but inconsistent with `sell_spot` economics.

## Committed evidence

`limit_order_fill` scenario: non-core, cash flow 0 (order at 50,000c never
crosses) — `docs/reference/scripted-year-baseline.json:76-93` `[committed-artifact]`.
Placement evidenced; a crossing fill is not in the committed baseline. F-01's
regression proposes a crossing-fill scenario asserting price parity.
