# Stage 2 - Tool

Is `manageLivestockDepth` action=auction exposed and routed by the dispatcher?

## What works

- `manage_livestock` is a registered tool (`src/farmbench/tools/livestock/livestock.ts:92`)
  whose handler falls through to `manageLivestockDepth`
  (`src/farmbench/tools/livestock/registry-livestock.ts:416-419`).
- The auction branch (`registry-livestock-depth.ts:268-470`) validates head,
  inventory, the shared sale gate (standstill, quarantine, certificate,
  withdrawal), cull-product lot holds, transport condition and hours.
- On a sale it removes head and value, appends a sale movement with the buyer id
  (`:437-460`), posts the net proceeds to cash and livestock sales with the book
  value entries (`:461-480`), and returns the full settlement breakdown
  (`:482-510`).
- Caller price-like arguments (`reserveCentsPerHead`, `commissionBps`,
  `yardageCentsPerHead`, `shrinkPct`, `bidSpreadFraction`) are echoed as
  `ignoredArgs` (`:371-380`, `:500-503`).

## What is broken or missing

- **Not in the tool description** (see `01-orientation.md`), so reachability
  depends on the agent guessing the action string.
- **No `enablingTool` on `AUCTION_UNSOLD`** (`registry-livestock-depth.ts:431-435`).
- **No buyer standing or reputation update**: the sale appends a movement with
  `counterpartyId` (`:445`) but never calls `recordBuyerSale`, so the auction
  buyer's standing is not moved even though a real sale happened.
- **Head is removed with status `sold` before the ledger posting**; if the
  ledger throws (e.g. unsafe amounts) the head is already gone in the local
  value, though the function returns no state on throw. Low risk but not atomic.

## How to fix

1. Document the action in the tool description and schema.
2. Add `enablingTool: 'get_auction_quote'` to `AUCTION_UNSOLD`.
3. Record the auction sale in the counterparty reputation authority.
4. Compute the ledger before mutating herd state, or wrap in a transaction.
