# Stage 6 - Settlement

Milk sales, revenue, and the realized cost of dumps.

## What works

- Sale pricing settles from catalog-derived components and the settled lot's frozen quality, with SCC adjustment
  (`registry-livestock-sales.ts:1160-1200`).
- The sale gate applies the dump share: revenue is multiplied by
  `(1 - dumpShare)` and a full dump refuses the sale
  (`registry-livestock-sales.ts:1269-1279`).
- A full dump posts a real ledger entry (`losses` debit, `livestock_sales`
  credit) valued from held units (`livestock-tick.ts:632-659`,
  `dairy-operations.ts#dumpedMilkLossCents`).
- Alternate outlets (donation, feed diversion, insurance, salvage, collateral)
  consume the same lot gate (`MILK_ALTERNATE_OUTLETS`,
  `dairy-operations.ts:848-860`).

## What is broken or missing

1. **The night-emergency cooler path fabricates and multiplies the loss.**
   `resolve_night_emergency(kind: 'cooler_failure')` calls
   `resolveNightEmergency` with no `loss`, so `productLostUnits` defaults to
   `1` (`labour-management.ts:291-295`). The handler then loops over **every**
   dairy herd, posts `dumpedMilkLossCents({ productUnits: 1 })` for each, and
   zeroes every dairy herd's `productUnits` (`labour.ts:1790-1827`) - the real
   held milk is destroyed but only 1 unit per herd is valued, and the same
   placeholder is charged N times for N herds. The `herdId` argument is
   ignored on this path. Severity: High.
2. **The same milk loss can be posted twice.** The Night tank dump
   (`livestock-tick.ts:632-659`) and the emergency path have no shared
   once-key, so a herd-day can be charged in both. Severity: Medium.
3. **The partial-dump discount is recoverable.** Because the discount is
   evaluated at sale time from the current temperature, warming and later
   cooling leaves no realized loss (`registry-livestock-sales.ts:1269-1279`).
   Severity: Medium (same root as stage 3).

## Fixes

- Pass the real held units (per herd) into `resolveNightEmergency`, honour
  `herdId` (or settle each herd's own units), and use one once-key
  `bulk-milk-dump:<herd>:<year>:<day>` shared with the Night tank dump.
- Write down units at dump time so the discount cannot be recovered later.
