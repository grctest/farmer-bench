# 06 — Limit-order intent versus Night settlement

## Question

Does `markets.ts#place_limit_order` only record intent with no cash, and is
there a live executor that actually settles?

## Intent (placement)

`place_limit_order` lives in
`src/farmbench/tools/registry/markets.ts` (tool entry `order: 49`, name
`place_limit_order`, `phase: 'M/A/E'`). It:

- parses `productId`/`lotId`, `quantity`, `priceCents` and `expiresDay`;
- rejects missing identity, non-positive price/quantity, product/lot mismatch,
  ornamental lots (`bushelOnlyCropBlock`/`bushelOnlyLotBlock`);
- appends a row to `state.scheduled`:
  `{id, dueDay, dueYearIndex, kind:'limit_order', amountCents:<limit>,
    quantity, productId?, inventoryLotId?}`;
- returns `status:'resting', fillSimulated:false, fillsAt:'night_close',
  cashEffectCents:0`.

It truly records intent: no inventory, cash or ledger change.

## Executor

`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` is called from
`createMarketSystem` inside the `clock.phase === 'night'` branch
(`market-system.ts:577`). It:

- matches the lot (named identity is exact; unnamed orders match by product),
  never falls back to `saleable[0]`;
- computes `quoteCents = spotQuoteForLot(...).priceCentsPerUnit` and
  `closeCents = marketPrice(...)`;
- fills when handling gates pass and `quoteCents >= limitCents` (the limit is
  only a crossing threshold);
- calls `sellSpotLot(..., 'cash', false, true)` with the engine quote and
  `priceIsStateDerived = true`;
- posts a 2-line friction ledger (`spotSaleFrictionCents`), calls
  `recordBuyerSale(next, 'elevator', revenueCents)`, writes a stable
  `NOTICE-LIMIT-FILLED-<id>` notice, and removes the order (or keeps the
  remainder until due).

Replay safety: fill/reject/expire notices are keyed by order id and
`appendBoundedMarketNotices` keeps one copy.

## Fixed-seed probes (`--seed 1`)

Placement (day 1 evening, lot `L-PROBE-CORN-2` 1,000 bu, quote 460c):

```json
{"id":"SCHED-0-1-0001","dueDay":4,"dueYearIndex":0,"kind":"limit_order",
 "amountCents":440,"quantity":300,"inventoryLotId":"L-PROBE-CORN-2",
 "status":"resting","fillSimulated":false,"fillsAt":"night_close",
 "cashEffectCents":0}
```

Cash and lot quantity were unchanged immediately after placement. A separate
probe with no `expiresDay` produced `dueDay:1` and expired that same Night
(`NOTICE-LIMIT-EXPIRED-SCHED-0-1-0001`) — the default expiry is today.

Next Night close:

```
NOTICE-LIMIT-FILLED-SCHED-0-1-0001
"Limit order SCHED-0-1-0001 filled 300 corn paid at the authoritative spot
 quote 460c (limit 440c)"

ledger posting: "Limit order fill: SCHED-0-1-0001"
  cash          debit 138000
  crop_sales    credit 138000
ledger posting: "Limit order friction: corn"
  marketing     debit 345
  cash          credit 345
```

Lot after fill: 699 bu (1 bu scale shrink), value 321,540c. Cash day-1 close:
10,000,000 → 9,997,002, which reconciles the +137,655 net fill proceeds against
the opening-day operating outflows (rent, winter lay-up, reserve, etc.).

## Assessment

**Works.** Intent and execution are cleanly separated; a live Night executor
settles the accepted order into cash and buyer standing at the engine quote,
with the caller's limit acting only as a threshold. Findings are minor:
default expiry today is undocumented in the tool description (F-06); nothing
else blocks the path.

Evidence classes: `source-verified`, `runtime-probed`, `test-verified`
(`v6-markets-storage.test.ts` "night limit-order gates" pass; the
`enh-wave-d-market-notices-compliance.test.ts` fill/replay tests pass).

## Fix

- Default `expiresDay` to a short resting horizon (e.g. `clock.day + 7`) or
  state the same-day default in the tool description and echo a warning when
  `dueDay === clock.day`.
- Add a source-level invariant that no `limit_order` row can carry a
  caller-settled price separate from `amountCents`.
