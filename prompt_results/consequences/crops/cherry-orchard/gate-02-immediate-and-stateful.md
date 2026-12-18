# Gate 2 — Immediate and stateful (cherry)

Verdict: **Pass.** Every audited action's first material effect is a persisted state mutation, not a
notice. Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block` |
| Registration/availability predicate | `perennialBlockToolEntries` in `TOOL_REGISTRY` (`registry.ts:159`); no `available` predicate; `M/A/E` (reads `*`) |
| Handler | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` |
| Scheduler/Night caller | Agronomy Night pass (`agronomy.ts:1370`) for the frost-injury stamp; no block work orders |
| Persisted state | block record + structure + inventory lot + ledger postings + field harvest/removal stamps (see below) |
| Observation/alert | `perennialBlockView`, `perennialBlockAlerts`, `perennialPaybackAlerts` |
| Recovery action | prune / thin / harvest / sell / remove |
| Buyer/disposal gate | `sellPerennialFruitLot` grade+lien guards; `disposePerennialFruitLot` |
| Ledger/NAV settlement | `postLedgerEntry` + `accountBalanceCents`; structures/inventory/cash NAV buckets |
| Exact source symbol | `establishBlock` 398-509; `applyBlockWork` 612-645; `harvestBlock` 1081-1117 |
| Evidence class | source-verified |

## First persisted mutation per action

| Action | First persisted mutation | Ledger/NAV |
|---|---|---|
| Establish | `fields[i].perennialBlock = {cropId, trainingSystem, establishedYearIndex, establishedDay, cropLoadPct: 68, yieldHistory: []}` and a new structure `PERENNIAL-<fieldId>` with `condition: 100`, `resaleValueCents = acres × 2,000,000 × costFactor` (`perennial-blocks.ts:446-494`) | posts `equipment` debit / `cash` credit for the same cost (`:467-479`), then `finance.cashCents = accountBalanceCents(ledger,'cash')`. NAV: cash −cost, structures +resale ⇒ neutral in the holding basis |
| Prune | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, and (when injury exists) `frostInjuryPct: 0`, `lastFrostInjuryYearIndex` (`:545-562`) | labor debit / cash credit, acres × 26,000¢ (`:536-541, 624-631`) |
| Thin | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct` (`:595-608`) | labor debit / cash credit, acres × 28,000¢ |
| Harvest | one real `yieldHistory` entry (year, score), backfilled skipped markers, `lastPerennialHarvestYearIndex`, and a `FRUIT-<fieldId>-<year>` inventory lot (`:1028-1094`) | no ledger move; inventory NAV +lot value; biennial history changes next year's factor |
| Sell | lot removed by `consumeInventoryQuantity`; cash +value (`:1198-1225`) | cash debit / crop_sales credit; NAV moves inventory → cash at the same value |
| Record advisory | bounded `yieldHistory` entry with `advisory: true` (`:672-687`) | none |
| Remove | block removed, structure removed, `fieldHistory` row appended, `lastPerennialRemovalYearIndex` set (`:1395-1416`); salvage posted | cash debit / equipment credit salvage (`:1417-1436`); NAV loses the structure, gains cash |

## Notes

- Rejections return the original state: `pruneBlock`/`thinFruit` outside the window return
  `PRECONDITION_FAILED` before any mutation (`:524-526`, `:582-587`); a failed establishment returns
  `INSUFFICIENT_FUNDS`/`FIELD_OCCUPIED`/`PRECONDITION_FAILED` before any ledger post or structure append.
- A notice alone is never used as the effect: the frost alert reads the persisted `frostInjuryPct`
  stamp written by `recordBlockWinterInjury` (`:696-718`), and the skipped/harvest alerts read
  persisted `yieldHistory`/`lastPerennialHarvestYearIndex`.
- `recordBlockSkippedYear` (`:854-896`) does persist a marker but has no live caller (finding C5), so
  it does not count as an implemented consequence.
