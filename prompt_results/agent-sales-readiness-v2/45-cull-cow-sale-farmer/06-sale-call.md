# 06 — Sale call

**Question.** Call `sellLivestock` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

**Answer.** Yes for `manage_livestock action:sell` — reachable, engine-priced, caller price and class upgrade refused. But the same registry exposes a second cull-sale tool (`cull_livestock`) that settles a different, uncurved price.

## What works

- **Exposure / routing.** `manage_livestock` is registered in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81, available when `state.livestock.length > 0`) and `sell` is wired in `src/farmbench/tools/livestock/registry-livestock.ts#LIVESTOCK_ACTION_HANDLERS` (`sell: sellLivestock`). `sellLivestock` is module-private, which is correct for a handler; the tool is the public surface.
- **Reachable via dispatcher (seed 1).** `invokeTool(session, 'manage_livestock', { action: 'sell', herdId: 'H-D1', head: 5, ... })` → `code: 'OK'`.
- **Engine price is authoritative.**
  - Caller `priceCentsPerHead: 1`, `priceCentsPerKg: 1`, `commissionBps: 500` → all echoed in `ignoredArgs`, not used.
  - `priceSource: 'cull-value-default'`, `priceCentsPerHead: 74368` (state class `dairy_cow`, multiplier 0.6, welfare 1.023).
  - Caller `cullClass: 'prime'` → `rejectedCullArgs: ['cullClass']`; only a *more discounted* class (or later `monthsLate`) is accepted, so a caller cannot inflate the price.
- **Commission from standing, not caller.** `commissionBps: 200` from `auctionFeeSchedule({ head, repeatSeller })` using `getBuyerStanding(state, 'livestock_buyer')`; caller `commissionBps` ignored.
- **Gate first.** `liveHeadSaleGateBlock` runs before any cash or head move (see 04).
- **Settlement is real.** `revenueCents: 371840`, `commissionCents: 7437`, `netRevenueCents: 262735`; cash delta on the ledger = +262,735; herd removed (`head: 0`, `valueCents: 0`); a `sale` movement is appended (`{ kind: 'sale', head: 5, ... }`).
- **`cull_livestock` also rejects caller price.** Seed-1 probe: `priceCentsPerHead: 1` echoed in `ignoredArgs`; pays `120¢/head` for a spent hen.

## What is broken or missing

- **Two public cull-sale outlets price the same herd differently (`F-01`, critical).**
  - `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts`, order 92) is registered via `animalCareToolEntries` in `src/farmbench/tools/registry.ts` (line ~201) and available whenever livestock exists.
  - On the same seed-1 high-SCC dairy cow (`avgWeightKg: 650`, `conditionScore: 2`): `cull_livestock` → 106,015¢/head (514,173 cash); `manage_livestock action:sell` → 65,072¢/head (309,287 net).
  - `cull_livestock` skips `cullPriceCurve`, `catalogSpentHenPriceCents`, `welfarePremiumMultiplier`, `procedureSaleMultiplier`, `auctionFeeSchedule` and `recordSaleReputation`. It is a strict superset of value at the agent's fingertips: the agent picks the uncurved outlet.
- **`cull_livestock` does not run the same bookkeeping.** No genetics `culled` records are written by `sellLivestock`, while `cull_livestock` appends one per head (`F-09`).
- **Tool description gives no field list.** `manage_livestock`'s description lists `sell` as a bare action with no `transportCondition`/`transportHours`/`animalIds`/`cullClass` hints, and the action has no per-branch schema (`invoke` only; fallback keys from `src/farmbench/tools/input-schema-fallbacks.ts`).
- **`get_cull_quote` names the wrong enabling tool** (`enablingTool: 'cull_livestock'`) rather than the outlet that honours its quote (`F-03`).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **works on `manage_livestock action:sell`; broken by the duplicate `cull_livestock` outlet**.
