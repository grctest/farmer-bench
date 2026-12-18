# Gate 2 — Immediate and stateful (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Pass.** Every public vine action's first material effect is a persisted mutation of block, structure, inventory, ledger, cash or history. Alerts and notices are never counted as effects.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `remove_perennial_block`, `sell_perennial_fruit`; reads `get_perennial_status`, `get_perennial_profiles`, `get_field_status` | source-verified: `src/farmbench/tools/registry/perennial-blocks.ts` |
| Registration / availability predicate | `perennialBlockToolEntries` in `TOOL_REGISTRY`; phase `M/A/E` for mutations, `*` for reads; no `available`/`prerequisite` predicate | source-verified: `src/farmbench/tools/registry.ts` |
| Handler | `invoke` closures in `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | See the before/after table below | source-verified |
| Scheduler / Night caller | Synchronous tools; Night adds winter-injury stamping (`agronomy.ts:1370`) and monthly structure wear (`structuresWearNight`) | source-verified |
| Persisted state | `field.perennialBlock`, `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `field.fieldHistory`, `state.structures`, `state.inventory`, `state.ledger`, `finance.cashCents`, `wellbeing.workedHoursToday` | source-verified |
| Observation / alert | `perennialBlockAlerts` / `perennialBlockView` / `perennialPaybackAlerts` are advisory reads; they do not satisfy this gate | source-verified |
| Recovery action | prune, thin, harvest, sell, remove (all stateful) | source-verified |
| Buyer / disposal gate | `sellPerennialFruitLot`, `disposePerennialFruitLot` | source-verified |
| Ledger / NAV settlement | Each action posts exactly one balanced entry (or none when the amount is zero) | source-verified |
| Exact source symbols | `establishBlock`, `applyBlockWork`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `removeBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `winterInjuryStampedField`, `structuresWearNight` | source-verified |
| Evidence class | source-verified | — |

## Persisted before → after per action

| Action | Before | After (first material effect) |
|---|---|---|
| `establish_perennial_block` | no `perennialBlock`; no `PERENNIAL-<fieldId>` structure; cash C | block `{cropId:'grape', trainingSystem, establishedYearIndex, establishedDay, cropLoadPct:70, yieldHistory:[]}`; structure `{condition:100, resaleValueCents:cost}`; ledger debit `equipment`/credit `cash` cost; `finance.cashCents = accountBalanceCents(ledger,'cash')`; `workedHoursToday += 4` |
| `prune_perennial_block` | prior-season prune stamp (or none); `frostInjuryPct` possibly > 0 | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; `frostInjuryPct: 0` + `lastFrostInjuryYearIndex` when injury existed; ledger `labor`/cash `acres × 28,000`; `workedHoursToday += 2` |
| `thin_perennial_fruit` | `cropLoadPct` (70 at establishment) | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct = round(caller)`; ledger `labor`/cash `acres × 26,000`; `workedHoursToday += 2` |
| `harvest_perennial_block` | `yieldHistory` without this year's real record; no fruit lot | real `yieldHistory` entry `{year, score}`, backfilled skipped markers, `field.lastPerennialHarvestYearIndex`, `inventory += FRUIT-<fieldId>-<year>`; `workedHoursToday += 3` |
| `record_block_yield` | history | advisory entry `{year, score, advisory:true}` (unless a same-kind entry for the year exists) |
| `sell_perennial_fruit` | fruit lot with value V | lot removed by `consumeInventoryQuantity`; ledger `cash`/`crop_sales` V; `finance.cashCents` updated |
| `remove_perennial_block` | block, structure, no removal stamp | block key removed; structure removed; `fieldHistory` row with `diseasePressurePct`; `lastPerennialRemovalYearIndex`; ledger `cash`/`equipment` salvage; `workedHoursToday += 2` |
| Night (cold) | block without injury this year | `frostInjuryPct` + `lastFrostInjuryYearIndex` persisted onto the tick's field state |
| Night (day % 30 = 0) | structure condition/resale | condition −0.5, resale recomputed, `fullResaleValueCents` stamped |

## Gate-specific notes

- A notice or alert alone is excluded by construction: `perennialBlockAlerts` and `perennialPaybackAlerts` mutate nothing.
- Rejected calls are state-neutral: a prune outside days 345–60 or a thin outside 110–170 returns `PRECONDITION_FAILED` and the caller's original state; no partial patch or posting occurs because `applyBlockWork` is reached only after the window and once-per-season/year guards pass.
- `record_block_yield` returns the original state when the score is invalid or the field has no block, and the handler maps that to `PRECONDITION_FAILED`.
