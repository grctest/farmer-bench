# Stage 5 - Sale execution

`sellLivestockProduct`, real inventory mutation and revenue settlement.

## What works

- `sell_product` (the `sellLivestockProduct` handler,
  `registry-livestock-sales.ts:1300-1580`) is a real settlement: it validates
  the catalog product, consumes exact inventory quantity (refusing
  `INSUFFICIENT_INVENTORY` on a shortfall, `1330-1350`), applies engine-derived
  pricing and discounts, removes live head only for a matching cull product
  with a scheduled pickup, posts a balanced ledger entry, and writes the
  herd/inventory/scheduled state back.
- Caller prices and quality attestations are refused or echoed
  (`registry-livestock-sales.ts:480-530`).
- A processor-channel sale books a scheduled pickup receivable and returns
  `scheduledId`, `pickupDay` and the heading (`1650-1665`).
- The tool is registered in the livestock sales group and its arguments are in
  the fallback schema (`lat.md/tool-catalog.md#Provider schema surface`).

## What is broken or missing

1. **`weight` is schema-admitted but silently ignored.** The fallback key set
   includes `weight` (`input-schema-fallbacks.ts:880, 1590`), but the handler
   neither reads it nor lists it in `ignoredCallerArgs`
   (`registry-livestock-sales.ts:488-518`), so a native caller cannot tell
   whether it mattered. Severity: Low.
2. **No reschedule/cancel of the booked pickup** (stage 3).
3. **The direct-cash path and the pickup path settle differently.** With no
   processor channel the entry debits cash; with a pickup it debits receivables
   at full revenue (`registry-livestock-sales.ts:1498-1510`), and only the
   latter can be discounted - so the same animal can be sold at different
   realized prices depending on channel, without a published comparison.

## Fixes

- Add `weight` (and other admitted-but-unread aliases) to `ignoredCallerArgs`,
  or remove them from this tool's fallback pool.
- Add the reschedule action.
- Publish the expected net for both channels in the sale response before
  confirmation.
