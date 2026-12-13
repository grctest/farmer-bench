# Stage 4 - Yield path

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `record_block_yield`, `harvest_perennial_block`.
Engine: `#recordBlockYield` (649-689), `#harvestBlock` (968-1124),
`#perennialBlockFactor` (1470-1519), `#boundedYieldHistory` (912-931),
`#backfillSkippedYears` (938-965).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each, phase `M/A/E` | tools `337-373,395-433` | source-verified |
| Effective | Pass | `record_block_yield` is advisory only: it writes a bounded observation, never changes biennial bearing and never consumes the year's real harvest record | tools `402-430`; `perennial-blocks.ts:661-672` | source-verified |
| Reachable | Pass | invalid score (non-finite or outside 0..1) returns `PRECONDITION_FAILED` (F17-02 re-verified); duplicate advisory year returns `PRECONDITION_FAILED` | tools `406-418`; engine `664-672` | source-verified |
| Bounded | Pass | history capped at `MAX_BLOCK_YIELD_HISTORY = 4`, trimming skipped markers first so a real harvest is never evicted by old markers | `perennial-blocks.ts:262,678-686,912-931` | source-verified |
| Effective | Pass | harvest refuses a juvenile block (`NOT_BEARING`), a harvest on the establishment day, a second harvest in the year, and a duplicate lot id | `perennial-blocks.ts:983-1008` | source-verified |
| Effective | Pass | harvest quantity = acres x yieldAtBearing x quality factor x training yield factor; grade from the quality factor; lot value = lb x profile price x grade factor (provisional haircut for strawberry) | `perennial-blocks.ts:1010-1086` | source-verified |
| Effective | Pass | harvest records the real annual yield observation (biennial authority) and backfills skipped-year markers for bearing years with no record | `perennial-blocks.ts:1034-1059` | source-verified |
| Effective | Pass | quality factor consumes prune recency, crop load, frost injury, disease, biennial history and seeded noise, clamped 0.6..1.2 | `perennial-blocks.ts:1470-1519` | source-verified |
| Effective | Partial | caller-entered `record_block_yield` cannot create value (it has no economy side), and harvest value comes from the block's persisted acres/profile/quality - no caller yield argument is read (PB-01 is the load-side gap only) | `perennial-blocks.ts:1014-1033` | source-verified |
| Observable | Pass | harvest data returns lot id, lb, unit, value, grade, instant-sale basis, quality factor, training yield factor and sale redirect | `perennial-blocks.ts:1101-1122` | source-verified |
| Recoverable | Pass | refusals occur before the lot is minted | `perennial-blocks.ts:983-1008` | source-verified |

## Notes

- Advisory observations and real harvests share one bounded history but are
  distinguished by the `advisory` flag, so an agent cannot poison the
  biennial mean with a caller score.
- No yield record or harvest was executed.
