# Gate 01 — Triggerable and reachable (apple orchard block)

Every omission, late care, overload, exposure, skipped harvest, and removal in the prompt is reachable through a public perennial tool; helper-only scenarios are not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Establish, prune, thin, harvest, sell, status, and remove tools registered | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (`establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `get_perennial_status`, `remove_perennial_block`, `record_block_yield`) |
| Registration/availability | Apple is a perennial id, absent from annual catalog | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`apple`); `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`; absent from `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Handler | `plant_crop` with `apple` rejected as non-catalog; juvenile harvest rejected | `NOT_BEARING` gate in `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (bearing at 4 years) |
| Engine mutation | Care stamps, crop load, yield history, and structure resale mutated by tools | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`; `#thinFruit`; `#applyBlockWork`; `#recordBlockYield`; `#harvestBlock`; `#removeBlock` |
| Scheduler/Night caller | Owner-hour cap gates synchronous actions; nightly wear writes down resale | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`; `src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours` (4/2/2/3/2 h) |
| Persisted state | Block, `PERENNIAL-<fieldId>` structure, `FRUIT-<fieldId>-<year>` lots persist | `src/farmbench/engine/perennial-blocks.ts#blockStructureId`; `#perennialBlockValueCents` |
| Observation/alert | Status tool and block view disclose age, stamps, and next tool | `get_perennial_status`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`; `#perennialBlockAlerts` |
| Recovery action | Prune/thin/harvest/sell/remove all reachable in-window at published costs | 900 chill h; prune days 350–70; thin days 100–160; 24,000¢/2,400¢… prune 24,000¢/ac, thin 32,000¢/ac |
| Buyer/disposal gate | Fruit sale, refusal, paid disposal, donation/processing/forced-sale shims reachable | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`; `#disposePerennialFruitLot`; outlet disposal shims |
| Ledger/NAV settlement | Establishment, care, sale, removal, and disposal post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified.
