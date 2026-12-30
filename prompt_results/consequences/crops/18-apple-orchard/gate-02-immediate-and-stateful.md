# Gate 02 — Immediate and stateful

| Trace field | Value |
|---|---|
| Public tool/action and schema | Same perennial tool surface as gate 01 (`perennialBlockToolEntries`). |
| Registration / availability predicate | Registry sweep in every `M/A/E` phase; reads at `*`. |
| Handler | `establish_perennial_block` → `establishBlock`; `prune_perennial_block` → `pruneBlock`; `thin_perennial_fruit` → `thinFruit`; `harvest_perennial_block` → `harvestBlock`; `sell_perennial_fruit` → `sellPerennialFruitLot`; `remove_perennial_block` → `removeBlock`. |
| Engine mutation | Establish: sets `field.perennialBlock` (trainingSystem, establishedYearIndex/Day, `cropLoadPct = 65`, empty `yieldHistory`), appends `PERENNIAL-<fieldId>` at `condition: 100` and `resaleValueCents = acres × 1,800,000 × costFactor`. Prune/thin write care stamps and `cropLoadPct`. Harvest writes lot + `yieldHistory` + `lastPerennialHarvestYearIndex`. Sell consumes inventory and posts cash. Remove deletes block/structure and appends `fieldHistory`. |
| Scheduler / Night caller | Agronomy Night (`winterInjuryStampedField`) stamps `frostInjuryPct` when the observed minimum is below the season-scoped hardiness; `structuresWearNight` writes `condition −0.5` on every 30th day (including the block structure). |
| Persisted state | `field.perennialBlock`, `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `state.structures`, `state.inventory`, `state.ledger`, `state.finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday`. |
| Observation / alert | `perennialBlockAlerts`, `perennialBlockView`, `get_perennial_status`. |
| Recovery action | Paid prune clears `frostInjuryPct`; paid thin sets `cropLoadPct`; harvest mints a lot; removal releases the structure resale. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `disposePerennialFruitLot`. |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav`. Establishment debits `equipment` and credits `cash`; care debits `labor`; sale debits `cash` / credits `crop_sales`; disposal debits `losses`; removal debits `cash` / credits `equipment`. |
| Source symbols | `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `recordBlockWinterInjury`, `recordBlockYield` |
| Evidence class | **source-verified** |

## Persisted before/after (source-derived)

- **Establish, 40 ac, open_center**: before no block and no `PERENNIAL-F-001`; after
  `perennialBlock.cropLoadPct = 65`, `yieldHistory = []`, structure `condition: 100`,
  `resaleValueCents = 72,000,000`, ledger `equipment +72,000,000¢`, `cash −72,000,000¢`,
  `workedHoursToday +4`. A refusal (`INSUFFICIENT_FUNDS` in the default opening) returns the
  original state, no partial write.
- **Prune in window**: before `lastPruneSeasonStartYear` absent/old; after stamps
  (`lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`) written, `frostInjuryPct 0`
  when it was set, ledger `labor 960,000¢`, `cash −960,000¢`, `workedHoursToday +2`.
- **Thin**: before `lastThinYearIndex` old; after `cropLoadPct = round(arg)` and
  `lastThinYearIndex` set, ledger `labor 1,280,000¢`, `workedHoursToday +2`.
- **Harvest at bearing**: before no lot; after `FRUIT-F-001-<year>` appended, `yieldHistory` gains
  one real entry, `lastPerennialHarvestYearIndex` set, `workedHoursToday +3`; no cash or ledger
  posting.
- **Sell**: inventory lot removed via `consumeInventoryQuantity`, ledger `cash` debit /
  `crop_sales` credit at `lot.valueCents`.
- **Dispose**: inventory lot removed, ledger `losses` debit / `cash` credit 2,500¢.
- **Remove**: block destructured off the field, structure filtered out, `fieldHistory` gets one
  bounded record with `diseasePressurePct`, `lastPerennialRemovalYearIndex` set, salvage posted
  only if > 0; `workedHoursToday +2`.
- **Winter injury (Night)**: `frostInjuryPct` set only when `clock.phase === 'night'`, the crop is
  in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (apple is), the observed minimum is below
  `frostHardinessForRunDay('apple', day)` (−2 °C in spring, −15 °C dormant-wood otherwise), and no
  stamp exists for this calendar year. No ledger entry.

## Gate verdict

**Fully functional** for the reachable accepted actions: every accepted action changes persisted
block, structure, inventory, ledger or cash state, and a rejected action returns the original state
without a partial write. No runtime probe was run.
