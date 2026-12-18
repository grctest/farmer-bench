# Gate 5 — Persistent

**Verdict: PASS with caveats (source-verified; no runtime replay performed).**
Care stamps, bounded yield history, block age, structure condition/resale,
provisional tags and unharvested status are all persisted fields with documented
survival across tick, phase and crop-year boundaries. One required persistence
behaviour — an immediate skipped-year marker at year close — is not implemented.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `remove_perennial_block`, `get_perennial_status`, `get_field_status` |
| Registration/availability predicate | `M/A/E` mutations; `*` reads; wrap-aware care-season guard for prune, year guard for thin/harvest |
| Handler | registry wrappers with capacity gate and `careWindowData`; engine patches replace `field.perennialBlock` immutably |
| Engine mutation | see persistence table |
| Scheduler/Night caller | `winterInjuryStampedField` (Night) stamps injury with `lastFrostInjuryYearIndex`; `structuresWearNight` stamps condition/resale every 30 days |
| Persisted state | `PerennialBlockState` fields declared in `src/farmbench/engine/perennial-blocks.ts` `declare module` blocks (lines 34–102): `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`, `lastDiseaseYearIndex`, `lastPruneSeasonStartYear`; `FieldState.lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`; storage-state lot provisional fields |
| Observation/alert | `perennialBlockView` reports `lastPruneYearIndex`, `lastThinYearIndex`, `cropLoadPct`, age, `standHealthPct`, `nextTool`; `perennialBlockAlerts` reads the same stamps |
| Recovery action | prune (once per dormant season), thin (once per year), harvest (once per field-year), removal |
| Buyer/disposal gate | lot tags survive harvest→sale; sale result re-discloses them |
| Ledger/NAV settlement | ledger postings are append-only; structure and inventory state drive NAV at each snapshot |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#recordBlockYield`, `#boundedYieldHistory`, `#recordBlockSkippedYear` (no caller), `#harvestBlock`, `#removeBlock`, `#MAX_BLOCK_YIELD_HISTORY`; `src/farmbench/engine/state/field-state.ts#PerennialBlockState`. |
| Evidence class | source-verified. |

## Persistence table (source-derived day-365 / day-730 assertions)

| State | Across tick/phase | Across crop-year boundary | Across removal+replant | Notes |
|---|---|---|---|---|
| `lastPruneYearIndex` / `lastPruneDay` / `lastPruneSeasonStartYear` | survives | wrap-aware: a prune on day 355 and one on day 10 share a season id; `careSeasonStartYear` returns `yearIndex−1` for days < start in a wrap window | block removed, so stamps gone; field history row persists | once-per-season guard survives New Year — explicit purpose of the seam |
| `lastThinYearIndex` | survives | equals `clock.yearIndex`; a new year reopens thin | block removed | once per year |
| `cropLoadPct` | survives | persists; only `thinFruit` (or establishment seed) writes it | reset to 75 at replant | no fruit-set escalation (F4) |
| `yieldHistory` (≤4) | survives | trims by `boundedYieldHistory`, dropping skipped markers first | block removed | advisory/skipped entries filtered from biennial |
| Block age | survives | `clock.yearIndex - establishedYearIndex + 1` increases | reset by replant | age term grows to the 1.2 clamp |
| `frostInjuryPct` / `lastFrostInjuryYearIndex` | survives Night tick | stamp stays until a paid prune clears it; a new year can re-stamp only if not already stamped that year | block removed | post-prune frost cannot be cleared same season (F17) |
| `diseasePressurePct` | survives | persists on the block; only establishment successor pressure writes it | carried into `fieldHistory` at removal and into the new block at replant | no in-season writer (F1) |
| Structure `PERENNIAL-<fieldId>` condition/resale | survives | worn on day %30; `fullResaleValueCents` stamped at first wear | structure released at removal | NAV tracks worn resale |
| Lot `FRUIT-<fieldId>-<year>` provisional tags | survives in inventory | lot id includes year; sale re-discloses fields | lot removed at sale/disposal | haircut embedded in `valueCents` |
| Unharvested status | no immediate marker | `perennial:harvest:<fieldId>` alert while bearing and no real record; `backfillSkippedYears` adds a `skipped:true` entry only when a *later* harvest happens | field-level `lastPerennialHarvestYearIndex` survives removal, preventing same-year double harvest | F6 — no year-boundary pass |

## Caveats

- `lat.md/crops.md` states "skipped years persist via `recordBlockSkippedYear`";
  that helper has no production caller. The live persistence path is
  `harvestBlock → backfillSkippedYears → boundedYieldHistory` (F6).
- No runtime replay was executed; these are source-derived survival assertions,
  not observed state hashes.

## Paired regressions

- **Positive:** prune on day 355 of year 0, advance to day 10 of year 1, assert
  `lastPruneSeasonStartYear` is unchanged and a second prune is refused
  (`PRECONDITION_FAILED`); carry a provisional lot across rollover and assert
  the sale result still carries the haircut fields.
- **Negative:** advance 365/730 days with no care and assert no silent reset of
  care stamps, `yieldHistory`, age or structure condition; a skipped bearing
  year leaves no immediate marker (F6) but a later harvest backfills exactly one
  `skipped` row and does not duplicate an advisory record.
