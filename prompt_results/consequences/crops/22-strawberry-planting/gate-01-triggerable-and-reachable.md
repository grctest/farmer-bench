# Gate 01 — Triggerable and reachable (strawberry)

Every omission, late care, overload, skipped harvest, provisional bypass, and removal is reachable through public perennial tools; frost/winter injury exposure has no reachable writer.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | `establish_perennial_block` accepts `strawberry` as a block crop id; `plant_crop` has no strawberry path | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `src/farmbench/catalog/schemas.ts#CROP_IDS` absence |
| Registration/availability predicate | Owner-hour cap gates establish/prune/thin/harvest/remove with safe failure | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`, `OWNER_HOURS_EXCEEDED` |
| Handler | Harvest permits a first-year harvest at age 1 and tags the provisional haircut | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` provisional branch |
| Engine mutation | Windowed paid prune (days 340-60) and thin (days 90-150 toward load 75) | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit` |
| Scheduler/Night caller | No Night/scheduler writer for care, injury, or stand loss found in searched paths | Absent callers recorded as S-ST-01/S-ST-02 |
| Persisted state | Block, stamps, crop load 75, yield history, provisional lot tags, structures, ledger | `src/farmbench/engine/perennial-blocks.ts#establishBlock` block shape |
| Observation/alert | Prune/thin/frost/harvest alerts plus pre-commitment provisional disclosure | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `get_perennial_profiles` provisional field |
| Recovery action | Prune clears injury, thin resets load, harvest/sell/remove exit the lot and the block | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` recovery patch |
| Buyer/disposal gate | Refused grades cannot sell; paid disposal clears; lien and invalid-sale guards hold | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`, `#disposePerennialFruitLot`, `#lienSaleGuard` |
| Ledger/NAV settlement | Establishment, care, haircut sale, disposal, and removal post balanced lines | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional
Evidence class: source-verified; winter-injury trigger gap is a source-verified absent-caller.
