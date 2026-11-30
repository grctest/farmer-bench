# Gate 01 — Triggerable and reachable (cherry)

Every omission, late care, overload, skipped harvest, and removal is reachable through public perennial tools; frost/winter injury exposure has no reachable writer.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `establish_perennial_block` with field/crop/training-system args; rejects unknown product | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Tools registered at orders 147-150.85; owner-hour cap gates establish/prune/thin/harvest/remove | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate` with `OWNER_HOURS_EXCEEDED` and `end_day` recovery |
| Handler | Prune, thin, harvest, sell, advisory-yield, and remove handlers invoke engine functions | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` prune/thin/harvest/sell/remove entries |
| Engine mutation | Windowed paid prune/thin, bearing-gated harvest, book-value sale, resale-basis removal | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#removeBlock` |
| Scheduler/Night caller | No Night/scheduler writer for care or injury found in searched paths; work is synchronous tools plus alerts | No caller found; gap recorded as F-CH-01 |
| Persisted state | Block, stamps, crop load, yield history with skipped markers, lots, structures, ledger | `src/farmbench/engine/perennial-blocks.ts#establishBlock` block shape and `PERENNIAL-<fieldId>` asset |
| Observation/alert | Prune/thin/frost/harvest alerts with windows and enabling tools; horizon warning pre-commitment | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `get_perennial_status` payback flag |
| Recovery action | Prune clears injury, thin resets load, harvest/sell/remove exit the lot and the block | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` recovery patch |
| Buyer/disposal gate | Refused grades cannot sell; paid disposal clears; lien and invalid-sale guards hold | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot`, `#lienSaleGuard` |
| Ledger/NAV settlement | Establishment, care, sale, disposal, and removal post balanced lines; NAV carries the structure | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional
Evidence class: source-verified; winter-injury trigger gap is source-verified absent-caller.
