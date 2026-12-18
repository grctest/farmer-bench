# Gate 5 — Persistent (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for the rollover analysis). No runtime probe authorized.

**Verdict: Pass with caveats.** Block identity, care stamps, crop load, bounded yield history, frost injury, structure condition/resale and the field harvest/removal marks are ordinary persisted `FarmState` and survive phase commits and the day-365 rollover. The explicit skipped-harvest marker has no live writer, so a skipped year is only recorded retroactively by a later harvest.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `harvest_perennial_block`, `record_block_yield`, care tools, `remove_perennial_block`; reads `get_perennial_status` / `get_field_status` | source-verified |
| Registration / availability predicate | Phase `M/A/E` / `*`; no state predicate | source-verified |
| Handler | `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | Writes into `field.perennialBlock`, `field.lastPerennial*`, `field.fieldHistory`, `state.structures` | source-verified |
| Scheduler / Night caller | `agronomy.ts:1370` stamps injury; `structure-wear-night.ts` wears the structure; no Night pass resets block state | source-verified |
| Persisted state | Full `FarmState` snapshot at each phase commit; `perennialBlock` is a field key and is canonicalized with it | source-verified: `persistence-formats.md` snapshot path; `state/field-state.ts#FieldState.perennialBlock` |
| Observation / alert | `perennialBlockView` reads `lastPruneYearIndex`, `lastThinYearIndex`, age, history; alerts re-derive from the stamps each round | source-verified |
| Recovery action | Prune clears injury; thin overwrites load; remove deletes block and writes history | source-verified |
| Buyer / disposal gate | Lot persists until sold, donated or disposed | source-verified |
| Ledger / NAV settlement | Stamps carry no ledger value; structure resale carries NAV | source-verified |
| Exact source symbols | `PerennialBlockState`, `PerennialYieldRecord`, `MAX_BLOCK_YIELD_HISTORY`, `lastPruneSeasonStartYear`, `careSeasonStartYear`, `recordBlockSkippedYear`, `backfillSkippedYears`, `boundedYieldHistory` | source-verified |
| Evidence class | source-verified | — |

## Persistence checks

| State | Survives phase ticks? | Survives day 365 / year 730? | Mechanism |
|---|---|---|---|
| `establishedYearIndex/Day`, `trainingSystem`, `cropId` | Yes | Yes | Field state; age is derived (`yearIndex − establishedYear + 1`) |
| `lastPruneYearIndex/Day`, `lastPruneSeasonStartYear` | Yes | Yes | `lastPruneSeasonStartYear` exists precisely so a wrap-around season identity survives New Year (`perennial-blocks.ts:63-69,377-395`) |
| `lastThinYearIndex/Day`, `cropLoadPct` | Yes | Yes | Year guard is `=== clock.yearIndex`, a new year reopens thin |
| `yieldHistory` ≤ 4 | Yes | Yes | Only harvest/advisory/backfill trim it; no rollover clear |
| `frostInjuryPct`, `lastFrostInjuryYearIndex` | Yes | Yes | Cleared only by paid prune; the year guard suppresses re-stamping |
| `diseasePressurePct`, `lastDiseaseYearIndex` | Yes | Yes, forever | No aging/clear path; removal is the only exit |
| `field.lastPerennialHarvestYearIndex` | Yes | Yes | Stored on the field, not the block, so removal cannot reset it |
| `field.lastPerennialRemovalYearIndex` | Yes | Yes | Blocks re-establishment in the removal year |
| Structure `condition`, `resaleValueCents`, `fullResaleValueCents`, `stormDamagePct` | Yes | Yes | `state.structures` |
| Unharvested status | Partly | Partly | No explicit "unharvested" flag: the absence of a real yield record is the status. `recordBlockSkippedYear` has **no caller**; `backfillSkippedYears` writes markers only inside a later `harvestBlock` |
| Fruit lot | Yes | Yes | Inventory lot until consumed |

## Gate-specific notes

- The day-365 rollover changes only `clock`; no code path clears `perennialBlock`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex` or structure condition. The 730-day statement is source-derived: at day 730 the clock becomes year 1, day 365/366, and the block is age 2.
- `assertCropAnimalCareState` validates the block: published crop id and training system, `establishedDay` 1..365, crop load 0..100, at most four bounded annual observations (`invariants-extra.ts:530-547`). It does not validate year uniqueness/order inside `yieldHistory`; a save with duplicate years would pass.
- Caveat: a bearing year that is never harvested and never followed by a harvest leaves no marker and no penalty; the block remains a NAV asset. The `perennial:harvest:<fieldId>` alert is the only persisted-adjacent signal.
