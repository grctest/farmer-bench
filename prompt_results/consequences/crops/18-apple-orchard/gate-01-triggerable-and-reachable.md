# Gate 01 — Triggerable and reachable

| Trace field | Value |
|---|---|
| Public tool/action and schema | `establish_perennial_block` (`fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run`); `prune_perennial_block` (`fieldId`/`field_id`); `thin_perennial_fruit` (`fieldId`, `cropLoadPct`); `harvest_perennial_block` (`fieldId`); `sell_perennial_fruit` (`lotId`/`lot_id`); `record_block_yield` (`fieldId`, `yieldScore`); `remove_perennial_block` (`fieldId`); `get_perennial_status`; `get_perennial_profiles` — `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (orders 146.6–150.85) |
| Registration / availability predicate | `perennialBlockToolEntries` is spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY`. Mutations are `phase: 'M/A/E'`; `get_perennial_status`/`get_perennial_profiles` are `phase: '*'`, `readOnly: true`. No `available(state)` predicate, so they are offered whenever the phase matches. `isToolAvailableInPhase` (`registry-types.ts`) applies the phase test. |
| Handler | Invoke closures call `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield(..., advisory=true)`, `removeBlock` and the two read builders. |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts`: establishment adds `field.perennialBlock` + `PERENNIAL-<fieldId>` structure + ledger; prune/thin patch care stamps; harvest adds `FRUIT-<fieldId>-<year>` lot; sell/dispose consume it; remove deletes block and structure and appends `fieldHistory`. |
| Scheduler / Night caller | `winterInjuryStampedField` is called from `src/farmbench/engine/agronomy.ts` (~1402) on the Night pass; `structuresWearNight` (`engine/finance/structure-wear-night.ts`) runs from `finance-system.ts` every 30th day. No scheduler work order is created by the perennial tools. |
| Persisted state | `field.perennialBlock` (cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory, lastPrune*, lastThin*, lastPruneSeasonStartYear, frostInjuryPct, diseasePressurePct); `field.lastPerennialHarvestYearIndex`; `field.lastPerennialRemovalYearIndex`; `field.fieldHistory`; `state.structures`; `state.ledger`; `state.inventory`; `state.finance.cashCents`; `extendedSystems.wellbeing.workedHoursToday`. |
| Observation / alert | `perennialBlockAlerts(state)` (`observe-views.ts` ~7612 alert fan-in) emits `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`; `perennialPaybackAlerts`; `perennialBlockView` (used by `get_field_status` in `observability.ts` ~611 and `observe-alerts.ts` ~4372); `get_perennial_status`/`get_perennial_profiles`. |
| Recovery action | `prune_perennial_block` (paid, windowed, clears frost injury), `thin_perennial_fruit` (paid, windowed), `harvest_perennial_block`, `sell_perennial_fruit`, `disposePerennialFruitLot` (reached through donation/processing/forced-sale outlets), `remove_perennial_block`. |
| Buyer / disposal gate | `sellPerennialFruitLot`: `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED`, `lienSaleGuard`, `bushelOnlyLotBlock`, `isFruitInstantSaleBasis`; `disposePerennialFruitLot` charges `FRUIT_DISPOSAL_COST_CENTS = 2_500`. `removeBlock` checks `lienSaleGuard(structures, PERENNIAL-<fieldId>)`. |
| Ledger / NAV settlement | `postLedgerEntry` in `establishBlock` (equipment/cash), `applyBlockWork` (labor/cash), `sellPerennialFruitLot` (cash/crop_sales), `disposePerennialFruitLot` (losses/cash), `removeBlock` (cash/equipment). NAV: `computeNav` structures + inventory; `refusedLotNavHaircutCents`; `structureConditionCents`. |
| Source symbols | `perennialBlockToolEntries`, `PERENNIAL_PROFILES`, `isPerennialCropId`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `perennialBlockAlerts`, `perennialBlockView`, `frostHarvestGateForField`, `winterInjuryStampedField`, `structuresWearNight` |
| Evidence class | **source-verified** (no runtime probe) |

## Gate verdict

**Partially functional.** Every mutation and read named by the prompt is reachable through the
public dispatcher, and the Night agronomy pass plus monthly structure wear provide real clock
drivers. Three reachability gaps remain:

1. **Skipped harvest is not reachable as a persisted marker.** `recordBlockSkippedYear` has no live
   caller; a skipped bearing year is only backfilled by a **later** `harvestBlock` (C6).
2. **Block disease has no live writer.** `recordBlockDiseasePressure` has no caller, so the
   `orchard_replant` successor pressure is always neutral outside seeded/test state (C7).
3. **The default opening cannot reach establishment.** The only field is 40 ac and the whole-field
   cost is 72,000,000¢ against 10,000,000¢ cash, with no partial-acre argument (C2); every
   consequence downstream of establishment is therefore source-derived in the default scenario.

`plant_field`/`plant_crop` with `apple` is rejected before any state change because `CROP_IDS`
does not contain `apple` (`isCatalogCropId` → false; planting work-order lookup returns
`UNKNOWN_CROP`). The conflict is not invented as a crop id.
