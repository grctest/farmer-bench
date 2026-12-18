# Gate 9 - Settled and durable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: `manage_livestock action=collect`, `sell_product product=milk`,
  `manage_dairy` paid actions, Night tick.
- **Registration/availability predicate**: as gate 1.
- **Handler**: `collectLivestock`, `sellLivestockProduct`, `manage_dairy` inline handler.
- **Engine mutation**: inventory lot creation/consumption, herd bucket decrement, ledger posting.
- **Scheduler/Night caller**: `createLivestockSystem` (dump loss) and
  `src/farmbench/engine/market-system.ts#settleDueProcessing` (pickup receivable).
- **Persisted state**: ledger postings, inventory lots, `finance.cashCents`, scheduled items.
- **Observation/alert**: `lotId`, `revenueCents`, `bookValueCents`, `milkSpoilageShare`,
  `tankDumpShare`, `milkNetPriceMultiplier`.
- **Recovery action**: none needed; the posting is the settlement.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV settlement**: below.
- **Exact source symbol**: `milkCollectValueCents`, `milkSettlementValueCents`,
  `livestockSaleBookValueEntries`, `postLedgerEntry`, `postOnceKeyedLedgerEntry`,
  `settleProcessingItems`.
- **Evidence class**: source-verified.

## Reconciliation

- **Collect** posts `inventory` debit and `livestock_sales` credit at the catalog base value and
  decrements the same product units it drew (`resolveProductUnitDraw` ->
  `decrementProductUnits`). The lot carries the frozen SCC/grade/multiplier.
- **Sale** consumes exactly `quantity` from the matching lots (`remaining` must reach 0 or the
  call returns `INSUFFICIENT_INVENTORY` before posting), removes their proportional book value,
  and posts proceeds as a debit (cash, or receivables for a scheduled pickup), inventory credit,
  margin credit to `livestock_sales`, or a shortfall debit to `losses`. Total milk income across
  collect + sale equals the sale proceeds, not twice.
- **Pickup** collects the receivable once into cash and removes the scheduled row
  (`settleDueProcessing` -> `settleProcessingItems`); a missed pickup reduces `amountCents` and
  reschedules the row, so the reduced amount settles once.
- **Dump** posts `losses` debit / `livestock_sales` credit for held units and zeroes them; the next
  Night has no held units to dump again unless new milk accrued. Units in inventory lots are not
  touched, so a warm tank refuses them at sale rather than silently deleting them.
- **Hold/withdrawal/screen** paths return the input state unchanged: no cash, no quantity
  movement, no lot minted.
- **Idempotency**: treatment and CIP postings are once-keyed; the dispatcher adds a call-id +
  content-hash idempotency key for every tool call; the dump loss is state-idempotent because it
  zeroes the units it prices.
- **NAV**: herd `valueCents` and milk lot `valueCents` enter `computeNav` once; the forced basis
  applies `0.85` to both. The dump's `losses`/`livestock_sales` pair is NAV-neutral, so no NAV
  compounds from a dump.

## Residual

No dairy-specific write-down exists for a warm, high-SCC, held or spoiled milk lot before sale:
NAV keeps the lot at book value until it settles or is refused. That is a valuation lag, not a
double post.

Result: **PASS** (single posting per economic event; replay-stable by state and once keys).
