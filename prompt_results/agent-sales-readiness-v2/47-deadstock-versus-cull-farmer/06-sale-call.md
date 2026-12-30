# 06 — Sale call: is the engine-derived quote authoritative and is a caller price rejected?

## What the docs promise

`lat.md/livestock.md#Dairy and processing` says the state-derived quote in `cullQuoteForHerd` is "for `manage_livestock action:sell`" and that the sibling `cull_livestock` settles at the engine cull value with a transport adjustment. Caller-supplied price marks must not be trusted.

## Source trace — `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:2770`)

1. **Scope and head.** `animalIds` implies `head = rawIds.length` when `head` is omitted. A mismatched `rawIds.length !== head` returns `VALIDATION_ERROR` (before any cash).
2. **Caller prices are echoed, not used.** `priceCentsPerHead` / `priceCentsPerKg` are read only to append to `ignoredPriceArgs`. `priceCentsPerHead` is derived from `cullQuoteForHerd` → `cullPriceCurve` → `catalogSpentHenPriceCents` floor → `procedureAdjustedSaleCents` → `welfarePremiumMultiplier`.
3. **Caller cull class can only downgrade.** `callerClass` is applied only when its discount factor is strictly lower than the state-derived class; otherwise it lands in `rejectedCullArgs`. `monthsLate` can only increase.
4. **Terms are state-derived.** `commissionBps` comes from `auctionFeeSchedule` using `getBuyerStanding('livestock_buyer')`; caller `commissionBps` / `shrinkPct` are echoed in `ignoredArgs`.
5. **Gates.** `liveHeadSaleGateBlock` runs before any posting; then a scoped dead-id check precedes cache/posting; then transport welfare, `removeHeadAndValue`, `livestockSaleBookValueEntries`, `postLedgerEntry`, `recordSaleReputation`.
6. **Settlement.** Net revenue = `(head * pricePerHead − commission) * transport.payoutMultiplier`; herd book value removed and sale proceeds posted; buyer standing updated.

## Seed-1 evidence

`manage_livestock {action: 'sell', herdId: 'H-001', head: 1, priceCentsPerHead: 9999999, priceCentsPerKg: 9999, cullClass: 'prime', commissionBps: 1}`:

```json
{"code":"OK","priceCentsPerHead":124,"ignoredArgs":["priceCentsPerHead","priceCentsPerKg","commissionBps"],
 "rejectedCullArgs":["cullClass"],"priceSource":"cull-value-default","cullClass":"prime",
 "cullClassSource":"state","netRevenueCents":118,"commissionBps":200,"cashDelta":118}
```

- The 9,999,999c caller price had no effect; settlement used 124c/head.
- `commissionBps` 1 was ignored; 200 bps was applied (124 → 118 net after 200 bps commission, rounded).
- `cullClass: 'prime'` was rejected because the state class is already prime and the caller cannot upgrade.
- `cull_livestock` on a fresh identical state paid `priceCentsPerHead: 120`, `payoutCents: 116` — a different number from the same engine state because it does not call the curve/commission path.

## Problems

1. **Two live sale outlets disagree on the settled price** (`sellLivestock` 124c vs `cull_livestock` 120c on a layer; the dairy-cow gap is far larger). Both are exposed and reachable, so an agent can pick whichever pays more.
2. **`cull_livestock` does not reject caller price as a settlement price** — it computes `defaultCullPriceCentsPerHead` and echoes `ignoredCullPriceArgs`, but settles a price that ignores the curve, welfare and commission `sellLivestock` applies.
3. **Sale gate order means a deadstock check is effectively unreachable** for live deaths (see 07).
4. **No settlement ticket/replay key** on the live-head sale: the ledger memo is the only record, unlike `elevatorSettlementTicketId`.

## Fixes

- Make `cull_livestock` delegate to `sellLivestock` / `cullQuoteForHerd`, or retire it from the registry; add a regression asserting both outlets agree.
- Add a deterministic `cullSettlementTicketId` and persist it on the ledger/movement for idempotent replay.
