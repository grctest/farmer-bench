# Stage 2 — Position shape

Does `FuturesPosition` carry quantity, entry price and margin fields that settlement
reads?

## What the docs promise

`lat.md/events-markets.md` (Contracts and futures): `ForwardMarketingContract` carries
contracted quantity, price and delivery slot, while the futures margin constants define
leverage. `lat.md/finance.md`: `nightlyPositionMarks` reports one row per futures and
open option position with `pnlCents`, `marginBalanceCents` and `marginFloorCents`.

## What the code does

`src/farmbench/engine/markets.ts#FuturesPosition` (lines 104–125) declares:

| Field | Written by | Read by |
|---|---|---|
| `id`, `crop`, `side` | `buy_futures` | settlement, reads, notices |
| `quantityBu` | `buy_futures`, `roll_futures` | P&L, floor, settlement |
| `entryPriceCents` | `buy_futures`, `roll_futures` | P&L at close/expiry/liquidation |
| `marginCents` | `buy_futures`, `depositFuturesMargin`, `roll_futures` | equity, settlement, NAV via ledger |
| `expiryDay`, `expiryYearIndex` | `buy_futures`, `roll_futures` | `futuresMarkPriceCents`, `settleExpiredFutures` |
| `markCents`, `unrealizedCents` | `markFuturesToMarket` | `enforceFuturesMaintenance`, `depositFuturesMargin`, observation |
| `lastMarkYearIndex`, `lastMarkDay` | `markFuturesToMarket` | **no reader** |
| `marginCallDeadlineDay`, `marginCallYearIndex` | `enforceFuturesMaintenance` | `enforceFuturesMaintenance`, `depositFuturesMargin`, observation |
| `marginFloorCents` (module augmentation, `market-system.ts` lines 108–113) | `markFuturesToMarket` | **no futures reader** (only the option projection reads its own field) |

The settlement path reads the first block correctly: P&L is
`(mark − entry) × quantityBu × direction` and the margin release is `marginCents`
(`market-system.ts#futuresSettlementEntries` call sites at lines 1402, 2018 and 2063;
`markets.ts#close_position` lines 1327–1336; `advanced-systems.ts#roll_futures` line 1695).

## What works

- Quantity, entry price, side, margin and expiry are all present and all consumed by at
  least one settlement path.
- The position is persisted in `MarketState.positions` and survives save/load as part of
  canonical farm state.
- A roll clears the mark and call fields deliberately (`roll_futures`, lines 1726–1734),
  so a rolled position cannot inherit a stale unrealized result.

## What is broken

1. **No unit field and no unit validation.** `quantityBu` is a bushel count, but
   `futuresQuoteCents` only refuses flower crops
   (`bushelOnlyCropBlock`, `markets.ts` line 706). A position on sunflower
   (`marketPriceUnit` = `lb`), hay (`kg`) or cattle is accepted and priced per
   pound/kilogram/head as if the number were bushels. (See F6.)
2. **Position ids are not unique over time.** `buy_futures` builds
   `FUT-<year>-<day>-<positions.length + 1>` (`markets.ts` line 1230) and
   `roll_futures` uses the same formula (`advanced-systems.ts` line 1722). Closing one
   of two positions then opening another reuses the survivor's id. Seed-1 dispatcher
   probe: after close + open the book was `FUT-0-1-002,FUT-0-1-002`. (See F2.)
3. **Two persisted mark fields are dead.** `lastMarkYearIndex` and `lastMarkDay` are
   written every Night and read nowhere; `marginFloorCents` is likewise persisted on
   futures but recomputed by every reader. They change the canonical hash for no
   observable benefit. (See F11.)
4. **No invariant covers futures positions.** `assertUniqueIds`
   (`src/farmbench/engine/state/invariants.ts`, lines 1357–1429) checks parcels,
   machines, loans, structures, inventory, herds, apiary, events, obligations, notices,
   scheduled items, work orders, fields and leases — not `market.positions`.
   `assertAdvancedSystemsState` validates options positions
   (`invariants-advanced-systems.ts`, line 665) but not futures. The duplicate-id state
   above survived every dispatcher invariant check. (See F12.)

## Fix

- Add a persisted `nextFuturesPositionSequence` (like `workOrderIdSequence`) or derive
  the id from the highest existing suffix + 1; never from array length.
- Extend `assertUniqueIds` with `market.positions[].id`, and add a futures-position
  validator (positive finite quantity, non-negative integer margin, side in
  `long|short`, expiry day 1..365, non-negative year index, margin account equals the
  sum of position margins).
- Gate futures on `marketPriceUnit(crop, market.priceProfiles) === 'bu'`, or add an
  explicit contract multiplier and unit to `FuturesPosition`.
- Delete `lastMarkYearIndex`/`lastMarkDay`/`marginFloorCents` from persisted state or
  give them a reader.
