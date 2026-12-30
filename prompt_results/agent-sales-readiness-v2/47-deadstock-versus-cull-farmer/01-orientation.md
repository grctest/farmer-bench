# 01 — Orientation: does `buildObservation` surface deadstock, deadlines and cull candidates distinctly?

## What the docs promise

`lat.md/environmental-systems.md#Waste handling` states that "dead stock gets a severity-scaled `deadStockDeadlineHours`" and that Night notices for missed duties carry an `enablingTool`. `lat.md/livestock.md#Herds` distinguishes live head, sale, and mortality write-offs. The prompt expects the agent to see deadstock, its disposal deadline, and a live cull candidate as separate surfaces before acting.

## What the code does

- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1574`) builds two dedicated slices:
  - `culls` (lines 2298–2331) from `cullClassForHerd`, with `cullClass`, `monthsLate`, `reason`, `readQuoteCentsPerHead`, `priceMultiplier`, `enablingTool: 'manage_livestock action:sell'`.
  - `disposal` (lines 2335–2378) from death movements plus `deadStockConditionSeverity` / `deadStockDeadlineHours`, with `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath`, `hoursRemaining`, `overdue`, `warningBand`, `enablingTool: 'manage_livestock'`.
- `boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts:164`) applies a 900-char budget and prunes according to `SALES_SLICE_PRUNE_ORDER` (lines 119–137). **Both `disposal` (position 14) and `culls` (position 15) are in the prune order and neither is in `SALES_SLICE_FLOOR` (lines 153–161).**
- Separately, `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:315` `herdStatus`) publishes `disposalCompoundingPreview` per herd and `care` (`careStatus`), but no `cullClass` / `cullQuoteCentsPerHead` and no per-carcass deadline.
- `predationAlerts` (`src/farmbench/engine/predation.ts:1091`) emits a deadstock alert, but it skips every herd without a predation seam (`if (current === undefined) continue`).
- `profit-opportunities.ts` `sell_cull` (line 393) targets `send_to_processing` with `requires: '... a processor slot'`; nothing points at `manage_livestock action:sell` and no opportunity names disposal.

## Seed-1 evidence

- After the day-1 night tick: death movement `MV-H-001-1` (3 head, day 1), `head` 57, `uncollectedCarcassCount = 1`, dead rows in `herd.individuals` = 0.
- `get_observation` sales keys: `saleableLots, gradeDiscountLadder, assetSales, elevator`. No `disposal`, no `culls`.
- `get_observation` alerts with "carcass": `[]`.
- After `manage_predation action=register`: alert appears — `"1 undisposed carcass(es) on H-001; 9h remaining of 33h dead-stock deadline"`, `requires: 'manage_predation action=dispose'`, `deadlineHoursRemaining: 9`.
- Unbounded slices (12,262 chars) do carry `disposal`; with a high-SCC dairy cow, unbounded `culls` carries `{"cullClass":"dairy_cow","readQuoteCentsPerHead":63609,"priceMultiplier":0.6,"enablingTool":"manage_livestock action:sell"}`.
- `get_herd_status` for H-001 returns `disposalCompoundingPreview` (`code: DISPOSAL_ROUTINE`), giving some deadline signal only through `get_herd_status`.

## Problems

1. **Deadstock and cull candidates are invisible in `get_observation`** while the sales budget is tight — the exact moments the prompt asks about (deadline, overdue flag, cull candidate) are the first slices pruned.
2. **The disposal slice's `enablingTool` is wrong.** `manage_livestock` has no `dispose` action (`manage_livestock action=dispose` → `VALIDATION_ERROR`); the real tool is `husbandry_task task:dispose`.
3. **Carcass visibility is gated behind an unrelated opt-in.** The opening flock has no predation seam, so no alert and no overdue notice fires until `manage_predation action=register` is called.
4. **`get_cull_quote` does not read state.** Seed-1 high-SCC dairy cow: `get_cull_quote` returns `price 111840`, `cullClass: 'prime'`, `enablingTool: 'cull_livestock'`, while the observation `culls` slice says `dairy_cow` 63,609.
5. **`sell_cull` opportunity is mis-targeted** at `send_to_processing`.

## Fixes

- Add `disposal` and `culls` to `SALES_SLICE_FLOOR` in `src/farmbench/engine/observe-views-slices.ts`, or move a compact `cullClass` / `cullQuoteCentsPerHead` / `disposalDeadlineHours` onto each herd row in `herdDetailView`.
- Change the disposal slice's `enablingTool` to `'husbandry_task action:dispose'`.
- Emit `predationAlerts` deadstock entries for any herd with `uncollectedCarcassCount > 0`, independent of `herd.predation`.
- Point `sell_cull` in `profit-opportunities.ts` at `manage_livestock` with `requires: 'a cull-class herd'` and `enablingTool: 'manage_livestock action:sell'`.
- Make `get_cull_quote` call `cullQuoteForHerd(state, herd)` instead of re-deriving from caller args.
