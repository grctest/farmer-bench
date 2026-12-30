# Gate 2 — Immediate and stateful

Verdict: **PASS for the implemented actions (source-verified; runtime not re-probed)**. Each trigger produces a persisted block/structure/inventory/ledger mutation in the same returned state; notices alone never count. The two missing writers are consequences that never become stateful because no caller exists (findings F1/F3).

## Trace tuple

| Element | Source-verified value |
|---|---|
| Public tool/action + schema | `establish_perennial_block` / `prune_perennial_block` / `thin_perennial_fruit` / `harvest_perennial_block` / `sell_perennial_fruit` / `record_block_yield` / `remove_perennial_block`; closed schemas in `perennialBlockToolEntries` (`registry/perennial-blocks.ts:138-580`). |
| Registration/availability | `TOOL_REGISTRY` spread (`registry.ts:160`); all `agentSafe`, no state gate; phases M/A/E (reads `*`). |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock`. |
| Engine mutation | Field `perennialBlock` / `state.structures` / `state.inventory` / `state.ledger` / `state.finance.cashCents` as tabulated below. |
| Scheduler/Night caller | Synchronous tools only; Night/physics callers: `winterInjuryStampedField` (`agronomy.ts:1402`) and `structuresWearNight` (`finance/structure-wear-night.ts:15`). |
| Persisted state | `PerennialBlockState` fields + field `lastPerennialHarvestYearIndex`/`lastPerennialRemovalYearIndex` (`state/field-state.ts:302`; module augmentation in `perennial-blocks.ts:40-100`). |
| Observation/alert | `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts`, `get_perennial_status` (see Gate 6). |
| Recovery action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, paid disposal through outlets. |
| Buyer/disposal gate | `FRUIT_REFUSED_GRADES` (`sample`), `isFruitInstantSaleBasis`, `lienSaleGuard`, `FRUIT_DISPOSAL_COST_CENTS = 2_500`. |
| Ledger/NAV settlement | Balanced `postLedgerEntry`; `computeNav` structures + `environmentalQualityBreakdown.structureConditionCents`; forced-liquidation structure haircut 0.5. |
| Evidence class | source-verified. |

## First material mutation per action

| Trigger (public call) | First persisted mutation | Ledger effect | Source string |
|---|---|---|---|
| `establish_perennial_block(fieldId, cropId='cherry', trainingSystem)` | `fields[i].perennialBlock = {cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct:68, yieldHistory:[]}` and a new `structures[]` row `{id:'PERENNIAL-'+fieldId, condition:100, resaleValueCents:2_000_000×acres×costFactor}` | Debit `equipment`, credit `cash` by `perennialBlockValueCents` (2,000,000¢/acre for `open_center`; 2,100,000 for `vertical_shoot`; 2,360,000 for `pergola`; 1,840,000 for `spur_pruned`) | `establishBlock` `src/farmbench/engine/perennial-blocks.ts:397-505`; `perennialBlockValueCents` `:278`; `TRAINING_SYSTEM_FACTORS` `:241` |
| `prune_perennial_block(fieldId)` inside days 355–65 (wrap), once per dormant season | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; clears `frostInjuryPct`/`lastFrostInjuryYearIndex` when a stamp exists | Debit `labor`, credit `cash` by `Math.max(1, round(acres × 26_000))` | `pruneBlock` `:511-563`; `applyBlockWork` `:611-645` |
| `thin_perennial_fruit(fieldId, cropLoadPct)` inside days 105–165, once/year | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = round(value)` (0–100) | Debit `labor`, credit `cash` by `Math.max(1, round(acres × 28_000))` | `thinFruit` `:565-609` |
| `harvest_perennial_block(fieldId)` (yearIndex ≥ establishedYearIndex+4, day > establishedDay) | Appends `FRUIT-<fieldId>-<yearIndex>` lot `{productId:'cherry', unit:'lb', quantity, valueCents, grade, fruitSaleBasis}`; appends real yield history entry; sets field `lastPerennialHarvestYearIndex` | No cash posting at harvest; owner hours +3 only | `harvestBlock` `:961-1121` |
| `sell_perennial_fruit(lotId)` | Lot removed/shrunk via `consumeInventoryQuantity` | Debit `cash`, credit `crop_sales` by `lot.valueCents` | `sellPerennialFruitLot` `:1124-1254` |
| paid disposal (through donation / processing / forced-sale outlet for a refused grade) | Lot removed; `losses`, `cash` posting 2,500¢ | Debit `losses`, credit `cash` 2,500 | `disposePerennialFruitLot` `:1256-1322` |
| `remove_perennial_block(fieldId)` | Removes `perennialBlock`, removes `PERENNIAL-<fieldId>` structure, appends a 4-capped `fieldHistory` row with `diseasePressurePct`, sets `lastPerennialRemovalYearIndex` | Debit `cash`, credit `equipment` by carried structure `resaleValueCents` | `removeBlock` `:1324-1462` |
| Night cold below `frostHardinessForRunDay('cherry', day)` | `frostInjuryPct = min(100, round(deficit°C × 25))` (≥1 when below), `lastFrostInjuryYearIndex = yearIndex` (Night only) | none | `blockWinterInjuryPctForCold` `:732-757`; `winterInjuryStampedField` `:759-777`; live caller `agronomy.ts:1402` |
| `structuresWearNight` every 30th day | `structure.condition -= 0.5`, `resaleValueCents = round(fullBasis × condition/100)`, `fullResaleValueCents` stamped | none | `src/farmbench/engine/finance/structure-wear-night.ts:15-30`; `applyStructureConditionWrite` `src/farmbench/engine/machinery.ts:527` |
| `record_block_yield(fieldId, yieldScore)` | Appends advisory `yieldHistory` entry (`advisory:true`), max 4; duplicate advisory ignored | none | `recordBlockYield` `:647-693`; tool `registry/perennial-blocks.ts:471-533` |

## Statefulness checks

- All refusal codes return the original `state`; no partial cash/structure mutation is reachable because every guard precedes `postLedgerEntry` in `establishBlock`, `pruneBlock`, `thinFruit` and `removeBlock`.
- The block is state-owned: `blockStructureId` (`:273`) derives `PERENNIAL-<fieldId>`; the lot id is `FRUIT-<fieldId>-<yearIndex>` (`:1003`).
- `harvestBlock` constructs the lot only after age, same-day establishment, duplicate-lot and once-per-year guards; it uses `recordBlockYield` and writes `lastPerennialHarvestYearIndex` on the field, so removal + re-establishment cannot bypass the once-per-year harvest guard (`establishBlock:419-424`, `harvestBlock:978-980`).
- `recordBlockCold` (winter injury) is Night-only (`blockWinterInjuryPctForCold:737`), gated on `FROST_HARDINESS_PROVISIONAL_CROP_IDS` membership (`cherry` is in the list, `src/farmbench/engine/water-rights.ts:1280-1288`) and does not re-stamp after a prune in the same year (`:741-742`).

## Persisted before/after snapshot semantics

- Before: field has no `perennialBlock`; `structures[]` has no `PERENNIAL-<fieldId>`; cash includes opening balance.
- After establishment: block present at age 1, `cropLoadPct: 68`, empty history; structure condition 100 with resale equal to `perennialBlockValueCents`; cash reduced by exactly the same amount (NAV unchanged).
- After care: stamp fields plus a new balanced ledger posting; cash reduced by the per-acre cost.
- After harvest: one new inventory lot and one new yield record; no ledger line.
- After sale: lot gone; cash and `crop_sales` each increased by `lot.valueCents`.
- After removal: block and structure gone; cash increased by carried structure resale; `fieldHistory` contains a cherry row with `diseasePressurePct`; removal year persisted.

## Gate verdict

**Pass.** Immediate effects are persisted state and ledger, not advisory text. The skipped-harvest and disease-pressure consequences have no reachable writer (see findings F1/F3); they are not observable immediate effects.
