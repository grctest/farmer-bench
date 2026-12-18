# Gate 1 — Triggerable and reachable (apple)

**Verdict: Pass with caveats.** Every omission, late care, overload, exposure, skipped harvest and
removal in the apple block lifecycle is reachable through a registered public tool or the live
Night pass. The caveats are economic reachability (the 40-acre opening cannot pay for a block)
and horizon reachability (no apple bearing in 365 or 730 days), not missing entry points.

## Trace tuple

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` — all in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` [source-verified]. `sell_perennial_fruit` has no hand-written schema; its generated provider schema in `docs/reference/tools/field-work-19.json` advertises `lot_id` (not `lotId`) plus unrelated common keys [committed-artifact]. |
| Registration / availability predicate | All nine entries are spread into `TOOL_REGISTRY` from `src/farmbench/tools/registry.ts` (line 159) and none is a placeholder, so all are provider-visible. Care/harvest/sale/remove run in phases `M/A/E`; the two reads are phase `*` [source-verified]. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` invoke closures (lines 138–706), dispatched through `src/farmbench/runner/dispatcher.ts#invokeTool` [source-verified]. |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#pruneBlock`, `#thinFruit`, `#harvestBlock`, `#sellPerennialFruitLot`, `#recordBlockYield`, `#removeBlock` [source-verified]. |
| Scheduler / Night caller | No scheduler work order is created for blocks: the tools are synchronous. The Night agronomy pass calls `src/farmbench/engine/agronomy.ts` line 1370 → `#winterInjuryStampedField`, and line 1845 → `#perennialBlockFactor`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` wears the structure every 30th day [source-verified]. |
| Persisted state | `field.perennialBlock` (`PerennialBlockState`: cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory, lastPruneYearIndex/Day/SeasonStartYear, lastThinYearIndex/Day, frostInjuryPct, lastFrostInjuryYearIndex, diseasePressurePct, lastDiseaseYearIndex), `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `structures[]` row `PERENNIAL-<fieldId>`, inventory lot `FRUIT-<fieldId>-<year>`, ledger and cash [source-verified `src/farmbench/engine/state/field-state.ts` lines 223, 301, 325 and the module augmentation in `perennial-blocks.ts` lines 34–91]. |
| Observation / alert | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (prune, thin, frost, disease, harvest), merged at `src/farmbench/engine/observe-views.ts` line 5049; `#perennialBlockView` projected at `src/farmbench/engine/observe-alerts.ts` lines 3904–3938 and `src/farmbench/tools/registry/observability.ts` lines 578–585; `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` from `buildObservation` line 4483 [source-verified]. |
| Recovery action | `prune_perennial_block` clears persisted frost injury; `thin_perennial_fruit` resets load; `harvest_perennial_block` creates the lot; `sell_perennial_fruit` realises cash; `remove_perennial_block` releases the structure [source-verified]. |
| Buyer / disposal gate | `sell_perennial_fruit` → `#sellPerennialFruitLot` (refused `sample`, lien, invalid price). Disposal of refused lots is reachable inside `donate`, `sell_direct` forced-sale branches and `process_value_added_batch` via `#disposePerennialFruitLot` [source-verified]. |
| Ledger / NAV settlement | Establishment debit `equipment` / credit `cash`; prune and thin debit `labor` / credit `cash`; sale debit `cash` / credit `crop_sales`; disposal debit `losses` / credit `cash`; removal debit `cash` / credit `equipment`. Structure carried in `src/farmbench/engine/scoring.ts#collectRawSums` structures bucket and priced by `#structureNavBasisCents`/`#structureWriteDownCents`; lot carried in the inventory bucket [source-verified]. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.apple` (lines 114–129), `#establishBlock` (398), `#pruneBlock` (512), `#thinFruit` (566), `#harvestBlock` (962), `#sellPerennialFruitLot` (1125), `#removeBlock` (1325), `#perennialBlockFactor` (1466), `#perennialBlockAlerts` (1648) [source-verified]. |
| Evidence class | source-verified; the `sell_perennial_fruit` schema is committed-artifact. No runtime-probed claim. |

## Reachability of each failure class

- **Missed prune:** `prune_perennial_block` is optional; skipping leaves no stamp and
  `perennialBlockFactor` multiplies `×0.85` (`perennial-blocks.ts` line 1483) [source-verified].
- **Late prune/thin:** the engine rejects outside the window with `PRECONDITION_FAILED`
  (`pruneBlock` line 524, `thinFruit` line 582), and the alert carries the window,
  `nextOpenDay` and enabling tool [source-verified].
- **Overload:** `thin_perennial_fruit` accepts `cropLoadPct` 0–100 (`thinFruit` lines 579–581),
  and load > 65 prices the penalty in `perennialBlockFactor` lines 1484–1487 [source-verified].
- **Frost/winter exposure:** the Night pass stamps any block field on a cold night through
  `winterInjuryStampedField` → `recordBlockWinterInjury` (`agronomy.ts` line 1370,
  `perennial-blocks.ts` lines 733–777) [source-verified].
- **Skipped harvest:** harvest is agent-initiated; nothing auto-harvests a bearing block. A
  skipped year is only marked by `backfillSkippedYears` during a later harvest
  (`perennial-blocks.ts` lines 932–959) [source-verified].
- **Removal / misuse:** `remove_perennial_block` is public; `plant_field` on a block field
  returns `PRECONDITION_FAILED` with `BLOCK_FIELD_OCCUPIED` (`src/farmbench/tools/registry/field-work.ts`
  line 309); `plant_field` with `apple` returns `UNKNOWN_CROP` because the catalog lookup
  finds no row (`src/farmbench/tools/registry-work-order-planting.ts` lines 717–726) [source-verified].

## Caveats

1. **Economic reachability.** The standard opening has one 40-acre field and `10,000,000¢`
   cash (`src/farmbench/engine/scenario.ts` lines 707–728, 82). A block costs
   `40 × 1,800,000 = 72,000,000¢` (`#perennialBlockValueCents` lines 279–292) and
   `establishBlock` checks only `finance.cashCents` (line 436): it cannot draw the
   `5,000,000¢` operating line. No opening asset sale plausibly closes a 62M¢ gap. The tool is
   reachable; the action is not affordable in the default run.
2. **Horizon reachability.** Apple bears at `age >= 4`, i.e. the fourth calendar year
   (`harvestBlock` lines 980–987), so no harvest exists in a 365-day run and none in 730 days.
3. `sell_perennial_fruit` is callable, but its advertised schema names `lot_id`, not `lotId`;
   a caller using `lotId` depends on the alias-expanded validation schema
   (`src/farmbench/tools/registry.ts#aliasExpandedSchema` plus `TOOL_ARG_ALIASES.lot_id`).
