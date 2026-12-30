# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).** The first material effect of each reachable action mutates persisted state (block stamps, load, history, inventory lot, structure, ledger/cash), not a notice or advisory.

| Action | First persisted mutation | Exact shape | Writer |
|---|---|---|---|
| Establish | `field.perennialBlock` set; structure appended; ledger + cash | `cropId`, `trainingSystem`, `establishedYearIndex/Day`, `cropLoadPct=75`, `yieldHistory:[]`; `structures[]` `PERENNIAL-<field>` condition 100 resale = cost; `equipment` debit / `cash` credit 6,000,000¢ per 10 ac | `establishBlock` |
| Prune | block stamp + ledger + cash | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; `frostInjuryPct:0, lastFrostInjuryYearIndex` when previously stamped; `labor` debit / `cash` credit 120,000¢ per 10 ac | `pruneBlock` → `applyBlockWork` |
| Thin | block load + stamp + ledger | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct=round(load)`; `labor`/`cash` 180,000¢ per 10 ac | `thinFruit` → `applyBlockWork` |
| Harvest | inventory lot + yield history + field guard | `yieldHistory` row `{year, score}`; `lastPerennialHarvestYearIndex`; lot `FRUIT-<field>-<yearIndex>` with `quantity`, `unit:'lb'`, `valueCents`, `grade`, `fruitSaleBasis`, provisional fields | `harvestBlock` |
| Frost | block injury stamp | `frostInjuryPct` (1–100), `lastFrostInjuryYearIndex` | `winterInjuryStampedField` → `recordBlockWinterInjury` in agronomy Night |
| Sell | ledger + inventory removal + cash | `cash` debit / `crop_sales` credit = `lot.valueCents`; `consumeInventoryQuantity` removes the lot | `sellPerennialFruitLot` |
| Refuse | no mutation, returns `QUALITY_REFUSED` | — | `sellPerennialFruitLot` |
| Dispose | ledger + inventory removal + cash | `losses` 2,500¢ debit / `cash` 2,500¢ credit; lot removed | `disposePerennialFruitLot` |
| Remove | structure removed + field history row + cash + guard | `structures` filter; `fieldHistory` row `{cropId, yearIndex, yieldPerAcre:0, diseasePressurePct}`; `lastPerennialRemovalYearIndex`; `cash` debit / `equipment` credit = salvage | `removeBlock` |

**Observation-only or advisory paths do not count:** `perennialBlockAlerts` and `perennialPaybackAlerts` are pure reads; `perennialQualityFactorForField` is a pure reader. None substitutes for a mutation above.

**Evidence:** source-verified.
