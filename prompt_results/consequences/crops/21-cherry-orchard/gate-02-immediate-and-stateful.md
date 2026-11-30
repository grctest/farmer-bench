# Gate 02 — Immediate and stateful (cherry)

The first material effect of every reachable trigger changes persisted block, structure, inventory, cash, or liability state; no consequence rests on a notice alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Prune inside days 355-65 writes `lastPruneYearIndex`; thin inside 105-165 writes `cropLoadPct` | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Registration/availability predicate | Out-of-window and duplicate-year care reject before mutation | `src/farmbench/engine/perennial-blocks.ts#inWindow`, `PRECONDITION_FAILED` guards |
| Handler | Harvest mints one `FRUIT-<fieldId>-<year>` lot with grade and value; juvenile harvest rejects `NOT_BEARING` | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | Shared paid patch writes block fields and posts labor/cash lines | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` |
| Scheduler/Night caller | Synchronous mutation at invoke time; no deferred Night posting traced | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Persisted state | Crop load, stamps, yield history, injury stamp, structure condition/resale, lots | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` consumed fields |
| Observation/alert | Alerts derive from the same persisted stamps, never from ephemeral flags | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Each recovery is itself a stateful paid mutation, not a notice clear | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` frost-clear patch |
| Buyer/disposal gate | Sale removes the lot quantity; disposal removes the lot at a cash cost | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Ledger/NAV settlement | Every mutation pairs a `postLedgerEntry` call with cash rebalancing | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `accountBalanceCents` |

Verdict: Fully functional
Evidence class: source-verified.
