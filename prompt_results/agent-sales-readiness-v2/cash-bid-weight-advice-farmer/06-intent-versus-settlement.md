# Stage 6 — Intent versus settlement

> Does `markets.ts#place_limit_order` only record intent with no cash, and is
> there a live executor that actually settles?

**Answer: yes and yes.** Placement is pure intent (`cashEffectCents: 0`, one
scheduled row) and `settleLimitOrdersNight` is a real Night executor that sells
inventory and posts cash and buyer standing at the engine quote. The defects are
in how the intent row is identified, resolved and retired.

## What the design docs claim

- `lat.md/events-markets.md#Markets and risks`: "futures expiry, limit fills,
  contract settlement, and storage shrink are night-only work in
  `src/farmbench/engine/market-system.ts#createMarketSystem`" and "Resting
  orders use the same convention: `settleLimitOrdersNight` keys fill, rejection
  and expiry notices by the order id."
- `lat.md/events-markets.md#Markets and prices`: `sellSpotLot` settles a
  caller-supplied price at the authoritative grade-adjusted quote unless the
  caller marks it engine-derived.
- `lat.md/finance.md#Ledger`: an unbalanced posting is rejected; settlement must be balanced.

## What the code actually does

Placement — `src/farmbench/tools/registry/markets.ts#place_limit_order`
(lines 378–433):

```ts
const item = {
  id: `SCHED-${state.scheduled.length + 1}`,          // line 410
  dueDay: numberArg(input, 'expiresDay', state.clock.day), // line 411, no dueYearIndex
  kind: 'limit_order',
  amountCents: numberArg(input, 'priceCents', 0),       // line 413
  ...(parkedProductId === undefined ? {} : { productId: parkedProductId }),
  ...(parkedQuantity > 0 ? { quantity: parkedQuantity } : {}),
  ...(parkedLotId === undefined ? {} : { inventoryLotId: parkedLotId }),
};
return { state: { ...state, scheduled: [...state.scheduled, item] }, code: 'OK',
         data: { ...item, status: 'resting', fillSimulated: false,
                 fillsAt: 'night_close', cashEffectCents: 0 } };
```

No cash, inventory or standing moves, and there are no required arguments
(`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` has no entry for this
tool).

Settlement — `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
(lines 1681–1832), called once from `createMarketSystem`'s Night branch (line
556):

1. ornamental crop orders are rejected with `NOTICE-LIMIT-REJECTED-<id>`;
2. lot choice (lines 1721–1730): named `inventoryLotId` if saleable → else a lot
   of `productId` → else `saleable[0]` when `productId` is absent;
3. `limitCents` is only a crossing threshold; the executed price is
   `spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator).priceCentsPerUnit`
   (lines 1731–1738);
4. `fillQuantity = min(unreserved lot quantity, item.quantity ?? lot.quantity)`
   (lines 1743–1753);
5. shared gates in `limitOrderFillHandling` (lines 1495–1673);
6. on fill: `sellSpotLot(..., quoteCents, ..., priceIsStateDerived: true)`, a
   `NOTICE-LIMIT-FILLED-<id>` notice, and `recordBuyerSale(next, 'elevator',
   revenue)` (lines 1784–1811);
7. the row is removed on fill or due (lines 1824–1829).

## Live-caller chain

```
place_limit_order (tools/registry/markets.ts:378)
  -> state.scheduled append only (cashEffectCents 0)
Night tick: createStandardSystems (engine/systems.ts:196)
  -> createMarketSystem (engine/market-system.ts:433)
  -> Night branch (549-558) -> settleLimitOrdersNight (556 -> 1681)
       -> spotQuoteForLot -> sellSpotLot (engine/markets.ts:932)
            -> ledger cash + crop_sales, inventory consume
       -> recordBuyerSale (engine/buyer-standing.ts:243)
```

`grep` finds no other caller of `settleLimitOrdersNight`.

## Fixed-seed probes (`--seed 1`)

Session with an injected 1,000 bu corn lot (book 400 c/bu, market 460 c/bu):

```
place A {lot, quantity:10, priceCents:1, expiresDay:1}      -> OK SCHED-1
place B {lot, priceCents:999999, expiresDay:100}            -> OK SCHED-2
settleLimitOrdersNight(state, clock)
  cashDelta 4000
  limitNotices ["LIMIT_ORDER_FILLED:NOTICE-LIMIT-FILLED-SCHED-1"]
  restingAfter ["SCHED-2:999999:whole"]                     # no quantity -> whole lot
  parkedOrders [{id:"SCHED-2", quantity:0, engineQuoteCents:460, crossing:false}]
place C on the settled state {quantity:5, priceCents:1, expiresDay:50}
  -> VALIDATION_ERROR {"reason":"INVARIANT_VIOLATION",
                       "message":"state contains duplicate scheduled item IDs"}
```

Observation versus execution (limit 450, lot quote 400, market 460):

```
place_limit_order {quantity:10, priceCents:450, expiresDay:100} -> OK SCHED-1
buildSalesObservationSlices
  -> [{id:'SCHED-1', quantity:10, limitCents:450, engineQuoteCents:460, crossing:true}]
settleLimitOrdersNight(...)
  -> scheduled still ['SCHED-1']; no LIMIT notice          # quote 400 < 450
```

Inconsistent ids on a resting row:

```
{id:'SCHED-MISMATCH', amountCents:1, productId:'soybean', inventoryLotId:'L-PROBE-CORN', quantity:10}
settleLimitOrdersNight(...) -> THREW RangeError: insufficient soybean inventory
```

## What works

- Placement is honest intent: no cash effect, explicit `fillsAt: 'night_close'`.
- The executor is real and live: engine quote (not the limit), balanced ledger,
  inventory consumption, notice, and buyer-standing update.
- Structural gates are shared with the daytime outlets (lien, identity,
  finished-good, hold/quarantine, moisture, byproduct).
- Caller `priceCents` is only the crossing threshold; the executed price is
  `spotQuoteForLot`.

## What is broken or missing for an AI agent

1. **Length-derived ids collide** (`F-LIMIT-1`, high). `SCHED-${length+1}`
   reuses an id after any removal. `state.scheduled` ids must be unique
   (`engine/state/invariants.ts#assertStateInvariants`, lines 1398–1401), and
   `runner/dispatcher.ts#invokeToolCore` validates after every mutation
   (lines 1618–1639), so the next placement is rejected with
   `INVARIANT_VIOLATION` (probe above). If a duplicate ever reaches Night, the
   `filter(entry => entry.id !== item.id)` at line 1827 removes both rows, and
   the captured `resting` loop can still execute the second one.
2. **Named-lot fallback sells an unnamed lot** (`F-LIMIT-2`, high). A typo or a
   non-saleable named lot falls through to a product match or `saleable[0]`
   (lines 1721–1730), unlike `sell_spot`, which refuses a missing named lot
   (`markets-tool-sell-spot.ts`, lines 418–427).
3. **Under-specified order sells a whole lot** (`F-LIMIT-3`, high).
   `place_limit_order {}` or `{priceCents: 1}` is accepted (no required args),
   resolves to `saleable[0]`, and `item.quantity ?? lot.quantity` sells the whole
   lot (probe: `SCHED-2:...:whole`).
4. **Inconsistent product/lot throws out of the Night tick** (`F-LIMIT-4`,
   high). `productId` and `inventoryLotId` are never cross-validated; the row
   wins by lot id but `sellSpotLot` is called with the other crop, throwing a
   `RangeError` (probe above). `classifyToolError` (`tools/tool-codes.ts:1017`)
   turns an unexpected `RangeError` into a harness fault.
5. **Partial fills are deleted** (`F-LIMIT-5`, medium). `fillQuantity` is capped
   by available inventory, but the row is removed whenever `canFill`
   (lines 1824–1829), so an unfilled remainder never rests.
6. **No year anchor for expiry** (`F-LIMIT-6`, medium). `dueYearIndex` is never
   stamped; at Night the due check uses `item.dueYearIndex ?? clock.yearIndex`
   (lines 1739–1742). An order placed day 350 with `expiresDay: 30` expires that
   same Night instead of resting into next year.
7. **No cancel or amend path** (`F-LIMIT-7`, medium). `grep` finds no tool that
   removes a `limit_order` row; the only writers are placement and the Night
   sweep. An agent that wants to change an order can only add another one.
8. **The observation's crossing badge disagrees with the fill** (`F-LIMIT-10`,
   medium). `observe-views.ts` computes `engineQuoteCents` from `marketPrice`
   and shows `quantity: item.quantity ?? 0`, while the executor uses
   `spotQuoteForLot` and `item.quantity ?? lot.quantity`. Seed-1 probe: limit
   450, lot quote 400, market 460 → observation `crossing: true`, Night sweep
   did not fill and kept the order; an order without quantity shows 0 but would
   sell the whole lot.
9. **Non-bushel orders are accepted but can never fill** (`F-LIMIT-8`, low).
   Placement only blocks flower lots (`market-sale-paths.ts#bushelOnlyLotBlock`,
   lines 287–308); the Night sweep keeps only `unit === 'bu'` rows (lines
   1714–1720), so a hay/kg order silently expires.
10. **Fill notice can overstate payment** (`F-LIMIT-9`, low). It reports
   `fillQuantity` at `quoteCents`, while the ledger pays `paidQuantityBu` after
   drying/shrink (lines 1801–1809).

## Fix

- Allocate ids from a persisted high-water mark (the apiary
  `allocateColonyId`/`apiaryColonyHighWater` pattern in
  `engine/apiary-gates.ts:63` is a model), never from array length.
- Require at least one of `inventoryLotId`/`productId`, a positive `quantity`
  and a positive `priceCents`; refuse a named lot that is not saleable instead
  of falling back; never use `saleable[0]` for an unnamed order.
- Cross-validate `productId` against `inventoryLotId` at placement, and stamp
  `dueYearIndex` there (or roll a past `expiresDay` into next year).
- On a partial fill, write the remaining quantity back to the row.
- Add `cancel_limit_order` (and an amend path) keyed by order id.
- Reject non-bushel lots at placement (or route them to a supported outlet).
- Report `paidQuantity` and net cents in the fill notice.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Placement is intent-only | `tools/registry/markets.ts` 409–430 (`cashEffectCents: 0`) | source-verified |
| Executor is wired | `engine/market-system.ts` 556 and 1681; `engine/systems.ts` 196 | source-verified |
| Fill posts cash and standing | `market-system.ts` 1784–1811; `engine/markets.ts#sellSpotLot` 932; `engine/buyer-standing.ts` 243 | source-verified |
| Id uniqueness invariant | `engine/state/invariants.ts` 1398–1401; `runner/dispatcher.ts` 1618–1639 | source-verified |
| Id reuse blocks placement | seed-1 probe → `INVARIANT_VIOLATION` | runtime-probed |
| Whole-lot fallback | seed-1 probe → `restingAfter SCHED-2:...:whole`; code 1743–1753 | runtime-probed |
| Mismatched ids throw | seed-1 probe → `RangeError: insufficient soybean inventory` | runtime-probed |
| No cancel tool | `grep "kind === 'limit_order'"` → only placement, observation, Night sweep | source-verified |
