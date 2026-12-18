# Stage 2 — Order placement (`place_limit_order`)

Question: does `place_limit_order` record intent only, with no cash at
placement (the named suspect seam)?

Design references: [[events-markets#Markets and prices]],
[[tools#Agent tools#Dispatcher sessions]],
[[state-model#Core and extensions]] (`scheduled` is core state).

## What works

- Placement is genuinely intent-only.
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (lines
  384–431) appends one `ScheduledItemState` and returns the same state plus
  the item; it posts no ledger entry and touches no inventory. It returns
  `status: 'resting'`, `fillSimulated: false`, `fillsAt: 'night_close'` and
  `cashEffectCents: 0` — honest about what happened.
- Ornamental (bunch) orders are refused at placement through the shared
  `bushelOnlyCropBlock`/`bushelOnlyLotBlock`
  (`src/farmbench/engine/market-sale-paths.ts`, lines 287–320), before any
  order exists.
- The tool is dry-run wrapped (`DRY_RUN_DOMAINS` includes `markets`,
  `src/farmbench/tools/registry.ts`), so an agent can preview without
  committing.

## What is broken or missing for an AI agent

1. **Duplicate scheduled ids (High, F01).** The order id is
   `SCHED-${state.scheduled.length + 1}` (`markets.ts`, line 410). Scheduled
   items are removed all season (limit fills/expiries at
   `market-system.ts:1827`, input deliveries at
   `engine/input-market.ts:1116`, obligations at
   `engine/finance/obligations-night.ts:550`, leases at
   `engine/lease-engine.ts:1136`, …), so the length is not a high-water mark.
   `src/farmbench/engine/state/invariants.ts` requires unique scheduled ids
   (lines 1398–1401). Probe P1: with one existing `SCHED-2`,
   `place_limit_order` allocated `SCHED-2` again and
   `assertStateInvariants` threw `state contains duplicate scheduled item IDs`.
   That throw runs at the Night close through
   `src/farmbench/engine/facade.ts#endPhase`, so the attempt dies as a
   harness error.
2. **Negative quantity becomes a whole-lot sale (Medium, F05).** `quantity` is
   read with `numberArg` (any finite number passes;
   `src/farmbench/tools/registry-types.ts#numberArg`, lines 405–412) and is
   stored only when `> 0` (line 417). Probe P4: `quantity: -5` was accepted
   with no quantity stored, and the Night pass then sold the entire 1,000 bu
   lot because `item.quantity ?? lot.quantity` falls back to the lot size
   (`market-system.ts`, line 1752).
3. **Default expiry is today (Medium, F06).** `dueDay` defaults to
   `state.clock.day` (line 411) and `dueYearIndex` is never written. Probe P5:
   with no `expiresDay` the order expired at the same Night close. Because the
   year is not stamped, an order with `expiresDay: 30` placed in year 0 is
   re-interpreted as due on day 30 of year 1 rather than expiring at the end
   of year 0 (`market-system.ts`, lines 1739–1742).
4. **No lot/product validation; first-lot fallback (Medium, F07).** An unknown
   `inventoryLotId` is accepted, and an order with neither product nor lot is
   saved with no attribution; at Night the engine falls back to
   `saleable[0]` (`market-system.ts`, lines 1721–1730), i.e. the first
   saleable lot in inventory order, which can be an unrelated crop.
5. **Zero or negative limit prices are accepted.** `priceCents` defaults to 0
   (line 413); `canFill` requires `limitCents > 0` (`market-system.ts`, line
   1764), so such an order can only expire. It should be a validation error.
6. **No cancel path** (see stage 1, F02) and no `dueYearIndex` on the item.

## Probe evidence

P1 (fixed seed 1):

```
seed=1 opening scheduled items: 0
place_limit_order: OK allocated id = SCHED-2
invariants: THROW -> state contains duplicate scheduled item IDs
```

P4/P5 (fixed seed 1):

```
placed quantity=-5 -> OK null
Night filled: Limit order SCHED-1 filled 1000 corn at the authoritative spot quote 400c (limit 1c)
lot remaining: removed
no expiresDay -> dueDay: 1 clock day: 1
same-night expiry notice: Limit order SCHED-1 expired unfilled at the morning close
```

## How to fix

- `src/farmbench/tools/registry/markets.ts` `place_limit_order`: allocate
  from a persisted high-water sequence (`src/farmbench/core/ids.ts#uniquePrefixedId`
  or `nextSequenceAfter`) or the highest existing `SCHED-` suffix, never the
  array length.
- Reject `quantity <= 0` and `priceCents <= 0` with `VALIDATION_ERROR`
  (field + reason), and require `productId`/`inventoryLotId` to resolve, with
  `get_inventory` as the enabling tool.
- Require `expiresDay` (or default to a multi-day horizon) and stamp
  `dueYearIndex: state.clock.yearIndex`.
- Register a cancel action (F02).
