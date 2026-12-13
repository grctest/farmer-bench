# Stage 5 - Reporting

Relative rank must be disclosed beside the farm and kept out of the official board and fairness evidence.

## Trace

- **Exposed.** `get_competitors` returns `relativeNavRows` and the summary; the official score comes from the normal run result, not this tool.
- **Reachable.** `relativeNavRanking(farmNav, arena)` includes the farm row explicitly plus every NPC row, so it works from day 1 after the arena opens.
- **Executed.** Rows sort by NAV descending, ties share the lower rank, and `relativeToFarmPct` is computed against the farm. `relativeNavEvidence` in `validity/competitors.ts` summarizes farm rank and who beats the farm.
- **Effective.** The ranking is a readout only: it never writes `state` and never enters `computeNav` or the official score. NPCs are scripted and their NAV path is separate from the farm's.
- **Observable.** Rank, competitor count, NAV and relative percentage are disclosed beside the farm; no hidden reservation or private NPC state is exposed.
- **Settled.** No cash or score change; the arena persists and replays deterministically.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Rank rows | `get_competitors` | `relativeNavRanking` | none | - | [[src/farmbench/runner/competitors.ts#relativeNavRanking]] | source-verified |
| Summary | `get_competitors` | `competitorArenaSummary` | none | arena | [[src/farmbench/engine/competitor-arena.ts#competitorArenaSummary]] | source-verified |
| Validity evidence | - | `relativeNavEvidence` | none | - | [[src/farmbench/validity/competitors.ts#relativeNavEvidence]] | source-verified |
| Board separation | run result | - | none | - | [[src/farmbench/engine/scoring.ts#computeNav]] | source-verified |

## Findings in this stage

- **NPC-02 (Low):** the buyer-offer list computes `remainingReceivingBu` without NPC occupancy, so a channel can be advertised as eligible on a day the booking gate will refuse as `SLOT_FULL`.

## Result

**Fully functional for rank separation; one Low readout inconsistency.** NPC rows never enter the official score. Not runtime-probed.
