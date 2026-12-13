# Gate 9 - Settled and durable

Capital, fingerling/feed, care, disposal, sale, liabilities and NAV must post once
and survive snapshots, replay and year rollover.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish` |
| Registration/availability predicate | As in gate 1 |
| Handler | The pond actions above |
| Engine mutation | Ledger postings only; pond/inventory mutations as in gate 2 |
| Scheduler/Night caller | `advanceAquacultureNight` (mortality disposal)
| Persisted state | `ledger`, `finance.cashCents`, ponds, inventory |
| Observation/alert | Notices |
| Recovery action | None after posting |
| Buyer/disposal gate | Lien guard at sale |
| Ledger/NAV settlement | build: `equipment` debit/cash credit; stock: `livestock` debit; care/aerate/treat/repair: expense debits; mortality: `losses`; harvest: **no ledger**; sale: `cash` debit/`livestock_sales` credit |
| Exact source symbol | `animal-enterprises.ts#buildFishPond` (:1166-1169), `#stockFishPond` (:1242-1245), `#harvestFishPond` (:1359-1379), `#sellFish` (:1629-1636) |
| Evidence class | source-verified |

## Assessment

**Partial.** Every posting is a single balanced entry and replay-safe. The cycle does not close its books: the stocking basis parked on `livestock` is never relieved at mortality, harvest or sale (NEW-01); harvest mints inventory value with no posting at all; and the pond capital is posted to `equipment` while its NAV basis lives in the `structures` bucket (FISH-N2). NAV therefore steps up by the full lot value at harvest while the cost stays on an account NAV ignores.
