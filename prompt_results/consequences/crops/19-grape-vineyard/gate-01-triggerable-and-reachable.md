# Gate 1 — Triggerable and reachable

**Verdict: Partial (Fail on the canonical opening for establishment; Pass when a block exists with sufficient capital).** Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tools / actions | `establish_perennial_block` (order 146.6), `prune_perennial_block` (146.7), `thin_perennial_fruit` (146.8), `harvest_perennial_block` (150.5), `sell_perennial_fruit` (150.55), `record_block_yield` (150.6), `remove_perennial_block` (150.7), `get_perennial_profiles` (150.85), `get_perennial_status` (150.8) — `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (line 140) |
| Registration / availability predicate | Spread into the registry by `src/farmbench/tools/registry.ts:160`. Mutation tools declare `phase: 'M/A/E'`; read tools `phase: '*'`; `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts:152`) gates by phase. `establish`/`prune`/`thin`/`harvest`/`remove` also pass `perennialCapacityGate` (owner-hour cap through `state.extendedSystems.wellbeing.workedHoursToday` vs `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`, `src/farmbench/engine/labor.ts:541`). |
| Handler | Each `invoke` in `perennialBlockToolEntries`; schemas are hand-written with alias keys (`field_id`, `crop_id`, `training_system`) and `allOf` required alternatives; `thin_perennial_fruit` requires `cropLoadPct`, `establish_perennial_block` requires field, crop and training system. |
| Engine mutation | `establishBlock` (397), `pruneBlock` (511), `thinFruit` (565), `applyBlockWork` (611), `harvestBlock` (961), `sellPerennialFruitLot` (1124), `disposePerennialFruitLot` (1256), `removeBlock` (1324). `recordBlockYield`, `recordBlockWinterInjury` via `winterInjuryStampedField`. |
| Scheduler / Night caller | No scheduler job drives perennial care (care is agent-initiated). Night: `agronomy.ts:1402` calls `winterInjuryStampedField` → `blockWinterInjuryPctForCold` → `recordBlockWinterInjury` (`perennial-blocks.ts:732,759`); `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` wears the block structure every day with `day % 30 === 0`. |
| Persisted state | `field.perennialBlock` (`cropId`, `trainingSystem`, `establishedYearIndex`, `establishedDay`, `cropLoadPct`, `yieldHistory[]`, `lastPruneYearIndex/Day`, `lastPruneSeasonStartYear`, `lastThinYearIndex/Day`, `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`, `lastDiseaseYearIndex`); `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`; `state.structures` entry `PERENNIAL-<fieldId>`; `state.inventory` lot `FRUIT-<fieldId>-<year>`; `field.fieldHistory` after removal; `extendedSystems.wellbeing.workedHoursToday`. |
| Observation / alert | `perennialBlockView` (1523) exposed through field status (`observability.ts:611-618`) and field observation (`observe-alerts.ts:4372-4400`); `perennialBlockAlerts` (1872) folded into `buildObservation` alerts (`observe-views.ts:7612`); `perennialPaybackAlerts` (`observe-alerts.ts:1346`); `get_perennial_status`, `get_perennial_profiles`. |
| Recovery action | Paid `prune_perennial_block` (clears `frostInjuryPct`), `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `disposePerennialFruitLot` (2,500¢), `remove_perennial_block` (resale-basis salvage). |
| Buyer / disposal gate | `sellPerennialFruitLot`: `NO_SUCH_LOT`, `FRUIT_FLOWER_LOT_CODE`, `FRUIT_INSTANT_SALE_ONLY_CODE`, `FRUIT_QUALITY_REFUSAL_CODE` (`grade === 'sample'`), `SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE`. Disposal via `disposePerennialFruitLot` and the three refused-lot outlets. |
| Ledger / NAV settlement | Establish: `equipment` debit / `cash` credit `perennialBlockValueCents`; prune/thin: `labor` debit / cash credit; harvest: no ledger line, inventory lot; sell: cash debit / `crop_sales` credit `lot.valueCents`; dispose: `losses` debit / cash credit 2,500¢; remove: cash debit / `equipment` credit `salvageValueCents`. NAV via `computeNav`/`forcedLiquidationNav` (`scoring.ts:1141,1358`). |
| Evidence | source-verified |

## Reachability findings

1. **Establishment is unaffordable at the canonical opening (High, F2).** `establishBlock` (`perennial-blocks.ts:428-437`) requires `state.finance.cashCents >= costCents`. On `F-001` (40 acres, `scenario.ts:702-704`) the four training systems cost 80,960,000¢ (`spur_pruned`, ×0.92) to 103,840,000¢ (`pergola`, ×1.18). Opening cash is 10,000,000¢ (`scenario.ts:80`) with a 5,000,000¢ operating line (`:81`). The smallest acquirable parcel (`crp_ready_strip_35`, 35 acres) still costs 70,840,000¢ at `spur_pruned`. No public tool creates a smaller field, so the whole `grape` chain is unreachable in the standard run without a state seeded with cash or a pre-existing block.
2. **Tool reachability when capital exists:** all nine tools are registered at `M/A/E`/`*`, use public schemas, and reach the engine functions above. Anti-bypass guards are present and verified:
   - `plant_field` refuses a block field with `PRECONDITION_FAILED` / `BLOCK_FIELD_OCCUPIED` (`field-work.ts:275-287`) and `findCropDefinition` rejects any non-`CROP_IDS` id (`catalog/crops.ts:236-243`).
   - `sell_structure` refuses a `PERENNIAL-<fieldId>` structure with `inUse` + `enablingTool: remove_perennial_block` (`structures.ts:56-70`).
   - `sell_direct` rejects `grape` because no channel declares it (`markets.json` channels: 9 ids, none wildcard; handler `channel.crop_ids.includes(crop)` check at `market-channels.ts:577-593`).
   - Processing recipes only accept `milk`/`produce`/`meat`/`flower` (`value-added-processing.ts:71-208`), not `grape`.
3. **Bearing gate reachability**: `harvestBlock` rejects with `NOT_BEARING` while `age < 3` and on the establishment day (`perennial-blocks.ts:976-985`). A block established in year 0 first bears in yearIndex 2, i.e. day 731+, so a 365-day or 730-day run cannot harvest.

## Gate verdict

- Triggerable and reachable: **Partial** — all tools/actions are public and reachable once a block exists, but the canonical opening cannot fund establishment. No helper-only path was used to claim reachability.

