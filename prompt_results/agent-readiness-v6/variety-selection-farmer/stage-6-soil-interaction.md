# Stage 6: Soil interaction

## Verdict

**Partially functional.** Soil class ceiling, lime staleness, compaction and stone effects are live in completion and setting; class ceiling is separate from pH sufficiency.

## Public surface and trace

- **Public tool / action:** get_field_status, get_soil_report/get_soil_status before planting
- **Exact schema / aliases:** Read-only soil/field views.
- **Registration & availability predicate:** observe/w3-read registries.
- **Handler:** soil grading helpers.
- **Engine mutation:** Stand/field effects at completion.
- **Scheduler / Night caller:** Yield/quality factors consumed at harvest settlement.
- **Persisted state & invariants:** field soil class, lime state, compaction, stoneLoad.
- **Observation / alert:** field status discloses class/compaction/stone/lime.
- **Ledger / NAV settlement:** Yield/grade via scoring.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Read tools (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | Completion path live (source-verified). |
| Effective | Class/pH/compaction distinct (source-verified). |
| Observable | Field status (source-verified). |
| Settled | Yield settlement (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| soilClassYieldMultiplier applied at completion | source-verified | crop-completion.ts:750 |
| compactionUplift and stoneDamageProbability applied | source-verified | crop-completion.ts:1086, :2447 |
| limeStalenessYieldFactor separate from class ceiling | source-verified | soil-grading.ts:412, :457-461 |
| yieldPotential and soilMemoryYieldFactor live | source-verified | yield.ts; crop-completion.ts |

## Notes

No additional stage-specific notes.
