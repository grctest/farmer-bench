# Gate 02 — Immediate and stateful

Verdict: **Pass** (with one caveat: the winter-injury stamp is live but has no caller-controllable tool; disease has no writer at all).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`; Night frost pass via `agronomy.ts`. |
| Schema / registration | As gate 01; all mutations in `field_work`, `dry_run` preview supported generically (`dry-run.ts:59-78`). |
| Handler | `tools/registry/perennial-blocks.ts` invocations → engine functions. |
| Engine mutation | First material writes below. |
| Scheduler / Night caller | `winterInjuryStampedField` from `agronomy.ts:1370-1375`, carried into the tick at 2082-2088. |
| Persisted state | `field.perennialBlock`, `state.structures`, `state.inventory`, `state.ledger`, `state.finance.cashCents`, wellbeing `workedHoursToday`. |
| Observation / alert | `perennialBlockAlerts` (after the first material write the prune/thin/frost alert condition is testable). |
| Recovery / buyer / disposal | Paid prune clears frost stamp; grade/lien gates at sale; flat-cost disposal. |
| Ledger / NAV | Each mutation posts exactly one balanced posting (where applicable). |
| Exact symbols | `#establishBlock:398-509`, `#pruneBlock:512-563`, `#thinFruit:566-609`, `#applyBlockWork:612-645`, `#harvestBlock:962-1118`, `#sellPerennialFruitLot:1125-1248`, `#removeBlock:1325-1463`, `#recordBlockWinterInjury:696-718`. |
| Evidence class | source-verified. |

## First material effect per trigger

- **Establish:** `establishBlock` writes `field.perennialBlock` (cropId `grape`, trainingSystem, `establishedYearIndex/Day`, `cropLoadPct = 70`, `yieldHistory: []`) at 447-466; appends `structures` entry `PERENNIAL-<fieldId>` condition 100 resale `perennialBlockValueCents` at 480-487; posts `equipment`/cash cost at 467-479; sets `cashCents` from `accountBalanceCents` at 495-498. A notice alone would not count; this is a triple material write.
- **Missed prune:** the first material effect is **absence** of the care stamp plus the persisted factor hit at the *next* harvest (no immediate ledger line). The first positive material effect of pruning is `applyBlockWork` writing `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` (and clearing `frostInjuryPct` when stamped) at 545-562, plus `labor`/cash posting at 624-631.
- **Overload:** `thinFruit` persists `cropLoadPct: Math.round(cropLoadPct)` and `lastThinYearIndex/Day` at 602-606 and posts its cost through `applyBlockWork`. A skipped thin leaves load at 70 — **no immediate material effect** (gap recorded in findings F4).
- **Skipped harvest:** no lot, no yield record, no ledger. The block and NAV structure remain; the gap is only backfilled by a later harvest (`backfillSkippedYears`) — the skipped-year writer exists but is uncalled (gap F10).
- **Frost:** `winterInjuryStampedField` → `recordBlockWinterInjury` writes `frostInjuryPct` and `lastFrostInjuryYearIndex` with **no ledger move** (696-718). This is a material persisted state change (factor drag at harvest), not a notice.
- **Harvest:** `harvestBlock` appends `FRUIT-<fieldId>-<year>` lot with grade and value (1064-1080, 1092-1094), records a non-advisory yield observation (1028), sets `field.lastPerennialHarvestYearIndex` (1081-1088), and backfills skipped years (1032-1053). No ledger move at harvest.
- **Sale:** `sellPerennialFruitLot` posts `cash`/`crop_sales` (1198-1210) and consumes the lot via `consumeInventoryQuantity` (1216-1220) — one material cash + inventory change; `cashCents` recomputed at 1222-1224.
- **Removal:** `removeBlock` deletes `field.perennialBlock` and writes a bounded `fieldHistory` row plus `lastPerennialRemovalYearIndex` (1395-1416), removes the structure (1443-1445), posts `cash`/`equipment` salvage if >0 (1417-1436).

## Invariants

- All care calls run through `applyBlockWork`, so a care success always pairs a persisted stamp with a single balanced `labor`/cash posting. Rejections return the original `state` unchanged.
- `postLedgerEntry` (`ledger.ts:150-...`) validates balance and supports an optional `onceKey` (169-174); perennial postings do not pass a onceKey, but duplicate mutation is prevented earlier by the care/harvest/removal guards (season/year stamps, lot id, structure removal).
- Integer settlement: `perennialBlockValueCents` uses `Math.max(1, Math.round(...))`; `quantityLb` and `valueCents` are `Math.round`; `priceCentsPerUnit = Math.round(value/quantity)` and is validated as a safe positive integer (`sellPerennialFruitLot:1186-1189`).

## Regressions

- **Positive:** `prune_perennial_block` in window on a bearing block → `OK`, `lastPruneSeasonStartYear` stamped once, one `Dormant pruning: Vineyard` ledger posting, `cashCents` reduced by 28,000¢/acre.
- **Negative:** `prune_perennial_block` repeated in the same dormancy season → `PRECONDITION_FAILED`, `state` identical, no second posting. A Night cold at −5 °C before prune → `frostInjuryPct > 0` persisted with no ledger line; a Night cold at −1 °C (above −2 °C hardiness) → no stamp.
