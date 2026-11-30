# Gate 02 — Immediate and stateful (Cherry orchard (`cherry`))

Gate 2 passes only when the first material effect changes persisted block care stamps, crop load, yield history, inventory, structure condition or resale, cash, or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Prune, thin, and harvest mutate the block on first application | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries |
| Registration/availability predicate | Capacity gate charges 4, 2, 2, 3, and 2 owner hours for establish, prune, thin, harvest, and remove | src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours; src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS |
| Handler | Shared paid ledger posting and block patch | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Engine mutation | Care stamps, crop load, yield history, inventory lot, structure condition | src/farmbench/engine/perennial-blocks.ts#pruneBlock; src/farmbench/engine/perennial-blocks.ts#thinFruit; src/farmbench/engine/perennial-blocks.ts#harvestBlock |
| Scheduler/Night caller | MISSING — no Night auto-care or injury applier; a notice alone is not a state effect | MISSING — Night care or injury applier for perennial blocks |
| Persisted state | Last prune and thin year, crop load percent, yield history, structure resale | src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents |
| Observation/alert | Views reflect the mutated stamps and load | src/farmbench/engine/perennial-blocks.ts#perennialBlockView |
| Recovery action | Only real work orders mutate; advisory records never do | src/farmbench/engine/perennial-blocks.ts#recordBlockYield |
| Buyer/disposal gate | Harvest creates the sellable lot; no lot means no sale | src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot |
| Ledger/NAV settlement | Care costs post once per application | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
