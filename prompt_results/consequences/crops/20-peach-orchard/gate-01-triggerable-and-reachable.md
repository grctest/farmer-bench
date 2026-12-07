# Gate 1 — Triggerable and reachable (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public tools/actions and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`) | source-verified | Pass |
| Registration / availability | Appended at `src/farmbench/tools/registry.ts:155`; phases `M/A/E` / `*`; no `available` predicate, `availableToolsForState` applies phase only (`registry.ts:747-771`) | source-verified | Pass |
| Required args / aliases | field/crop/training alternatives (`registry.ts:374-378`); thin requires `fieldId`+`cropLoadPct` (`379`); aliases (`registry/perennial-blocks.ts:147-199,281-308`) | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:200-235,247-269,309-331,343-372,384-392,403-431,443-455` | source-verified | Pass |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock` (`perennial-blocks.ts:328,431,478,850,1001,560,1193`) | source-verified | Pass |
| Scheduler/Night caller | Synchronous owner-hour gate (`registry/perennial-blocks.ts:42-64`); block winter injury called from agronomy tick (`src/farmbench/engine/agronomy.ts:1310-1320`) | source-verified | Pass |
| Persisted state | `field.perennialBlock` (`perennial-blocks.ts:367-387`), structures (`415`), fruit lot (`964-989`) | source-verified | Pass |
| Observation / alert | `get_perennial_status` (`registry/perennial-blocks.ts:515-589`), `perennialBlockAlerts` (`perennial-blocks.ts:1395-1518`) in `observe-views.ts:3401` | source-verified | Pass |
| Recovery | prune/thin/harvest/sell/remove | source-verified | Pass |
| Buyer / disposal | `sellPerennialFruitLot` (`1001`); `disposePerennialFruitLot` (`1133`) | source-verified | Pass |
| Ledger / NAV | Establishment `388-400`; care `536-543`; sale `1074-1086`; structure NAV `scoring.ts:584-590` | source-verified | Pass |

## Gate verdict
**Pass with a horizon caveat.** Every omission is reachable through a public tool. A peach
harvest inside 365 days is impossible by design (`bearingAgeYears: 3`, `perennial-blocks.ts:125`;
`863-864`), and the profile read discloses it (`registry/perennial-blocks.ts:495-497`).
