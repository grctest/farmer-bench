# Gate 01 — Triggerable and reachable (apple orchard block (`apple`))

Gate 1 passes only when public perennial tools and Night paths reach every omission, late care, overload, exposure, skipped harvest, bypass, and removal for the apple block.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Establish, prune, thin, harvest, sell, and remove apple blocks via perennial tools | src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries (`establish_perennial_block`, `get_perennial_status`, `get_perennial_profiles`) |
| Registration/availability predicate | Registry entries gated by phase and owner-hour capacity | src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate; src/farmbench/tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS |
| Handler | Dispatcher validates and commits block state | src/farmbench/runner/dispatcher.ts#invokeTool |
| Engine mutation | Block establishment, care stamps, crop load, yield records | src/farmbench/engine/perennial-blocks.ts#establishBlock; src/farmbench/engine/perennial-blocks.ts#pruneBlock; src/farmbench/engine/perennial-blocks.ts#thinFruit; src/farmbench/engine/perennial-blocks.ts#recordBlockYield |
| Scheduler/Night caller | Nightly structure wear and alert refresh; no Night care applier | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Persisted state | Block on field, structure `PERENNIAL-<fieldId>`, care stamps, crop load, yield history | src/farmbench/engine/perennial-blocks.ts#blockStructureId |
| Observation/alert | Status and alerts before irreversible loss | src/farmbench/engine/perennial-blocks.ts#perennialBlockView; src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Recovery action | Late prune, thin, harvest, sell, or remove remain reachable | src/farmbench/engine/perennial-blocks.ts#applyBlockWork |
| Buyer/disposal gate | Lien guard at sale; MISSING disposal path for unsellable lots | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | Establishment, care, harvest, sale, and removal post to ledger and NAV | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav |

Verdict: Partially functional

Evidence class: source-verified
