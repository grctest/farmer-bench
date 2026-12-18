# Gate 1 — Triggerable and reachable

**Gate:** every omission, late care, overload, exposure, skipped harvest and removal must be reachable from a
public perennial tool or a Night path; helper-only scenarios do not count.
**Verdict: PASS with one dead seam (F5).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `establish_perennial_block` (146.6), `prune_perennial_block` (146.7), `thin_perennial_fruit` (146.8), `harvest_perennial_block` (150.5), `sell_perennial_fruit` (150.55), `record_block_yield` (150.6), `remove_perennial_block` (150.7), `get_perennial_profiles` (150.85, read), `get_perennial_status` (150.8, read). Mutations declare `fieldId`/`field_id` plus their parameter (`cropId`/`crop`/`crop_id` + `trainingSystem`/`training_system`, `cropLoadPct`, `yieldScore`, `lotId`) and `dry_run`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`. |
| Registration/availability predicate | Registered unconditionally in `TOOL_REGISTRY`; `field_work` domain (no state prerequisite found in `availableToolsForState`); mutations are `M/A/E`, reads are `*`. `field_work` is in `DRY_RUN_DOMAINS`, so every mutation supports `dry_run` preview via `invokeDryRun` on cloned state. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts`: `establish_perennial_block.invoke`, `prune_perennial_block.invoke`, `thin_perennial_fruit.invoke`, `harvest_perennial_block.invoke`, `sell_perennial_fruit.invoke`, `record_block_yield.invoke`, `remove_perennial_block.invoke`, `get_perennial_profiles.invoke`, `get_perennial_status.invoke`. |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`/`applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield` (advisory), `removeBlock`; reads use `perennialBlockAlerts`, `PERENNIAL_PROFILES`. Winter exposure: `winterInjuryStampedField` → `recordBlockWinterInjury` from the agronomy field pass. |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts` field pass calls `winterInjuryStampedField(state, field, frostKillMinC, context.completedClock)` at the Night phase [source-verified]. `src/farmbench/engine/finance-system.ts` calls `structuresWearNight` monthly, which wears `PERENNIAL-` structures. No Night caller harvests, thins, prunes or records skipped years. |
| Persisted state | `PerennialBlockState` on `FieldState.perennialBlock` (care stamps, crop load, yield history, frost/disease stamps), `structures[]` entry `PERENNIAL-<fieldId>`, `inventory[]` lot `FRUIT-<fieldId>-<year>`, `fieldHistory`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, ledger and `finance.cashCents`, `wellbeing.workedHoursToday`. |
| Observation/alert | `get_perennial_status` (blocks + alerts count + payback warning), `get_perennial_profiles` (windows, bearing age, provisional object), `perennialBlockAlerts` (prune/thin/frost/disease/harvest) fanned into `buildObservationTail` (`observe-views.ts`), `perennialBlockView` in field observation (`observe-alerts.ts`), `perennialPaybackAlerts`. |
| Recovery action | `prune_perennial_block` (clears frost injury), `thin_perennial_fruit` (resets load), `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `repair_structure` for the NAV structure, paid disposal for refused lots. |
| Buyer/disposal gate | `sellPerennialFruitLot` grade/lien/instant-sale gates; `removeBlock` structure lien gate; forced-sale/donation/processing disposal. |
| Ledger/NAV settlement | Establishment `equipment`/`cash`; care `labor`/`cash`; sale `cash`/`crop_sales`; disposal `losses`/`cash`; removal `cash`/`equipment`. NAV: structure in `structures`, lot in `inventory`. |
| Exact source symbol | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`; `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`, `#perennialBlockAlerts`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` (winter stamp call site). |
| Evidence class | source-verified. |

## Evidence notes

- Every required failure class has a reachable trigger except the frost harvest gate: missed prune (omit the
  tool), late care (window checks return `PRECONDITION_FAILED`), overload (`thin_perennial_fruit` accepts any
  0–100), winter exposure (Night cold stamp), skipped harvest (omit the tool), removal
  (`remove_perennial_block`).
- `frostHarvestGateForField` is **not** reachable: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
  has no caller in `src/farmbench`; `harvest_perennial_block` never invokes it. The only live frost consumers
  are the annual harvest work-order paths, which cannot run on a block field. Reported as F5.
- The skipped-year marker is not reachable at skip time: `recordBlockSkippedYear` has no caller; the marker is
  only backfilled inside a later `harvestBlock` (F6).
- Disease exposure is only reachable at establishment through `orchardReplantSuccessorPressure`; no live path
  writes disease to a living block (F1).
