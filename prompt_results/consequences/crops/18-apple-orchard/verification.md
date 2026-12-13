# Verification — apple orchard block

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Batch context reused: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/environmental-systems.md` and the perennial engine/tool sources cited per claim. Seeds 1/2/3 and 730 days are run-identity declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `apple` is a perennial profile, not a catalog crop | Pass | `PERENNIAL_PROFILES`, `isPerennialCropId`; `CROP_IDS` |
| Published facts 900 chill, dormant 350–70, thin 100–160, bearing 4, biennial 0.18, load 65, 1.8M¢/ac, 24,000/32,000¢/ac, 20,000 lb at 45¢ | Pass | `PERENNIAL_PROFILES.apple` |
| Establishment posts capital once and creates `PERENNIAL-<fieldId>` | Pass | `establishBlock`, `blockStructureId` |
| Prune/thin windows and once-per-season/year guards | Pass | `pruneBlock`, `thinFruit` |
| Missed prune penalty and overload penalty | Pass | `perennialBlockFactor` |
| Thin at/below target improves bearing | Fail (AP-01) | no below-target benefit |
| Winter injury persists and paid prune clears it | Pass | `blockWinterInjuryPctForCold`, `winterInjuryStampedField`, `pruneBlock` |
| Disease accrues during block life | Fail (AP-03) | no caller of `recordBlockDiseasePressure` |
| Advisory rows never affect biennial history | Fail (AP-04) | `recordBlockYield` slice |
| Fruit holding has a consequence | Fail by design (AP-02) | `FRUIT_INSTANT_SALE_BASIS` |
| Harvest once per year, unique lot, skipped backfill | Pass | `harvestBlock`, `backfillSkippedYears` |
| `sample` refused everywhere, paid disposal only | Pass | `FRUIT_REFUSED_GRADES`, `disposePerennialFruitLot` |
| Lien and unit guards at sale | Pass | `lienSaleGuard`, `bushelOnlyLotBlock` |
| Removal salvage is carried resale, same-year charge | Pass | `removeBlock` |
| Owner-hour cap | Pass when wellbeing exists; advisory otherwise | `perennialCapacityGate` |

## Replay and year-boundary assertions

- A repeated harvest in the same field-year is refused by `lastPerennialHarvestYearIndex` and by the lot-id check; a re-established block cannot harvest twice.
- A repeated removal has no block and refuses `NO_PERENNIAL_BLOCK`.
- At day 365 only the clock changes; block, structure resale, history, disease and year marks persist. Skipped bearing years are backfilled at the next harvest rather than silently averaged.

## Explicit non-re-probed statements

- Dispatcher success for each perennial tool is source-traced only.
- Multi-year bearing trajectories, seeded noise draws and structure wear were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
