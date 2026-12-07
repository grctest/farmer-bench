# Gate 1 — Triggerable and reachable (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public tools/actions and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` in `perennialBlockToolEntries` (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`) | source-verified | Pass |
| Registration / availability predicate | Entries appended to `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:155`); phases `M/A/E` (mutations) and `*` (reads); no `available` predicate, so `availableToolsForState` only applies phase gating (`registry.ts:747-771`) | source-verified | Pass |
| Required args / aliases | `establish_perennial_block` requires field/crop/training alternatives (`registry.ts:374-378`); `thin_perennial_fruit` requires `fieldId`+`cropLoadPct` (`registry.ts:379`); schema admits `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system` (`registry/perennial-blocks.ts:147-199`) | source-verified | Pass |
| Handler | Registry `invoke` delegates to engine (`registry/perennial-blocks.ts:200-235,247-269,309-331,343-372,384-392,403-431,443-455`) | source-verified | Pass |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock` (`perennial-blocks.ts:328,431,478,850,1001,560,1193`) | source-verified | Pass |
| Scheduler/Night caller | No perennial work-order path; synchronous owner-hour gate reads `extendedSystems.wellbeing.workedHoursToday` (`registry/perennial-blocks.ts:42-64`). Block weather injury is called from agronomy tick (`src/farmbench/engine/agronomy.ts:1310-1320`) | source-verified | Pass (synchronous by design) |
| Persisted state | `field.perennialBlock` (`perennial-blocks.ts:367-387`), `state.structures` (`415`), `state.inventory` fruit lot (`964-989`) | source-verified | Pass |
| Observation / alert | `get_perennial_status` (`registry/perennial-blocks.ts:515-589`), `perennialBlockAlerts` (`perennial-blocks.ts:1395-1518`) surfaced in `observe-views.ts:3401` | source-verified | Pass |
| Recovery | prune/thin/harvest/sell/remove handlers above | source-verified | Pass |
| Buyer / disposal gate | `sell_perennial_fruit` → `sellPerennialFruitLot` (`perennial-blocks.ts:1001`); paid disposal exists (`1133`) | source-verified | Pass |
| Ledger / NAV | Establishment `(equipment debit, cash credit)` (`388-400`); care `(labor debit, cash credit)` (`536-543`); sale `(cash debit, crop_sales credit)` (`1074-1086`); structure carried in NAV (`scoring.ts:584-590`) | source-verified | Pass |

## Gate verdict
**Pass with a horizon caveat.** Every omission (skip prune, skip thin, overload, skip harvest,
remove) is reachable through a registered public tool. The only unreachable *outcome* is a
grape harvest inside 365 days: `bearingAgeYears: 3` (`perennial-blocks.ts:109`) plus
`age < bearingAgeYears → NOT_BEARING` (`863-864`) makes in-horizon sale impossible by design,
and the profile read discloses it (`registry/perennial-blocks.ts:495-497`). No helper-only
path was counted.
