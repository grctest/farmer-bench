# Bearing horizon

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `PERENNIAL_PROFILES`, `perennialBlockView`, `perennialBlockFactor` are exported. |
| Reachable | Yes | `get_perennial_status` and harvest gates use the profiles. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | Bearing age gates harvest (`perennial-blocks.ts:864`) and drives `yearsToBearing` (`:1354`). |
| Observable/recoverable | Yes | `get_perennial_status` reports years-to-bearing; payback alerts surface unrepayable blocks (`observe-alerts.ts:1007-1031`). |
| Settled/durable | Yes | Block age derives from persisted `establishedYearIndex`. |
| Repeatable/economical | Yes | Pure profile lookup. |

## Trace

- Tool/schema: `get_perennial_status`, `establish_perennial_block`, `harvest_perennial_block`.
- Registration/availability: `src/farmbench/tools/registry/perennial-blocks.ts`.
- Handler: profile lookup in `src/farmbench/engine/perennial-blocks.ts`.
- Engine mutation: block creation/care/harvest.
- Scheduler/Night caller: Night care and alerts.
- Persisted state/invariants: block `establishedYearIndex`, health, skipped years.
- Observation/alert: `yearsToBearing` in field status (`observe.ts:894`, `:3086`) and payback alerts.
- Ledger/NAV: establishment cost is a NAV-bearing structure; harvest settles fruit.
- Source symbol: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#perennialBlockView`.
- Evidence class: source-verified.

## Result

Pass with a calibration caveat. The helper does return a years-to-bearing value, but it is not arbitrary: apple 4, grape 3, peach 3, cherry 5 and strawberry 1 are published profile constants (`perennial-blocks.ts:85-171`). The strawberry profile is explicitly tagged provisional through `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:178-185`), and `lat.md/crops.md:91` documents that its yield/price band is an estimate, not a calibrated quote. The horizon remains an explicit product decision, and `harvestBlock` rejects `NOT_BEARING` rather than bypassing the age gate (`:864`).
