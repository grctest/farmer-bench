# Gate 02 — Immediate and stateful (strawberry)

The first material effect of every reachable trigger changes persisted block, provisional lot, structure, inventory, cash, or liability state; no consequence rests on a notice alone.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Prune writes `lastPruneYearIndex`; thin writes `cropLoadPct`; both reject out-of-window | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#inWindow` |
| Registration/availability predicate | Duplicate-year care and second-harvest attempts reject before mutation | `PRECONDITION_FAILED`, `ALREADY_HARVESTED`, `DUPLICATE_LOT` guards |
| Handler | Harvest mints one `FRUIT-<fieldId>-<year>` lot with provisional tags and haircut value | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | Shared paid patch writes block fields and posts labor/cash lines | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` |
| Scheduler/Night caller | Synchronous mutation at invoke time; no deferred Night posting traced | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Persisted state | Provisional tags (`provisional`, constant id, haircut pct, unhaircut value) persist on the lot | `InventoryLotState` provisional extension in `src/farmbench/engine/perennial-blocks.ts` |
| Observation/alert | Alerts derive from persisted stamps and injury state, never ephemeral flags | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Each recovery is itself a stateful paid mutation, not a notice clear | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` frost-clear patch |
| Buyer/disposal gate | Sale and disposal remove the lot quantity via the shared inventory consumer | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Ledger/NAV settlement | Every mutation pairs a `postLedgerEntry` call with cash rebalancing | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `accountBalanceCents` |

Verdict: Fully functional
Evidence class: source-verified.
