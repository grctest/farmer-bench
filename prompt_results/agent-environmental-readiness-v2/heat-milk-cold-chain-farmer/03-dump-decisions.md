# Stage 3 - Dump decisions

`tankDumpNotice`, forced dumps, and whether a dump actually removes saleable
milk.

## What works

- `tankDumpNotice` (`dairy-operations.ts:700-720`) is quiet unless it is a
  dairy herd at Night with held units, and raises `WARM_TANK` for a warm tank
  without the failure event or `COOLER_FAILURE` during it. The notice is posted
  in the tick (`livestock-tick.ts:613-630`) and mirrored in the observation
  alerts (`observe-alerts.ts:1742-1758`).
- A **full** dump (`dumpShare >= 1`) is settled: new production is zero
  (`livestock-tick-helpers.ts:510`), the held units are valued and posted as a
  loss (`livestock-tick.ts:632-659`), and `productUnits` is zeroed at finalize
  (`livestock-tick.ts:1781`).

## What is broken or missing

1. **A partial dump removes nothing held.** For `0 < dumpShare < 1` only new
   production is throttled (`(1 - tankDumpShareValue)` in
   `livestock-tick-helpers.ts:526`); held units stay whole. The sale then
   discounts by the *then-current* dump share
   (`registry-livestock-sales.ts:1269-1279`), so if the tank cools before the
   sale the "dumped" share is recovered at full price. The notice text "milk
   partly dumped" overstates what happened. Severity: Medium.
2. **The dump notice reads pre-settlement units.** `livestock-tick.ts:613-621`
   builds the notice from `updated.productUnits` before the final herd zeroes it
   at `livestock-tick.ts:1781`. Severity: Low.
3. **Two dump paths can double-post.** The Night tank dump
   (`livestock-tick.ts:632-659`) and the night-emergency cooler path
   (`labour.ts:1790-1827`) both post a dumped-milk loss and zero units with no
   shared once-key. The emergency path is worse than double-posting: it values
   a placeholder `1` unit (`labour-management.ts:291-295`, called without a
   `loss`) for *every* dairy herd and zeroes each herd's entire held milk. See
   stage 6 and MC-10. Severity: High.

## Fixes

- At Night, reduce `productUnits` by `dumpShare` and write down the
  corresponding value under a once-key `bulk-milk-dump:<herd>:<year>:<day>`;
  keep the full-dump zeroing as the `dumpShare = 1` case of the same code.
- Build the notice from the finalized herd.
- One settlement owner for both dump paths; the emergency path must pass the
  real held units and honour `herdId` instead of looping all dairy herds.
