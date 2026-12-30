# Gate 2 — Immediate and stateful

**Verdict: PASS** (source-verified; runtime not re-probed).

Every live peach action changes persisted state on the same tick: care stamps and cash, block establishment and structure, harvest lot and yield history, removal history, and inventory/ledger effects are all state mutations, not notices.

## Trace tuple

- **Public tool / action and schema.** `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block` (see gate 1 for order/schema).
- **Registration and availability predicate.** `perennialBlockToolEntries` (`registry/perennial-blocks.ts:140`), `M/A/E` phase; read-only status tools `*`.
- **Handler.** `perennialBlockToolEntries[].invoke` → engine functions in `src/farmbench/engine/perennial-blocks.ts`.
- **Engine mutation.**
  - Establish: `establishBlock` builds `perennialBlock {cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct: targetCropLoadPct, yieldHistory: []}`, adds the `PERENNIAL-<fieldId>` structure `{condition: 100, resaleValueCents}` and debits `equipment` / credits `cash` (`establishBlock`, line 397).
  - Prune: `pruneBlock` patches `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, and clears any frost stamp (`frostInjuryPct: 0`), posting `labor` debit / `cash` credit (`pruneBlock`, line 511; `applyBlockWork`, line 611).
  - Thin: `thinFruit` patches `lastThinYearIndex`, `lastThinDay`, `cropLoadPct: Math.round(cropLoadPct)`, posting `labor`/`cash` (`thinFruit`, line 565).
  - Harvest: `harvestBlock` adds `FRUIT-<fieldId>-<year>` to `inventory`, appends a yield record (`recordBlockYield`, line 647), marks `lastPerennialHarvestYearIndex` on the field, and backfills skipped years (`backfillSkippedYears`, line 931) (`harvestBlock`, line 961).
  - Sell: `sellPerennialFruitLot` posts `cash` / `crop_sales` and removes the lot (`consumeInventoryQuantity`) (`sellPerennialFruitLot`, line 1124).
  - Disposal: `disposePerennialFruitLot` posts `losses` / `cash` 2,500¢ and removes the lot (line 1256).
  - Remove: `removeBlock` deletes the block, appends a `fieldHistory` row (capped at 4), removes the `PERENNIAL-<fieldId>` structure, posts `cash`/`equipment` salvage when > 0, and sets `lastPerennialRemovalYearIndex` (`removeBlock`, line 1324).
  - Night: `winterInjuryStampedField` stamps `frostInjuryPct` / `lastFrostInjuryYearIndex` on the persisted field (`perennial-blocks.ts:759`; `agronomy.ts:1402,2115`); `structuresWearNight` reduces structure condition by 0.5 on `day % 30 === 0` (`structure-wear-night.ts:15`).
- **Scheduler / Night caller.** Agronomy Night pass + finance Night pass (above). No perennial care scheduler.
- **Persisted state.** Block record, field-level harvest/removal year stamps, structure, inventory lot, ledger, `wellbeing.workedHoursToday`.
- **Observation / alert.** Alerts and views read the persisted stamps (gate 6).
- **Recovery action.** All paid actions above; a rejected call returns the unchanged input state (verified: the handler returns `{state, code}` and never invokes the engine mutator when gated).
- **Buyer / disposal gate.** Only on sale/disposal (gate 8).
- **Ledger / NAV settlement.** All ledger paths use `postLedgerEntry` and recompute `finance.cashCents = accountBalanceCents(ledger, 'cash')`; structure enters/releases the `structures` NAV bucket.
- **Exact source symbols.** `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `winterInjuryStampedField`, `applyStructureConditionWrite`.
- **Evidence class.** source-verified.

## Stateful-effect confirmations

| Action | First persisted mutation | Evidence |
|---|---|---|
| `establish_perennial_block` | `field.perennialBlock` + `structures[]` + ledger | `establishBlock` lines 441–490 |
| `prune_perennial_block` | `lastPruneSeasonStartYear`, `lastPruneDay`, `lastPruneYearIndex`, optional frost clear, cash | `pruneBlock` lines 545–562 |
| `thin_perennial_fruit` | `cropLoadPct`, `lastThinYearIndex`, `lastThinDay`, cash | `thinFruit` lines 597–609 |
| `harvest_perennial_block` | inventory lot, `yieldHistory`, `lastPerennialHarvestYearIndex` | `harvestBlock` lines 1060–1105 |
| `sell_perennial_fruit` | inventory lot removal, cash + `crop_sales` | `sellPerennialFruitLot` lines 1204–1222 |
| `record_block_yield` (advisory) | `yieldHistory` append (shared 4-slot bound) | `recordBlockYield` lines 672–688 |
| `remove_perennial_block` | block removed, `fieldHistory` row, structure removed, `lastPerennialRemovalYearIndex`, salvage | `removeBlock` lines 1395–1455 |
| Night cold | `frostInjuryPct` / `lastFrostInjuryYearIndex` | `blockWinterInjuryPctForCold` line 732 |
| Night wear | structure `condition` / `resaleValueCents` | `applyStructureConditionWrite` (`machinery.ts:527`) |

No failure trigger leaves state untouched where a consequence is claimed: overload, unpruned factor, frost stamp and removal all persist. The one exception is the missed-thin case (F1), where the absence of an action changes nothing because the initial load already equals the target.
