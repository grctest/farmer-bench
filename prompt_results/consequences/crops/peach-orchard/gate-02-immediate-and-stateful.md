# Gate 2 — Immediate and stateful

**Verdict: PARTIAL.** Establishment, care, removal and (at the horizon edge) harvest change persisted
state. Some advertised first effects are notices or inert helpers rather than state.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block` (see gate 1 for schemas). |
| Registration / availability predicate | Registered in `TOOL_REGISTRY`; phase `M/A/E`; no state predicate; `dry_run` accepted for `field_work`. |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts`. |
| Engine mutation | `establishBlock` writes `perennialBlock`, appends the structure and posts the ledger; `pruneBlock`/`thinFruit` write stamps and post cost through `applyBlockWork`; `harvestBlock` writes the fruit lot, a real yield record, backfilled skipped years and `lastPerennialHarvestYearIndex`; `sellPerennialFruitLot` removes the lot and posts cash; `removeBlock` deletes block + structure, writes history and `lastPerennialRemovalYearIndex`, posts salvage. |
| Scheduler / Night caller | `winterInjuryStampedField` (agronomy Night slice) writes `frostInjuryPct`; `structuresWearNight` writes structure condition/resale every 30th day. |
| Persisted state | Block fields, field stamps, structure, inventory lot, ledger postings (see gate 1). |
| Observation / alert | Block view and alerts update from the same persisted fields on the next observation. |
| Recovery action | Prune clears frost injury; thin rewrites load; remove releases salvage. |
| Buyer / disposal gate | Sale and disposal as in gate 1. |
| Ledger / NAV settlement | Every paid action posts once under its state guard; NAV reads structure resale and lot book value. |
| Exact source symbols | `establishBlock`, `applyBlockWork`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `removeBlock`, `recordBlockWinterInjury`, `applyStructureConditionWrite`. |
| Evidence class | source-verified. |

## First persisted effects (exact arithmetic)

| Trigger | First persisted effect | Exact value |
|---|---|---|
| Establish `peach`/`open_center` on 40 ac | `field.perennialBlock` + `structures[PERENNIAL-F-001]` + posting | cost 40 × 1,500,000 = **60,000,000¢**; structure `condition: 100`, `resaleValueCents: 60,000,000`; debit `equipment`, credit `cash` |
| Prune (in dormancy) | `lastPruneYearIndex/Day` + `lastPruneSeasonStartYear`; frost injury cleared | 40 × 22,000 = **880,000¢** debit `labor`, credit `cash`; 2 owner hours |
| Thin (days 90–150) | `lastThinYearIndex/Day` + `cropLoadPct` | 40 × 30,000 = **1,200,000¢**; 2 owner hours |
| Harvest at age 3 | `FRUIT-F-001-2` lot + real yield entry + year stamp | factor 0.917 (no penalty, before noise) → 40 × 15,000 × 0.917 = 550,200 lb; grade US No. 1; value 550,200 × 50 = **27,510,000¢**; 3 owner hours; no ledger posting |
| Sell the lot | lot consumed, cash posted | +27,510,000¢ `cash`, credit `crop_sales` |
| Remove (year 2, no wear) | block + structure removed, salvage posted | salvage = structure resale; net NAV unchanged |

## Analysis

- **Stateful, not notices:** prune/thin/harvest/remove all persist engine fields, not just notices.
  The `perennialBlockAlerts` rows are derived reads and are explicitly *not* counted as effects.
- **Harvest is horizon-edge only (see gate 1):** the first harvest can only exist on the final day of
  a 730-day run. In a 365-day run the only stateful peach effects are establishment, care, frost
  injury, structure wear and removal.
- **No ledger posting for harvest:** `harvestBlock` adds an inventory asset with no ledger entry.
  That is the shared crop-lot design (NAV is state-based), but it means the fruit lot's book value
  is not tied to a cost posting.
- **Inert advertised effects:** `recordBlockSkippedYear` (no caller) and
  `recordBlockDiseasePressure` (no caller) never change state in a live run; a noticed alert is not
  an effect.

## Gate-specific findings

- **P2 (High)** refused-grade lots are stateful in the wrong direction: the lot persists with book
  value in NAV after the outlet gate has refused it.
- **P4 (High)** disease first effect has no writer.
- **P8 (Medium)** skipped-year first effect has no writer.
