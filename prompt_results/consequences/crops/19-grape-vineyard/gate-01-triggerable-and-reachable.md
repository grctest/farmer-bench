# Gate 01 — Triggerable and reachable (grape vineyard block)

Every omission, late care, overload, exposure, skipped harvest, and removal in the prompt is reachable through a public perennial tool; helper-only scenarios are not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Establish, prune, thin, harvest, sell, status, and remove tools registered | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (`establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `get_perennial_status`, `remove_perennial_block`, `record_block_yield`) |
| Registration/availability | Grape is a perennial id, absent from annual catalog | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`, label Vineyard); `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`; absent from `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Handler | `plant_crop` with `grape` rejected as non-catalog; juvenile harvest rejected | `NOT_BEARING` gate in `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (bearing at 3 years) |
| Engine mutation | Care stamps, crop load, yield history, and structure resale mutated by tools | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`; `#thinFruit`; `#applyBlockWork`; `#recordBlockYield`; `#harvestBlock`; `#removeBlock` |
| Scheduler/Night caller | Owner-hour cap gates synchronous actions (establish 4 / prune 2 / thin 2 / harvest 3 / remove 2) | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`; `#chargePerennialHours`; `#PERENNIAL_OWNER_HOURS` |
| Persisted state | Block, `PERENNIAL-<fieldId>` structure, `FRUIT-<fieldId>-<year>` lots persist | `src/farmbench/engine/perennial-blocks.ts#blockStructureId`; `#perennialBlockValueCents` |
| Observation/alert | Status tool and block view disclose age, stamps, and next tool | `get_perennial_status`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`; `#perennialBlockAlerts` |
| Recovery action | Prune (28,000¢/ac, days 345–60) and thin (26,000¢/ac, days 110–170) reachable in-window | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`); `#TRAINING_SYSTEM_FACTORS` (pergola 1.15/1.18, spur_pruned 0.96/0.92) |
| Buyer/disposal gate | Fruit sale, refusal, paid disposal, donation/processing/forced-sale shims reachable | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; `#disposePerennialFruitLot`; outlet disposal shims |
| Ledger/NAV settlement | Establishment, care, sale, removal, and disposal post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified.
